from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field, ConfigDict, field_validator

RiskStatus = Literal["SAFE", "WARNING", "AT_RISK"]

class FirstTrain(BaseModel):
    train_number: str = Field(min_length=1, max_length=20)
    train_name: str = Field(min_length=1, max_length=100)
    from_station: str = Field(min_length=1, max_length=100)
    interchange_station: str = Field(min_length=1, max_length=100)
    scheduled_arrival: datetime
    delay_minutes: int = Field(default=0, ge=0, le=1440)

class SecondTrain(BaseModel):
    train_number: str = Field(min_length=1, max_length=20)
    train_name: str = Field(min_length=1, max_length=100)
    from_station: str = Field(min_length=1, max_length=100)
    to_station: str = Field(min_length=1, max_length=100)
    scheduled_departure: datetime

class JourneyCreate(BaseModel):
    passenger_name: str = Field(default="Passenger", max_length=100)
    first_train: FirstTrain
    second_train: SecondTrain
    interchange_minutes: int = Field(default=10, ge=0, le=240)

class DelayUpdate(BaseModel):
    delay_minutes: int = Field(ge=0, le=1440)

class Journey(BaseModel):
    model_config = ConfigDict(extra="ignore")
    journey_id: str
    passenger_name: str
    first_train: FirstTrain
    second_train: SecondTrain
    interchange_minutes: int
    predicted_arrival: datetime
    transfer_minutes_available: int
    transfer_slack_minutes: int
    risk_status: RiskStatus
    risk_message: str
    alternative_service: Optional[str] = None
    last_alerted_status: Optional[RiskStatus] = None
    created_at: datetime
    updated_at: datetime
    data_source: str = "schedule_only"
    live_status: Optional[dict] = None
    live_error: Optional[str] = None


import re


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        import re

        value = value.strip().lower()

        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
            raise ValueError("Enter a valid email address.")

        return value


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=1, max_length=128)
