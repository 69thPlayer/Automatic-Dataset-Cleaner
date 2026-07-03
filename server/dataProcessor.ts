import type { DataRow, ColumnInfo, DatasetAnalysis, DataIssue } from "@shared/schema";

export function parseCSV(content: string, delimiter: string = ","): { headers: string[]; rows: DataRow[] } {
  const lines = content.split(/\r?\n/).filter(line => line.trim());
  if (lines.length === 0) return { headers: [], rows: [] };

  const parseRow = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === delimiter && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseRow(lines[0]);
  const rows: DataRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseRow(lines[i]);
    const row: DataRow = {};
    headers.forEach((header, idx) => {
      const value = values[idx];
      if (value === undefined || value === "" || value.toLowerCase() === "null" || value.toLowerCase() === "na") {
        row[header] = null;
      } else if (!isNaN(Number(value)) && value.trim() !== "") {
        row[header] = Number(value);
      } else {
        row[header] = value;
      }
    });
    rows.push(row);
  }

  return { headers, rows };
}

export function detectDelimiter(content: string): string {
  const delimiters = [",", ";", "\t", "|", ":"];
  const lines = content.split(/\r?\n/).slice(0, 10).filter(l => l.trim());
  
  let bestDelimiter = ",";
  let bestScore = 0;

  for (const delimiter of delimiters) {
    let totalCounts = 0;
    let consistency = true;
    let firstCount = -1;

    for (const line of lines) {
      const count = (line.match(new RegExp(`\\${delimiter}`, "g")) || []).length;
      totalCounts += count;
      if (firstCount === -1) {
        firstCount = count;
      } else if (count !== firstCount) {
        consistency = false;
      }
    }

    const score = consistency ? totalCounts * 2 : totalCounts;
    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = delimiter;
    }
  }

  return bestDelimiter;
}

export function analyzeColumns(rows: DataRow[], headers: string[]): ColumnInfo[] {
  return headers.map(header => {
    const values = rows.map(row => row[header]);
    const nonNullValues = values.filter(v => v !== null && v !== undefined);
    const uniqueValues = new Set(nonNullValues.map(v => String(v)));
    
    let type: ColumnInfo["type"] = "string";
    const numberCount = nonNullValues.filter(v => typeof v === "number").length;
    const boolCount = nonNullValues.filter(v => 
      typeof v === "boolean" || 
      (typeof v === "string" && ["true", "false", "yes", "no", "1", "0"].includes(v.toLowerCase()))
    ).length;
    const datePatterns = nonNullValues.filter(v => {
      if (typeof v !== "string") return false;
      return /^\d{4}-\d{2}-\d{2}/.test(v) || /^\d{1,2}\/\d{1,2}\/\d{2,4}/.test(v);
    }).length;

    if (numberCount > nonNullValues.length * 0.8) {
      type = "number";
    } else if (boolCount > nonNullValues.length * 0.8) {
      type = "boolean";
    } else if (datePatterns > nonNullValues.length * 0.8) {
      type = "date";
    } else if (numberCount > 0 && numberCount < nonNullValues.length) {
      type = "mixed";
    }

    return {
      name: header,
      type,
      nullCount: values.length - nonNullValues.length,
      uniqueCount: uniqueValues.size,
      sampleValues: nonNullValues.slice(0, 5),
    };
  });
}

