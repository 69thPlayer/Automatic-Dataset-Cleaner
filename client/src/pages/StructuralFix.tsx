import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useAppState } from "@/lib/AppContext";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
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
  Columns,
  Split,
  Merge,
  CheckCircle2,
  AlertTriangle,
  Eye
} from "lucide-react";
import type { DataIssue, MergedColumnPattern } from "@shared/schema";

export default function StructuralFixPage() {
  const [, setLocation] = useLocation();
  const { state, dispatch } = useAppState();
  const { toast } = useToast();
  const { analysis, data, columns } = state;
  const [selectedIssue, setSelectedIssue] = useState<string | null>(null);
  const [splitDelimiter, setSplitDelimiter] = useState(":");
  const [previewData, setPreviewData] = useState<Record<string, unknown>[] | null>(null);

  const structuralIssues = analysis?.issues.filter(
    (i) => i.type === "merged_columns" || i.type === "inconsistent_columns"
  ) || [];

  const fixMutation = useMutation({
    mutationFn: async (params: { issueId: string; action: string; options?: Record<string, unknown> }) => {
      const response = await apiRequest("POST", "/api/fix-structure", {
        fileId: state.currentFileId,
        ...params,
      });
      return response.json();
    },
    onSuccess: (result) => {
      if (result.data) {
        dispatch({ type: "UPDATE_DATA", payload: result.data });
        dispatch({ type: "UPDATE_COLUMNS", payload: result.columns });
      }
      toast({
        title: "Fix applied successfully",
        description: "Your data structure has been updated",
      });
      setPreviewData(null);
      setSelectedIssue(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Fix failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const previewMutation = useMutation({
    mutationFn: async (params: { issueId: string; action: string; options?: Record<string, unknown> }) => {
      const response = await apiRequest("POST", "/api/fix-structure/preview", {
        fileId: state.currentFileId,
        ...params,
      });
      return response.json();
    },
    onSuccess: (result) => {
      setPreviewData(result.preview);
    },
  });

  if (!analysis || structuralIssues.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="text-center py-12">
          <CheckCircle2 className="w-12 h-12 text-chart-2 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">No Structural Issues</h2>
          <p className="text-muted-foreground mb-6">
            Your data structure looks good! Continue to the cleaning step.
          </p>
          <Button onClick={() => setLocation("/clean")} className="gap-2">
            Continue to Cleaning
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }

  const currentIssue = structuralIssues.find((i) => i.id === selectedIssue);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight mb-2" data-testid="text-page-title">
            Fix Structure
          </h1>
          <p className="text-muted-foreground">
            Resolve structural issues like merged columns or delimiter problems
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setLocation("/analysis")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Button onClick={() => setLocation("/clean")} className="gap-2" data-testid="button-next-step">
            Continue
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Issues to Fix</CardTitle>
              <CardDescription>
                {structuralIssues.length} structural issue{structuralIssues.length !== 1 ? "s" : ""} detected
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y">
                {structuralIssues.map((issue) => (
                  <button
                    key={issue.id}
                    className={`w-full p-4 text-left transition-colors ${
                      selectedIssue === issue.id
                        ? "bg-primary/5"
                        : "hover:bg-muted/50"
                    }`}
                    onClick={() => {
                      setSelectedIssue(issue.id);
                      setPreviewData(null);
                    }}
                    data-testid={`button-select-issue-${issue.id}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-md ${
                        issue.type === "merged_columns" 
                          ? "bg-chart-5/10 text-chart-5" 
                          : "bg-primary/10 text-primary"
                      }`}>
                        {issue.type === "merged_columns" ? (
                          <Split className="w-4 h-4" />
                        ) : (
                          <Columns className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{issue.description}</p>
                        {issue.column && (
                          <p className="text-xs text-muted-foreground font-mono mt-0.5">
                            {issue.column}
                          </p>
                        )}
                        <Badge variant="secondary" size="sm" className="mt-2">
                          {issue.count} rows affected
                        </Badge>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          {!selectedIssue ? (
            <Card className="h-full flex items-center justify-center min-h-96">
              <div className="text-center p-8">
                <Columns className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Select an issue from the list to see fix options
                </p>
              </div>
            </Card>
          ) : currentIssue?.type === "merged_columns" ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Split className="w-5 h-5" />
                  Split Merged Column
                </CardTitle>
                <CardDescription>
                  Column "{currentIssue.column}" appears to contain merged values
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Tabs defaultValue="delimiter" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="delimiter">By Delimiter</TabsTrigger>
                    <TabsTrigger value="camelcase">CamelCase</TabsTrigger>
                    <TabsTrigger value="number">Number + Text</TabsTrigger>
                  </TabsList>

                  <TabsContent value="delimiter" className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <Label>Split delimiter</Label>
                      <div className="flex gap-2">
                        <Input
                          value={splitDelimiter}
                          onChange={(e) => setSplitDelimiter(e.target.value)}
                          placeholder="e.g., : or |"
                          className="w-24"
                          data-testid="input-delimiter"
                        />
                        <Button
                          variant="outline"
                          onClick={() =>
                            previewMutation.mutate({
                              issueId: currentIssue.id,
                              action: "split_delimiter",
                              options: { delimiter: splitDelimiter },
                            })
                          }
                          className="gap-2"
                          data-testid="button-preview"
                        >
                          <Eye className="w-4 h-4" />
                          Preview
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Split values like "first:last" → "first", "last"
                    </p>
                  </TabsContent>

                  <TabsContent value="camelcase" className="space-y-4 mt-4">
                    <p className="text-sm text-muted-foreground">
                      Split CamelCase values like "JohnDoe" → "John", "Doe"
                    </p>
                    <Button
                      variant="outline"
                      onClick={() =>
                        previewMutation.mutate({
                          issueId: currentIssue.id,
                          action: "split_camelcase",
                        })
                      }
                      className="gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      Preview Split
                    </Button>
                  </TabsContent>

                  <TabsContent value="number" className="space-y-4 mt-4">
                    <p className="text-sm text-muted-foreground">
                      Split number+text like "21Mumbai" → "21", "Mumbai"
                    </p>
                    <Button
                      variant="outline"
                      onClick={() =>
                        previewMutation.mutate({
                          issueId: currentIssue.id,
                          action: "split_number_text",
                        })
                      }
                      className="gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      Preview Split
                    </Button>
                  </TabsContent>
                </Tabs>

                {previewData && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-chart-2" />
                      <span className="font-medium">Preview</span>
                    </div>
                    <ScrollArea className="w-full border rounded-lg">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Original</TableHead>
                            <TableHead>Part 1</TableHead>
                            <TableHead>Part 2</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {previewData.slice(0, 5).map((row, i) => (
                            <TableRow key={i}>
                              <TableCell className="font-mono text-sm">
                                {String(row.original || "")}
                              </TableCell>
                              <TableCell className="font-mono text-sm text-chart-2">
                                {String(row.part1 || "")}
                              </TableCell>
                              <TableCell className="font-mono text-sm text-chart-2">
                                {String(row.part2 || "")}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      <ScrollBar orientation="horizontal" />
                    </ScrollArea>

                    <Button
                      onClick={() =>
                        fixMutation.mutate({
                          issueId: currentIssue.id,
                          action: "apply",
                        })
                      }
                      disabled={fixMutation.isPending}
                      className="w-full"
                      data-testid="button-apply-fix"
                    >
                      {fixMutation.isPending ? "Applying..." : "Apply This Fix"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Columns className="w-5 h-5" />
                  Fix Inconsistent Columns
                </CardTitle>
                <CardDescription>
                  Some rows have different number of columns than expected
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-4 rounded-lg bg-chart-5/10 border border-chart-5/20">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-chart-5 mt-0.5" />
                    <div>
                      <p className="font-medium text-chart-5">
                        {currentIssue?.count} rows have inconsistent column counts
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Expected {analysis.columnCount} columns per row
                      </p>
                    </div>
                  </div>
                </div>

                <RadioGroup defaultValue="pad" className="space-y-3">
                  <div className="flex items-center space-x-3 p-3 rounded-lg border hover-elevate cursor-pointer">
                    <RadioGroupItem value="pad" id="pad" />
                    <Label htmlFor="pad" className="flex-1 cursor-pointer">
                      <p className="font-medium">Pad missing columns</p>
                      <p className="text-sm text-muted-foreground">Add empty values for missing columns</p>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 rounded-lg border hover-elevate cursor-pointer">
                    <RadioGroupItem value="drop" id="drop" />
                    <Label htmlFor="drop" className="flex-1 cursor-pointer">
                      <p className="font-medium">Drop extra columns</p>
                      <p className="text-sm text-muted-foreground">Remove columns beyond expected count</p>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-3 p-3 rounded-lg border hover-elevate cursor-pointer">
                    <RadioGroupItem value="remove" id="remove" />
                    <Label htmlFor="remove" className="flex-1 cursor-pointer">
                      <p className="font-medium">Remove affected rows</p>
                      <p className="text-sm text-muted-foreground">Delete rows with wrong column count</p>
                    </Label>
                  </div>
                </RadioGroup>

                <Button
                  onClick={() =>
                    fixMutation.mutate({
                      issueId: currentIssue?.id || "",
                      action: "fix_columns",
                      options: { method: "pad" },
                    })
                  }
                  disabled={fixMutation.isPending}
                  className="w-full"
                  data-testid="button-apply-fix"
                >
                  {fixMutation.isPending ? "Applying..." : "Apply Fix"}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-lg">Current Data Preview</CardTitle>
          <CardDescription>First 10 rows of your dataset</CardDescription>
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
                        {col.name}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.slice(0, 10).map((row, index) => (
                    <TableRow key={index}>
                      <TableCell className="text-center text-muted-foreground font-mono text-xs">
                        {index + 1}
                      </TableCell>
                      {columns.map((col) => (
                        <TableCell key={col.name} className="font-mono text-sm">
                          {row[col.name] !== null && row[col.name] !== undefined
                            ? String(row[col.name])
                            : <span className="text-muted-foreground italic">(empty)</span>}
                        </TableCell>
                      ))}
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
