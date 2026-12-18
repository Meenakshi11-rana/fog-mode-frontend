
import requests
from urllib.parse import quote
from . import config


BASE_URL = "https://api.railradar.in/v1/trains"


def get_live_delay(train_number: str) -> int:
    """
    Fetch the latest live delay for a train.
    Returns delay in minutes.
    """

    if not config.RAILRADAR_API_KEY:
        raise RuntimeError("RAILRADAR_API_KEY is not configured")

    url = f"{BASE_URL}/{quote(str(train_number), safe='')}/live"

    response = requests.get(
        url,
        headers={
            "Authorization": f"Bearer {config.RAILRADAR_API_KEY}"
        },
        timeout=20,
    )

    response.raise_for_status()

    body = response.json()

    if not body.get("success"):
        raise RuntimeError(
            f"RailRadar API error: {body.get('error', 'Unknown error')}"
        )

    data = body.get("data") or {}

    if not data.get("isLive"):
        raise RuntimeError(
            f"No live tracking available for train {train_number}"
        )

    delay = data.get("delayMinutes")

    if isinstance(delay, bool) or not isinstance(delay, (int, float)):
        raise ValueError("Invalid delay returned by RailRadar")

    if delay < 0:
        raise ValueError("Invalid negative train delay")

    return int(delay)
