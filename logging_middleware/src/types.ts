export const LOG_STACKS = ["backend", "frontend"] as const;

export const LOG_LEVELS = ["debug", "info", "warn", "error", "fatal"] as const;

export const BACKEND_ONLY_PACKAGES = [
  "cache",
  "controller",
  "cron_job",
  "db",
  "domain",
  "handler",
  "repository",
  "route",
  "service",
] as const;

export const FRONTEND_ONLY_PACKAGES = [
  "api",
  "component",
  "hook",
  "page",
  "state",
  "style",
] as const;

export const SHARED_PACKAGES = ["auth", "config", "middleware", "utils"] as const;

export type LogStack = (typeof LOG_STACKS)[number];
export type LogLevel = (typeof LOG_LEVELS)[number];
export type BackendPackage = (typeof BACKEND_ONLY_PACKAGES)[number];
export type FrontendPackage = (typeof FRONTEND_ONLY_PACKAGES)[number];
export type SharedPackage = (typeof SHARED_PACKAGES)[number];
export type LogPackage = BackendPackage | FrontendPackage | SharedPackage;

export type LogPayload = {
  stack: LogStack;
  level: LogLevel;
  package: LogPackage;
  message: string;
};

export type LoggerConfig = {
  baseUrl?: string;
  accessToken: string;
  defaultStack?: LogStack;
  requestTimeoutMs?: number;
  onError?: (error: unknown, payload: LogPayload) => void;
};

export type LogApiSuccess = {
  logID: string;
  message: string;
};

