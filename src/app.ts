import express from "express";
import cors from "cors";
import routes from "./routes";
import { env } from "./config/env";
export const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(env.apiPrefix, routes);
app.use(
  (
    err: any,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(err);
    res
      .status(500)
      .json({
        message:
          process.env.NODE_ENV === "production"
            ? "Internal server error"
            : err.message,
      });
  },
);
