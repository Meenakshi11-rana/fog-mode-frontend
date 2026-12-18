# Fog Mode Backend MVP

Simulated two-train connection-risk API built with FastAPI. Train data is simulated, not live railway data.

## Run locally (Windows PowerShell)

```powershell
cd fog_mode_backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs

Keep `AWS_ENABLED=false` for the first demo. The API uses in-memory storage and prints simulated SNS alerts in the terminal.

## Create a demo journey

```powershell
$body = @{
  passenger_name = "Demo Passenger"
  first_train = @{
    train_number = "12001"
    train_name = "Demo Express"
    from_station = "New Delhi"
    interchange_station = "Agra Cantt"
    scheduled_arrival = "2026-12-17T18:00:00+05:30"
    delay_minutes = 0
  }
  second_train = @{
    train_number = "12002"
    train_name = "Connection Express"
    from_station = "Agra Cantt"
    to_station = "Bhopal"
    scheduled_departure = "2026-12-17T18:45:00+05:30"
  }
  interchange_minutes = 10
} | ConvertTo-Json -Depth 5

$j = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/api/journeys -ContentType "application/json" -Body $body
$j | ConvertTo-Json -Depth 8
```

Simulate a 40-minute delay:

```powershell
$id = $j.journey_id
$delay = @{ delay_minutes = 40 } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8000/api/journeys/$id/simulate-delay" -ContentType "application/json" -Body $delay | ConvertTo-Json -Depth 8
```

## Optional AWS setup

1. Create DynamoDB table `FogModeJourneys`, partition key `journey_id` (String).
2. Create an SNS topic and subscribe a verified email.
3. Set `AWS_ENABLED=true`, `AWS_REGION`, `DYNAMODB_TABLE`, and `SNS_TOPIC_ARN` in `.env`.
4. Configure AWS credentials using an AWS CLI profile or an attached IAM role. Never put access keys in source code.
5. Deploy `lambda_function/handler.py` as a Python Lambda function and invoke it periodically with EventBridge. Its role needs DynamoDB Scan/UpdateItem and SNS Publish permissions.

Risk thresholds are demo defaults: AT_RISK under 10 minutes of transfer slack; WARNING 10–20 minutes; SAFE over 20 minutes. Tune these before any real-world use.