# Logging Middleware

Reusable TypeScript logging client for the evaluation test server.

## Environment

- `LOG_ACCESS_TOKEN`: bearer token from the auth API
- `LOG_BASE_URL`: optional override, defaults to `http://20.207.122.201/evaluation-service`

## Usage

```ts
import { EvaluationLogger } from "./src/index.js";

const logger = new EvaluationLogger({
  accessToken: process.env.LOG_ACCESS_TOKEN ?? "",
  defaultStack: "backend",
});

await logger.info("service", "scheduler request accepted");
await logger.error("db", "database connection failed");
```

## Contract

The exported logger validates the evaluation constraints before calling the API:

- stack: `backend` or `frontend`
- level: `debug`, `info`, `warn`, `error`, `fatal`
- package: restricted to the allowed values from the PDF
