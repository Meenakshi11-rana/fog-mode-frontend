"""RailRadar live train client.

The API key is read only from the backend environment. Never send it to the browser.
"""
from __future__ import annotations

from datetime import datetime, timezone
from threading import Lock
from time import monotonic
from urllib.parse import quote

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

from . import config

_cache: dict[str, tuple[float, dict]] = {}
_cache_lock = Lock()


class RailRadarError(RuntimeError):
    """Safe, user-facing RailRadar integration error."""


def _session() -> requests.Session:
    retry = Retry(
        total=2,
        connect=2,
        read=1,
        status=2,
        backoff_factor=0.4,
        status_forcelist=(429, 500, 502, 503, 504),
        allowed_methods=frozenset({"GET"}),
        respect_retry_after_header=True,
        raise_on_status=False,
    )
    session = requests.Session()
    session.mount("https://", HTTPAdapter(max_retries=retry))
    return session


def get_live_status(train_number: str, *, use_cache: bool = True) -> dict:
    """Return normalized live data and provenance, or raise RailRadarError."""
    key = str(train_number).strip()
    if not key:
        raise ValueError("train_number is required")
    try:
        api_key = config.get_railradar_api_key()
    except RuntimeError as exc:
        raise RailRadarError(str(exc)) from exc
    if not api_key:
        raise RailRadarError("RailRadar is not configured: set RAILRADAR_API_KEY or RAILRADAR_SECRET_ARN.")

    now = monotonic()
    if use_cache:
        with _cache_lock:
            cached = _cache.get(key)
            if cached and now - cached[0] < config.RAILRADAR_CACHE_SECONDS:
                return {**cached[1], "cache_hit": True}

    url = f"{config.RAILRADAR_BASE_URL}/v1/trains/{quote(key, safe='')}/live"
    try:
        response = _session().get(
            url,
            headers={"Authorization": f"Bearer {api_key}", "Accept": "application/json"},
            timeout=config.RAILRADAR_TIMEOUT_SECONDS,
        )
    except requests.RequestException as exc:
        raise RailRadarError(f"RailRadar network request failed: {type(exc).__name__}") from exc

    if response.status_code in (401, 403):
        raise RailRadarError("RailRadar rejected the API key. Check the key and account permissions.")
    if response.status_code == 404:
        raise RailRadarError(f"RailRadar has no live record for train {key}.")
    if response.status_code == 429:
        raise RailRadarError("RailRadar rate limit reached. Try again later.")
    if response.status_code >= 500:
        raise RailRadarError(f"RailRadar is temporarily unavailable (HTTP {response.status_code}).")
    try:
        response.raise_for_status()
        body = response.json()
    except (requests.HTTPError, ValueError) as exc:
        raise RailRadarError("RailRadar returned an invalid response.") from exc

    if not isinstance(body, dict) or not body.get("success"):
        error = body.get("error", "Provider reported an unsuccessful response") if isinstance(body, dict) else "Invalid response"
        raise RailRadarError(f"RailRadar error: {error}")

    data = body.get("data") or {}
    if not isinstance(data, dict):
        raise RailRadarError("RailRadar response data was not an object.")
    delay = data.get("delayMinutes")
    if isinstance(delay, bool) or not isinstance(delay, (int, float)) or delay < 0:
        raise RailRadarError("RailRadar returned an invalid delay value.")

    is_live = bool(data.get("isLive"))
    updated = data.get("lastUpdatedAt")
    result = {
        "train_number": key,
        "delay_minutes": int(delay),
        "is_live": is_live,
        "tracking_mode": data.get("trackingMode"),
        "last_updated_at": updated,
        "source": "railradar_live" if is_live else "railradar_non_live",
        "fetched_at": datetime.now(timezone.utc).isoformat(),
        "cache_hit": False,
        "raw_summary": {
            k: data.get(k) for k in ("currentStation", "nextStation", "eta", "lastUpdatedAt", "trackingMode")
            if data.get(k) is not None
        },
    }
    with _cache_lock:
        _cache[key] = (now, result)
    return result


def get_live_delay(train_number: str) -> int:
    """Backward-compatible helper used by existing scheduled jobs."""
    status = get_live_status(train_number)
    if not status["is_live"]:
        raise RailRadarError(f"No live tracking available for train {train_number}.")
    return status["delay_minutes"]
