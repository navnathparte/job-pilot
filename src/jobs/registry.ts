import { JobContext } from "./types";
export type JobHandler = (
  context: JobContext,
) => Promise<Record<string, unknown> | void>;
const handlers = new Map<string, JobHandler>();
export function registerJob(code: string, handler: JobHandler) {
  handlers.set(code, handler);
}
export function getJobHandler(code: string) {
  return handlers.get(code);
}
export function listRegisteredJobs() {
  return [...handlers.keys()];
}

// Example safe registered job. Add your own class-based job handlers here.
registerJob("DEMO_TASK", async ({ log, progress, parameters }) => {
  const count = Number(parameters?.count ?? 5);
  for (let i = 1; i <= count; i++) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await progress(i, count, `Processed item ${i}`);
  }
  await log("info", "Demo task completed");
  return { processed: count };
});
