from datetime import timedelta
from . import config
from .models import JourneyCreate


def assess_connection(data: JourneyCreate) -> dict:
    arrival = data.first_train.scheduled_arrival + timedelta(minutes=data.first_train.delay_minutes)
    departure = data.second_train.scheduled_departure
    # Browser datetime-local values can be naive. If only one side has a timezone,
    # align it to the aware side rather than raising a Python datetime exception.
    if arrival.tzinfo is None and departure.tzinfo is not None:
        arrival = arrival.replace(tzinfo=departure.tzinfo)
    elif departure.tzinfo is None and arrival.tzinfo is not None:
        departure = departure.replace(tzinfo=arrival.tzinfo)

    available = int((departure - arrival).total_seconds() // 60)
    slack = available - data.interchange_minutes

    if slack < config.AT_RISK_SLACK_MINUTES:
        status, message = "AT_RISK", "Your connection is at risk. Check the next available service."
    elif slack <= config.WARNING_SLACK_MINUTES:
        status, message = "WARNING", "Your connection is tight. Keep an eye on train updates."
    else:
        status, message = "SAFE", "You have enough time for the planned connection."

    alternative = None
    if status == "AT_RISK":
        alternative = "Alternative service search is not connected yet; verify the next service with the railway operator."

    return {
        "predicted_arrival": arrival,
        "transfer_minutes_available": available,
        "transfer_slack_minutes": slack,
        "risk_status": status,
        "risk_message": message,
        "alternative_service": alternative,
    }
