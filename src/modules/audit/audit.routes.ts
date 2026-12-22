import { Router } from "express";
import { AppDataSource } from "../../database/data-source";
import { AuditLog } from "./AuditLog.entity";
import { authenticate, allowRoles } from "../../common/middleware/auth";
import { Role } from "../../common/enums/Role";
const router = Router();
router.use(authenticate, allowRoles(Role.ADMIN));
router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page ?? 1));
    res.json(
      await AppDataSource.getRepository(AuditLog).find({
        order: { createdAt: "DESC" },
        skip: (page - 1) * 50,
        take: 50,
      }),
    );
  } catch (e) {
    next(e);
  }
});
export default router;
