import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from "typeorm";

@Entity("audit_logs")
@Index(["userId", "createdAt"])
export class AuditLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({
    name: "user_id",
    type: "int",
    nullable: true,
  })
  userId!: number | null;

  @Column({ length: 100 })
  action!: string;

  @Column({
    name: "entity_type",
    type: "varchar",
    length: 80,
    nullable: true,
  })
  entityType!: string | null;

  @Column({
    name: "entity_id",
    type: "varchar",
    length: 100,
    nullable: true,
  })
  entityId!: string | null;

  @Column({
    name: "old_values",
    type: "json",
    nullable: true,
  })
  oldValues!: object | null;

  @Column({
    name: "new_values",
    type: "json",
    nullable: true,
  })
  newValues!: object | null;

  @Column({
    name: "ip_address",
    type: "varchar",
    length: 45,
    nullable: true,
  })
  ipAddress!: string | null;

  @Column({
    name: "user_agent",
    type: "text",
    nullable: true,
  })
  userAgent!: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}
