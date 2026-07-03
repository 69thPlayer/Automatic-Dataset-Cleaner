import { useState, useCallback, useEffect } from "react";
import { useLocation } from "wouter";
import { useAppState } from "@/lib/AppContext";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  ArrowRight,
  ArrowLeft,
  LineChart,
  BarChart3,
  PieChart,
  ScatterChart,
  Activity,
  Plus,
  Settings2,
  Download,
  Maximize2,
  Trash2,
  GripVertical,
  Palette
} from "lucide-react";
import type { ChartConfig, ChartType, ChartSuggestion } from "@shared/schema";

const CHART_ICONS: Record<ChartType, typeof BarChart3> = {
  bar: BarChart3,
  line: LineChart,
  scatter: ScatterChart,
  pie: PieChart,
  histogram: Activity,
  box: Activity,
  heatmap: Activity,
  funnel: Activity,
  waterfall: Activity,
};

const CHART_COLORS = [
  "hsl(239, 84%, 67%)",
  "hsl(142, 76%, 36%)",
  "hsl(346, 77%, 50%)",
  "hsl(262, 83%, 58%)",
  "hsl(38, 92%, 50%)",
];

function generateChartId(): string {
  return `chart-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function SimpleChart({ chart, data, columns }: { chart: ChartConfig; data: any[]; columns: any[] }) {
  const xCol = chart.xColumn;
  const yCol = chart.yColumn;
  
  if (!xCol || !yCol || chart.type === "pie") {
    if (chart.type === "pie" && xCol) {
      const counts: Record<string, number> = {};
      data.forEach((row) => {
        const val = String(row[xCol] || "Unknown");
        counts[val] = (counts[val] || 0) + 1;
      });
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      const entries = Object.entries(counts).slice(0, 6);
      let startAngle = 0;
      
      return (
        <div className="flex items-center justify-center h-full gap-6">
          <svg viewBox="0 0 100 100" className="w-48 h-48">
            {entries.map(([label, count], i) => {
              const angle = (count / total) * 360;
              const endAngle = startAngle + angle;
              const largeArc = angle > 180 ? 1 : 0;
              const startRad = (startAngle - 90) * (Math.PI / 180);
              const endRad = (endAngle - 90) * (Math.PI / 180);
              const x1 = 50 + 40 * Math.cos(startRad);
              const y1 = 50 + 40 * Math.sin(startRad);
              const x2 = 50 + 40 * Math.cos(endRad);
              const y2 = 50 + 40 * Math.sin(endRad);
              const path = `M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArc} 1 ${x2} ${y2} Z`;
              startAngle = endAngle;
              return <path key={label} d={path} fill={CHART_COLORS[i % CHART_COLORS.length]} />;
            })}
          </svg>
          <div className="space-y-2">
            {entries.map(([label, count], i) => (
              <div key={label} className="flex items-center gap-2 text-sm">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                />
                <span className="truncate max-w-24">{label}</span>
                <span className="text-muted-foreground">({count})</span>
              </div>
            ))}
          </div>
        </div>
      );
    }
    
    if (chart.type === "histogram" && xCol) {
      const values = data.map((row) => Number(row[xCol])).filter((v) => !isNaN(v));
      if (values.length === 0) return <div className="flex items-center justify-center h-full text-muted-foreground">No numeric data</div>;
      
      const min = Math.min(...values);
      const max = Math.max(...values);
      const bucketCount = 10;
      const bucketSize = (max - min) / bucketCount || 1;
      const buckets = Array(bucketCount).fill(0);
      values.forEach((v) => {
        const bucket = Math.min(Math.floor((v - min) / bucketSize), bucketCount - 1);
        buckets[bucket]++;
      });
      const maxCount = Math.max(...buckets);
      
      return (
        <div className="flex items-end justify-center gap-1 h-full px-8 pb-8">
          {buckets.map((count, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full rounded-t"
                style={{
                  height: `${(count / maxCount) * 200}px`,
                  backgroundColor: CHART_COLORS[0],
                }}
              />
              <span className="text-xs text-muted-foreground">{count}</span>
            </div>
          ))}
        </div>
      );
    }
    
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        Select columns to visualize
      </div>
    );
  }

  const chartData = data.slice(0, 50).map((row) => ({
    x: row[xCol],
    y: Number(row[yCol]) || 0,
  }));

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No data to display
      </div>
    );
  }

  const maxY = Math.max(...chartData.map((d) => d.y));
  const minY = Math.min(...chartData.map((d) => d.y));
  const yRange = maxY - minY || 1;

  if (chart.type === "bar") {
    return (
      <div className="flex items-end justify-center gap-1 h-full px-4 pb-8 pt-4">
        {chartData.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1 max-w-16">
            <div
              className="w-full rounded-t transition-all hover:opacity-80"
              style={{
                height: `${((d.y - minY) / yRange) * 180 + 20}px`,
                backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
              }}
              title={`${d.x}: ${d.y}`}
            />
            <span className="text-xs text-muted-foreground truncate max-w-full">
              {String(d.x).slice(0, 8)}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (chart.type === "line") {
    const width = 300;
    const height = 200;
    const padding = 20;
    const points = chartData.map((d, i) => ({
      x: padding + (i / (chartData.length - 1 || 1)) * (width - 2 * padding),
      y: height - padding - ((d.y - minY) / yRange) * (height - 2 * padding),
    }));
    const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

    return (
      <div className="flex items-center justify-center h-full">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48">
          <path d={pathD} fill="none" stroke={CHART_COLORS[0]} strokeWidth="2" />
          {points.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="4" fill={CHART_COLORS[0]} />
          ))}
        </svg>
      </div>
    );
  }

  if (chart.type === "scatter") {
    const width = 300;
    const height = 200;
    const padding = 20;
    const xValues = chartData.map((d) => Number(d.x) || 0);
    const maxX = Math.max(...xValues);
    const minX = Math.min(...xValues);
    const xRange = maxX - minX || 1;

    return (
      <div className="flex items-center justify-center h-full">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48">
          {chartData.map((d, i) => {
            const xVal = Number(d.x) || 0;
            const cx = padding + ((xVal - minX) / xRange) * (width - 2 * padding);
            const cy = height - padding - ((d.y - minY) / yRange) * (height - 2 * padding);
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="5"
                fill={CHART_COLORS[i % CHART_COLORS.length]}
                opacity="0.7"
              />
            );
          })}
        </svg>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center h-full text-muted-foreground">
      Chart type "{chart.type}" preview
    </div>
  );
}

export default function VisualizationPage() {
  const [, setLocation] = useLocation();
  const { state, dispatch } = useAppState();
  const { toast } = useToast();
  const { data, columns, charts } = state;

  const [selectedChart, setSelectedChart] = useState<string | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [chartTitle, setChartTitle] = useState("");
  const [xColumn, setXColumn] = useState("");
  const [yColumn, setYColumn] = useState("");
  const [showLegend, setShowLegend] = useState(true);
  const [showGrid, setShowGrid] = useState(true);

  const numericColumns = columns.filter((c) => c.type === "number");
  const categoricalColumns = columns.filter((c) => c.type === "string");

  const suggestions: ChartSuggestion[] = [];
  
  if (numericColumns.length > 0) {
    suggestions.push({
      type: "histogram",
      title: `${numericColumns[0].name} Distribution`,
      description: "Show value distribution",
      xColumn: numericColumns[0].name,
      reason: "Single numeric column",
    });
  }
  
  if (categoricalColumns.length > 0 && numericColumns.length > 0) {
    suggestions.push({
      type: "bar",
      title: `${numericColumns[0].name} by ${categoricalColumns[0].name}`,
      description: "Compare values across categories",
      xColumn: categoricalColumns[0].name,
      yColumn: numericColumns[0].name,
      reason: "Categorical + Numeric",
    });
  }
  
  if (categoricalColumns.length > 0) {
    suggestions.push({
      type: "pie",
      title: `${categoricalColumns[0].name} Breakdown`,
      description: "Show category proportions",
      xColumn: categoricalColumns[0].name,
      reason: "Categorical distribution",
    });
  }
  
  if (numericColumns.length >= 2) {
    suggestions.push({
      type: "scatter",
      title: `${numericColumns[0].name} vs ${numericColumns[1].name}`,
      description: "Explore correlation",
      xColumn: numericColumns[0].name,
      yColumn: numericColumns[1].name,
      reason: "Two numeric columns",
    });
    
    suggestions.push({
      type: "line",
      title: `${numericColumns[1].name} Trend`,
      description: "Show trend over values",
      xColumn: numericColumns[0].name,
      yColumn: numericColumns[1].name,
      reason: "Trend visualization",
    });
  }

  const handleAddSuggestion = (suggestion: ChartSuggestion) => {
    const newChart: ChartConfig = {
      id: generateChartId(),
      type: suggestion.type,
      title: suggestion.title,
      xColumn: suggestion.xColumn,
      yColumn: suggestion.yColumn,
      showLegend: true,
      showGrid: true,
      width: 1,
      height: 1,
      x: 0,
      y: charts.length,
    };
    dispatch({ type: "ADD_CHART", payload: newChart });
    toast({ title: "Chart added to dashboard" });
  };

  const handleCreateChart = () => {
    if (!chartTitle) {
      toast({ title: "Please enter a chart title", variant: "destructive" });
      return;
    }
    
    const newChart: ChartConfig = {
      id: generateChartId(),
      type: chartType,
      title: chartTitle,
      xColumn: xColumn || undefined,
      yColumn: yColumn || undefined,
      showLegend,
      showGrid,
      width: 1,
      height: 1,
      x: 0,
      y: charts.length,
    };
    
    dispatch({ type: "ADD_CHART", payload: newChart });
    setBuilderOpen(false);
    resetBuilder();
    toast({ title: "Chart created successfully" });
  };

  const handleUpdateChart = (chart: ChartConfig) => {
    dispatch({ type: "UPDATE_CHART", payload: chart });
  };

  const handleRemoveChart = (chartId: string) => {
    dispatch({ type: "REMOVE_CHART", payload: chartId });
    setSelectedChart(null);
    toast({ title: "Chart removed" });
  };

  const resetBuilder = () => {
    setChartType("bar");
    setChartTitle("");
    setXColumn("");
    setYColumn("");
    setShowLegend(true);
    setShowGrid(true);
  };

  const currentChart = charts.find((c) => c.id === selectedChart);

  return (
    <div className="max-w-screen-2xl mx-auto px-6 py-8 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight mb-2" data-testid="text-page-title">
            Visualization
          </h1>
          <p className="text-muted-foreground">
            Create interactive charts and build your dashboard
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setLocation("/manual")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Button onClick={() => setLocation("/export")} className="gap-2" data-testid="button-next-step">
            Export
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {suggestions.length > 0 && (
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Suggested Charts</CardTitle>
            <CardDescription>Based on your data types</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="w-full">
              <div className="flex gap-4 pb-2">
                {suggestions.map((suggestion, index) => {
                  const Icon = CHART_ICONS[suggestion.type];
                  return (
                    <Card
                      key={index}
                      className="min-w-64 hover-elevate cursor-pointer"
                      onClick={() => handleAddSuggestion(suggestion)}
                      data-testid={`suggestion-${index}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-md bg-primary/10 text-primary">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">{suggestion.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {suggestion.description}
                            </p>
                            <Badge variant="secondary" size="sm" className="mt-2">
                              {suggestion.reason}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <Card className="min-h-[500px]">
            <CardHeader className="flex-row items-center justify-between gap-4 space-y-0 pb-4">
              <div>
                <CardTitle className="text-lg">Dashboard</CardTitle>
                <CardDescription>
                  {charts.length} chart{charts.length !== 1 ? "s" : ""} - Drag to reorder
                </CardDescription>
              </div>
              <Sheet open={builderOpen} onOpenChange={setBuilderOpen}>
                <SheetTrigger asChild>
                  <Button className="gap-2" data-testid="button-create-chart">
                    <Plus className="w-4 h-4" />
                    Create Chart
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-96">
                  <SheetHeader>
                    <SheetTitle>Chart Builder</SheetTitle>
                    <SheetDescription>Configure your custom chart</SheetDescription>
                  </SheetHeader>
                  <div className="space-y-6 py-6">
                    <div className="space-y-2">
                      <Label>Chart Type</Label>
                      <Select value={chartType} onValueChange={(v) => setChartType(v as ChartType)}>
                        <SelectTrigger data-testid="select-chart-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="bar">Bar Chart</SelectItem>
                          <SelectItem value="line">Line Chart</SelectItem>
                          <SelectItem value="scatter">Scatter Plot</SelectItem>
                          <SelectItem value="pie">Pie Chart</SelectItem>
                          <SelectItem value="histogram">Histogram</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Title</Label>
                      <Input
                        value={chartTitle}
                        onChange={(e) => setChartTitle(e.target.value)}
                        placeholder="Enter chart title"
                        data-testid="input-chart-title"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>X-Axis Column</Label>
                      <Select value={xColumn} onValueChange={setXColumn}>
                        <SelectTrigger data-testid="select-x-column">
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
                    
                    {chartType !== "pie" && chartType !== "histogram" && (
                      <div className="space-y-2">
                        <Label>Y-Axis Column</Label>
                        <Select value={yColumn} onValueChange={setYColumn}>
                          <SelectTrigger data-testid="select-y-column">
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
                    )}
                    
                    <div className="flex items-center justify-between">
                      <Label>Show Legend</Label>
                      <Switch checked={showLegend} onCheckedChange={setShowLegend} />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label>Show Grid</Label>
                      <Switch checked={showGrid} onCheckedChange={setShowGrid} />
                    </div>
                    
                    <Button onClick={handleCreateChart} className="w-full" data-testid="button-add-chart">
                      Add to Dashboard
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </CardHeader>
            <CardContent>
              {charts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <BarChart3 className="w-16 h-16 text-muted-foreground/30 mb-4" />
                  <p className="text-lg font-medium mb-2">No charts yet</p>
                  <p className="text-muted-foreground mb-4">
                    Create a chart or click a suggestion to get started
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  {charts.map((chart) => {
                    const Icon = CHART_ICONS[chart.type];
                    return (
                      <Card
                        key={chart.id}
                        className={`overflow-hidden transition-all ${
                          selectedChart === chart.id ? "ring-2 ring-primary" : ""
                        }`}
                        onClick={() => setSelectedChart(chart.id)}
                        data-testid={`chart-${chart.id}`}
                      >
                        <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 py-3 px-4 border-b">
                          <div className="flex items-center gap-2 min-w-0">
                            <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab" />
                            <Icon className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium text-sm truncate">{chart.title}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Settings2 className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Download className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveChart(chart.id);
                              }}
                              data-testid={`button-remove-chart-${chart.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent className="p-4 h-64">
                          <SimpleChart chart={chart} data={data} columns={columns} />
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-24">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Palette className="w-4 h-4" />
                Chart Settings
              </CardTitle>
            </CardHeader>
            <CardContent>
              {currentChart ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Title</Label>
                    <Input
                      value={currentChart.title}
                      onChange={(e) =>
                        handleUpdateChart({ ...currentChart, title: e.target.value })
                      }
                      data-testid="input-edit-chart-title"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>X-Axis</Label>
                    <Select
                      value={currentChart.xColumn || ""}
                      onValueChange={(v) =>
                        handleUpdateChart({ ...currentChart, xColumn: v })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select column" />
                      </SelectTrigger>
                      <SelectContent>
                        {columns.map((col) => (
                          <SelectItem key={col.name} value={col.name}>
                            {col.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {currentChart.type !== "pie" && currentChart.type !== "histogram" && (
                    <div className="space-y-2">
                      <Label>Y-Axis</Label>
                      <Select
                        value={currentChart.yColumn || ""}
                        onValueChange={(v) =>
                          handleUpdateChart({ ...currentChart, yColumn: v })
                        }
                      >
                        <SelectTrigger>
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
                  )}
                  <div className="flex items-center justify-between">
                    <Label>Show Legend</Label>
                    <Switch
                      checked={currentChart.showLegend}
                      onCheckedChange={(v) =>
                        handleUpdateChart({ ...currentChart, showLegend: v })
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label>Show Grid</Label>
                    <Switch
                      checked={currentChart.showGrid}
                      onCheckedChange={(v) =>
                        handleUpdateChart({ ...currentChart, showGrid: v })
                      }
                    />
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Select a chart to edit its settings
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
