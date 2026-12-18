import os
from dotenv import load_dotenv

load_dotenv()

def _bool(name: str, default: bool = False) -> bool:
    return os.getenv(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}

AWS_ENABLED = _bool("AWS_ENABLED", False)
AWS_REGION = os.getenv("AWS_REGION", "ap-southeast-2")
DYNAMODB_TABLE = os.getenv("DYNAMODB_TABLE", "FogModeJourneys")
SNS_TOPIC_ARN = os.getenv("SNS_TOPIC_ARN", "")
RAILRADAR_API_KEY = os.getenv("RAILRADAR_API_KEY", "")
RAILRADAR_SECRET_ARN = os.getenv("RAILRADAR_SECRET_ARN", "")
_secret_key_cache = None


def get_railradar_api_key() -> str:
    """Resolve a direct env key or fetch a Secrets Manager secret lazily."""
    global _secret_key_cache
    if RAILRADAR_API_KEY:
        return RAILRADAR_API_KEY
    if not RAILRADAR_SECRET_ARN:
        return ""
    if _secret_key_cache:
        return _secret_key_cache
    try:
        import json
        import boto3
        secret = boto3.client("secretsmanager", region_name=AWS_REGION).get_secret_value(
            SecretId=RAILRADAR_SECRET_ARN
        ).get("SecretString", "")
        try:
            parsed = json.loads(secret)
            if isinstance(parsed, dict):
                secret = parsed.get("api_key") or parsed.get("RAILRADAR_API_KEY") or ""
        except ValueError:
            pass
        _secret_key_cache = str(secret).strip()
        return _secret_key_cache
    except Exception as exc:
        raise RuntimeError("Unable to retrieve the RailRadar secret from AWS Secrets Manager.") from exc
RAILRADAR_BASE_URL = os.getenv("RAILRADAR_BASE_URL", "https://api.railradar.in").rstrip("/")
RAILRADAR_TIMEOUT_SECONDS = float(os.getenv("RAILRADAR_TIMEOUT_SECONDS", "8"))
RAILRADAR_CACHE_SECONDS = int(os.getenv("RAILRADAR_CACHE_SECONDS", "45"))
CORS_ORIGINS = [x.strip() for x in os.getenv("CORS_ORIGINS", "*").split(",") if x.strip()]
AT_RISK_SLACK_MINUTES = int(os.getenv("AT_RISK_SLACK_MINUTES", "10"))
WARNING_SLACK_MINUTES = int(os.getenv("WARNING_SLACK_MINUTES", "20"))
ACTIVE_JOURNEY_MINUTES = int(os.getenv("ACTIVE_JOURNEY_MINUTES", "10"))

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "")
JWT_ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
USERS_TABLE = os.getenv("USERS_TABLE", "FogModeUsers")