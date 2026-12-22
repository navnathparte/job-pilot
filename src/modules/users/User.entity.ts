import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from "typeorm";
import { Role } from "../../common/enums/Role";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ unique: true, length: 190 }) email!: string;
  @Column({ name: "password_hash", select: false }) passwordHash!: string;
  @Column({ length: 120 }) name!: string;
  @Column({ type: "enum", enum: Role, default: Role.USER }) role!: Role;
  @Column({ default: true }) isActive!: boolean;
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;
}