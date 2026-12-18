
from typing import Optional
from botocore.exceptions import ClientError

from . import config

_MEMORY_USERS: dict[str, dict] = {}


def _table():
    import boto3
    return boto3.resource(
        "dynamodb",
        region_name=config.AWS_REGION
    ).Table(config.USERS_TABLE)


def get_user(email: str) -> Optional[dict]:
    email = email.strip().lower()

    if not config.AWS_ENABLED:
        return _MEMORY_USERS.get(email)

    response = _table().get_item(
        Key={"email": email},
        ConsistentRead=True
    )
    return response.get("Item")


def create_user(user: dict) -> bool:
    email = user["email"].strip().lower()
    user["email"] = email

    if not config.AWS_ENABLED:
        if email in _MEMORY_USERS:
            return False
        _MEMORY_USERS[email] = user
        return True

    try:
        _table().put_item(
            Item=user,
            ConditionExpression="attribute_not_exists(email)"
        )
        return True

    except ClientError as exc:
        if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
            return False
        raise
