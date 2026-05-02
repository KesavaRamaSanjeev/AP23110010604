type NotificationConfig = {
  port: number;
  apiBaseUrl: string;
  accessToken: string;
};

function readRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function getConfig(): NotificationConfig {
  return {
    port: process.env.PORT?.trim() ? Number(process.env.PORT) : 3002,
    apiBaseUrl: process.env.EVAL_API_BASE_URL?.trim() || "http://20.207.122.201/evaluation-service",
    accessToken: readRequiredEnv("EVAL_ACCESS_TOKEN"),
  };
}

