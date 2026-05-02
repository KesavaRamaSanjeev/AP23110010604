import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import { configureDefaultLogger, EvaluationLogger } from "logging_middleware";
import { EvaluationClient } from "./clients/evaluationClient.js";
import { getConfig } from "./config.js";
import { SchedulerService } from "./services/schedulerService.js";

const config = getConfig();
const logger = new EvaluationLogger({
  accessToken: config.accessToken,
  baseUrl: config.apiBaseUrl,
  defaultStack: "backend",
  onError: (error, payload) => {
    console.error("Failed to push remote log", error, payload);
  },
});
configureDefaultLogger(logger);

const evaluationClient = new EvaluationClient(config.apiBaseUrl, config.accessToken);
const schedulerService = new SchedulerService();
const app = express();

app.use(express.json());

app.get("/health", (_request: Request, response: Response) => {
  response.status(200).json({ ok: true });
});

app.get("/api/schedule", async (_request: Request, response: Response, next: NextFunction) => {
  try {
    await logger.info("route", "schedule request received");

    const [depots, tasks] = await Promise.all([
      evaluationClient.fetchDepots(),
      evaluationClient.fetchVehicleTasks(),
    ]);

    await logger.info("service", `fetched ${depots.length} depots, ${tasks.length} tasks`);

    const schedules = schedulerService.buildSchedules(depots, tasks);
    await logger.info("service", `built schedules for ${schedules.length} depots`);

    response.status(200).json({
      depotsAnalyzed: depots.length,
      tasksAnalyzed: tasks.length,
      schedules,
    });
  } catch (error) {
    next(error);
  }
});

app.use(async (error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  const message = error instanceof Error ? error.message : "unknown error";

  try {
    await logger.error("handler", `schedule failed: ${message}`.slice(0, 48));
  } catch {
    // Keep the API responsive even if remote logging fails.
  }

  response.status(500).json({
    error: "Internal Server Error",
    message,
  });
});

app.listen(config.port, async () => {
  try {
    await logger.info("service", `scheduler listening on ${config.port}`);
  } catch {
    // Startup should not crash if remote logging is temporarily unavailable.
  }

  console.log(`Vehicle maintenance scheduler listening on port ${config.port}`);
});
