export {
  BACKEND_ONLY_PACKAGES,
  FRONTEND_ONLY_PACKAGES,
  LOG_LEVELS,
  LOG_STACKS,
  SHARED_PACKAGES,
} from "./types.js";
export type {
  BackendPackage,
  FrontendPackage,
  LogApiSuccess,
  LogLevel,
  LoggerConfig,
  LogPackage,
  LogPayload,
  LogStack,
  SharedPackage,
} from "./types.js";
export { EvaluationLogger } from "./logger.js";

import { EvaluationLogger } from "./logger.js";
import { LogApiSuccess, LogLevel, LogPackage, LogStack } from "./types.js";

let defaultLogger: EvaluationLogger | null = null;

export function configureDefaultLogger(logger: EvaluationLogger): void {
  defaultLogger = logger;
}

// Matches the PDF wording directly while still reusing the logger class.
export async function Log(
  stack: LogStack,
  level: LogLevel,
  logPackage: LogPackage,
  message: string,
): Promise<LogApiSuccess> {
  if (!defaultLogger) {
    throw new Error("Default logger is not configured.");
  }

  return defaultLogger.log(stack, level, logPackage, message);
}
