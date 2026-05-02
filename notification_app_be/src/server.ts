import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import { configureDefaultLogger, EvaluationLogger } from "logging_middleware";
import { EvaluationClient } from "./clients/evaluationClient.js";
import { getConfig } from "./config.js";
import { PriorityService } from "./services/priorityService.js";

const config = getConfig();
const logger = new EvaluationLogger({
  accessToken: config.accessToken,
  baseUrl: config.apiBaseUrl,
  defaultStack: "backend",
  onError: (error, payload) => {
    console.error("Remote log failed", error, payload);
  },
});
configureDefaultLogger(logger);

const evaluationClient = new EvaluationClient(config.apiBaseUrl, config.accessToken);
const priorityService = new PriorityService();
const app = express();

app.use(express.json());

app.get("/health", (_request: Request, response: Response) => {
  response.status(200).json({ ok: true });
});

app.get("/api/notifications/priority", async (_request: Request, response: Response, next: NextFunction) => {
  try {
    await logger.info("route", "priority request received");
    const notifications = await evaluationClient.fetchNotifications();
    await logger.info("service", `got ${notifications.length} notifications`);

    const topNotifications = priorityService.getTopNotifications(notifications, 10);
    await logger.info("service", "built top 10 notifications");

    response.status(200).json({
      totalNotifications: notifications.length,
      topCount: topNotifications.length,
      topNotifications,
    });
  } catch (error) {
    next(error);
  }
});

app.use(async (error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  const message = error instanceof Error ? error.message : "unknown error";

  try {
    await logger.error("handler", `priority failed: ${message}`.slice(0, 48));
  } catch {
    // Keep error handling resilient even if remote logging fails.
  }

  response.status(500).json({
    error: "Internal Server Error",
    message,
  });
});

app.listen(config.port, async () => {
  try {
    await logger.info("service", `notif app on ${config.port}`);
  } catch {
    // Startup should continue even if remote logging is unavailable.
  }

  console.log(`Notification backend listening on port ${config.port}`);
});
