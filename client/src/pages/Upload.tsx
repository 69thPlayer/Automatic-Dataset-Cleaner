import { useState, useCallback } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useAppState } from "@/lib/AppContext";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Upload as UploadIcon, 
  FileSpreadsheet, 
  FileText, 
  X, 
  CheckCircle2,
  AlertCircle,
  ArrowRight
} from "lucide-react";

const ACCEPTED_TYPES = [
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/tab-separated-values",
  "text/plain",
];

const ACCEPTED_EXTENSIONS = [".csv", ".xlsx", ".xls", ".tsv", ".txt"];

export default function UploadPage() {
  const [, setLocation] = useLocation();
  const { dispatch } = useAppState();
  const { toast } = useToast();
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 10, 90));
      }, 100);

      try {
        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        clearInterval(progressInterval);
        setUploadProgress(100);

        if (!response.ok) {
          const error = await response.text();
          throw new Error(error || "Upload failed");
        }

        return response.json();
      } catch (error) {
        clearInterval(progressInterval);
        throw error;
      }
    },
    onSuccess: (data) => {
      dispatch({ type: "SET_FILE", payload: { fileId: data.fileId, fileName: data.fileName } });
      dispatch({ type: "SET_DATA", payload: { data: data.preview, columns: data.columns } });
      dispatch({ type: "SET_ANALYSIS", payload: data.analysis });
      toast({
        title: "File uploaded successfully",
        description: `${data.fileName} is ready for analysis`,
      });
      setLocation("/analysis");
    },
    onError: (error: Error) => {
      setUploadProgress(0);
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const validateFile = (file: File): boolean => {
    const extension = "." + file.name.split(".").pop()?.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a CSV, Excel, TSV, or TXT file",
        variant: "destructive",
      });
      return false;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Maximum file size is 50MB",
        variant: "destructive",
      });
      return false;
    }
    return true;
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const file = e.dataTransfer.files[0];
    if (file && validateFile(file)) {
      setSelectedFile(file);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && validateFile(file)) {
      setSelectedFile(file);
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      setUploadProgress(0);
      uploadMutation.mutate(selectedFile);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split(".").pop()?.toLowerCase();
    if (ext === "xlsx" || ext === "xls") {
      return <FileSpreadsheet className="w-8 h-8 text-chart-2" />;
    }
    return <FileText className="w-8 h-8 text-primary" />;
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-12 lg:py-16">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-semibold tracking-tight mb-3" data-testid="text-page-title">
          Upload Your Dataset
        </h1>
        <p className="text-muted-foreground text-lg">
          Drop your file to automatically detect issues and clean your data
        </p>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div
            className={`relative min-h-64 flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg m-6 transition-all duration-200 ${
              isDragOver
                ? "border-primary bg-primary/5"
                : selectedFile
                ? "border-chart-2 bg-chart-2/5"
                : "border-muted-foreground/25 hover:border-muted-foreground/50"
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            data-testid="dropzone-file"
          >
            {!selectedFile ? (
              <>
                <div className={`mb-4 p-4 rounded-full transition-colors ${
                  isDragOver ? "bg-primary/10" : "bg-muted"
                }`}>
                  <UploadIcon className={`w-10 h-10 ${
                    isDragOver ? "text-primary" : "text-muted-foreground"
                  }`} />
                </div>
                <p className="text-lg font-medium mb-2">
                  {isDragOver ? "Drop your file here" : "Drag and drop your file"}
                </p>
                <p className="text-sm text-muted-foreground mb-4">
                  or click to browse
                </p>
                <input
                  type="file"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  accept={ACCEPTED_EXTENSIONS.join(",")}
                  onChange={handleFileSelect}
                  data-testid="input-file"
                />
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                  {ACCEPTED_EXTENSIONS.map((ext) => (
                    <span key={ext} className="px-2 py-1 rounded bg-muted">
                      {ext.toUpperCase().slice(1)}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <div className="w-full">
                <div className="flex items-start gap-4 mb-4">
                  {getFileIcon(selectedFile.name)}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate" data-testid="text-selected-file">
                      {selectedFile.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setSelectedFile(null);
                      setUploadProgress(0);
                    }}
                    disabled={uploadMutation.isPending}
                    data-testid="button-remove-file"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                {uploadMutation.isPending && (
                  <div className="space-y-2">
                    <Progress value={uploadProgress} className="h-2" />
                    <p className="text-sm text-muted-foreground text-center">
                      Uploading and analyzing... {uploadProgress}%
                    </p>
                  </div>
                )}

                {uploadMutation.isSuccess && (
                  <div className="flex items-center gap-2 text-chart-2">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="font-medium">Upload complete</span>
                  </div>
                )}

                {uploadMutation.isError && (
                  <div className="flex items-center gap-2 text-destructive">
                    <AlertCircle className="w-5 h-5" />
                    <span>Upload failed. Please try again.</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {selectedFile && !uploadMutation.isSuccess && (
        <div className="mt-6 flex justify-center">
          <Button
            size="lg"
            onClick={handleUpload}
            disabled={uploadMutation.isPending}
            className="gap-2 px-8"
            data-testid="button-upload"
          >
            {uploadMutation.isPending ? (
              "Processing..."
            ) : (
              <>
                Analyze Dataset
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </Button>
        </div>
      )}

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-chart-2" />
              Auto-Detection
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Automatically detects delimiters, encoding, headers, and data types
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-chart-2" />
              Quality Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Identifies missing values, duplicates, outliers, and merged columns
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-chart-2" />
              Smart Suggestions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Get intelligent recommendations for fixing data issues
            </CardDescription>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
