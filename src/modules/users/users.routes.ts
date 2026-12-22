import { Router } from "express";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../../database/data-source";
import { User } from "./User.entity";
import { Role } from "../../common/enums/Role";
import { authenticate, allowRoles } from "../../common/middleware/auth";
import { AuditService } from "../audit/Audit.service";
const router = Router();

router.use(authenticate, allowRoles(Role.ADMIN));

const audit = new AuditService();

router.get("/", async (_req, res, next) => {
  try {
    res.json(
      await AppDataSource.getRepository(User).find({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      }),
    );
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || ![Role.ADMIN, Role.USER].includes(role))
      return res
        .status(400)
        .json({ message: "name, email, password and valid role required" });
    const repo = AppDataSource.getRepository(User);
    const user = repo.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role,
      isActive: true,
    });
    await repo.save(user);
    await audit.record(req, "USER_CREATE", "USER", String(user.id), undefined, {
      email,
      role,
    });
    res.status(201).json({ id: user.id, name, email, role });
  } catch (e) {
    next(e);
  }
});

router.patch("/:id/active", async (req, res, next) => {
  try {
    const repo = AppDataSource.getRepository(User);
    const user = await repo.findOneBy({ id: Number(req.params.id) });
    if (!user) return res.status(404).json({ message: "User not found" });
    user.isActive = Boolean(req.body.isActive);
    await repo.save(user);
    await audit.record(
      req,
      "USER_STATUS_UPDATE",
      "USER",
      String(user.id),
      undefined,
      { isActive: user.isActive },
    );
    res.json({ id: user.id, isActive: user.isActive });
  } catch (e) {
    next(e);
  }
});

export default router;