export function detectIssues(rows: DataRow[], columns: ColumnInfo[]): DataIssue[] {
  const issues: DataIssue[] = [];

  columns.forEach(col => {
    if (col.nullCount > 0) {
      const percentage = (col.nullCount / rows.length) * 100;
      issues.push({
        id: `missing-${col.name}`,
        type: "missing_values",
        severity: percentage > 20 ? "high" : percentage > 5 ? "medium" : "low",
        column: col.name,
        count: col.nullCount,
        description: `${col.nullCount} missing values in "${col.name}"`,
        suggestion: col.type === "number" 
          ? "Fill with mean, median, or remove rows" 
          : "Fill with mode or remove rows",
      });
    }
  });

  const seen = new Set<string>();
  let duplicates = 0;
  rows.forEach(row => {
    const key = JSON.stringify(row);
    if (seen.has(key)) {
      duplicates++;
    } else {
      seen.add(key);
    }
  });

  if (duplicates > 0) {
    issues.push({
      id: "duplicates",
      type: "duplicates",
      severity: duplicates > rows.length * 0.1 ? "high" : "medium",
      count: duplicates,
      description: `${duplicates} duplicate rows found`,
      suggestion: "Remove duplicate rows to ensure data integrity",
    });
  }

  columns.filter(c => c.type === "number").forEach(col => {
    const values = rows
      .map(r => r[col.name])
      .filter(v => typeof v === "number") as number[];
    
    if (values.length < 4) return;

    const sorted = [...values].sort((a, b) => a - b);
    const q1 = sorted[Math.floor(sorted.length * 0.25)];
    const q3 = sorted[Math.floor(sorted.length * 0.75)];
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;
    
    const outlierCount = values.filter(v => v < lowerBound || v > upperBound).length;
    
    if (outlierCount > 0) {
      issues.push({
        id: `outliers-${col.name}`,
        type: "outliers",
        severity: outlierCount > values.length * 0.05 ? "high" : "medium",
        column: col.name,
        count: outlierCount,
        description: `${outlierCount} potential outliers in "${col.name}"`,
        suggestion: "Review outliers and consider capping or removing",
      });
    }
  });

  columns.filter(c => c.type === "string").forEach(col => {
    const values = rows.map(r => r[col.name]).filter(v => typeof v === "string") as string[];
    
    const camelCaseCount = values.filter(v => /^[a-z]+[A-Z]/.test(v)).length;
    if (camelCaseCount > values.length * 0.5) {
      issues.push({
        id: `merged-camel-${col.name}`,
        type: "merged_columns",
        severity: "medium",
        column: col.name,
        count: camelCaseCount,
        description: `Possible merged values (CamelCase) in "${col.name}"`,
        suggestion: "Split CamelCase values into separate columns",
      });
    }

    const numberTextCount = values.filter(v => /^\d+[A-Za-z]+/.test(v)).length;
    if (numberTextCount > values.length * 0.5) {
      issues.push({
        id: `merged-numtext-${col.name}`,
        type: "merged_columns",
        severity: "medium",
        column: col.name,
        count: numberTextCount,
        description: `Possible merged values (Number+Text) in "${col.name}"`,
        suggestion: "Split number and text into separate columns",
      });
    }

    const delimiterCount = values.filter(v => /[:;|]/.test(v)).length;
    if (delimiterCount > values.length * 0.5) {
      issues.push({
        id: `merged-delim-${col.name}`,
        type: "merged_columns",
        severity: "medium",
        column: col.name,
        count: delimiterCount,
        description: `Possible merged values (delimiter-based) in "${col.name}"`,
        suggestion: "Split on delimiter into separate columns",
      });
    }
  });

  if (columns.some(c => c.type === "mixed")) {
    const mixedCols = columns.filter(c => c.type === "mixed");
    mixedCols.forEach(col => {
      issues.push({
        id: `type-${col.name}`,
        type: "type_mismatch",
        severity: "medium",
        column: col.name,
        count: rows.length,
        description: `Mixed data types in "${col.name}"`,
        suggestion: "Convert to consistent type (number or text)",
      });
    });
  }

  return issues;
}

export function calculateQualityScore(rows: DataRow[], columns: ColumnInfo[], issues: DataIssue[]): number {
  if (rows.length === 0 || columns.length === 0) return 0;

  const totalCells = rows.length * columns.length;
  const nullCells = columns.reduce((sum, col) => sum + col.nullCount, 0);
  const completeness = ((totalCells - nullCells) / totalCells) * 100;

  const highIssues = issues.filter(i => i.severity === "high").length;
  const mediumIssues = issues.filter(i => i.severity === "medium").length;
  const issuePenalty = highIssues * 10 + mediumIssues * 5;

  const score = Math.max(0, Math.min(100, completeness - issuePenalty));
  return Math.round(score);
}

