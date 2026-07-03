import { useLocation } from "wouter";
import { useAppState } from "@/lib/AppContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowRight,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Columns,
  FileText,
  Hash,
  Type,
  Calendar
} from "lucide-react";

export default function AnalysisPage() {
  const [, setLocation] = useLocation();
  const { state } = useAppState();
  const { analysis, data, columns } = state;

  if (!analysis) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12 text-center">
        <p className="text-muted-foreground">No data loaded. Please upload a file first.</p>
        <Button className="mt-4" onClick={() => setLocation("/")}>
          Go to Upload
        </Button>
      </div>
    );
  }

  const getQualityColor = (score: number) => {
    if (score >= 80) return "text-chart-2";
    if (score >= 60) return "text-chart-5";
    return "text-destructive";
  };

  const getQualityLabel = (score: number) => {
    if (score >= 80) return "Good";
    if (score >= 60) return "Fair";
    return "Needs Work";
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high": return "bg-destructive/10 text-destructive border-destructive/20";
      case "medium": return "bg-chart-5/10 text-chart-5 border-chart-5/20";
      default: return "bg-muted text-muted-foreground border-muted";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "number": return <Hash className="w-3.5 h-3.5" />;
      case "date": return <Calendar className="w-3.5 h-3.5" />;
      default: return <Type className="w-3.5 h-3.5" />;
    }
  };

  const hasIssues = analysis.issues.length > 0;
  const highPriorityIssues = analysis.issues.filter(i => i.severity === "high").length;
  const mediumPriorityIssues = analysis.issues.filter(i => i.severity === "medium").length;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight mb-2" data-testid="text-page-title">
            Dataset Analysis
          </h1>
          <p className="text-muted-foreground">
            Review detected structure and quality issues
          </p>
        </div>
        <Button 
          onClick={() => setLocation(hasIssues ? "/fix" : "/clean")} 
          className="gap-2"
          data-testid="button-next-step"
        >
          {hasIssues ? "Fix Issues" : "Continue to Cleaning"}
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>File Information</CardDescription>
            <CardTitle className="text-lg flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-primary" />
              {analysis.fileName}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Rows</p>
                <p className="font-medium text-lg" data-testid="text-row-count">{analysis.rowCount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Columns</p>
                <p className="font-medium text-lg" data-testid="text-column-count">{analysis.columnCount}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Delimiter</p>
                <p className="font-medium font-mono">{analysis.delimiter === "," ? "Comma" : analysis.delimiter === "\t" ? "Tab" : analysis.delimiter}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Encoding</p>
                <p className="font-medium">{analysis.encoding}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Data Quality Score</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <div className="relative w-24 h-24">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-muted"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeDasharray={`${analysis.qualityScore * 2.51} 251`}
                    strokeLinecap="round"
                    className={getQualityColor(analysis.qualityScore)}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className={`text-2xl font-bold ${getQualityColor(analysis.qualityScore)}`} data-testid="text-quality-score">
                    {analysis.qualityScore}
                  </span>
                </div>
              </div>
              <div>
                <p className={`font-semibold text-lg ${getQualityColor(analysis.qualityScore)}`}>
                  {getQualityLabel(analysis.qualityScore)}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Based on completeness, validity, and consistency
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Issues Found</CardDescription>
          </CardHeader>
          <CardContent>
            {!hasIssues ? (
              <div className="flex items-center gap-3 text-chart-2">
                <CheckCircle2 className="w-8 h-8" />
                <div>
                  <p className="font-semibold">No Issues Detected</p>
                  <p className="text-sm text-muted-foreground">Your data looks clean</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  <AlertTriangle className="w-8 h-8 text-chart-5" />
                  <div>
                    <p className="font-semibold text-lg" data-testid="text-issue-count">{analysis.issues.length} Issues</p>
                    <p className="text-sm text-muted-foreground">Detected in your dataset</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {highPriorityIssues > 0 && (
                    <Badge variant="outline" className={getSeverityColor("high")}>
                      {highPriorityIssues} High
                    </Badge>
                  )}
                  {mediumPriorityIssues > 0 && (
                    <Badge variant="outline" className={getSeverityColor("medium")}>
                      {mediumPriorityIssues} Medium
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {hasIssues && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-lg">Detected Issues</CardTitle>
            <CardDescription>Click an issue to see details and fix options</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analysis.issues.map((issue) => (
                <div
                  key={issue.id}
                  className="flex items-start gap-4 p-4 rounded-lg border bg-card hover-elevate cursor-pointer"
                  data-testid={`issue-${issue.id}`}
                >
                  <div className={`p-2 rounded-md ${getSeverityColor(issue.severity)}`}>
                    {issue.type === "missing_values" && <XCircle className="w-4 h-4" />}
                    {issue.type === "duplicates" && <FileText className="w-4 h-4" />}
                    {issue.type === "outliers" && <AlertTriangle className="w-4 h-4" />}
                    {issue.type === "merged_columns" && <Columns className="w-4 h-4" />}
                    {issue.type === "inconsistent_columns" && <Columns className="w-4 h-4" />}
                    {issue.type === "type_mismatch" && <Hash className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium">{issue.description}</p>
                      <Badge variant="outline" className={getSeverityColor(issue.severity)} size="sm">
                        {issue.severity}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{issue.suggestion}</p>
                    {issue.column && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Column: <span className="font-mono">{issue.column}</span>
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{issue.count.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">affected</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-lg">Column Details</CardTitle>
          <CardDescription>Detected data types and statistics for each column</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {columns.map((col) => (
              <div
                key={col.name}
                className="p-4 rounded-lg border bg-card"
                data-testid={`column-${col.name}`}
              >
                <div className="flex items-center gap-2 mb-3">
                  {getTypeIcon(col.type)}
                  <p className="font-medium truncate">{col.name}</p>
                  <Badge variant="secondary" size="sm" className="ml-auto">
                    {col.type}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-muted-foreground">Null values</p>
                    <p className="font-medium">{col.nullCount}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Unique</p>
                    <p className="font-medium">{col.uniqueCount}</p>
                  </div>
                </div>
                {col.nullCount > 0 && (
                  <Progress 
                    value={(1 - col.nullCount / analysis.rowCount) * 100} 
                    className="h-1.5 mt-3" 
                  />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Data Preview</CardTitle>
          <CardDescription>First 20 rows of your dataset</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="w-full">
            <div className="min-w-max">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12 text-center">#</TableHead>
                    {columns.map((col) => (
                      <TableHead key={col.name} className="min-w-32">
                        <div className="flex items-center gap-1.5">
                          {getTypeIcon(col.type)}
                          <span>{col.name}</span>
                        </div>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.slice(0, 20).map((row, index) => (
                    <TableRow key={index}>
                      <TableCell className="text-center text-muted-foreground font-mono text-xs">
                        {index + 1}
                      </TableCell>
                      {columns.map((col) => {
                        const value = row[col.name];
                        const isEmpty = value === null || value === undefined || value === "";
                        return (
                          <TableCell
                            key={col.name}
                            className={`font-mono text-sm ${isEmpty ? "text-muted-foreground italic" : ""}`}
                          >
                            {isEmpty ? "(empty)" : String(value)}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
