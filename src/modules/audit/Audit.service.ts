import { AppDataSource } from "../../database/data-source";
import { AuditLog } from "./AuditLog.entity";
import { Request } from "express";
export class AuditService {
  private repo = AppDataSource.getRepository(AuditLog);
  async record(
    req: Request,
    action: string,
    entityType?: string,
    entityId?: string,
    oldValues?: object,
    newValues?: object,
  ) {
    const row = this.repo.create({
      userId: req.user?.id ?? null,
      action,
      entityType: entityType ?? null,
      entityId: entityId ?? null,
      oldValues: oldValues ?? null,
      newValues: newValues ?? null,
      ipAddress: req.ip,
      userAgent: req.get("user-agent") ?? null,
    });
    await this.repo.save(row);
  }
}
