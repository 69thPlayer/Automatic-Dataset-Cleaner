import { useState, useCallback } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useAppState } from "@/lib/AppContext";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  Grid3X3,
  Plus,
  Trash2,
  Edit3,
  ArrowUpDown,
  Filter,
  Search,
  MoreVertical,
  ChevronUp,
  ChevronDown,
  X,
  Check,
  Calculator
} from "lucide-react";
import type { DataRow } from "@shared/schema";

export default function ManualOperationsPage() {
  const [, setLocation] = useLocation();
  const { state, dispatch } = useAppState();
  const { toast } = useToast();
  const { data, columns } = state;

  const [searchTerm, setSearchTerm] = useState("");
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [filterColumn, setFilterColumn] = useState("");
  const [filterValue, setFilterValue] = useState("");
  const [editingCell, setEditingCell] = useState<{ row: number; col: string } | null>(null);
  const [editValue, setEditValue] = useState("");

  const [addColumnOpen, setAddColumnOpen] = useState(false);
  const [newColumnName, setNewColumnName] = useState("");
  const [newColumnFormula, setNewColumnFormula] = useState("");
  const [newColumnDefault, setNewColumnDefault] = useState("");

  const [renameColumnOpen, setRenameColumnOpen] = useState(false);
  const [columnToRename, setColumnToRename] = useState("");
  const [newName, setNewName] = useState("");

  const transformMutation = useMutation({
    mutationFn: async (params: { operation: string; options: Record<string, unknown> }) => {
      const response = await apiRequest("POST", "/api/transform", {
        fileId: state.currentFileId,
        ...params,
      });
      return response.json();
    },
    onSuccess: (result) => {
      if (result.data) {
        dispatch({ type: "UPDATE_DATA", payload: result.data });
      }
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
      toast({
        title: "Transform applied",
        description: result.description,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Transform failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
  };

  const handleAddColumn = () => {
    if (!newColumnName.trim()) {
      toast({ title: "Please enter a column name", variant: "destructive" });
      return;
    }
    transformMutation.mutate({
      operation: "add_column",
      options: {
        name: newColumnName,
        formula: newColumnFormula || undefined,
        defaultValue: newColumnDefault || "",
      },
    });
    setAddColumnOpen(false);
    setNewColumnName("");
    setNewColumnFormula("");
    setNewColumnDefault("");
  };

  const handleRenameColumn = () => {
    if (!columnToRename || !newName.trim()) {
      toast({ title: "Please enter the new name", variant: "destructive" });
      return;
    }
    transformMutation.mutate({
      operation: "rename_column",
      options: {
        oldName: columnToRename,
        newName: newName,
      },
    });
    setRenameColumnOpen(false);
    setColumnToRename("");
    setNewName("");
  };

  const handleRemoveColumn = (column: string) => {
    transformMutation.mutate({
      operation: "remove_column",
      options: { column },
    });
  };

  const handleEditCell = (rowIndex: number, column: string) => {
    const value = data[rowIndex][column];
    setEditingCell({ row: rowIndex, col: column });
    setEditValue(value !== null && value !== undefined ? String(value) : "");
  };

  const handleSaveCell = () => {
    if (!editingCell) return;
    transformMutation.mutate({
      operation: "edit_cell",
      options: {
        rowIndex: editingCell.row,
        column: editingCell.col,
        newValue: editValue,
      },
    });
    setEditingCell(null);
    setEditValue("");
  };

  const handleCancelEdit = () => {
    setEditingCell(null);
    setEditValue("");
  };

  const filteredAndSortedData = useCallback(() => {
    let result = [...data];

    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter((row) =>
        Object.values(row).some(
          (v) => v !== null && String(v).toLowerCase().includes(lowerSearch)
        )
      );
    }

    if (filterColumn && filterValue) {
      const lowerFilter = filterValue.toLowerCase();
      result = result.filter((row) => {
        const cellValue = row[filterColumn];
        return cellValue !== null && String(cellValue).toLowerCase().includes(lowerFilter);
      });
    }

    if (sortColumn) {
      result.sort((a, b) => {
        const aVal = a[sortColumn];
        const bVal = b[sortColumn];
        if (aVal === null) return 1;
        if (bVal === null) return -1;
        if (typeof aVal === "number" && typeof bVal === "number") {
          return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
        }
        const aStr = String(aVal);
        const bStr = String(bVal);
        return sortDirection === "asc"
          ? aStr.localeCompare(bStr)
          : bStr.localeCompare(aStr);
      });
    }

    return result;
  }, [data, searchTerm, filterColumn, filterValue, sortColumn, sortDirection]);

  const displayData = filteredAndSortedData();

  return (
    <div className="max-w-screen-2xl mx-auto px-6 py-8 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight mb-2" data-testid="text-page-title">
            Manual Transformations
          </h1>
          <p className="text-muted-foreground">
            Edit cells, add columns, filter and sort your data
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setLocation("/clean")} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Button onClick={() => setLocation("/visualize")} className="gap-2" data-testid="button-next-step">
            Visualize
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Column Manager</CardTitle>
              <CardDescription>Manage your dataset columns</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Dialog open={addColumnOpen} onOpenChange={setAddColumnOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full gap-2" data-testid="button-add-column">
                    <Plus className="w-4 h-4" />
                    Add Column
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Column</DialogTitle>
                    <DialogDescription>
                      Create a new column with a default value or formula
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Column name</Label>
                      <Input
                        value={newColumnName}
                        onChange={(e) => setNewColumnName(e.target.value)}
                        placeholder="e.g., total_price"
                        data-testid="input-new-column-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Default value</Label>
                      <Input
                        value={newColumnDefault}
                        onChange={(e) => setNewColumnDefault(e.target.value)}
                        placeholder="Leave empty for null"
                        data-testid="input-new-column-default"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Calculator className="w-4 h-4" />
                        Formula (optional)
                      </Label>
                      <Input
                        value={newColumnFormula}
                        onChange={(e) => setNewColumnFormula(e.target.value)}
                        placeholder="e.g., price * quantity"
                        data-testid="input-new-column-formula"
                      />
                      <p className="text-xs text-muted-foreground">
                        Use column names in expressions. Supported: +, -, *, /
                      </p>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setAddColumnOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAddColumn} data-testid="button-confirm-add-column">
                      Add Column
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={renameColumnOpen} onOpenChange={setRenameColumnOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full gap-2" data-testid="button-rename-column">
                    <Edit3 className="w-4 h-4" />
                    Rename Column
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Rename Column</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Column to rename</Label>
                      <Select value={columnToRename} onValueChange={setColumnToRename}>
                        <SelectTrigger data-testid="select-column-to-rename">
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
                    <div className="space-y-2">
                      <Label>New name</Label>
                      <Input
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Enter new name"
                        data-testid="input-new-name"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setRenameColumnOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleRenameColumn} data-testid="button-confirm-rename">
                      Rename
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Columns</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-72">
                <div className="p-4 space-y-1">
                  {columns.map((col) => (
                    <div
                      key={col.name}
                      className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate">{col.name}</p>
                        <p className="text-xs text-muted-foreground">{col.type}</p>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleSort(col.name)}>
                            <ArrowUpDown className="w-4 h-4 mr-2" />
                            Sort by this column
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setColumnToRename(col.name);
                              setRenameColumnOpen(true);
                            }}
                          >
                            <Edit3 className="w-4 h-4 mr-2" />
                            Rename
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => handleRemoveColumn(col.name)}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <Card className="h-full">
            <CardHeader className="pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Grid3X3 className="w-5 h-5" />
                    Data Editor
                  </CardTitle>
                  <CardDescription>
                    {displayData.length.toLocaleString()} rows shown
                    {searchTerm || filterValue ? " (filtered)" : ""}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search all..."
                      className="pl-9 w-48"
                      data-testid="input-search"
                    />
                  </div>
                  <Select value={filterColumn || "none"} onValueChange={(val) => setFilterColumn(val === "none" ? "" : val)}>
                    <SelectTrigger className="w-36" data-testid="select-filter-column">
                      <Filter className="w-4 h-4 mr-2" />
                      <SelectValue placeholder="Filter by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No filter</SelectItem>
                      {columns.map((col) => (
                        <SelectItem key={col.name} value={col.name}>
                          {col.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {filterColumn && (
                    <Input
                      value={filterValue}
                      onChange={(e) => setFilterValue(e.target.value)}
                      placeholder="Filter value..."
                      className="w-36"
                      data-testid="input-filter-value"
                    />
                  )}
                </div>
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
                          <TableHead
                            key={col.name}
                            className="min-w-32 cursor-pointer hover:bg-muted/50"
                            onClick={() => handleSort(col.name)}
                          >
                            <div className="flex items-center gap-1.5">
                              <span>{col.name}</span>
                              {sortColumn === col.name && (
                                sortDirection === "asc" ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )
                              )}
                            </div>
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {displayData.slice(0, 100).map((row, index) => {
                        const originalIndex = data.indexOf(row);
                        return (
                          <TableRow key={index}>
                            <TableCell className="text-center text-muted-foreground font-mono text-xs">
                              {originalIndex + 1}
                            </TableCell>
                            {columns.map((col) => {
                              const isEditing =
                                editingCell?.row === originalIndex &&
                                editingCell?.col === col.name;
                              const value = row[col.name];
                              const isEmpty = value === null || value === undefined || value === "";

                              if (isEditing) {
                                return (
                                  <TableCell key={col.name} className="p-0">
                                    <div className="flex items-center gap-1 p-1">
                                      <Input
                                        value={editValue}
                                        onChange={(e) => setEditValue(e.target.value)}
                                        className="h-8 font-mono text-sm"
                                        autoFocus
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") handleSaveCell();
                                          if (e.key === "Escape") handleCancelEdit();
                                        }}
                                        data-testid="input-edit-cell"
                                      />
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={handleSaveCell}
                                      >
                                        <Check className="w-4 h-4 text-chart-2" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={handleCancelEdit}
                                      >
                                        <X className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  </TableCell>
                                );
                              }

                              return (
                                <TableCell
                                  key={col.name}
                                  className={`font-mono text-sm cursor-pointer hover:bg-muted/50 ${
                                    isEmpty ? "text-muted-foreground italic" : ""
                                  }`}
                                  onDoubleClick={() => handleEditCell(originalIndex, col.name)}
                                  data-testid={`cell-${originalIndex}-${col.name}`}
                                >
                                  {isEmpty ? "(empty)" : String(value)}
                                </TableCell>
                              );
                            })}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
              <div className="p-4 border-t text-sm text-muted-foreground">
                Double-click a cell to edit. Press Enter to save, Escape to cancel.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
