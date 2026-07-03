import { createContext, useContext, useReducer, type ReactNode } from "react";
import type { 
  DataRow, 
  ColumnInfo, 
  DatasetAnalysis, 
  CleaningOperation, 
  ManualTransform, 
  ChartConfig, 
  HistoryEntry,
  DataIssue
} from "@shared/schema";

interface AppState {
  currentFileId: string | null;
  fileName: string | null;
  data: DataRow[];
  originalData: DataRow[];
  columns: ColumnInfo[];
  analysis: DatasetAnalysis | null;
  cleaningHistory: CleaningOperation[];
  transformHistory: ManualTransform[];
  charts: ChartConfig[];
  history: HistoryEntry[];
  currentStep: "upload" | "analysis" | "fix" | "clean" | "manual" | "visualize" | "export";
}

type AppAction =
  | { type: "SET_FILE"; payload: { fileId: string; fileName: string } }
  | { type: "SET_DATA"; payload: { data: DataRow[]; columns: ColumnInfo[] } }
  | { type: "SET_ANALYSIS"; payload: DatasetAnalysis }
  | { type: "UPDATE_DATA"; payload: DataRow[] }
  | { type: "ADD_CLEANING_OP"; payload: CleaningOperation }
  | { type: "ADD_TRANSFORM"; payload: ManualTransform }
  | { type: "ADD_CHART"; payload: ChartConfig }
  | { type: "UPDATE_CHART"; payload: ChartConfig }
  | { type: "REMOVE_CHART"; payload: string }
  | { type: "SET_CHARTS"; payload: ChartConfig[] }
  | { type: "ADD_HISTORY"; payload: HistoryEntry }
  | { type: "UNDO"; payload: string }
  | { type: "SET_STEP"; payload: AppState["currentStep"] }
  | { type: "UPDATE_COLUMNS"; payload: ColumnInfo[] }
  | { type: "RESET" };

const initialState: AppState = {
  currentFileId: null,
  fileName: null,
  data: [],
  originalData: [],
  columns: [],
  analysis: null,
  cleaningHistory: [],
  transformHistory: [],
  charts: [],
  history: [],
  currentStep: "upload",
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case "SET_FILE":
      return {
        ...state,
        currentFileId: action.payload.fileId,
        fileName: action.payload.fileName,
      };
    case "SET_DATA":
      return {
        ...state,
        data: action.payload.data,
        originalData: action.payload.data,
        columns: action.payload.columns,
      };
    case "SET_ANALYSIS":
      return {
        ...state,
        analysis: action.payload,
      };
    case "UPDATE_DATA":
      return {
        ...state,
        data: action.payload,
      };
    case "ADD_CLEANING_OP":
      return {
        ...state,
        cleaningHistory: [...state.cleaningHistory, action.payload],
      };
    case "ADD_TRANSFORM":
      return {
        ...state,
        transformHistory: [...state.transformHistory, action.payload],
      };
    case "ADD_CHART":
      return {
        ...state,
        charts: [...state.charts, action.payload],
      };
    case "UPDATE_CHART":
      return {
        ...state,
        charts: state.charts.map((c) =>
          c.id === action.payload.id ? action.payload : c
        ),
      };
    case "REMOVE_CHART":
      return {
        ...state,
        charts: state.charts.filter((c) => c.id !== action.payload),
      };
    case "SET_CHARTS":
      return {
        ...state,
        charts: action.payload,
      };
    case "ADD_HISTORY":
      return {
        ...state,
        history: [...state.history, action.payload],
      };
    case "UNDO":
      const historyEntry = state.history.find((h) => h.id === action.payload);
      if (historyEntry?.snapshot) {
        return {
          ...state,
          data: historyEntry.snapshot,
          history: state.history.filter((h) => h.id !== action.payload),
        };
      }
      return state;
    case "SET_STEP":
      return {
        ...state,
        currentStep: action.payload,
      };
    case "UPDATE_COLUMNS":
      return {
        ...state,
        columns: action.payload,
      };
    case "RESET":
      return initialState;
    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
} | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppState must be used within an AppProvider");
  }
  return context;
}
