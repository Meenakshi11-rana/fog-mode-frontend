"""EventBridge scheduled job; safe to invoke independently from the API."""
from datetime import datetime, timezone, timedelta

from . import config, storage
from .journey_service import evaluate_and_store
from .railradar import get_live_status, RailRadarError


def handler(event, context):
    now = datetime.now(timezone.utc)
    active_window = now - timedelta(minutes=config.ACTIVE_JOURNEY_MINUTES)
    checked = live_updated = live_failed = skipped = 0

    for item in storage.list_journeys():
        last_seen = item.get("last_seen_at")
        if not last_seen:
            skipped += 1
            continue
        if isinstance(last_seen, str):
            last_seen = datetime.fromisoformat(last_seen.replace("Z", "+00:00"))
        if last_seen.tzinfo is None:
            last_seen = last_seen.replace(tzinfo=timezone.utc)
        if last_seen < active_window:
            skipped += 1
            continue

        train_number = item["first_train"]["train_number"]
        try:
            live = get_live_status(train_number)
            if not live["is_live"]:
                raise RailRadarError("Provider response is not marked as live.")
            item["first_train"]["delay_minutes"] = live["delay_minutes"]
            item["live_status"] = live
            item["live_error"] = None
            item["data_source"] = "railradar_live"
            item["last_live_update"] = live.get("last_updated_at") or live.get("fetched_at")
            live_updated += 1
        except RailRadarError as error:
            item["live_error"] = str(error)
            if item.get("data_source") == "railradar_live":
                item["data_source"] = "stale_live_data"
            live_failed += 1

        evaluate_and_store(item)
        checked += 1

    return {
        "status": "completed",
        "checked_at": now.isoformat(),
        "journeys_checked": checked,
        "live_updates": live_updated,
        "live_failures": live_failed,
        "skipped_inactive": skipped,
    }
