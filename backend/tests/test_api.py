
from fastapi.testclient import TestClient

from app.main import app
from app import storage, user_storage, config

client = TestClient(app)


def setup_function():
    # Keep tests isolated from real AWS resources.
    config.AWS_ENABLED = False
    storage._MEMORY.clear()
    user_storage._MEMORY_USERS.clear()


def sample_payload():
    return {
        "passenger_name": "Test Passenger",
        "first_train": {
            "train_number": "12001",
            "train_name": "First Express",
            "from_station": "Delhi",
            "interchange_station": "Agra Cantt",
            "scheduled_arrival": "2026-12-20T10:00:00+05:30",
            "delay_minutes": 0
        },
        "second_train": {
            "train_number": "12002",
            "train_name": "Second Express",
            "from_station": "Agra Cantt",
            "to_station": "Bhopal",
            "scheduled_departure": "2026-12-20T10:45:00+05:30"
        },
        "interchange_minutes": 10
    }


def authenticated_headers():
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test Passenger",
            "email": "test@example.com",
            "password": "TestPassword123"
        }
    )

    assert response.status_code == 201

    token = response.json()["access_token"]

    return {"Authorization": f"Bearer {token}"}


def test_create_journey_and_simulate_delay():
    headers = authenticated_headers()

    created = client.post(
        "/api/journeys",
        json=sample_payload(),
        headers=headers
    )

    assert created.status_code == 200
    journey = created.json()
    assert journey["risk_status"] == "SAFE"
    assert journey["data_source"] == "schedule_only"

    changed = client.post(
        f"/api/journeys/{journey['journey_id']}/simulate-delay",
        json={"delay_minutes": 40},
        headers=headers
    )

    assert changed.status_code == 200
    assert changed.json()["risk_status"] == "AT_RISK"
    assert changed.json()["data_source"] == "simulation"


def test_station_mismatch_rejected():
    headers = authenticated_headers()

    body = sample_payload()
    body["second_train"]["from_station"] = "Different Station"

    response = client.post(
        "/api/journeys",
        json=body,
        headers=headers
    )

    assert response.status_code == 400


def test_live_refresh_uses_provider_and_persists(monkeypatch):
    headers = authenticated_headers()

    created_response = client.post(
        "/api/journeys",
        json=sample_payload(),
        headers=headers
    )

    assert created_response.status_code == 200
    created = created_response.json()

    def fake_live(train_number):
        assert train_number == "12001"

        return {
            "train_number": train_number,
            "delay_minutes": 35,
            "is_live": True,
            "tracking_mode": "test",
            "last_updated_at": "2026-12-20T04:00:00Z",
            "source": "railradar_live",
            "fetched_at": "2026-12-20T04:01:00Z",
            "cache_hit": False,
            "raw_summary": {}
        }

    monkeypatch.setattr("app.main.get_live_status", fake_live)

    response = client.post(
        f"/api/journeys/{created['journey_id']}/refresh",
        headers=headers
    )

    assert response.status_code == 200
    assert response.json()["first_train"]["delay_minutes"] == 35
    assert response.json()["data_source"] == "railradar_live"


def test_system_status_does_not_expose_secret():
    response = client.get("/api/system/status")

    assert response.status_code == 200
    assert "RAILRADAR_API_KEY" not in response.text
