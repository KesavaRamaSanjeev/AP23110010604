import { LogApiSuccess, LoggerConfig, LogLevel, LogPackage, LogPayload, LogStack } from "./types.js";
import { validatePayload } from "./validation.js";

const DEFAULT_BASE_URL = "http://20.207.122.201/evaluation-service";
const DEFAULT_TIMEOUT_MS = 5000;

export class EvaluationLogger {
  private readonly baseUrl: string;
  private readonly accessToken: string;
  private readonly defaultStack: LogStack;
  private readonly requestTimeoutMs: number;
  private readonly onError?: LoggerConfig["onError"];

  constructor(config: LoggerConfig) {
    this.baseUrl = config.baseUrl ?? DEFAULT_BASE_URL;
    this.accessToken = config.accessToken;
    this.defaultStack = config.defaultStack ?? "backend";
    this.requestTimeoutMs = config.requestTimeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.onError = config.onError;
  }

  async log(
    stack: LogStack,
    level: LogLevel,
    logPackage: LogPackage,
    message: string,
  ): Promise<LogApiSuccess> {
    const payload: LogPayload = {
      stack,
      level,
      package: logPackage,
      message,
    };

    validatePayload(payload);

    try {
      return await this.postLog(payload);
    } catch (error) {
      this.onError?.(error, payload);
      throw error;
    }
  }

  async debug(logPackage: LogPackage, message: string, stack = this.defaultStack): Promise<LogApiSuccess> {
    return this.log(stack, "debug", logPackage, message);
  }

  async info(logPackage: LogPackage, message: string, stack = this.defaultStack): Promise<LogApiSuccess> {
    return this.log(stack, "info", logPackage, message);
  }

  async warn(logPackage: LogPackage, message: string, stack = this.defaultStack): Promise<LogApiSuccess> {
    return this.log(stack, "warn", logPackage, message);
  }

  async error(logPackage: LogPackage, message: string, stack = this.defaultStack): Promise<LogApiSuccess> {
    return this.log(stack, "error", logPackage, message);
  }

  async fatal(logPackage: LogPackage, message: string, stack = this.defaultStack): Promise<LogApiSuccess> {
    return this.log(stack, "fatal", logPackage, message);
  }

  private async postLog(payload: LogPayload): Promise<LogApiSuccess> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.requestTimeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}/logs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.accessToken}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(`Log API failed with status ${response.status}: ${responseText}`);
      }

      return JSON.parse(responseText) as LogApiSuccess;
    } finally {
      clearTimeout(timeout);
    }
  }
}

