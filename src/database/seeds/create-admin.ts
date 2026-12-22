import "reflect-metadata";
import bcrypt from "bcryptjs";
import { AppDataSource } from "../data-source";
import { User } from "../../modules/users/User.entity";
import { Role } from "../../common/enums/Role";

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password)
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env");
  await AppDataSource.initialize();

  const repo = AppDataSource.getRepository(User);

  if (await repo.findOneBy({ email })) {
    console.log("Admin already exists");
    process.exit(0);
  }

  await repo.save(
    repo.create({
      email,
      name: "Administrator",
      passwordHash: await bcrypt.hash(password, 12),
      role: Role.ADMIN,
      isActive: true,
    }),
  );

  console.log("Admin created");

  await AppDataSource.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
