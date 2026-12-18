
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware

from . import config, storage
from .models import JourneyCreate, Journey, DelayUpdate
from .risk import assess_connection
from .railradar import get_live_status, RailRadarError
from .journey_service import evaluate_and_store
from .auth import get_current_user
from .auth_routes import router as auth_router


app = FastAPI(
    title="Fog Mode API",
    description="Rail connection protection API.",
    version="2.1.0",
)

app.include_router(auth_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


def get_owned_journey(journey_id: str, user_email: str) -> dict:
    item = storage.get_journey(journey_id)

    if not item or item.get("owner_email") != user_email:
        raise HTTPException(
            status_code=404,
            detail="Journey not found.",
        )

    return item


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "Fog Mode API",
        "version": "2.1.0",
    }


@app.get("/api/system/status")
def system_status():
    return {
        "aws_storage_enabled": config.AWS_ENABLED,
        "railradar_configured": bool(
            config.RAILRADAR_API_KEY or config.RAILRADAR_SECRET_ARN
        ),
        "railradar_base_url": config.RAILRADAR_BASE_URL,
        "data_note": "Live train data requires a valid RailRadar key and supported train.",
    }


@app.post("/api/journeys", response_model=Journey)
def create_journey(
    payload: JourneyCreate,
    user_email: str = Depends(get_current_user),
):
    if (
        payload.first_train.interchange_station.strip().casefold()
        != payload.second_train.from_station.strip().casefold()
    ):
        raise HTTPException(
            status_code=400,
            detail="First train interchange station must match second train's from_station.",
        )

    now = datetime.now(timezone.utc)

    item = {
        "journey_id": str(uuid4()),
        "owner_email": user_email,
        "passenger_name": payload.passenger_name,
        "first_train": payload.first_train.model_dump(),
        "second_train": payload.second_train.model_dump(),
        "interchange_minutes": payload.interchange_minutes,
        "last_alerted_status": None,
        "last_seen_at": now,
        "created_at": now,
        "updated_at": now,
        "data_source": "schedule_only",
        "live_status": None,
        "live_error": None,
    }

    return Journey.model_validate(evaluate_and_store(item))


@app.get("/api/journeys", response_model=list[Journey])
def get_all_journeys(
    user_email: str = Depends(get_current_user),
):
    items = storage.list_journeys()

    return [
        Journey.model_validate(item)
        for item in items
        if item.get("owner_email") == user_email
    ]


@app.get("/api/journeys/{journey_id}", response_model=Journey)
def get_one_journey(
    journey_id: str,
    user_email: str = Depends(get_current_user),
):
    item = get_owned_journey(journey_id, user_email)
    return Journey.model_validate(item)


@app.post("/api/journeys/{journey_id}/simulate-delay", response_model=Journey)
def simulate_delay(
    journey_id: str,
    update: DelayUpdate,
    user_email: str = Depends(get_current_user),
):
    item = get_owned_journey(journey_id, user_email)

    item["first_train"]["delay_minutes"] = update.delay_minutes
    item["data_source"] = "simulation"
    item["live_error"] = None

    return Journey.model_validate(evaluate_and_store(item))


@app.get("/api/journeys/{journey_id}/live-status")
def live_status(
    journey_id: str,
    user_email: str = Depends(get_current_user),
):
    item = get_owned_journey(journey_id, user_email)

    try:
        result = get_live_status(
            item["first_train"]["train_number"]
        )

        item["first_train"]["delay_minutes"] = result["delay_minutes"]

        journey_data = JourneyCreate.model_validate(item)
        risk_result = assess_connection(journey_data)

        item.update(risk_result)
        item["data_source"] = "railradar_live"
        item["live_status"] = result
        item["live_error"] = None
        item["updated_at"] = datetime.now(timezone.utc)

        storage.save_journey(item)

        return {
            "journey_id": journey_id,
            **result,
            **risk_result,
            "data_source": "railradar_live",
            "updated_at": item["updated_at"],
        }

    except RailRadarError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc


@app.post("/api/journeys/{journey_id}/refresh", response_model=Journey)
def refresh_journey(
    journey_id: str,
    user_email: str = Depends(get_current_user),
):
    item = get_owned_journey(journey_id, user_email)

    try:
        live = get_live_status(
            item["first_train"]["train_number"]
        )

        if not live["is_live"]:
            item["live_status"] = live
            item["live_error"] = "Provider response is not marked as live."
            storage.save_journey(item)

            raise HTTPException(
                status_code=502,
                detail=item["live_error"],
            )

        item["first_train"]["delay_minutes"] = live["delay_minutes"]
        item["live_status"] = live
        item["live_error"] = None
        item["data_source"] = "railradar_live"
        item["last_live_update"] = (
            live.get("last_updated_at") or live.get("fetched_at")
        )

        return Journey.model_validate(evaluate_and_store(item))

    except RailRadarError as exc:
        item["live_error"] = str(exc)

        if item.get("data_source") == "railradar_live":
            item["data_source"] = "stale_live_data"

        storage.save_journey(item)

        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc


@app.post("/api/journeys/{journey_id}/heartbeat")
def journey_heartbeat(
    journey_id: str,
    user_email: str = Depends(get_current_user),
):
    item = get_owned_journey(journey_id, user_email)

    item["last_seen_at"] = datetime.now(timezone.utc)
    storage.save_journey(item)

    return {"status": "active"}
