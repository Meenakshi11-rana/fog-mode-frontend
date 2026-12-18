# Fog Mode backend — upgraded API

FastAPI backend for railway connection-risk monitoring. Existing frontend routes and request/response shapes are preserved; new live-data endpoints and operational metadata are additive.

## What is implemented

- Existing journey create/read, delay simulation, and heartbeat routes.
- RailRadar live status client using `GET /v1/trains/{train_number}/live` and server-side Bearer authentication.
- `GET /api/journeys/{journey_id}/live-status` to inspect provider status without changing the journey.
- `POST /api/journeys/{journey_id}/refresh` to fetch live delay, update the first train, recalculate risk, and persist the result.
- Short in-process cache, bounded request timeout, retry handling for transient HTTP failures/rate limits, and clearer provider errors.
- Data provenance fields (`data_source`, `live_status`, `live_error`) so simulated/schedule-only data is not presented as live.
- Configurable risk thresholds and CORS.
- SNS errors are isolated from journey creation/risk calculation; SAFE status resets the alert transition marker.
- AWS Lambda handler for both Function URL/API Gateway and EventBridge scheduled invocations.
- Unit/API tests with a mocked RailRadar provider.

## Local run (Windows PowerShell)

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env; keep AWS_ENABLED=false for local development.
uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000/docs`.

Run tests:

```powershell
pytest -q
```

## RailRadar setup and verification

1. Obtain an API key from your RailRadar account/dashboard.
2. Set `RAILRADAR_API_KEY` in the backend `.env` for local testing. In AWS, you can instead set `RAILRADAR_SECRET_ARN` to a Secrets Manager secret containing either the raw key string or JSON such as `{"api_key":"..."}`.
3. Keep the key out of React/Vite variables, Git, browser requests, and screenshots.
4. Create a journey with a supported train number.
5. Call `GET /api/system/status` and confirm `railradar_configured` is `true`.
6. Call `GET /api/journeys/{journey_id}/live-status`. A successful provider response should report `is_live: true`.
7. Call `POST /api/journeys/{journey_id}/refresh`. The returned journey should have `data_source: "railradar_live"` and the refreshed delay.

A configured key alone does **not** prove the provider is returning live data. A supported train, valid account permissions/quota, and a successful live response are required. If the provider returns non-live data or an error, the API reports it rather than labelling the journey live.

## AWS deployment (preserve the existing Function URL)

The frontend currently targets the existing Lambda Function URL in `src/App.jsx`. Keep that URL unchanged when updating the Lambda code.

### Lambda package

Build the deployment ZIP from the **contents** of the `backend` directory, so `app/` and `lambda_function/` are at the ZIP root. Do not zip the parent folder itself.

Configure:
- Runtime: Python 3.12 (or a runtime supported by the pinned dependencies).
- Handler: `lambda_function.handler.handler`.
- Architecture: match your existing Lambda architecture.
- Function URL: retain the existing URL and configure CORS there as well.
- Environment: copy values from `.env.example`; set `AWS_ENABLED=true`, `AWS_REGION=ap-southeast-2`, your real `DYNAMODB_TABLE`, `SNS_TOPIC_ARN`, `RAILRADAR_API_KEY` (or `RAILRADAR_SECRET_ARN`), and `CORS_ORIGINS` to your deployed frontend origin.

Install dependencies into the deployment package using a Linux-compatible build environment matching Lambda. For example, use an AWS CloudShell or Amazon Linux build environment; do not package a Windows virtual environment.

### IAM permissions

The Lambda execution role needs:
- `dynamodb:GetItem`, `dynamodb:PutItem`, `dynamodb:Scan` on the configured table.
- `sns:Publish` on the configured SNS topic, if alerts are enabled.
- `secretsmanager:GetSecretValue` on the configured secret, only if using `RAILRADAR_SECRET_ARN`.
- CloudWatch Logs permissions.

Do not put AWS access keys in the ZIP. Use the Lambda execution role. Prefer AWS Secrets Manager for the RailRadar key in production; if using Lambda environment variables, restrict who can read/update the function configuration.

### EventBridge scheduled monitoring

Create an EventBridge Scheduler/rule to invoke this same Lambda on your chosen interval. The event must be a scheduled EventBridge event; the handler routes it to `app.scheduled_checker.handler`. The checker processes journeys with a recent heartbeat and attempts to refresh live data.

For a production-scale system, replace the DynamoDB full-table `Scan` with a GSI designed around active journeys/next-check time, and add a DLQ/alarm for failed scheduled invocations. The current Scan implementation is suitable for a small hackathon demo, not an unlimited journey volume.

## API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/api/system/status` | Safe configuration status (never returns key) |
| POST | `/api/journeys` | Create journey |
| GET | `/api/journeys` | List journeys |
| GET | `/api/journeys/{id}` | Read journey |
| POST | `/api/journeys/{id}/simulate-delay` | Demo delay simulation |
| GET | `/api/journeys/{id}/live-status` | Fetch live provider status |
| POST | `/api/journeys/{id}/refresh` | Refresh live delay and recalculate risk |
| POST | `/api/journeys/{id}/heartbeat` | Mark journey active |

## Important limitations (do not overclaim in a hackathon demo)

- The risk engine is an explainable rule-based baseline, not a trained machine-learning prediction model. It uses transfer slack thresholds configurable through environment variables.
- Live delay for the **first train** is integrated. The second train's live departure status is not yet incorporated into the risk calculation.
- Weather/fog visibility data is not yet integrated.
- Alternative service output is an honest placeholder, not a live timetable recommendation.
- The scheduled checker uses a DynamoDB Scan. Add a GSI before scaling.
- Provider availability, data coverage, quota, and freshness depend on the RailRadar account and response. Display the `last_updated_at`/`fetched_at` provenance in a production UI.
- This system is a hackathon prototype, not an official railway alerting service. Verify critical travel decisions with the railway operator.

## Configuration reference

See `.env.example`. The RailRadar API key must remain server-side.
