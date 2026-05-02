# Vehicle Maintenance Scheduler

Backend microservice for the evaluation problem that selects the highest-impact set of tasks per depot within the available mechanic-hour budget.

## Environment

- `EVAL_ACCESS_TOKEN`: bearer token from the auth API
- `EVAL_API_BASE_URL`: optional override, defaults to `http://20.207.122.201/evaluation-service`
- `PORT`: optional, defaults to `3001`

## Endpoints

- `GET /health`
- `GET /api/schedule`

## Notes

- Uses the shared `logging_middleware` package for evaluation-compliant logging.
- Uses a 0/1 knapsack dynamic programming approach for each depot.
