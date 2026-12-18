# 🌫️ Fog Mode – Smart Train Connection Risk Predictor

**A winter travel assistance application that helps railway passengers predict the risk of missing connecting trains due to delays caused by dense fog.**

## 🌐 Live Application

https://fog-mode.amplify.app/

## 🚆 Problem Statement

During winter, dense fog can disrupt railway schedules and cause train delays. Passengers travelling with connecting trains may miss their next train when their first train arrives late.

Without knowing the delay risk in advance, passengers can face unexpected travel disruptions and inconvenience.

## 💡 Our Solution

Fog Mode helps passengers understand the risk of missing their connecting train.

Users can enter their train journey details, simulate possible delays, and check whether their connecting train is safe or at risk.

## ✨ Features

- Create train journeys.
- Enter first train arrival and connecting train departure times.
- Calculate the interchange buffer.
- Simulate train delays.
- Refresh first-train delay from RailRadar when configured.
- Show whether journey data is schedule-only, simulated, or provider-sourced.
- Assess connecting train risk.
- Store journey details in a cloud database.
- Access the application through a publicly hosted website.

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- CSS

### Backend
- Python
- FastAPI
- AWS Lambda

### AWS Services
- **AWS Amplify:** Frontend hosting and deployment.
- **AWS Lambda:** Serverless backend execution.
- **Amazon DynamoDB:** Journey data storage.
- **AWS Lambda Function URL:** Backend API access.

## ☁️ AWS Architecture

1. Users access Fog Mode through the AWS Amplify-hosted frontend.
2. The React application sends API requests to AWS Lambda.
3. AWS Lambda runs the FastAPI backend.
4. The backend calculates connection risk using scheduled timings, simulated delays, or the latest first-train delay fetched from RailRadar when configured.
5. Journey information is stored in Amazon DynamoDB.
6. The frontend displays the updated journey and risk status.

## 📂 Project Structure

```text
fog-mode-frontend/
│
├── public/
├── src/
│   ├── App.jsx
│   ├── App.css
│   └── main.jsx
│
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

## 🚀 Run Locally

Clone the repository:

```bash
git clone https://github.com/Meenakshi11-rana/fog-mode-frontend.git
```

Navigate into the project:

```bash
cd fog-mode-frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

## 🔮 Future Enhancements

- Live departure status for the connecting train and timetable-backed alternative services.
- Live weather and fog condition integration.
- Validated predictive delay modelling using historical train data and weather/visibility signals.
- Passenger notifications and alternative journey suggestions.
- Support for multiple connecting trains.

## 🎯 Project Goal

To make winter railway travel more predictable and less stressful by helping passengers anticipate connection risks before they miss their trains.

---

**Built for a winter-themed AWS hackathon.**
