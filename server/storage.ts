import { randomUUID } from "crypto";
import type { 
  DataRow, 
  ColumnInfo, 
  DatasetAnalysis, 
  DataIssue,
  CleaningOperation,
  ManualTransform
} from "@shared/schema";

interface StoredDataset {
  id: string;
  fileName: string;
  data: DataRow[];
  originalData: DataRow[];
  columns: ColumnInfo[];
  analysis: DatasetAnalysis;
  uploadedAt: Date;
}

export interface IStorage {
  createDataset(fileName: string, data: DataRow[], columns: ColumnInfo[], analysis: DatasetAnalysis): Promise<StoredDataset>;
  getDataset(id: string): Promise<StoredDataset | undefined>;
  updateDataset(id: string, data: DataRow[], columns?: ColumnInfo[]): Promise<StoredDataset | undefined>;
  deleteDataset(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private datasets: Map<string, StoredDataset>;

  constructor() {
    this.datasets = new Map();
  }

  async createDataset(
    fileName: string, 
    data: DataRow[], 
    columns: ColumnInfo[], 
    analysis: DatasetAnalysis
  ): Promise<StoredDataset> {
    const id = randomUUID();
    const dataset: StoredDataset = {
      id,
      fileName,
      data: [...data],
      originalData: [...data],
      columns,
      analysis: { ...analysis, fileId: id },
      uploadedAt: new Date(),
    };
    this.datasets.set(id, dataset);
    return dataset;
  }

  async getDataset(id: string): Promise<StoredDataset | undefined> {
    return this.datasets.get(id);
  }

  async updateDataset(id: string, data: DataRow[], columns?: ColumnInfo[]): Promise<StoredDataset | undefined> {
    const dataset = this.datasets.get(id);
    if (!dataset) return undefined;
    
    dataset.data = [...data];
    if (columns) {
      dataset.columns = columns;
    }
    this.datasets.set(id, dataset);
    return dataset;
  }

  async deleteDataset(id: string): Promise<boolean> {
    return this.datasets.delete(id);
  }
}

export const storage = new MemStorage();
