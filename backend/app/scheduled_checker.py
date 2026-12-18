
from datetime import datetime, timezone, timedelta

from . import storage
from .main import evaluate_and_store
from .railradar import get_live_delay


def handler(event, context):
    now = datetime.now(timezone.utc)
    active_window = now - timedelta(minutes=10)

    checked = 0
    live_updated = 0
    live_failed = 0

    for item in storage.list_journeys():
        last_seen = item.get("last_seen_at")

        if not last_seen:
            continue

        if isinstance(last_seen, str):
            last_seen = datetime.fromisoformat(
                last_seen.replace("Z", "+00:00")
            )

        if last_seen.tzinfo is None:
            last_seen = last_seen.replace(tzinfo=timezone.utc)

        if last_seen < active_window:
            continue

        train_number = item["first_train"]["train_number"]

        try:
            delay = get_live_delay(train_number)

            item["first_train"]["delay_minutes"] = delay
            live_updated += 1

        except Exception as error:
            print(
                f"Live update failed for train {train_number}: {error}"
            )
            live_failed += 1

        # Recalculate using the latest available delay.
        evaluate_and_store(item)
        checked += 1

    return {
        "status": "completed",
        "journeys_checked": checked,
        "live_updates": live_updated,
        "live_failures": live_failed
    }
