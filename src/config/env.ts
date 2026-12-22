import dotenv from "dotenv";
dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3000),
  apiPrefix: process.env.API_PREFIX ?? "/api/v1",
  jwtSecret: process.env.JWT_SECRET ?? "dev-only-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "8h",
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB ?? 25),
  uploadDir: process.env.UPLOAD_DIR ?? "storage/uploads",
  archiveDir: process.env.ARCHIVE_DIR ?? "storage/archives",
  workerPollMs: Number(process.env.WORKER_POLL_MS ?? 2000),
  maxJobRetries: Number(process.env.MAX_JOB_RETRIES ?? 3),
  retryDelayMs: Number(process.env.RETRY_DELAY_MS ?? 60000),
};
