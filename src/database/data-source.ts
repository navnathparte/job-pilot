import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "../modules/users/User.entity";
import { JobTemplate } from "../modules/jobs/JobTemplate.entity";
import { Job } from "../modules/jobs/Job.entity";
import { Execution } from "../modules/executions/Execution.entity";
import { ExecutionLog } from "../modules/executions/ExecutionLog.entity";
import { AuditLog } from "../modules/audit/AuditLog.entity";
import { UploadedFile } from "../modules/files/UploadedFile.entity";

export const AppDataSource = new DataSource({
  type: "mysql",
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [
    User,
    JobTemplate,
    Job,
    Execution,
    ExecutionLog,
    AuditLog,
    UploadedFile,
  ],
  migrations: ["dist/database/migrations/*.js"],
  synchronize: process.env.NODE_ENV !== "production",
  logging: process.env.DB_LOGGING === "true",
});
