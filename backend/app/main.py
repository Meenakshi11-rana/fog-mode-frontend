from datetime import datetime, timezone
from uuid import uuid4
from fastapi import FastAPI, HTTPException


from .models import JourneyCreate, Journey, DelayUpdate
from .risk import assess_connection
from . import storage
from .notifications import send_alert

app = FastAPI(title="Fog Mode API", description="Simulated train connection risk API", version="1.0.0")

def evaluate_and_store(item: dict) -> dict:
    payload = JourneyCreate(
        passenger_name=item["passenger_name"],
        first_train=item["first_train"],
        second_train=item["second_train"],
        interchange_minutes=item["interchange_minutes"],
    )
    item.update(assess_connection(payload))
    item["updated_at"] = datetime.now(timezone.utc)

    previous = item.get("last_alerted_status")
    if item["risk_status"] != "SAFE" and item["risk_status"] != previous:
        send_alert(
            "Fog Mode: train connection alert",
            f'{item["passenger_name"]}: {item["risk_message"]} '
            f'First train {item["first_train"]["train_number"]}; '
            f'connection train {item["second_train"]["train_number"]}.',
        )
        item["last_alerted_status"] = item["risk_status"]

    storage.save_journey(item)
    return item

@app.get("/health")
def health():
    return {"status": "ok", "service": "Fog Mode API"}

@app.post("/api/journeys", response_model=Journey)
def create_journey(payload: JourneyCreate):
    if payload.first_train.interchange_station.strip().lower() != payload.second_train.from_station.strip().lower():
        raise HTTPException(status_code=400, detail="First train interchange station must match second train's from_station.")

    now = datetime.now(timezone.utc)
    item = {
        "journey_id": str(uuid4()),
        "passenger_name": payload.passenger_name,
        "first_train": payload.first_train.model_dump(),
        "second_train": payload.second_train.model_dump(),
        "interchange_minutes": payload.interchange_minutes,
        "last_alerted_status": None,
        "last_seen_at": now,
        "created_at": now,
        "updated_at": now,
    }
    return Journey.model_validate(evaluate_and_store(item))

@app.get("/api/journeys", response_model=list[Journey])
def get_all_journeys():
    return [Journey.model_validate(item) for item in storage.list_journeys()]

@app.get("/api/journeys/{journey_id}", response_model=Journey)
def get_one_journey(journey_id: str):
    item = storage.get_journey(journey_id)
    if not item:
        raise HTTPException(status_code=404, detail="Journey not found")
    return Journey.model_validate(item)

@app.post("/api/journeys/{journey_id}/simulate-delay", response_model=Journey)
def simulate_delay(journey_id: str, update: DelayUpdate):
    item = storage.get_journey(journey_id)
    if not item:
        raise HTTPException(status_code=404, detail="Journey not found")
    item["first_train"]["delay_minutes"] = update.delay_minutes
    return Journey.model_validate(evaluate_and_store(item))


@app.post("/api/journeys/{journey_id}/heartbeat")
def journey_heartbeat(journey_id: str):
    item = storage.get_journey(journey_id)

    if not item:
        raise HTTPException(status_code=404, detail="Journey not found")

    item["last_seen_at"] = datetime.now(timezone.utc)
    storage.save_journey(item)

    return {"status": "active"}