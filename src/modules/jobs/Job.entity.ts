import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";

import { JobStatus } from "../../common/enums/JobStatus";
import { JobTemplate } from "./JobTemplate.entity";

@Entity("jobs")
@Index(["templateId", "status"])
export class Job {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "template_id", type: "int" })
  templateId!: number;

  @ManyToOne(() => JobTemplate, {
    nullable: false,
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "template_id" })
  template!: JobTemplate;

  @Column({ length: 150 })
  name!: string;

  @Column({ name: "cron_expression", length: 100 })
  cronExpression!: string;

  @Column({ type: "json", nullable: true })
  parameters!: Record<string, unknown> | null;

  @Column({
    type: "enum",
    enum: JobStatus,
    default: JobStatus.STOPPED,
  })
  status!: JobStatus;

  @Column({ name: "no_overlap", type: "boolean", default: true })
  noOverlap!: boolean;

  @Column({ name: "last_run_at", type: "datetime", nullable: true })
  lastRunAt!: Date | null;

  @Column({ name: "next_run_at", type: "datetime", nullable: true })
  nextRunAt!: Date | null;

  @Column({ name: "created_by", type: "int" })
  createdBy!: number;

  @Column({
    name: "updated_by",
    type: "int",
    nullable: true,
  })
  updatedBy!: number | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
