import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AppDataSource } from "../../database/data-source";
import { User } from "../users/User.entity";
import { AuditService } from "../audit/Audit.service";
import { authenticate } from "../../common/middleware/auth";
import { env } from "../../config/env";

const router = Router();

const audit = new AuditService();

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password)
      return res
        .status(400)
        .json({ message: "email and password are required" });
    const user = await AppDataSource.getRepository(User)
      .createQueryBuilder("u")
      .addSelect("u.passwordHash")
      .where("u.email = :email", { email })
      .getOne();
    if (
      !user ||
      !user.isActive ||
      !(await bcrypt.compare(password, user?.passwordHash ?? ""))
    ) {
      await audit.record(req, "LOGIN_FAILED", "USER");
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"] },
    );
    req.user = { id: user.id, email: user.email, role: user.role };
    await audit.record(req, "LOGIN", "USER", String(user.id));
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (e) {
    next(e);
  }
});

router.get("/me", authenticate, (req, res) => res.json({ user: req.user }));

export default router;
