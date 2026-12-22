import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from "typeorm";
@Entity("uploaded_files")
export class UploadedFile {
  @PrimaryGeneratedColumn() id!: number;

  @Column({ name: "original_name", length: 255 })
  originalName!: string;

  @Column({ name: "stored_name", length: 255 })
  storedName!: string;

  @Column({ length: 20 })
  mimeType!: string;

  @Column({ type: "bigint" })
  size!: string;

  @Column({ name: "uploaded_by" })
  uploadedBy!: number;

  @Column({ name: "archive_path", type: "text", nullable: true })
  archivePath!: string | null;

  @Column({ name: "archived_at", type: "datetime", nullable: true })
  archivedAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;
}
