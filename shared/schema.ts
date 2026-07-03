import { z } from "zod";

// File upload and dataset types
export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
}

export interface ColumnInfo {
  name: string;
  type: "string" | "number" | "date" | "boolean" | "mixed";
  nullCount: number;
  uniqueCount: number;
  sampleValues: (string | number | boolean | null)[];
}

export interface DatasetAnalysis {
  fileId: string;
  fileName: string;
  rowCount: number;
  columnCount: number;
  columns: ColumnInfo[];
  delimiter: string;
  encoding: string;
  hasHeaders: boolean;
  qualityScore: number;
  issues: DataIssue[];
}

export interface DataIssue {
  id: string;
  type: "missing_values" | "duplicates" | "outliers" | "merged_columns" | "inconsistent_columns" | "type_mismatch";
  severity: "low" | "medium" | "high";
  column?: string;
  count: number;
  description: string;
  suggestion: string;
}

export interface MergedColumnPattern {
  column: string;
  pattern: "camelCase" | "number_text" | "delimiter_based";
  delimiter?: string;
  sampleSplits: [string, string][];
  affectedRows: number;
}

// Cleaning operations
export interface CleaningOperation {
  id: string;
  type: "fill_missing" | "drop_missing" | "remove_duplicates" | "handle_outliers" | "convert_type" | "trim_text" | "standardize_case";
  column?: string;
  params: Record<string, unknown>;
  appliedAt: string;
}

export const fillMissingSchema = z.object({
  column: z.string(),
  method: z.enum(["mean", "median", "mode", "custom", "forward_fill"]),
  customValue: z.string().optional(),
});

export const removeDuplicatesSchema = z.object({
  columns: z.array(z.string()).optional(),
  keepFirst: z.boolean().default(true),
});

export const handleOutliersSchema = z.object({
  column: z.string(),
  method: z.enum(["iqr", "zscore"]),
  action: z.enum(["remove", "cap", "flag"]),
  threshold: z.number().optional(),
});

export const convertTypeSchema = z.object({
  column: z.string(),
  targetType: z.enum(["string", "number", "date", "boolean"]),
  dateFormat: z.string().optional(),
});

// Manual transformations
export interface ManualTransform {
  id: string;
  type: "add_column" | "remove_column" | "rename_column" | "edit_cell" | "filter" | "sort" | "calculate";
  params: Record<string, unknown>;
  appliedAt: string;
}

export const addColumnSchema = z.object({
  name: z.string().min(1),
  formula: z.string().optional(),
  defaultValue: z.string().optional(),
});

export const renameColumnSchema = z.object({
  oldName: z.string(),
  newName: z.string().min(1),
});

export const editCellSchema = z.object({
  rowIndex: z.number(),
  column: z.string(),
  newValue: z.union([z.string(), z.number(), z.boolean(), z.null()]),
});

export const filterSchema = z.object({
  column: z.string(),
  operator: z.enum(["equals", "not_equals", "contains", "greater_than", "less_than", "is_null", "is_not_null"]),
  value: z.union([z.string(), z.number()]).optional(),
});

export const sortSchema = z.object({
  column: z.string(),
  direction: z.enum(["asc", "desc"]),
});

export const calculateColumnSchema = z.object({
  name: z.string().min(1),
  expression: z.string().min(1),
});

// Visualization types
export type ChartType = "bar" | "line" | "scatter" | "pie" | "histogram" | "box" | "heatmap" | "funnel" | "waterfall";

export interface ChartConfig {
  id: string;
  type: ChartType;
  title: string;
  xColumn?: string;
  yColumn?: string;
  colorColumn?: string;
  aggregation?: "sum" | "avg" | "count" | "min" | "max";
  colors?: string[];
  showLegend: boolean;
  showGrid: boolean;
  width: number;
  height: number;
  x: number;
  y: number;
}

export interface ChartSuggestion {
  type: ChartType;
  title: string;
  description: string;
  xColumn?: string;
  yColumn?: string;
  colorColumn?: string;
  reason: string;
}

export interface DashboardLayout {
  id: string;
  name: string;
  charts: ChartConfig[];
}

// Export types
export type ExportFormat = "csv" | "excel" | "json" | "parquet";

export interface ExportOptions {
  format: ExportFormat;
  includeHeaders: boolean;
  selectedColumns?: string[];
}

// History tracking
export interface HistoryEntry {
  id: string;
  action: string;
  description: string;
  timestamp: string;
  canUndo: boolean;
  snapshot?: DataRow[];
}

// Data representation
export type DataRow = Record<string, string | number | boolean | null>;

// App state types
export interface AppState {
  currentFileId: string | null;
  data: DataRow[];
  originalData: DataRow[];
  columns: ColumnInfo[];
  analysis: DatasetAnalysis | null;
  cleaningHistory: CleaningOperation[];
  transformHistory: ManualTransform[];
  charts: ChartConfig[];
  history: HistoryEntry[];
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export type InsertUser = { username: string; password: string };
export type User = { id: string; username: string; password: string };
