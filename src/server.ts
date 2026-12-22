import "reflect-metadata";
import http from "http";
import { Server } from "socket.io";
import { AppDataSource } from "./database/data-source";
import { app } from "./app";
import { env } from "./config/env";
import { logger } from "./modules/logger/logger";
import { setSocket } from "./realtime/socket";

async function bootstrap() {
  await AppDataSource.initialize();
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: true, credentials: true } });
  
  setSocket(io);
  
  io.on("connection", (socket) => {
    socket.emit("connected", { message: "JobPilot live channel connected" });
    socket.on("subscribe:job", (jobId: number) =>
      socket.join(`job:${Number(jobId)}`),
    );
  });
  
  server.listen(env.port, () =>
    logger.info(`JobPilot API listening on ${env.port}`),
  );
}

bootstrap().catch((error) => {
  logger.error("API startup failed", { error });
  process.exit(1);
});
