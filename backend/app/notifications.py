from . import config

def send_alert(subject: str, message: str) -> bool:
    if not config.AWS_ENABLED or not config.SNS_TOPIC_ARN:
        print(f"[LOCAL SNS SIMULATION] {subject}: {message}")
        return False
    import boto3
    boto3.client("sns", region_name=config.AWS_REGION).publish(
        TopicArn=config.SNS_TOPIC_ARN,
        Subject=subject[:100],
        Message=message,
    )
    return True
