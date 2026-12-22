import { Router } from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import ExcelJS from "exceljs";
import { AppDataSource } from "../../database/data-source";
import { UploadedFile } from "./UploadedFile.entity";
import { authenticate } from "../../common/middleware/auth";
import { env } from "../../config/env";
import { AuditService } from "../audit/Audit.service";
const router = Router();
router.use(authenticate);
const audit = new AuditService();
fs.mkdirSync(env.uploadDir, { recursive: true });

const upload = multer({
  dest: env.uploadDir,

  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
  },

  fileFilter: (_req, file, cb) => {
    const allowedExtensions = /\.(xlsx|xls|csv)$/i;
    const isAllowed = allowedExtensions.test(file.originalname);

    if (!isAllowed) {
      return cb(new Error("Only Excel/CSV files are allowed"));
    }

    cb(null, true);
  },
});

router.post("/upload", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: "file is required" });
    const row = AppDataSource.getRepository(UploadedFile).create({
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype,
      size: String(req.file.size),
      uploadedBy: req.user!.id,
      archivePath: null,
      archivedAt: null,
    });
    await AppDataSource.getRepository(UploadedFile).save(row);
    await audit.record(req, "FILE_UPLOAD", "FILE", String(row.id));
    res.status(201).json(row);
  } catch (e) {
    next(e);
  }
});

router.get("/:id/preview", async (req, res, next) => {
  try {
    const file = await AppDataSource.getRepository(UploadedFile).findOneBy({
      id: Number(req.params.id),
    });
    if (!file) return res.status(404).json({ message: "File not found" });
    const p = file.archivePath ?? path.join(env.uploadDir, file.storedName);
    if (!fs.existsSync(p))
      return res.status(404).json({
        message:
          "Stored file unavailable; archive preview is not yet implemented for this file",
      });
    const wb = new ExcelJS.Workbook();
    if (file.originalName.toLowerCase().endsWith(".csv"))
      await wb.csv.readFile(p);
    else await wb.xlsx.readFile(p);
    const ws = wb.worksheets[0];
    const rows: any[] = [];
    ws.eachRow({ includeEmpty: false }, (row) => {
      if (rows.length < 101) rows.push(row.values);
    });
    res.json({
      file: file.originalName,
      worksheet: ws.name,
      rows,
      previewLimit: 100,
    });
  } catch (e) {
    next(e);
  }
});

export default router;
