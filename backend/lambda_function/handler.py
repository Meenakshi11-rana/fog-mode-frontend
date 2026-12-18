"""AWS Lambda entry point.

Configure the Lambda handler as lambda_function.handler.handler.
- Function URL/API Gateway events are handled by Mangum.
- EventBridge scheduled events run the journey checker.
"""
from mangum import Mangum
from app.main import app
from app.scheduled_checker import handler as scheduled_handler

_asgi_handler = Mangum(app, lifespan="off")


def handler(event, context):
    if isinstance(event, dict) and "requestContext" in event:
        return _asgi_handler(event, context)
    if isinstance(event, dict) and (
        event.get("source") == "aws.events"
        or event.get("detail-type") == "Scheduled Event"
    ):
        return scheduled_handler(event, context)
    # Permit manual/test invocation of the scheduled checker.
    if isinstance(event, dict) and event.get("job") == "scheduled_checker":
        return scheduled_handler(event, context)
    return {
        "statusCode": 400,
        "body": '{"error":"Unsupported Lambda event. Use Function URL or EventBridge schedule."}',
    }
