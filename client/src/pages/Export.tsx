import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useAppState } from "@/lib/AppContext";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  FileJson,
  FileText,
  FileCode,
  ClipboardList,
  History,
  CheckCircle2,
  BarChart3
} from "lucide-react";
import type { ExportFormat } from "@shared/schema";

export default function ExportPage() {
  const [, setLocation] = useLocation();
  const { state } = useAppState();
  const { toast } = useToast();
  const { data, columns, charts, history, fileName } = state;

  const [selectedColumns, setSelectedColumns] = useState<string[]>(columns.map((c) => c.name));
  const [includeHeaders, setIncludeHeaders] = useState(true);

  const exportMutation = useMutation({
    mutationFn: async (format: ExportFormat) => {
      const response = await apiRequest("POST", "/api/export", {
        fileId: state.currentFileId,
        format,
        includeHeaders,
        selectedColumns,
      });
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      
      const extensions: Record<ExportFormat, string> = {
        csv: "csv",
        excel: "xlsx",
        json: "json",
        parquet: "parquet",
      };
      
      const baseName = fileName?.replace(/\.[^/.]+$/, "") || "cleaned_data";
      a.download = `${baseName}_cleaned.${extensions[format]}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      return format;
    },
    onSuccess: (format) => {
      toast({
        title: "Export successful",
        description: `Your data has been exported as ${format.toUpperCase()}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Export failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const reportMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/report", {
        fileId: state.currentFileId,
        includeCharts: true,
        includeHistory: true,
      });
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const baseName = fileName?.replace(/\.[^/.]+$/, "") || "data";
      a.download = `${baseName}_report.html`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      return true;
    },
    onSuccess: () => {
      toast({
        title: "Report generated",
        description: "Your HTML report has been downloaded",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Report generation failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleToggleColumn = (columnName: string) => {
    setSelectedColumns((prev) =>
      prev.includes(columnName)
        ? prev.filter((c) => c !== columnName)
        : [...prev, columnName]
    );
  };

  const handleSelectAll = () => {
    if (selectedColumns.length === columns.length) {
      setSelectedColumns([]);
    } else {
      setSelectedColumns(columns.map((c) => c.name));
    }
  };

  const exportFormats = [
    {
      format: "csv" as ExportFormat,
      icon: FileText,
      title: "CSV",
      description: "Comma-separated values, compatible with Excel and most tools",
    },
    {
      format: "excel" as ExportFormat,
      icon: FileSpreadsheet,
      title: "Excel",
      description: "Native Excel format with formatting preserved",
    },
    {
      format: "json" as ExportFormat,
      icon: FileJson,
      title: "JSON",
      description: "Structured data format for web applications",
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight mb-2" data-testid="text-page-title">
            Export & Report
          </h1>
          <p className="text-muted-foreground">
            Download your cleaned data or generate a detailed report
          </p>
        </div>
        <Button variant="outline" onClick={() => setLocation("/visualize")} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back to Visualize
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Download className="w-5 h-5" />
              Export Data
            </CardTitle>
            <CardDescription>
              {data.length.toLocaleString()} rows, {selectedColumns.length} of {columns.length} columns selected
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center gap-4">
              <Checkbox
                id="headers"
                checked={includeHeaders}
                onCheckedChange={(checked) => setIncludeHeaders(checked as boolean)}
                data-testid="checkbox-include-headers"
              />
              <Label htmlFor="headers">Include column headers</Label>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Columns to export</Label>
                <Button variant="ghost" size="sm" onClick={handleSelectAll}>
                  {selectedColumns.length === columns.length ? "Deselect all" : "Select all"}
                </Button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {columns.map((col) => (
                  <div
                    key={col.name}
                    className="flex items-center gap-2 p-2 rounded-md border hover-elevate cursor-pointer"
                    onClick={() => handleToggleColumn(col.name)}
                    data-testid={`column-toggle-${col.name}`}
                  >
                    <Checkbox
                      checked={selectedColumns.includes(col.name)}
                      onCheckedChange={() => handleToggleColumn(col.name)}
                    />
                    <span className="text-sm truncate">{col.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            <div className="grid gap-4 sm:grid-cols-3">
              {exportFormats.map(({ format, icon: Icon, title, description }) => (
                <Card
                  key={format}
                  className="hover-elevate cursor-pointer"
                  onClick={() => exportMutation.mutate(format)}
                  data-testid={`button-export-${format}`}
                >
                  <CardContent className="p-4 text-center">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary mb-3">
                      <Icon className="w-6 h-6" />
                    </div>
                    <p className="font-medium">{title}</p>
                    <p className="text-xs text-muted-foreground mt-1">{description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {exportMutation.isPending && (
              <div className="text-center py-4 text-muted-foreground">
                Preparing download...
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ClipboardList className="w-4 h-4" />
                Generate Report
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Create an HTML report with data statistics, cleaning history, and visualizations.
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-chart-2" />
                  <span>Data quality summary</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-chart-2" />
                  <span>Column statistics</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-chart-2" />
                  <span>Operation history</span>
                </div>
                {charts.length > 0 && (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-chart-2" />
                    <span>{charts.length} chart{charts.length !== 1 ? "s" : ""}</span>
                  </div>
                )}
              </div>
              <Button
                className="w-full"
                onClick={() => reportMutation.mutate()}
                disabled={reportMutation.isPending}
                data-testid="button-generate-report"
              >
                {reportMutation.isPending ? "Generating..." : "Generate Report"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <History className="w-4 h-4" />
                Session Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Original rows</span>
                  <span className="font-medium">{state.originalData.length.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Current rows</span>
                  <span className="font-medium">{data.length.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Columns</span>
                  <span className="font-medium">{columns.length}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Operations applied</span>
                  <span className="font-medium">{history.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Charts created</span>
                  <span className="font-medium">{charts.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <History className="w-5 h-5" />
              Operation History
            </CardTitle>
            <CardDescription>All changes made during this session</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-48">
              <div className="space-y-2">
                {history.map((entry, index) => (
                  <div
                    key={entry.id}
                    className="flex items-center gap-4 p-3 rounded-md bg-muted/50"
                  >
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-medium">
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{entry.action}</p>
                      <p className="text-xs text-muted-foreground">{entry.description}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      <div className="mt-8 text-center">
        <p className="text-muted-foreground mb-4">Ready to start over with a new dataset?</p>
        <Button
          variant="outline"
          onClick={() => {
            setLocation("/");
          }}
          data-testid="button-start-over"
        >
          Upload New File
        </Button>
      </div>
    </div>
  );
}
