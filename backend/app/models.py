from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field

RiskStatus = Literal["SAFE", "WARNING", "AT_RISK"]

class FirstTrain(BaseModel):
    train_number: str
    train_name: str
    from_station: str
    interchange_station: str
    scheduled_arrival: datetime
    delay_minutes: int = Field(default=0, ge=0, le=1440)

class SecondTrain(BaseModel):
    train_number: str
    train_name: str
    from_station: str
    to_station: str
    scheduled_departure: datetime

class JourneyCreate(BaseModel):
    passenger_name: str = "Passenger"
    first_train: FirstTrain
    second_train: SecondTrain
    interchange_minutes: int = Field(default=10, ge=0, le=240)

class DelayUpdate(BaseModel):
    delay_minutes: int = Field(ge=0, le=1440)

class Journey(BaseModel):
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