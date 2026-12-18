from datetime import datetime, timezone

from . import config, storage
from .models import JourneyCreate
from .risk import assess_connection
from .notifications import send_alert


def evaluate_and_store(item: dict) -> dict:
    payload = JourneyCreate(
        passenger_name=item["passenger_name"],
        first_train=item["first_train"],
        second_train=item["second_train"],
        interchange_minutes=item["interchange_minutes"],
    )
    item.update(assess_connection(payload))
    item["updated_at"] = datetime.now(timezone.utc)
    item.setdefault("data_source", "schedule_only")

    previous = item.get("last_alerted_status")
    current = item["risk_status"]
    if current == "SAFE":
        # Reset the transition marker so a later deterioration can alert again.
        item["last_alerted_status"] = "SAFE"
    elif current != previous:
        try:
            delivered = send_alert(
                "Fog Mode: train connection alert",
                f'{item["passenger_name"]}: {item["risk_message"]} '
                f'First train {item["first_train"]["train_number"]}; '
                f'connection train {item["second_train"]["train_number"]}.',
            )
            # In local/demo mode send_alert prints a simulated notification.
            if delivered or not config.AWS_ENABLED or not config.SNS_TOPIC_ARN:
                item["last_alerted_status"] = current
        except Exception as exc:
            # Notifications must not break journey creation or risk assessment.
            print(f"SNS notification failed: {type(exc).__name__}: {exc}")

    storage.save_journey(item)
    return item