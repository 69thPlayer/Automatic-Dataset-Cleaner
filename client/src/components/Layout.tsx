import { type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAppState } from "@/lib/AppContext";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { 
  Upload, 
  BarChart3, 
  Wrench, 
  Sparkles, 
  Grid3X3, 
  LineChart, 
  Download,
  Moon,
  Sun,
  Database
} from "lucide-react";

const steps = [
  { id: "upload", label: "Upload", icon: Upload, path: "/" },
  { id: "analysis", label: "Analyze", icon: BarChart3, path: "/analysis" },
  { id: "fix", label: "Fix Structure", icon: Wrench, path: "/fix" },
  { id: "clean", label: "Clean", icon: Sparkles, path: "/clean" },
  { id: "manual", label: "Transform", icon: Grid3X3, path: "/manual" },
  { id: "visualize", label: "Visualize", icon: LineChart, path: "/visualize" },
  { id: "export", label: "Export", icon: Download, path: "/export" },
];

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { state } = useAppState();
  const { theme, toggleTheme } = useTheme();

  const currentStepIndex = steps.findIndex((s) => s.path === location);
  const hasData = state.data.length > 0 || state.currentFileId !== null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary text-primary-foreground">
                <Database className="w-5 h-5" />
              </div>
              <span className="font-semibold text-lg tracking-tight" data-testid="text-logo">
                DataClean Pro
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {steps.map((step, index) => {
                const Icon = step.icon;
                const isActive = step.path === location;
                const isAccessible = index === 0 || hasData;
                const isPast = currentStepIndex > index;

                return (
                  <Link key={step.id} href={isAccessible ? step.path : "#"}>
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      size="sm"
                      className={`gap-2 ${!isAccessible ? "opacity-40 cursor-not-allowed" : ""}`}
                      data-testid={`nav-${step.id}`}
                      disabled={!isAccessible}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="hidden lg:inline">{step.label}</span>
                      {isPast && (
                        <span className="w-1.5 h-1.5 rounded-full bg-chart-2" />
                      )}
                    </Button>
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              {state.fileName && (
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted text-sm">
                  <span className="text-muted-foreground">File:</span>
                  <span className="font-medium truncate max-w-32" data-testid="text-current-file">
                    {state.fileName}
                  </span>
                </div>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                data-testid="button-theme-toggle"
              >
                {theme === "light" ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
        </div>

        {hasData && (
          <div className="md:hidden overflow-x-auto border-t border-border">
            <div className="flex items-center gap-1 px-4 py-2">
              {steps.map((step, index) => {
                const Icon = step.icon;
                const isActive = step.path === location;
                const isAccessible = index === 0 || hasData;

                return (
                  <Link key={step.id} href={isAccessible ? step.path : "#"}>
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      size="sm"
                      className={`gap-1.5 ${!isAccessible ? "opacity-40" : ""}`}
                      disabled={!isAccessible}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-xs">{step.label}</span>
                    </Button>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="border-t border-border py-6">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
            <p>Professional data cleaning and visualization</p>
            <div className="flex items-center gap-4">
              <span>Max file size: 50MB</span>
              <span>Formats: CSV, Excel, TSV, TXT</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
