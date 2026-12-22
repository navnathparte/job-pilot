import { Role } from "../enums/Role";
declare global {
  namespace Express {
    interface Request {
      user?: { id: number; email: string; role: Role };
    }
  }
}
export {};
