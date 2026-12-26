# ExamAI – AI-Powered Secure Proctored Examination System

An AI-powered online examination platform combining secure assessment workflows, facial identity verification, and intelligent remote proctoring.

ExamAI is an MCA major project designed to improve the security, reliability, and accessibility of online examinations. It integrates examination management, question banks, computer vision, facial identity verification, and remote proctoring into a unified platform.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Key Features](#key-features)
3. [System Architecture](#system-architecture)
4. [Technology Stack](#technology-stack)
5. [Project Structure](#project-structure)
6. [Application Workflow](#application-workflow)
7. [Installation and Setup](#installation-and-setup)
8. [Running the Application](#running-the-application)
9. [API Reference](#api-reference)
10. [Security and Privacy](#security-and-privacy)
11. [Sustainable Development Goals](#sustainable-development-goals)
12. [Project Team](#project-team)
13. [Project Status](#project-status)

---

## 1. Project Overview

Traditional online examinations face challenges involving candidate authentication, examination integrity, suspicious activities, and remote supervision.

ExamAI addresses these challenges through:

- Role-based access for students, teachers, and administrators.
- Examination creation and management.
- Question bank and question selection.
- Facial identity enrollment and verification.
- AI-assisted examination proctoring.
- Camera and microphone readiness checks.
- Browser tab-switch and fullscreen monitoring.
- Examination attempt and result management.
- Proctoring violation recording and review.

The system follows a modular architecture consisting of a Next.js frontend, NestJS backend, MongoDB database, and an independent Python-based AI service.

## 2. Key Features

### Student Module
- Student registration and authentication.
- View available and published examinations.
- Pre-examination verification.
- Face identity verification before examination.
- Timed online examination interface.
- Answer submission and attempt tracking.
- Examination result access.

### Teacher Module
- Teacher dashboard.
- Create, configure, and manage examinations.
- Select questions manually from the question bank.
- Configure marks and examination duration.
- Save examinations as drafts or publish them.
- Manage questions and students.
- Review examination results and proctoring activity.

### Administrator Module
- Administrative dashboard.
- Teacher and student management.
- User administration.
- Platform-level management workflows.

### AI-Powered Proctoring
- Face presence detection.
- Multiple-face detection.
- Face positioning and visibility checks.
- Mobile phone and suspicious object detection.
- Browser tab-switch monitoring.
- Fullscreen-exit monitoring.
- Proctoring violation recording.
- Real-time proctoring communication.

### Face Identity Verification
- Student face enrollment.
- Facial feature extraction using InsightFace.
- 512-dimensional facial embeddings.
- AES-256-GCM encryption of stored face embeddings.
- Face similarity verification.
- Short-lived, single-use examination verification tokens.

### AI Service
- Independent Python-based FastAPI service.
- InsightFace-based facial feature extraction.
- OpenCV-based image processing.
- AI service integration with the NestJS backend.
- Dedicated endpoints for face processing and AI operations.

---

## 3. System Architecture

```text
             STUDENT / TEACHER / ADMIN
                        |
                        v
                 NEXT.JS FRONTEND
                React + TypeScript
                        |
                        v
                  NESTJS BACKEND
                  REST API + JWT
                   /          \
                  /            \
                 v              v
           MONGODB ATLAS    FASTAPI AI SERVICE
                                  |
                                  v
                           INSIGHTFACE
                             OPENCV
                                  |
                                  v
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

---

## 4. Technology Stack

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

## 5. Project Structure

```text
examai-ai-examination-system/
│
├── frontend/
│   ├── app/
│   │   ├── admin/
│   │   ├── api/
│   │   ├── student/
│   │   └── teacher/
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
│   │   ├── questions/
│   │   ├── attempts/
│   │   ├── results/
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

---

## 6. Application Workflow

1. The user logs into the platform.
2. The system provides role-specific access to students, teachers, and administrators.
3. Teachers create examinations and configure examination settings.
4. Teachers select questions, assign marks, and publish examinations.
5. Students view available published examinations.
6. Students complete pre-examination camera and microphone checks.
7. Students enroll their facial identity if enrollment has not already been completed.
8. Face verification compares the camera image with the registered facial identity.
9. The backend validates examination verification authorization.
10. An examination attempt is created.
11. Students complete the timed examination.
12. Proctoring services monitor examination activity and record suspicious events.
13. Examination responses are submitted for evaluation.
14. Authorized teachers can review results and recorded proctoring events.

---

## 7. Installation and Setup

### Prerequisites

Install the following:

- Node.js and npm
- Python 3.12
- MongoDB Atlas account or compatible MongoDB deployment
- Git

### Step 1: Clone Repository

```bash
git clone https://github.com/krishnagarg-dev/examai-ai-examination-system.git

cd examai-ai-examination-system
```

### Step 2: Frontend Setup

```bash
cd frontend
npm install
```

Create the environment file:

```text
frontend/.env.local
```

Configure the required frontend environment variables according to the application's API configuration.

Start the frontend:

```bash
npm run dev
```

Frontend URL: `http://localhost:3000`

### Step 3: Backend Setup

Open a separate terminal:

```bash
cd backend
npm install
```

Create:

```text
backend/.env
```

Configure:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
AI_SERVICE_URL=http://127.0.0.1:8001
AI_SERVICE_API_KEY=your_ai_service_api_key
FACE_ENCRYPTION_KEY=your_64_character_hex_encryption_key
```

Configuration:

- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: Authentication secret.
- `AI_SERVICE_URL`: Running AI service URL.
- `AI_SERVICE_API_KEY`: Shared authentication key for backend-to-AI-service communication.
- `FACE_ENCRYPTION_KEY`: A 64-character hexadecimal key representing 32 bytes.

Start the backend:

```bash
npm run start:dev
```

Backend URL: `http://localhost:5000`

### Step 4: AI Service Setup

Open another terminal from the project root:

```bash
cd ai-service
```

Create a virtual environment:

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

AI Service URL: `http://127.0.0.1:8001`

Health check:

```http
GET /health
```

---

## 8. Running the Application

Run all three services simultaneously in separate terminals.

| Service | Port | Start Command |
|---|---:|---|
| Frontend | 3000 | `npm run dev` |
| Backend | 5000 | `npm run start:dev` |
| AI Service | 8001 | `python -m uvicorn main:app --host 127.0.0.1 --port 8001` |

Ensure that the MongoDB connection and environment variables are configured before starting the services.

---

## 9. API Reference

### Backend – Face Identity API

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

## 10. Security and Privacy

ExamAI incorporates several security mechanisms:

- Authentication-protected backend endpoints.
- Role-based access control.
- Encrypted storage of enrolled facial embeddings using AES-256-GCM.
- Short-lived, single-use face verification authorization.
- API key protection for AI service communication.
- Environment variables excluded from version control.
- Server-side validation of examination authorization.

### Important Limitations

Facial recognition verifies identity similarity; it does not independently establish that a camera image is live. The system should not be considered fully resistant to photograph or screen-replay attacks unless additional liveness detection is implemented and validated.

AI-generated proctoring events should be reviewed by authorized faculty and should not automatically be treated as conclusive proof of misconduct.

Pretrained InsightFace model weights may have separate licensing restrictions. Their permitted use should be checked before commercial deployment.

---

## 11. Sustainable Development Goals

This project supports the following United Nations Sustainable Development Goals:

- **SDG 4 – Quality Education:** Supporting accessible and reliable digital assessment workflows.
- **SDG 9 – Industry, Innovation and Infrastructure:** Applying AI and computer vision technologies to educational infrastructure.

---

## 12. Project Team

| Name | Roll Number | Responsibility |
|---|---|---|
| Krishna Garg | 202510116100130 | Team Member |
| Manish Tomar | 202510116100136 | Team Member |

**Section:** C  
**Project Guide:** Dr. Vipin Kumar

---

## 13. Project Status

**MCA Major Project – Under Development**

ExamAI is being developed as an integrated AI-powered examination and remote proctoring platform.

The project combines examination management, facial identity verification, computer vision, and AI-assisted monitoring to improve the reliability of digital assessments.

---

<div align="center">

**ExamAI – AI-Powered Secure Proctored Examination System**

*Making Digital Assessments Smarter, More Secure and More Reliable.*

</div>
