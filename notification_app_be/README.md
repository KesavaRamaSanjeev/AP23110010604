# Notification App Backend

Backend service for the notification evaluation stages.

## Environment

- `EVAL_ACCESS_TOKEN`: bearer token from the auth API
- `EVAL_API_BASE_URL`: optional override, defaults to `http://20.207.122.201/evaluation-service`
- `PORT`: optional, defaults to `3002`

## Endpoints

- `GET /health`
- `GET /api/notifications/priority`

## Notes

- Fetches notifications from the provided protected API.
- Computes a top-10 priority inbox using type weights and recency.
- Reuses the shared `logging_middleware` package.
