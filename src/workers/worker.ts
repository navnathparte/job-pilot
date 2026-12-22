import "reflect-metadata";
import { AppDataSource } from "../database/data-source";
import { Execution } from "../modules/executions/Execution.entity";
import { ExecutionLog } from "../modules/executions/ExecutionLog.entity";
import { Job } from "../modules/jobs/Job.entity";
import { ExecutionStatus, JobStatus } from "../common/enums/JobStatus";
import { getJobHandler } from "../jobs/registry";
import { env } from "../config/env";
import { logger } from "../modules/logger/logger";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function writeLog(
  executionId: number,
  level: string,
  message: string,
  metadata?: Record<string, unknown>,
) {
  await AppDataSource.getRepository(ExecutionLog).save({
    executionId,
    level,
    message,
    metadata: metadata ?? null,
  });
  logger.log(level, message, { executionId, ...metadata });
}

async function processOne() {
  const repo = AppDataSource.getRepository(Execution);
  const candidate = await repo
    .createQueryBuilder("e")
    .where("e.status = :status", { status: ExecutionStatus.QUEUED })
    .orderBy("e.createdAt", "ASC")
    .getOne();
  if (!candidate) return false;

  const claimed = await AppDataSource.transaction(async (manager) => {
    const row = await manager
      .getRepository(Execution)
      .createQueryBuilder("e")
      .setLock("pessimistic_write")
      .where("e.id = :id AND e.status = :status", {
        id: candidate.id,
        status: ExecutionStatus.QUEUED,
      })
      .getOne();
    if (!row) return false;
    row.status = ExecutionStatus.RUNNING;
    row.attemptNo += 1;
    row.startedAt = new Date();
    await manager.getRepository(Execution).save(row);
    return true;
  });

  if (!claimed) return true;

  const execution = await repo.findOneByOrFail({ id: candidate.id });
  const job = await AppDataSource.getRepository(Job).findOne({
    where: { id: execution.jobId },
    relations: { template: true },
  });

  if (!job) {
    execution.status = ExecutionStatus.FAILED;
    execution.errorMessage = "Job not found";
    execution.finishedAt = new Date();
    await repo.save(execution);
    return true;
  }

  try {
    const handler = getJobHandler(job.template.code);

    if (!handler)
      throw new Error(`No registered handler for ${job.template.code}`);

    await writeLog(execution.id, "info", "Execution started", {
      jobId: job.id,
      attempt: execution.attemptNo,
    });

    const result = await handler({
      jobId: job.id,
      executionId: execution.id,
      parameters: job.parameters,
      log: (level, message, metadata) =>
        writeLog(execution.id, level, message, metadata),
      progress: async (completed, total, message) => {
        const metadata = {
          completed,
          total,
          percentage: total ? Math.round((completed / total) * 100) : 0,
        };
        await writeLog(execution.id, "info", message ?? "Progress", metadata);
      },
    });

    execution.status = ExecutionStatus.COMPLETED;
    execution.result = (result ?? {}) as Record<string, unknown>;
    execution.finishedAt = new Date();
    execution.errorMessage = null;

    await repo.save(execution);

    job.lastRunAt = new Date();

    await AppDataSource.getRepository(Job).save(job);

    await writeLog(execution.id, "info", "Execution completed");
  } catch (error: any) {
    execution.errorMessage = error?.stack ?? String(error);
    execution.finishedAt = new Date();
    if (execution.attemptNo < execution.maxAttempts) {
      execution.status = ExecutionStatus.QUEUED;
      await writeLog(
        execution.id,
        "warn",
        "Execution failed; queued for retry",
        { attempt: execution.attemptNo, error: error?.message },
      );
    } else {
      execution.status = ExecutionStatus.FAILED;
      await writeLog(execution.id, "error", "Maximum retry attempts reached", {
        error: error?.message,
      });
    }
    await repo.save(execution);
  }
  return true;
}

async function bootstrap() {
  await AppDataSource.initialize();
  // Recover stale running executions. Re-run from beginning; handlers must be idempotent.
  const stale = await AppDataSource.getRepository(Execution)
    .createQueryBuilder()
    .update()
    .set({
      status: ExecutionStatus.QUEUED,
      errorMessage: "Recovered after worker restart",
    })
    .where("status = :status", { status: ExecutionStatus.RUNNING })
    .execute();
  logger.warn("Worker recovery completed", { requeued: stale.affected ?? 0 });
  logger.info("JobPilot worker started");
  while (true) {
    try {
      const did = await processOne();
      if (!did) await sleep(env.workerPollMs);
    } catch (error) {
      logger.error("Worker loop error", { error });
      await sleep(env.workerPollMs);
    }
  }
}

bootstrap().catch((error) => {
  logger.error("Worker startup failed", { error });
  process.exit(1);
});
