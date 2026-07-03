import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider } from "@/lib/AppContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Layout } from "@/components/Layout";
import UploadPage from "@/pages/Upload";
import AnalysisPage from "@/pages/Analysis";
import StructuralFixPage from "@/pages/StructuralFix";
import CleaningPage from "@/pages/Cleaning";
import ManualOperationsPage from "@/pages/ManualOperations";
import VisualizationPage from "@/pages/Visualization";
import ExportPage from "@/pages/Export";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={UploadPage} />
        <Route path="/analysis" component={AnalysisPage} />
        <Route path="/fix" component={StructuralFixPage} />
        <Route path="/clean" component={CleaningPage} />
        <Route path="/manual" component={ManualOperationsPage} />
        <Route path="/visualize" component={VisualizationPage} />
        <Route path="/export" component={ExportPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AppProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </AppProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