export function fillMissing(
  data: DataRow[], 
  column: string, 
  method: string, 
  customValue?: string
): DataRow[] {
  const values = data.map(r => r[column]).filter(v => v !== null && v !== undefined);
  
  let fillValue: string | number | boolean | null = null;
  
  if (method === "custom" && customValue !== undefined) {
    fillValue = isNaN(Number(customValue)) ? customValue : Number(customValue);
  } else if (method === "mean") {
    const nums = values.filter(v => typeof v === "number") as number[];
    fillValue = nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
  } else if (method === "median") {
    const nums = (values.filter(v => typeof v === "number") as number[]).sort((a, b) => a - b);
    fillValue = nums.length > 0 ? nums[Math.floor(nums.length / 2)] : 0;
  } else if (method === "mode") {
    const counts = new Map<string, number>();
    values.forEach(v => {
      const key = String(v);
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    let maxCount = 0;
    counts.forEach((count, val) => {
      if (count > maxCount) {
        maxCount = count;
        fillValue = isNaN(Number(val)) ? val : Number(val);
      }
    });
  } else if (method === "forward_fill") {
    return data.map((row, idx) => {
      if (row[column] === null || row[column] === undefined) {
        for (let i = idx - 1; i >= 0; i--) {
          if (data[i][column] !== null && data[i][column] !== undefined) {
            return { ...row, [column]: data[i][column] };
          }
        }
      }
      return row;
    });
  }

  return data.map(row => {
    if (row[column] === null || row[column] === undefined) {
      return { ...row, [column]: fillValue };
    }
    return row;
  });
}

export function removeDuplicates(data: DataRow[], columns?: string[]): DataRow[] {
  const seen = new Set<string>();
  return data.filter(row => {
    const key = columns 
      ? JSON.stringify(columns.map(c => row[c]))
      : JSON.stringify(row);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function handleOutliers(
  data: DataRow[], 
  column: string, 
  method: string, 
  action: string, 
  threshold: number = 1.5
): DataRow[] {
  const values = data
    .map(r => r[column])
    .filter(v => typeof v === "number") as number[];
  
  if (values.length < 4) return data;

  let lowerBound: number, upperBound: number;

  if (method === "iqr") {
    const sorted = [...values].sort((a, b) => a - b);
    const q1 = sorted[Math.floor(sorted.length * 0.25)];
    const q3 = sorted[Math.floor(sorted.length * 0.75)];
    const iqr = q3 - q1;
    lowerBound = q1 - threshold * iqr;
    upperBound = q3 + threshold * iqr;
  } else {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const std = Math.sqrt(values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length);
    lowerBound = mean - threshold * std;
    upperBound = mean + threshold * std;
  }

  if (action === "remove") {
    return data.filter(row => {
      const val = row[column];
      if (typeof val !== "number") return true;
      return val >= lowerBound && val <= upperBound;
    });
  } else if (action === "cap") {
    return data.map(row => {
      const val = row[column];
      if (typeof val !== "number") return row;
      if (val < lowerBound) return { ...row, [column]: lowerBound };
      if (val > upperBound) return { ...row, [column]: upperBound };
      return row;
    });
  } else if (action === "flag") {
    return data.map(row => {
      const val = row[column];
      const isOutlier = typeof val === "number" && (val < lowerBound || val > upperBound);
      return { ...row, [`${column}_outlier`]: isOutlier };
    });
  }

  return data;
}

export function convertType(data: DataRow[], column: string, targetType: string): DataRow[] {
  return data.map(row => {
    const val = row[column];
    if (val === null || val === undefined) return row;

    let newVal: string | number | boolean | null = val;

    if (targetType === "number") {
      const num = Number(val);
      newVal = isNaN(num) ? null : num;
    } else if (targetType === "string") {
      newVal = String(val);
    } else if (targetType === "boolean") {
      const str = String(val).toLowerCase();
      if (["true", "yes", "1"].includes(str)) newVal = true;
      else if (["false", "no", "0"].includes(str)) newVal = false;
      else newVal = null;
    } else if (targetType === "date") {
      const date = new Date(String(val));
      newVal = isNaN(date.getTime()) ? null : date.toISOString().split("T")[0];
    }

    return { ...row, [column]: newVal };
  });
}

export function trimText(data: DataRow[]): DataRow[] {
  return data.map(row => {
    const newRow: DataRow = {};
    Object.entries(row).forEach(([key, val]) => {
      newRow[key] = typeof val === "string" ? val.trim() : val;
    });
    return newRow;
  });
}

export function addColumn(
  data: DataRow[], 
  columns: ColumnInfo[],
  name: string, 
  defaultValue: string = "",
  formula?: string
): { data: DataRow[]; columns: ColumnInfo[] } {
  const newData = data.map(row => {
    let value: string | number | boolean | null = defaultValue || null;
    
    if (formula) {
      try {
        let expr = formula;
        columns.forEach(col => {
          const val = row[col.name];
          if (typeof val === "number") {
            expr = expr.replace(new RegExp(col.name, "g"), String(val));
          }
        });
        if (/^[\d\s+\-*/().]+$/.test(expr)) {
          value = eval(expr);
        }
      } catch {
        value = null;
      }
    }
    
    return { ...row, [name]: value };
  });

  const newColumn: ColumnInfo = {
    name,
    type: formula ? "number" : "string",
    nullCount: newData.filter(r => r[name] === null).length,
    uniqueCount: new Set(newData.map(r => r[name])).size,
    sampleValues: newData.slice(0, 5).map(r => r[name]),
  };

  return { data: newData, columns: [...columns, newColumn] };
}

export function renameColumn(
  data: DataRow[], 
  columns: ColumnInfo[],
  oldName: string, 
  newName: string
): { data: DataRow[]; columns: ColumnInfo[] } {
  const newData = data.map(row => {
    const newRow: DataRow = {};
    Object.entries(row).forEach(([key, val]) => {
      newRow[key === oldName ? newName : key] = val;
    });
    return newRow;
  });

  const newColumns = columns.map(col => 
    col.name === oldName ? { ...col, name: newName } : col
  );

  return { data: newData, columns: newColumns };
}

export function removeColumn(
  data: DataRow[], 
  columns: ColumnInfo[],
  column: string
): { data: DataRow[]; columns: ColumnInfo[] } {
  const newData = data.map(row => {
    const newRow: DataRow = {};
    Object.entries(row).forEach(([key, val]) => {
      if (key !== column) {
        newRow[key] = val;
      }
    });
    return newRow;
  });

  const newColumns = columns.filter(col => col.name !== column);

  return { data: newData, columns: newColumns };
}

export function editCell(
  data: DataRow[], 
  rowIndex: number, 
  column: string, 
  newValue: string | number | boolean | null
): DataRow[] {
  return data.map((row, idx) => {
    if (idx === rowIndex) {
      let value: string | number | boolean | null = newValue;
      if (typeof newValue === "string") {
        if (newValue === "") {
          value = null;
        } else if (!isNaN(Number(newValue))) {
          value = Number(newValue);
        }
      }
      return { ...row, [column]: value };
    }
    return row;
  });
}

export function generateExportCSV(data: DataRow[], columns: string[], includeHeaders: boolean): string {
  const escape = (val: unknown): string => {
    if (val === null || val === undefined) return "";
    const str = String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  let csv = "";
  if (includeHeaders) {
    csv += columns.map(escape).join(",") + "\n";
  }
  
  data.forEach(row => {
    csv += columns.map(col => escape(row[col])).join(",") + "\n";
  });

  return csv;
}

export function generateExportJSON(data: DataRow[], columns: string[]): string {
  const filtered = data.map(row => {
    const obj: DataRow = {};
    columns.forEach(col => {
      obj[col] = row[col];
    });
    return obj;
  });
  return JSON.stringify(filtered, null, 2);
}

export function generateReport(
  data: DataRow[], 
  columns: ColumnInfo[], 
  analysis: DatasetAnalysis | null,
  history: any[],
  charts: any[]
): string {
  const chartPreviews = charts.map(chart => `
    <div class="chart-preview">
      <h4>${chart.title}</h4>
      <p>Type: ${chart.type}</p>
      ${chart.xColumn ? `<p>X: ${chart.xColumn}</p>` : ""}
      ${chart.yColumn ? `<p>Y: ${chart.yColumn}</p>` : ""}
    </div>
  `).join("");

  const historyHtml = history.map((h, i) => `
    <div class="history-item">
      <span class="num">${i + 1}</span>
      <div>
        <strong>${h.action}</strong>
        <p>${h.description || ""}</p>
        <small>${new Date(h.timestamp).toLocaleString()}</small>
      </div>
    </div>
  `).join("");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Data Cleaning Report - ${analysis?.fileName || "Dataset"}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a2e; background: #f8fafc; padding: 2rem; }
    .container { max-width: 1000px; margin: 0 auto; }
    h1 { font-size: 2rem; margin-bottom: 0.5rem; }
    h2 { font-size: 1.5rem; margin: 2rem 0 1rem; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.5rem; }
    h3 { font-size: 1.1rem; margin-bottom: 0.5rem; }
    .card { background: white; border-radius: 12px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; }
    .stat { text-align: center; padding: 1rem; background: #f1f5f9; border-radius: 8px; }
    .stat-value { font-size: 2rem; font-weight: 700; color: #4f46e5; }
    .stat-label { font-size: 0.875rem; color: #64748b; }
    .quality-score { display: inline-flex; align-items: center; justify-content: center; width: 80px; height: 80px; border-radius: 50%; font-size: 1.5rem; font-weight: 700; }
    .quality-good { background: #dcfce7; color: #16a34a; }
    .quality-fair { background: #fef3c7; color: #d97706; }
    .quality-poor { background: #fee2e2; color: #dc2626; }
    .columns-table { width: 100%; border-collapse: collapse; }
    .columns-table th, .columns-table td { padding: 0.75rem; text-align: left; border-bottom: 1px solid #e2e8f0; }
    .columns-table th { background: #f8fafc; font-weight: 600; }
    .badge { display: inline-block; padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 500; }
    .badge-number { background: #e0e7ff; color: #4338ca; }
    .badge-string { background: #d1fae5; color: #059669; }
    .badge-date { background: #fce7f3; color: #db2777; }
    .history-item { display: flex; gap: 1rem; padding: 0.75rem 0; border-bottom: 1px solid #e2e8f0; }
    .history-item .num { width: 24px; height: 24px; background: #4f46e5; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.75rem; flex-shrink: 0; }
    .history-item small { color: #64748b; }
    .chart-preview { padding: 1rem; background: #f8fafc; border-radius: 8px; margin-bottom: 1rem; }
    .chart-preview h4 { margin-bottom: 0.5rem; }
    .chart-preview p { font-size: 0.875rem; color: #64748b; }
    .footer { margin-top: 3rem; text-align: center; color: #64748b; font-size: 0.875rem; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Data Cleaning Report</h1>
    <p style="color: #64748b; margin-bottom: 2rem;">Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>

    <div class="card">
      <h2 style="margin-top: 0;">Dataset Overview</h2>
      <div class="grid">
        <div class="stat">
          <div class="stat-value">${data.length.toLocaleString()}</div>
          <div class="stat-label">Total Rows</div>
        </div>
        <div class="stat">
          <div class="stat-value">${columns.length}</div>
          <div class="stat-label">Columns</div>
        </div>
        <div class="stat">
          <div class="stat-value">${history.length}</div>
          <div class="stat-label">Operations Applied</div>
        </div>
        <div class="stat">
          <div class="quality-score ${
            (analysis?.qualityScore || 0) >= 80 ? 'quality-good' : 
            (analysis?.qualityScore || 0) >= 60 ? 'quality-fair' : 'quality-poor'
          }">${analysis?.qualityScore || 0}</div>
          <div class="stat-label">Quality Score</div>
        </div>
      </div>
    </div>

    <div class="card">
      <h2 style="margin-top: 0;">Column Details</h2>
      <table class="columns-table">
        <thead>
          <tr>
            <th>Column Name</th>
            <th>Type</th>
            <th>Null Count</th>
            <th>Unique Values</th>
          </tr>
        </thead>
        <tbody>
          ${columns.map(col => `
            <tr>
              <td><strong>${col.name}</strong></td>
              <td><span class="badge badge-${col.type}">${col.type}</span></td>
              <td>${col.nullCount}</td>
              <td>${col.uniqueCount}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>

    ${history.length > 0 ? `
    <div class="card">
      <h2 style="margin-top: 0;">Operation History</h2>
      ${historyHtml}
    </div>
    ` : ""}

    ${charts.length > 0 ? `
    <div class="card">
      <h2 style="margin-top: 0;">Charts Created</h2>
      ${chartPreviews}
    </div>
    ` : ""}

    <div class="footer">
      <p>Generated by DataClean Pro</p>
    </div>
  </div>
</body>
</html>`;
}
