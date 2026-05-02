import {
  BACKEND_ONLY_PACKAGES,
  FRONTEND_ONLY_PACKAGES,
  LOG_LEVELS,
  LOG_STACKS,
  LogPayload,
  SHARED_PACKAGES,
} from "./types.js";

const backendPackages = new Set<string>([...BACKEND_ONLY_PACKAGES, ...SHARED_PACKAGES]);
const frontendPackages = new Set<string>([...FRONTEND_ONLY_PACKAGES, ...SHARED_PACKAGES]);

export function validatePayload(payload: LogPayload): void {
  if (!LOG_STACKS.includes(payload.stack)) {
    throw new Error(`Invalid stack "${payload.stack}".`);
  }

  if (!LOG_LEVELS.includes(payload.level)) {
    throw new Error(`Invalid level "${payload.level}".`);
  }

  if (!payload.message.trim()) {
    throw new Error("Message must not be empty.");
  }

  if (payload.message.length > 48) {
    throw new Error("Message must be at most 48 characters.");
  }

  if (payload.stack === "backend" && !backendPackages.has(payload.package)) {
    throw new Error(`Package "${payload.package}" is not allowed for backend logs.`);
  }

  if (payload.stack === "frontend" && !frontendPackages.has(payload.package)) {
    throw new Error(`Package "${payload.package}" is not allowed for frontend logs.`);
  }
}
