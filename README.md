
# AgroGuard

AgroGuard is a mobile application designed to help farmers detect crop diseases early using on-device AI and context-aware risk analysis.

## Prerequisites

- **Node.js**: v18+
- **Python**: 3.10+
- **Expo Go**: Installed on a physical Android device.
- **Git**

## Project Structure

- `agrogaurd/`: React Native (Expo) frontend application.
- `backend/`: Python FastAPI backend service.

## Setup Instructions

### 1. Backend Setup

The backend provides weather data, risk analysis, and advisory services.

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```
3.  Run the server:
    ```bash
    uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
    ```
    *Note: Using `--host 0.0.0.0` makes the server accessible to other devices on the network.*

### 2. Frontend Setup

1.  Navigate to the app directory:
    ```bash
    cd agrogaurd
    ```
2.  Install dependencies:
    ```bash
    npm install

    npm install --legacy-peer-deps ( if npm install gives error)

    ```
3.  **Configure API IP Address**:
    - Find your computer's local IPv4 address (run `ipconfig` on Windows).
    - Open `src/services/api/ApiClient.ts`.
    - Update the `API_BASE_URL` with your IP:
      ```typescript
      const API_BASE_URL = 'http://<YOUR_IPV4_ADDRESS>:8000/api';
      ```

4.  Start the development server:
    ```bash
    npm start
    ```
    - Press `a` to open in Android Emulator (if set up).
    - Or scan the QR code with the **Expo Go** app on your physical Android device.

## Features

- **Offline-First Detection**: Captures images and runs (mocked) inference locally.
- **Weather Integration**: Fetches real-time (mocked) weather conditions.
- **Risk Analysis**: Calculates disease risk based on weather parameters.
- **Advisory System**: Provides specific, actionable advice for detected diseases.

## Troubleshooting

- **"Network Error" or "Offline" Status**:
    - Ensure your phone and computer are on the **same Wi-Fi network**.
    - Verify the `API_BASE_URL` in `ApiClient.ts` matches your computer's IP.
    - Check if the backend server is running.
    - Check if Windows Firewall is blocking port 8000.

- **Expo Go Issues**:
    - Clear Expo cache: `npx expo start -c`.
