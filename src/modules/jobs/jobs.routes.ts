import { Router } from "express";
import cron from "node-cron";
import { AppDataSource } from "../../database/data-source";
import { Job } from "./Job.entity";
import { JobTemplate } from "./JobTemplate.entity";
import { Execution } from "../executions/Execution.entity";
import { ExecutionLog } from "../executions/ExecutionLog.entity";
import { ExecutionStatus, JobStatus } from "../../common/enums/JobStatus";
import { Role } from "../../common/enums/Role";
import { authenticate, allowRoles } from "../../common/middleware/auth";
import { AuditService } from "../audit/Audit.service";
import { getJobHandler } from "../../jobs/registry";
import { ioRef } from "../../realtime/socket";
const router = Router();
const audit = new AuditService();

router.use(authenticate);

router.get("/templates", async (_req, res, next) => {
  try {
    res.json(
      await AppDataSource.getRepository(JobTemplate).find({
        where: { isActive: true },
      }),
    );
  } catch (e) {
    next(e);
  }
});

router.post("/templates", allowRoles(Role.ADMIN), async (req, res, next) => {
  try {
    const { code, name, description } = req.body;
    if (!code || !name || !getJobHandler(code))
      return res
        .status(400)
        .json({ message: "code must match a registered server-side handler" });
    const repo = AppDataSource.getRepository(JobTemplate);
    const row = repo.create({
      code,
      name,
      description,
      createdBy: req.user!.id,
    });
    await repo.save(row);
    await audit.record(
      req,
      "TEMPLATE_CREATE",
      "JOB_TEMPLATE",
      String(row.id),
      undefined,
      { code, name },
    );
    res.status(201).json(row);
  } catch (e) {
    next(e);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const rows = await AppDataSource.getRepository(Job).find({
      relations: { template: true },
      order: { createdAt: "DESC" },
    });
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { templateId, cronExpression, parameters } = req.body;
    if (!templateId || !cron.validate(cronExpression))
      return res
        .status(400)
        .json({ message: "Valid templateId and cronExpression required" });
    const template = await AppDataSource.getRepository(JobTemplate).findOneBy({
      id: Number(templateId),
      isActive: true,
    });
    if (!template)
      return res.status(404).json({ message: "Template not found" });
    const repo = AppDataSource.getRepository(Job);
    const row = repo.create({
      templateId: template.id,
      name: template.name,
      cronExpression,
      parameters: parameters ?? {},
      status: JobStatus.STOPPED,
      createdBy: req.user!.id,
      updatedBy: req.user!.id,
      noOverlap: true,
    });
    await repo.save(row);
    await audit.record(req, "JOB_CREATE", "JOB", String(row.id), undefined, {
      templateId,
      cronExpression,
      parameters,
    });
    res.status(201).json(row);
  } catch (e) {
    next(e);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const repo = AppDataSource.getRepository(Job);
    const row = await repo.findOneBy({ id: Number(req.params.id) });
    if (!row) return res.status(404).json({ message: "Job not found" });
    const old = {
      cronExpression: row.cronExpression,
      parameters: row.parameters,
      status: row.status,
    };
    if (req.body.name && req.body.name !== row.name)
      return res.status(400).json({ message: "Job name is immutable" });
    if (req.body.cronExpression !== undefined) {
      if (!cron.validate(req.body.cronExpression))
        return res.status(400).json({ message: "Invalid cron expression" });
      row.cronExpression = req.body.cronExpression;
    }
    if (req.body.parameters !== undefined) row.parameters = req.body.parameters;
    if (req.body.status !== undefined) {
      if (!Object.values(JobStatus).includes(req.body.status))
        return res.status(400).json({ message: "Invalid status" });
      row.status = req.body.status;
    }
    row.updatedBy = req.user!.id;
    await repo.save(row);
    await audit.record(req, "JOB_UPDATE", "JOB", String(row.id), old, {
      cronExpression: row.cronExpression,
      parameters: row.parameters,
      status: row.status,
    });
    res.json(row);
  } catch (e) {
    next(e);
  }
});

router.post("/:id/run", async (req, res, next) => {
  try {
    const job = await AppDataSource.getRepository(Job).findOne({
      where: { id: Number(req.params.id) },
      relations: { template: true },
    });
    if (!job) return res.status(404).json({ message: "Job not found" });
    const active = await AppDataSource.getRepository(Execution).findOneBy({
      jobId: job.id,
      status: ExecutionStatus.RUNNING,
    });
    const execRepo = AppDataSource.getRepository(Execution);
    const execution = execRepo.create({
      jobId: job.id,
      status:
        active && job.noOverlap
          ? ExecutionStatus.SKIPPED
          : ExecutionStatus.QUEUED,
      triggerType: "MANUAL",
      requestedBy: req.user!.id,
      maxAttempts: 3,
      attemptNo: 0,
      errorMessage:
        active && job.noOverlap ? "Skipped: job already running" : null,
    });
    await execRepo.save(execution);
    await audit.record(req, "JOB_RUN", "JOB", String(job.id));
    ioRef()?.emit("job:status", {
      jobId: job.id,
      executionId: execution.id,
      status: execution.status,
    });
    res.status(202).json(execution);
  } catch (e) {
    next(e);
  }
});

router.post("/:id/stop", async (req, res, next) => {
  try {
    const repo = AppDataSource.getRepository(Job);
    const job = await repo.findOneBy({ id: Number(req.params.id) });
    if (!job) return res.status(404).json({ message: "Job not found" });
    job.status = JobStatus.STOPPED;
    job.updatedBy = req.user!.id;
    await repo.save(job);
    await audit.record(req, "JOB_STOP", "JOB", String(job.id));
    ioRef()?.emit("job:status", { jobId: job.id, status: job.status });
    res.json(job);
  } catch (e) {
    next(e);
  }
});

router.get("/:id/executions", async (req, res, next) => {
  try {
    res.json(
      await AppDataSource.getRepository(Execution).find({
        where: { jobId: Number(req.params.id) },
        order: { createdAt: "DESC" },
        take: 100,
      }),
    );
  } catch (e) {
    next(e);
  }
});

router.get("/executions/:executionId/logs", async (req, res, next) => {
  try {
    res.json(
      await AppDataSource.getRepository(ExecutionLog).find({
        where: { executionId: Number(req.params.executionId) },
        order: { createdAt: "ASC" },
      }),
    );
  } catch (e) {
    next(e);
  }
});

export default router;
