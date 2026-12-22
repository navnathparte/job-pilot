import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";

import { ExecutionStatus } from "../../common/enums/JobStatus";

@Entity("job_executions")
@Index(["jobId", "status"])
export class Execution {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "job_id", type: "int" })
  jobId!: number;

  @Column({
    type: "enum",
    enum: ExecutionStatus,
    default: ExecutionStatus.QUEUED,
  })
  status!: ExecutionStatus;

  @Column({ name: "attempt_no", type: "int", default: 0 })
  attemptNo!: number;

  @Column({ name: "max_attempts", type: "int", default: 3 })
  maxAttempts!: number;

  @Column({ name: "trigger_type", length: 30, default: "MANUAL" })
  triggerType!: string;

  @Column({
    name: "requested_by",
    type: "int",
    nullable: true,
  })
  requestedBy!: number | null;

  @Column({ name: "started_at", type: "datetime", nullable: true })
  startedAt!: Date | null;

  @Column({ name: "finished_at", type: "datetime", nullable: true })
  finishedAt!: Date | null;

  @Column({ name: "error_message", type: "text", nullable: true })
  errorMessage!: string | null;

  @Column({ type: "json", nullable: true })
  result!: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
