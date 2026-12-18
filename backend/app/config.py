
import os
from dotenv import load_dotenv

load_dotenv()

AWS_ENABLED = os.getenv("AWS_ENABLED", "false").lower() == "true"
AWS_REGION = os.getenv("AWS_REGION", "ap-southeast-2")
DYNAMODB_TABLE = os.getenv("DYNAMODB_TABLE", "FogModeJourneys")
SNS_TOPIC_ARN = os.getenv("SNS_TOPIC_ARN", "")
RAILRADAR_API_KEY = os.getenv("RAILRADAR_API_KEY", "")