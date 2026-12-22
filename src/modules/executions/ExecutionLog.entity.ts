import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from "typeorm";
@Entity("job_execution_logs")
@Index(["executionId", "createdAt"])
export class ExecutionLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: "execution_id" })
  executionId!: number;

  @Column({ length: 20, default: "info" })
  level!: string;

  @Column({ type: "text" })
  message!: string;

  @Column({ type: "json", nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt!: Date;
}
