export interface JobContext {
  jobId: number;
  executionId: number;
  parameters: Record<string, unknown> | null;
  log: (
    level: string,
    message: string,
    metadata?: Record<string, unknown>,
  ) => Promise<void>;
  progress: (
    completed: number,
    total: number,
    message?: string,
  ) => Promise<void>;
}
