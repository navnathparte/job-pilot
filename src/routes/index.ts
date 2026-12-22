import { Router } from "express";
import auth from "../modules/auth/auth.routes";
import jobs from "../modules/jobs/jobs.routes";
import files from "../modules/files/files.routes";
import audit from "../modules/audit/audit.routes";
import users from "../modules/users/users.routes";

const router = Router();

router.use("/auth", auth);
router.use("/jobs", jobs);
router.use("/files", files);
router.use("/audit", audit);
router.use("/users", users);
router.get("/health", (_req, res) =>
  res.json({
    success: true,
    message: "JobPilot API is healthy",
    timestamp: new Date().toISOString(),
  }),
);

export default router;
