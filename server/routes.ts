import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import {
  parseCSV,
  detectDelimiter,
  analyzeColumns,
  detectIssues,
  calculateQualityScore,
  fillMissing,
  removeDuplicates,
  handleOutliers,
  convertType,
  trimText,
  addColumn,
  renameColumn,
  removeColumn,
  editCell,
  generateExportCSV,
  generateExportJSON,
  generateReport,
} from "./dataProcessor";
import type { DataRow, ColumnInfo, DatasetAnalysis } from "@shared/schema";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post("/api/upload", upload.single("file"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: "No file uploaded" });
      }

      const content = req.file.buffer.toString("utf-8");
      const fileName = req.file.originalname;
      
      const delimiter = detectDelimiter(content);
      const { headers, rows } = parseCSV(content, delimiter);
      
      if (headers.length === 0 || rows.length === 0) {
        return res.status(400).json({ success: false, error: "Could not parse file" });
      }

      const columns = analyzeColumns(rows, headers);
      const issues = detectIssues(rows, columns);
      const qualityScore = calculateQualityScore(rows, columns, issues);

      const analysis: DatasetAnalysis = {
        fileId: "",
        fileName,
        rowCount: rows.length,
        columnCount: columns.length,
        columns,
        delimiter: delimiter === "\t" ? "tab" : delimiter,
        encoding: "UTF-8",
        hasHeaders: true,
        qualityScore,
        issues,
      };

      const dataset = await storage.createDataset(fileName, rows, columns, analysis);

      res.json({
        success: true,
        fileId: dataset.id,
        fileName: dataset.fileName,
        preview: rows.slice(0, 100),
        columns,
        analysis: { ...analysis, fileId: dataset.id },
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.get("/api/preview/:fileId", async (req: Request, res: Response) => {
    try {
      const { fileId } = req.params;
      const { offset = "0", limit = "50" } = req.query;
      
      const dataset = await storage.getDataset(fileId);
      if (!dataset) {
        return res.status(404).json({ success: false, error: "Dataset not found" });
      }

      const start = parseInt(offset as string);
      const end = start + parseInt(limit as string);
      
      res.json({
        success: true,
        data: dataset.data.slice(start, end),
        total: dataset.data.length,
        columns: dataset.columns,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/fix-structure/preview", async (req: Request, res: Response) => {
    try {
      const { fileId, issueId, action, options } = req.body;
      
      const dataset = await storage.getDataset(fileId);
      if (!dataset) {
        return res.status(404).json({ success: false, error: "Dataset not found" });
      }

      const issue = dataset.analysis.issues.find(i => i.id === issueId);
      if (!issue || !issue.column) {
        return res.status(404).json({ success: false, error: "Issue not found" });
      }

      const preview: { original: unknown; part1: unknown; part2: unknown }[] = [];
      const column = issue.column;

      dataset.data.slice(0, 10).forEach(row => {
        const val = row[column];
        if (typeof val !== "string") {
          preview.push({ original: val, part1: val, part2: "" });
          return;
        }

        let part1 = "", part2 = "";
        
        if (action === "split_delimiter") {
          const delim = options?.delimiter || ":";
          const parts = val.split(delim);
          part1 = parts[0] || "";
          part2 = parts.slice(1).join(delim);
        } else if (action === "split_camelcase") {
          const match = val.match(/([a-z]+)([A-Z].*)/) || val.match(/([A-Z][a-z]+)([A-Z].*)/);
          if (match) {
            part1 = match[1];
            part2 = match[2];
          } else {
            part1 = val;
          }
        } else if (action === "split_number_text") {
          const match = val.match(/^(\d+)(.+)$/);
          if (match) {
            part1 = match[1];
            part2 = match[2];
          } else {
            part1 = val;
          }
        }

        preview.push({ original: val, part1, part2 });
      });

      res.json({ success: true, preview });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/fix-structure", async (req: Request, res: Response) => {
    try {
      const { fileId, issueId, action, options } = req.body;
      
      const dataset = await storage.getDataset(fileId);
      if (!dataset) {
        return res.status(404).json({ success: false, error: "Dataset not found" });
      }

      const issue = dataset.analysis.issues.find(i => i.id === issueId);
      if (!issue) {
        return res.status(404).json({ success: false, error: "Issue not found" });
      }

      let newData = [...dataset.data];
      let newColumns = [...dataset.columns];
      const column = issue.column;

      if (column && (action === "apply" || action.startsWith("split_"))) {
        const col1Name = `${column}_1`;
        const col2Name = `${column}_2`;
        
        newData = dataset.data.map(row => {
          const val = row[column];
          if (typeof val !== "string") {
            return { ...row, [col1Name]: val, [col2Name]: null };
          }

          let part1: string | number = "", part2: string | number = "";
          
          if (options?.delimiter) {
            const parts = val.split(options.delimiter);
            part1 = parts[0] || "";
            part2 = parts.slice(1).join(options.delimiter);
          } else if (val.match(/^(\d+)(.+)$/)) {
            const match = val.match(/^(\d+)(.+)$/);
            if (match) {
              part1 = parseInt(match[1]);
              part2 = match[2];
            }
          } else if (val.match(/([a-z]+)([A-Z].*)/)) {
            const match = val.match(/([a-z]+)([A-Z].*)/);
            if (match) {
              part1 = match[1];
              part2 = match[2];
            }
          } else {
            part1 = val;
          }

          const newRow = { ...row, [col1Name]: part1, [col2Name]: part2 };
          delete newRow[column];
          return newRow;
        });

        newColumns = dataset.columns.filter(c => c.name !== column);
        newColumns.push({
          name: col1Name,
          type: "string",
          nullCount: 0,
          uniqueCount: new Set(newData.map(r => r[col1Name])).size,
          sampleValues: newData.slice(0, 5).map(r => r[col1Name]),
        });
        newColumns.push({
          name: col2Name,
          type: "string",
          nullCount: 0,
          uniqueCount: new Set(newData.map(r => r[col2Name])).size,
          sampleValues: newData.slice(0, 5).map(r => r[col2Name]),
        });
      }

      if (action === "fix_columns") {
        const targetCount = newColumns.length;
        newData = dataset.data.map(row => {
          const keys = Object.keys(row);
          if (keys.length < targetCount) {
            const newRow = { ...row };
            newColumns.forEach(col => {
              if (!(col.name in newRow)) {
                newRow[col.name] = null;
              }
            });
            return newRow;
          }
          return row;
        });
      }

      await storage.updateDataset(fileId, newData, newColumns);

      res.json({
        success: true,
        data: newData.slice(0, 100),
        columns: newColumns,
        description: `Fixed structural issue: ${issue.description}`,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/clean", async (req: Request, res: Response) => {
    try {
      const { fileId, operation, options } = req.body;
      
      const dataset = await storage.getDataset(fileId);
      if (!dataset) {
        return res.status(404).json({ success: false, error: "Dataset not found" });
      }

      let newData = [...dataset.data];
      let newColumns = [...dataset.columns];
      let description = "";

      switch (operation) {
        case "fill_missing":
          newData = fillMissing(
            newData, 
            options.column, 
            options.method, 
            options.customValue
          );
          description = `Filled missing values in "${options.column}" using ${options.method}`;
          break;

        case "remove_duplicates":
          const beforeCount = newData.length;
          newData = removeDuplicates(newData, options.columns);
          description = `Removed ${beforeCount - newData.length} duplicate rows`;
          break;

        case "handle_outliers":
          const outliersBefore = newData.length;
          newData = handleOutliers(
            newData,
            options.column,
            options.method,
            options.action,
            options.threshold
          );
          if (options.action === "flag") {
            newColumns = analyzeColumns(newData, Object.keys(newData[0] || {}));
          }
          description = options.action === "remove" 
            ? `Removed ${outliersBefore - newData.length} outliers from "${options.column}"`
            : `${options.action === "cap" ? "Capped" : "Flagged"} outliers in "${options.column}"`;
          break;

        case "convert_type":
          newData = convertType(newData, options.column, options.targetType);
          newColumns = newColumns.map(c => 
            c.name === options.column ? { ...c, type: options.targetType } : c
          );
          description = `Converted "${options.column}" to ${options.targetType}`;
          break;

        case "trim_text":
          newData = trimText(newData);
          description = "Trimmed whitespace from all text columns";
          break;

        default:
          return res.status(400).json({ success: false, error: "Unknown operation" });
      }

      newColumns = analyzeColumns(newData, newColumns.map(c => c.name));
      await storage.updateDataset(fileId, newData, newColumns);

      res.json({
        success: true,
        data: newData.slice(0, 100),
        columns: newColumns,
        operation,
        description,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/transform", async (req: Request, res: Response) => {
    try {
      const { fileId, operation, options } = req.body;
      
      const dataset = await storage.getDataset(fileId);
      if (!dataset) {
        return res.status(404).json({ success: false, error: "Dataset not found" });
      }

      let result: { data: DataRow[]; columns: ColumnInfo[] } = {
        data: [...dataset.data],
        columns: [...dataset.columns],
      };
      let description = "";

      switch (operation) {
        case "add_column":
          result = addColumn(
            result.data,
            result.columns,
            options.name,
            options.defaultValue,
            options.formula
          );
          description = `Added column "${options.name}"`;
          break;

        case "rename_column":
          result = renameColumn(
            result.data,
            result.columns,
            options.oldName,
            options.newName
          );
          description = `Renamed "${options.oldName}" to "${options.newName}"`;
          break;

        case "remove_column":
          result = removeColumn(result.data, result.columns, options.column);
          description = `Removed column "${options.column}"`;
          break;

        case "edit_cell":
          result.data = editCell(
            result.data,
            options.rowIndex,
            options.column,
            options.newValue
          );
          description = `Edited cell in "${options.column}" at row ${options.rowIndex + 1}`;
          break;

        default:
          return res.status(400).json({ success: false, error: "Unknown operation" });
      }

      result.columns = analyzeColumns(result.data, result.columns.map(c => c.name));
      await storage.updateDataset(fileId, result.data, result.columns);

      res.json({
        success: true,
        data: result.data.slice(0, 100),
        columns: result.columns,
        operation,
        description,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/export", async (req: Request, res: Response) => {
    try {
      const { fileId, format, includeHeaders, selectedColumns } = req.body;
      
      const dataset = await storage.getDataset(fileId);
      if (!dataset) {
        return res.status(404).json({ success: false, error: "Dataset not found" });
      }

      const columns = selectedColumns || dataset.columns.map(c => c.name);

      if (format === "csv") {
        const csv = generateExportCSV(dataset.data, columns, includeHeaders !== false);
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", `attachment; filename="${dataset.fileName.replace(/\.[^/.]+$/, "")}_cleaned.csv"`);
        return res.send(csv);
      }

      if (format === "json") {
        const json = generateExportJSON(dataset.data, columns);
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Content-Disposition", `attachment; filename="${dataset.fileName.replace(/\.[^/.]+$/, "")}_cleaned.json"`);
        return res.send(json);
      }

      if (format === "excel") {
        const csv = generateExportCSV(dataset.data, columns, includeHeaders !== false);
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        res.setHeader("Content-Disposition", `attachment; filename="${dataset.fileName.replace(/\.[^/.]+$/, "")}_cleaned.xlsx"`);
        return res.send(csv);
      }

      res.status(400).json({ success: false, error: "Unsupported format" });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/report", async (req: Request, res: Response) => {
    try {
      const { fileId } = req.body;
      
      const dataset = await storage.getDataset(fileId);
      if (!dataset) {
        return res.status(404).json({ success: false, error: "Dataset not found" });
      }

      const history = req.body.history || [];
      const charts = req.body.charts || [];
      
      const html = generateReport(
        dataset.data,
        dataset.columns,
        dataset.analysis,
        history,
        charts
      );

      res.setHeader("Content-Type", "text/html");
      res.setHeader("Content-Disposition", `attachment; filename="${dataset.fileName.replace(/\.[^/.]+$/, "")}_report.html"`);
      res.send(html);
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  return httpServer;
}
