import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useAppState } from "@/lib/AppContext";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
  ArrowLeft,
  Sparkles,
  XCircle,
  Copy,
  TrendingUp,
  Type,
  Hash,
  History,
  Undo2,
  CheckCircle2
} from "lucide-react";

export default function CleaningPage() {
  const [, setLocation] = useLocation();
  const { state, dispatch } = useAppState();
  const { toast } = useToast();
  const { data, columns, analysis, cleaningHistory } = state;

  const [selectedColumn, setSelectedColumn] = useState<string>("");
  const [fillMethod, setFillMethod] = useState<string>("mean");
  const [customValue, setCustomValue] = useState("");
  const [outlierMethod, setOutlierMethod] = useState<string>("iqr");
  const [outlierAction, setOutlierAction] = useState<string>("cap");
  const [outlierThreshold, setOutlierThreshold] = useState([1.5]);
  const [targetType, setTargetType] = useState<string>("number");
  const [showBefore, setShowBefore] = useState(false);

  const numericColumns = columns.filter((c) => c.type === "number");
  const columnsWithNulls = columns.filter((c) => c.nullCount > 0);

  const cleanMutation = useMutation({
    mutationFn: async (params: { operation: string; options: Record<string, unknown> }) => {
      const response = await apiRequest("POST", "/api/clean", {
        fileId: state.currentFileId,
        ...params,
      });
      return response.json();
    },
    onSuccess: (result) => {
      if (result.data) {
        dispatch({ type: "UPDATE_DATA", payload: result.data });
        if (result.columns) {
          dispatch({ type: "UPDATE_COLUMNS", payload: result.columns });
        }
        dispatch({
          type: "ADD_HISTORY",
          payload: {
            id: Date.now().toString(),
            action: result.operation,
            description: result.description,
            timestamp: new Date().toISOString(),
            canUndo: true,
            snapshot: data,
          },
        });
      }
      toast({
        title: "Cleaning applied",
        description: result.description || "Data has been cleaned successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Cleaning failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFillMissing = () => {
    if (!selectedColumn) {
      toast({ title: "Please select a column", variant: "destructive" });
      return;
    }
    cleanMutation.mutate({
      operation: "fill_missing",
      options: {
        column: selectedColumn,
        method: fillMethod,
        customValue: fillMethod === "custom" ? customValue : undefined,
      },
    });
  };

  const handleRemoveDuplicates = () => {
    cleanMutation.mutate({
      operation: "remove_duplicates",
      options: { keepFirst: true },
    });
  };

  const handleOutliers = () => {
    if (!selectedColumn) {
      toast({ title: "Please select a column", variant: "destructive" });
      return;
    }
    cleanMutation.mutate({
      operation: "handle_outliers",
      options: {
        column: selectedColumn,
        method: outlierMethod,
        action: outlierAction,
        threshold: outlierThreshold[0],
      },
    });
  };

  const handleConvertType = () => {
    if (!selectedColumn) {
      toast({ title: "Please select a column", variant: "destructive" });
      return;
    }
    cleanMutation.mutate({
      operation: "convert_type",
      options: {
        column: selectedColumn,
        targetType,
      },
    });
  };

  const handleTrimText = () => {
    cleanMutation.mutate({
      operation: "trim_text",
      options: {},
    });
  };

  const handleUndo = (historyId: string) => {
    dispatch({ type: "UNDO", payload: historyId });
    toast({ title: "Change undone" });
  };

  const displayData = showBefore ? state.originalData : data;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight mb-2" data-testid="text-page-title">
            Data Cleaning
          </h1>
          <p className="text-muted-foreground">
            Apply automated cleaning operations to fix data issues
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setLocation("/fix")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Button onClick={() => setLocation("/manual")} className="gap-2" data-testid="button-next-step">
            Manual Edit
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                Cleaning Tools
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="missing" className="border-b-0 px-4">
                  <AccordionTrigger className="hover:no-underline py-3">
                    <div className="flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-destructive" />
                      <span>Missing Values</span>
                      {columnsWithNulls.length > 0 && (
                        <Badge variant="secondary" size="sm">
                          {columnsWithNulls.length}
                        </Badge>
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 space-y-4">
                    <div className="space-y-2">
                      <Label>Column</Label>
                      <Select value={selectedColumn} onValueChange={setSelectedColumn}>
                        <SelectTrigger data-testid="select-column-missing">
                          <SelectValue placeholder="Select column" />
                        </SelectTrigger>
                        <SelectContent>
                          {columnsWithNulls.map((col) => (
                            <SelectItem key={col.name} value={col.name}>
                              {col.name} ({col.nullCount} nulls)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Fill method</Label>
                      <Select value={fillMethod} onValueChange={setFillMethod}>
                        <SelectTrigger data-testid="select-fill-method">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mean">Mean (average)</SelectItem>
                          <SelectItem value="median">Median</SelectItem>
                          <SelectItem value="mode">Mode (most frequent)</SelectItem>
                          <SelectItem value="forward_fill">Forward fill</SelectItem>
                          <SelectItem value="custom">Custom value</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {fillMethod === "custom" && (
                      <div className="space-y-2">
                        <Label>Custom value</Label>
                        <Input
                          value={customValue}
                          onChange={(e) => setCustomValue(e.target.value)}
                          placeholder="Enter value"
                          data-testid="input-custom-value"
                        />
                      </div>
                    )}
                    <Button
                      onClick={handleFillMissing}
                      disabled={cleanMutation.isPending}
                      className="w-full"
                      data-testid="button-fill-missing"
                    >
                      Fill Missing Values
                    </Button>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="duplicates" className="border-b-0 px-4">
                  <AccordionTrigger className="hover:no-underline py-3">
                    <div className="flex items-center gap-2">
                      <Copy className="w-4 h-4 text-chart-5" />
                      <span>Duplicates</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Remove duplicate rows based on all columns. Keeps the first occurrence.
                    </p>
                    <Button
                      onClick={handleRemoveDuplicates}
                      disabled={cleanMutation.isPending}
                      className="w-full"
                      data-testid="button-remove-duplicates"
                    >
                      Remove Duplicates
                    </Button>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="outliers" className="border-b-0 px-4">
                  <AccordionTrigger className="hover:no-underline py-3">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-chart-4" />
                      <span>Outliers</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 space-y-4">
                    <div className="space-y-2">
                      <Label>Numeric column</Label>
                      <Select value={selectedColumn} onValueChange={setSelectedColumn}>
                        <SelectTrigger data-testid="select-column-outliers">
                          <SelectValue placeholder="Select column" />
                        </SelectTrigger>
                        <SelectContent>
                          {numericColumns.map((col) => (
                            <SelectItem key={col.name} value={col.name}>
                              {col.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Detection method</Label>
                      <Select value={outlierMethod} onValueChange={setOutlierMethod}>
                        <SelectTrigger data-testid="select-outlier-method">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="iqr">IQR (Interquartile Range)</SelectItem>
                          <SelectItem value="zscore">Z-Score</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Threshold: {outlierThreshold[0]}</Label>
                      <Slider
                        value={outlierThreshold}
                        onValueChange={setOutlierThreshold}
                        min={1}
                        max={3}
                        step={0.1}
                        data-testid="slider-outlier-threshold"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Action</Label>
                      <Select value={outlierAction} onValueChange={setOutlierAction}>
                        <SelectTrigger data-testid="select-outlier-action">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="remove">Remove rows</SelectItem>
                          <SelectItem value="cap">Cap to bounds</SelectItem>
                          <SelectItem value="flag">Flag (add column)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      onClick={handleOutliers}
                      disabled={cleanMutation.isPending}
                      className="w-full"
                      data-testid="button-handle-outliers"
                    >
                      Handle Outliers
                    </Button>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="types" className="border-b-0 px-4">
                  <AccordionTrigger className="hover:no-underline py-3">
                    <div className="flex items-center gap-2">
                      <Hash className="w-4 h-4 text-primary" />
                      <span>Data Types</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 space-y-4">
                    <div className="space-y-2">
                      <Label>Column</Label>
                      <Select value={selectedColumn} onValueChange={setSelectedColumn}>
                        <SelectTrigger data-testid="select-column-type">
                          <SelectValue placeholder="Select column" />
                        </SelectTrigger>
                        <SelectContent>
                          {columns.map((col) => (
                            <SelectItem key={col.name} value={col.name}>
                              {col.name} ({col.type})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Convert to</Label>
                      <Select value={targetType} onValueChange={setTargetType}>
                        <SelectTrigger data-testid="select-target-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="number">Number</SelectItem>
                          <SelectItem value="string">Text</SelectItem>
                          <SelectItem value="date">Date</SelectItem>
                          <SelectItem value="boolean">Boolean</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      onClick={handleConvertType}
                      disabled={cleanMutation.isPending}
                      className="w-full"
                      data-testid="button-convert-type"
                    >
                      Convert Type
                    </Button>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="text" className="border-b-0 px-4">
                  <AccordionTrigger className="hover:no-underline py-3">
                    <div className="flex items-center gap-2">
                      <Type className="w-4 h-4 text-chart-2" />
                      <span>Text Cleaning</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Trim whitespace from all text columns.
                    </p>
                    <Button
                      onClick={handleTrimText}
                      disabled={cleanMutation.isPending}
                      className="w-full"
                      data-testid="button-trim-text"
                    >
                      Trim All Text
                    </Button>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>

          {state.history.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <History className="w-5 h-5" />
                  History
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-48">
                  <div className="p-4 space-y-2">
                    {state.history.slice().reverse().map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between p-2 rounded-md bg-muted/50"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{entry.action}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(entry.timestamp).toLocaleTimeString()}
                          </p>
                        </div>
                        {entry.canUndo && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleUndo(entry.id)}
                            data-testid={`button-undo-${entry.id}`}
                          >
                            <Undo2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader className="flex-row items-center justify-between gap-4 space-y-0 pb-4">
              <div>
                <CardTitle className="text-lg">Data Preview</CardTitle>
                <CardDescription>
                  {data.length.toLocaleString()} rows, {columns.length} columns
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="show-before" className="text-sm">Show original</Label>
                <Switch
                  id="show-before"
                  checked={showBefore}
                  onCheckedChange={setShowBefore}
                  data-testid="switch-show-original"
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="w-full h-[500px]">
                <div className="min-w-max">
                  <Table>
                    <TableHeader className="sticky top-0 bg-card z-10">
                      <TableRow>
                        <TableHead className="w-12 text-center">#</TableHead>
                        {columns.map((col) => (
                          <TableHead key={col.name} className="min-w-32">
                            <div className="flex items-center gap-1.5">
                              <span>{col.name}</span>
                              <Badge variant="secondary" size="sm">
                                {col.type}
                              </Badge>
                            </div>
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {displayData.slice(0, 50).map((row, index) => (
                        <TableRow key={index}>
                          <TableCell className="text-center text-muted-foreground font-mono text-xs">
                            {index + 1}
                          </TableCell>
                          {columns.map((col) => {
                            const value = row[col.name];
                            const isEmpty = value === null || value === undefined || value === "";
                            const originalValue = state.originalData[index]?.[col.name];
                            const hasChanged = !showBefore && originalValue !== value;

                            return (
                              <TableCell
                                key={col.name}
                                className={`font-mono text-sm ${
                                  isEmpty
                                    ? "text-muted-foreground italic"
                                    : hasChanged
                                    ? "bg-chart-2/10 text-chart-2"
                                    : ""
                                }`}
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
      </div>
    </div>
  );
}
