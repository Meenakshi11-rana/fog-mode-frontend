from typing import Optional
from . import config

_MEMORY: dict[str, dict] = {}


def _table():
    import boto3
    return boto3.resource("dynamodb", region_name=config.AWS_REGION).Table(config.DYNAMODB_TABLE)


def _serialize(value):
    from datetime import datetime
    from decimal import Decimal
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, float):
        return Decimal(str(value))
    if isinstance(value, dict):
        return {k: _serialize(v) for k, v in value.items() if v is not None}
    if isinstance(value, list):
        return [_serialize(v) for v in value]
    return value


def save_journey(item: dict) -> None:
    if config.AWS_ENABLED:
        _table().put_item(Item=_serialize(item))
    else:
        _MEMORY[item["journey_id"]] = item


def get_journey(journey_id: str) -> Optional[dict]:
    if config.AWS_ENABLED:
        return _table().get_item(Key={"journey_id": journey_id}, ConsistentRead=True).get("Item")
    return _MEMORY.get(journey_id)


def list_journeys() -> list[dict]:
    if not config.AWS_ENABLED:
        return list(_MEMORY.values())
    table = _table()
    items = []
    response = table.scan()
    items.extend(response.get("Items", []))
    while response.get("LastEvaluatedKey"):
        response = table.scan(ExclusiveStartKey=response["LastEvaluatedKey"])
        items.extend(response.get("Items", []))
    return items
