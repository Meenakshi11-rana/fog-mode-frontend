# Fog Mode – Team Setup Guide

## 1. Project Overview

Fog Mode is a train connection monitoring application consisting of:

- **Frontend:** React + Vite
- **Backend:** Python + FastAPI
- **Database:** AWS DynamoDB (optional for local testing)
- **Notifications:** AWS SNS
- **Live train updates:** RailRadar API

## 2. Requirements

Install these before starting:

- Node.js and npm
- Python 3.12
- Visual Studio Code (recommended)

Check installations:

```powershell
node --version
npm --version
python --version
```

## 3. Extract the Project

Extract `Fog-Mode-Team.zip`.

Open the extracted `fog-mode-frontend` folder in VS Code.

Project structure:

```text
fog-mode-frontend/
├── src/
├── public/
├── backend/
│   └── app/
├── package.json
├── package-lock.json
└── TEAM_SETUP.md
```

## 4. Run the Frontend

Open a terminal in the main project folder.

Install dependencies:

```powershell
npm install
```

Start the frontend:

```powershell
npm run dev
```

Open the localhost URL displayed in the terminal, usually:

```text
http://localhost:5173
```

## 5. Run the Backend

Open a second terminal.

Navigate to the backend folder:

```powershell
cd backend
```

Create a virtual environment:

```powershell
py -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install Python dependencies:

```powershell
python -m pip install -r app\requirements.txt
```

Create the environment file:

```powershell
Copy-Item .env.example .env
```

For local testing, keep:

```env
AWS_ENABLED=false
AWS_REGION=ap-southeast-2
DYNAMODB_TABLE=FogModeJourneys
SNS_TOPIC_ARN=
RAILRADAR_API_KEY=
RAILRADAR_SECRET_ARN=
```

For live train data, add your RailRadar API key to the backend `.env` only. Never add it to React/Vite variables. After creating a journey, test `GET /api/journeys/{journey_id}/live-status` and `POST /api/journeys/{journey_id}/refresh` from `/docs`.

Do not share API keys or AWS credentials.

Start the backend:

```powershell
uvicorn app.main:app --reload
```

Backend API:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

## 6. Connect Frontend and Backend

The frontend API URL must point to the backend you want to use.

For local backend testing, configure the frontend API URL as:

```text
http://127.0.0.1:8000
```

If the frontend cannot connect, check the API URL and backend CORS configuration.

## 7. Important Notes

- Run frontend and backend in separate terminals.
- Keep the backend virtual environment inside the backend folder.
- Never upload `.env` files containing secrets.
- `.env.example` is only a configuration template.
- AWS DynamoDB and SNS require separate AWS configuration.
- Live train tracking requires a valid RailRadar API key and a supported train.
- Local in-memory storage is used when `AWS_ENABLED=false`. Data may not persist after restarting the backend.

## 8. Useful Commands

Frontend:

```powershell
npm install
npm run dev
```

Backend:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload
```

---

**Fog Mode – Train Connection Risk Monitoring**
