# ExamAI – AI-Powered Secure Proctored Examination System

**An AI-powered online examination platform combining secure assessment workflows, facial identity verification, and intelligent remote proctoring.**

ExamAI is an MCA major project designed to improve the security, reliability, and accessibility of online examinations. The platform integrates examination management, AI-assisted proctoring, computer vision, and facial identity verification into a unified examination system.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Key Features](#key-features)
3. [System Architecture](#system-architecture)
4. [Technology Stack](#technology-stack)
5. [Project Structure](#project-structure)
6. [Application Workflow](#application-workflow)
7. [Installation and Setup](#installation-and-setup)
8. [API Reference](#api-reference)
9. [Security Considerations](#security-considerations)
10. [Sustainable Development Goals](#sustainable-development-goals)
11. [Project Team](#project-team)
12. [Project Status](#project-status)

---

## Project Overview

Traditional online examinations face challenges involving candidate authentication, examination integrity, suspicious activities, and remote supervision.

ExamAI addresses these challenges through:

- Role-based examination workflows.
- AI-assisted examination management.
- Facial identity enrollment and verification.
- Computer vision-based proctoring.
- Real-time monitoring and violation recording.
- Secure communication between application services.

The system follows a modular architecture consisting of a Next.js frontend, NestJS backend, MongoDB database, and an independent Python-based AI service.

## Key Features

### 1. Student Module
- Student registration and authentication.
- View available examinations.
- Pre-examination verification.
- Timed online examinations.
- Answer submission and examination tracking.

### 2. Faculty Module
- Create and manage examinations.
- Configure examination settings.
- Generate questions through AI services.
- Manage examination workflows.

### 3. AI-Powered Proctoring
- Face presence and multiple-face detection.
- Face positioning and visibility checks.
- Mobile phone and suspicious object detection.
- Browser tab-switch monitoring.
- Fullscreen-exit monitoring.
- Proctoring violation recording.
- Real-time proctoring events through WebSockets.

### 4. Face Identity Verification
- Student face enrollment.
- Facial feature extraction using InsightFace.
- 512-dimensional facial embeddings.
- AES-256-GCM encryption of stored face embeddings.
- Face similarity verification.
- Short-lived, single-use examination verification tokens.

### 5. AI Service
- Independent Python-based FastAPI service.
- InsightFace-based facial feature extraction.
- OpenCV-based image processing.
- AI service integration with the NestJS backend.
- Dedicated endpoints for face processing and AI operations.

---

## System Architecture

```text
                 STUDENT / FACULTY / ADMIN
                            |
                            v
                  NEXT.JS FRONTEND
                 React + TypeScript
                            |
                            v
                   NESTJS BACKEND
                  REST API + JWT
                     /       \
                    /         \
                   v           v
             MONGODB ATLAS   FASTAPI AI SERVICE
                                  |
                           INSIGHTFACE / OPENCV
                                  |
                           FACE VERIFICATION
```

### Architecture Components

| Component | Responsibility |
|---|---|
| Frontend | User interface and examination workflows |
| Backend | Authentication, APIs, examination logic and proctoring coordination |
| Database | Persistent application and examination data |
| AI Service | Facial feature extraction and AI processing |
| WebSockets | Real-time proctoring communication |

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js, NestJS 11 |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, Passport |
| AI Service | Python, FastAPI |
| Face Recognition | InsightFace, ONNX Runtime |
| Computer Vision | OpenCV |
| Real-time Communication | Socket.IO / WebSockets |
| Version Control | Git, GitHub |

---

## Project Structure

```text
Ai-powered-examination-system/
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── context/
│   ├── features/
│   ├── hooks/
│   ├── lib/
│   ├── public/
│   ├── types/
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── exams/
│   │   ├── attempts/
│   │   ├── proctoring/
│   │   ├── face-identity/
│   │   ├── ai/
│   │   └── app.module.ts
│   └── package.json
│
├── ai-service/
│   ├── main.py
│   └── requirements.txt
│
├── README.md
└── .gitignore
```

## Application Workflow

1. The student logs into the examination platform.
2. The student views and selects an available examination.
3. Pre-examination checks are completed.
4. The student's face identity is enrolled if enrollment has not already been completed.
5. Face verification compares the camera image with the enrolled facial identity.
6. The backend validates the verification authorization.
7. A new examination attempt is created.
8. The student completes the timed examination.
9. Proctoring services monitor examination activity and record suspicious events.
10. Authorized faculty can review the recorded proctoring events.

---

## Installation and Setup

### Prerequisites

Ensure the following tools are installed:

- Node.js and npm
- Python 3.12
- MongoDB Atlas account or compatible MongoDB deployment
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/krishnagarg-dev/examai-ai-examination-system.git

cd examai-ai-examination-system
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Configure the required frontend environment variables in:

```text
frontend/.env.local
```

Start the development server:

```bash
npm run dev
```

Frontend: `http://localhost:3000`

### 3. Backend Setup

Open a separate terminal:

```bash
cd backend
npm install
```

Create the environment file:

```text
backend/.env
```

Configure the following variables:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
AI_SERVICE_URL=http://127.0.0.1:8001
AI_SERVICE_API_KEY=your_ai_service_api_key
FACE_ENCRYPTION_KEY=your_64_character_hex_encryption_key
```

**Important configuration requirements:**

- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: Secure authentication secret.
- `AI_SERVICE_URL`: URL of the running AI service.
- `AI_SERVICE_API_KEY`: Shared authentication key for backend-to-AI-service communication.
- `FACE_ENCRYPTION_KEY`: A 64-character hexadecimal key representing 32 bytes.

Start the backend:

```bash
npm run start:dev
```

Backend: `http://localhost:5000`

### 4. AI Service Setup

Open another terminal from the project root:

```bash
cd ai-service
```

Create a Python virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create:

```text
ai-service/.env
```

Configure:

```env
AI_SERVICE_API_KEY=your_ai_service_api_key
```

Use the same API key configured in the backend.

Start the AI service:

```bash
python -m uvicorn main:app --host 127.0.0.1 --port 8001
```

AI Service: `http://127.0.0.1:8001`

Health check:

```http
GET /health
```

---

## API Reference

### Backend – Face Identity API

The following authenticated endpoints are implemented:

| Method | Endpoint | Description |
|---|---|---|
| POST | `/face-identity/enroll` | Enroll a student's face identity |
| POST | `/face-identity/verify` | Verify a student's face identity |

Both endpoints require an authenticated student session and camera frame data.

### AI Service API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | AI service health check |
| POST | `/v1/face/extract` | Extract facial embeddings |
| POST | `/v1/face/verify` | Compare facial embeddings |
| POST | `/v1/proctoring/inference` | Perform proctoring inference |
| POST | `/v1/questions/generate` | Question generation endpoint |

---

## Running All Services

Run all three services simultaneously in separate terminals.

| Service | Port | Start Command |
|---|---:|---|
| Frontend | 3000 | `npm run dev` |
| Backend | 5000 | `npm run start:dev` |
| AI Service | 8001 | `python -m uvicorn main:app --host 127.0.0.1 --port 8001` |

## Security Considerations

ExamAI incorporates several security mechanisms:

- Authentication-protected backend endpoints.
- Encrypted storage of enrolled facial embeddings using AES-256-GCM.
- Short-lived, single-use face verification authorization.
- API key protection for AI service communication.
- Environment variables excluded from version control.
- Server-side validation of examination authorization.

**Important limitations:**

Facial recognition verifies identity similarity; it does not independently establish that a camera image is live. The current implementation should not be considered fully resistant to photograph or screen-replay attacks.

Similarly, AI-generated proctoring events should be reviewed by authorized faculty and should not automatically be treated as conclusive proof of misconduct.

Pretrained InsightFace model weights may have separate licensing restrictions. Their permitted use should be checked before any commercial deployment.

---

## Sustainable Development Goals

This project supports the following United Nations Sustainable Development Goals:

- **SDG 4 – Quality Education:** Supporting accessible and reliable digital assessment workflows.
- **SDG 9 – Industry, Innovation and Infrastructure:** Applying AI and computer vision technologies to educational infrastructure.

---

## Project Team

| Name | Roll Number | Responsibility |
|---|---|---|
| Krishna Garg | 202510116100130 | Team Member |
| Manish Tomar | 202510116100136 | Team Member |

**Section:** C  
**Project Guide:** Dr. Vipin Kumar

---

## Project Status

**MCA Major Project – Under Development**

ExamAI is being developed as an integrated AI-powered examination and remote proctoring platform.

---

<div align="center">

**ExamAI – AI-Powered Secure Proctored Examination System**

*Making Digital Assessments Smarter, More Secure and More Reliable.*

</div>
