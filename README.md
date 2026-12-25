# ExamAI – AI-Powered Secure Proctored Examination System

ExamAI is an AI-powered online examination platform designed to make digital assessments more secure, intelligent, and reliable. It combines examination management, AI-assisted proctoring, computer vision, face identity verification, and student assessment workflows.

## Key Features

### Student Module
- Student registration and authentication.
- View available examinations.
- Pre-examination verification.
- Timed online examinations.
- Answer submission and examination tracking.

### Faculty Module
- Create and manage examinations.
- Configure examination settings.
- Generate questions through AI services.
- Manage examination workflows.

### AI-Powered Proctoring
- Face presence and multiple-face detection.
- Face positioning and visibility checks.
- Mobile phone and suspicious object detection.
- Tab-switch and fullscreen-exit monitoring.
- Proctoring violation recording.
- Real-time proctoring events through WebSockets.

### Face Identity Verification
- Student face enrollment.
- Facial feature extraction using InsightFace.
- 512-dimensional face embeddings.
- AES-256-GCM encryption of stored face embeddings.
- Face similarity verification before examination authorization.
- Short-lived, single-use examination verification tokens.

### AI Service
- Python-based FastAPI service.
- InsightFace face recognition.
- OpenCV-based image processing.
- AI service integration with the NestJS backend.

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

## Project Structure

```text
Ai-powered-examination-system/
|
|-- frontend/
|   |-- app/
|   |-- components/
|   |-- context/
|   |-- features/
|   |-- hooks/
|   |-- lib/
|   |-- public/
|   |-- types/
|   |-- package.json
|
|-- backend/
|   |-- src/
|   |   |-- auth/
|   |   |-- users/
|   |   |-- exams/
|   |   |-- attempts/
|   |   |-- proctoring/
|   |   |-- face-identity/
|   |   |-- ai/
|   |   |-- app.module.ts
|   |-- package.json
|
|-- ai-service/
|   |-- main.py
|   |-- requirements.txt
|
|-- README.md
|-- .gitignore
```

## Application Workflow

1. Student logs into the platform.
2. Student completes the pre-examination checks.
3. Student enrolls their face identity if not already enrolled.
4. Face verification compares the live camera image with the enrolled identity.
5. Backend validates the face verification before creating a new examination attempt.
6. Student starts the examination.
7. Proctoring services monitor examination activity.
8. Suspicious events are recorded for review.

## Installation and Setup

### Prerequisites

- Node.js and npm.
- Python 3.12.
- MongoDB Atlas account or compatible MongoDB deployment.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/krishnagarg-dev/examai-ai-examination-system.git
cd examai-ai-examination-system
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:3000

Configure the frontend environment variables in `frontend/.env.local` according to the application configuration.

### 3. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` and configure:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
AI_SERVICE_URL=http://127.0.0.1:8001
AI_SERVICE_API_KEY=your_ai_service_api_key
FACE_ENCRYPTION_KEY=your_64_character_hex_encryption_key
```

The face encryption key must contain 64 hexadecimal characters (32 bytes).

Start the backend:

```bash
npm run start:dev
```

Backend: http://localhost:5000

### 4. AI Service Setup

From the project root:

```bash
cd ai-service
python -m venv venv
```

Activate the environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create `ai-service/.env` and configure the same API key used by the backend:

```env
AI_SERVICE_API_KEY=your_ai_service_api_key
```

Start the AI service from the project root:

```bash
.\ai-service\venv\Scripts\python.exe -m uvicorn main:app --app-dir .\ai-service --host 127.0.0.1 --port 8001
```

AI service: http://127.0.0.1:8001

Health endpoint:

```text
GET /health
```

## Face Identity API

The following authenticated endpoints are provided by the backend:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/face-identity/enroll` | Enroll student face identity |
| POST | `/face-identity/verify` | Verify student identity for an exam |

Both endpoints require an authenticated student session and camera frame data.

## AI Service API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | AI service health check |
| POST | `/v1/face/extract` | Extract face embedding |
| POST | `/v1/face/verify` | Compare live face with reference embedding |
| POST | `/v1/proctoring/inference` | Proctoring inference |
| POST | `/v1/questions/generate` | Question generation endpoint |

## Running All Services

Run each service in a separate terminal:

| Service | Command | Port |
|---|---|---|
| Frontend | `npm run dev` | 3000 |
| Backend | `npm run start:dev` | 5000 |
| AI Service | `uvicorn main:app --app-dir . --host 127.0.0.1 --port 8001` | 8001 |

## Security Considerations

- Authentication-protected backend endpoints.
- Encrypted storage of enrolled face embeddings.
- One-time, expiring face verification authorization.
- API key protection for AI service communication.
- Environment variables excluded from version control.

**Important:** Face recognition is an identity verification mechanism, not proof of liveness. The current implementation should not be treated as fully resistant to photo or screen replay attacks. AI proctoring events should be reviewed by authorized faculty rather than treated as automatic proof of misconduct.

## Project Team

| Name | Roll Number | Role |
|---|---|---|
| Krishna Garg | 202510116100130 | Team Member |
| Manish Tomar | 202510116100136 | Team Member |

**Section:** C  
**Project Guide:** Dr. Vipin Kumar

## Sustainable Development Goals

- SDG 4 – Quality Education.
- SDG 9 – Industry, Innovation and Infrastructure.

## Project Status

MCA Major Project – Under Development.

---

**ExamAI – AI-Powered Secure Proctored Examination System**

