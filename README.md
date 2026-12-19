# Adaptive AI Interview Simulator (Java + Python PBL Project)

Full-stack adaptive interview preparation platform built around a **Java Spring Boot** REST backend (`backend-java/`), a **Python FastAPI** AI engine (`ai-service-python/`), a **React + TypeScript + Vite** frontend (`src/`), and **PostgreSQL / Supabase** persistence (`supabase/schema.sql`).

An Express runtime (`server.ts`) powers cloud hosting on Render and preview environments without a local JVM—using **Anthropic Claude (`claude-sonnet-5-5`)** as the primary LLM for question generation, structured answer evaluation, adaptive difficulty, and follow-up generation, while retaining **Google Gemini** for TTS audio playback, speech transcription, and webcam framing analysis. It automatically proxies `/api/*` to Java Spring Boot whenever `JAVA_BACKEND_URL` is configured.

---

## Core Architecture

```
Browser (React + TypeScript + Vite + Web Audio / MediaRecorder / Camera)
   |
   +--> Cloud / Render Node Runtime (server.ts - Port 3000)
   |       |-- Anthropic Claude (src/services/claudeService.ts)
   |       |     '-- Opening questions, 5-category rubric grading, adaptive difficulty, follow-ups
   |       |-- Google Gemini
   |       |     '-- Speech transcription, TTS WAV synthesis, webcam posture/gaze framing checks
   |       '-- Supabase PostgreSQL (src/db/sessionStore.ts)
   |
   '--> Optional Local PBL Stack (when JAVA_BACKEND_URL is set)
           |-- Java Spring Boot Backend (backend-java/ - Port 8080)
           '-- Python FastAPI AI Service (ai-service-python/ - Port 8000)
```

---

## Project Structure

```
.
├── backend-java/                    Java 17 + Spring Boot 3.4 REST backend (PBL primary backend)
│   ├── pom.xml
│   └── src/main/java/interview_backend/
│       ├── InterviewBackendApplication.java
│       ├── client/PythonAiClient.java
│       ├── config/CorsConfig.java & WebClientConfig.java
│       ├── controller/InterviewSessionController.java
│       ├── entity/InterviewSessionEntity, QuestionEntity, AnswerEntity
│       ├── model/InterviewSession, InterviewConfig, AnswerEvaluation, SessionFinalReport
│       ├── repository/Spring Data JPA repositories
│       └── service/InterviewSessionService.java
├── ai-service-python/               Python FastAPI AI microservice
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
├── src/                             React + TypeScript + Tailwind CSS frontend
├── supabase/schema.sql              PostgreSQL schema for interview tables
├── server.ts                        Vite dev host + optional JAVA_BACKEND_URL proxy + cloud Node fallback
└── tests/                           Unit tests for adaptive rules and speech pacing
```

---

## Running the College PBL Stack (Java + Python + React)

### 1. Start Python FastAPI AI Service (`http://localhost:8000`)
```bash
cd ai-service-python
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
export GEMINI_API_KEY="your_api_key"
uvicorn main:app --host 0.0.0.0 --port 8000
```

### 2. Start Java Spring Boot Backend (`http://localhost:8080`)
```bash
cd backend-java
export DB_URL="jdbc:postgresql://<supabase-or-local-host>:5432/postgres"
export DB_USER="postgres"
export DB_PASSWORD="your_db_password"
export PYTHON_AI_URL="http://localhost:8000"
mvn spring-boot:run
```

### 3. Start Frontend Connected to Java Backend (`http://localhost:3000`)
```bash
npm install
JAVA_BACKEND_URL=http://127.0.0.1:8080 npm run dev
```

---

## Cloud Preview / Render Node Mode
When running in environments without a JDK/Maven installed (such as Render or AI Studio), leave `JAVA_BACKEND_URL` unset and configure:
- `ANTHROPIC_API_KEY`: Primary LLM key for Claude interview intelligence (`claude-sonnet-5-5`).
- `GEMINI_API_KEY`: Multimodal key for Gemini TTS, audio transcription, and webcam framing checks.
- `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY`: PostgreSQL persistence (optional local fallback when unset).

```bash
npm install
npm run dev      # Runs Express + Vite directly on http://localhost:3000
npm test         # Runs unit tests
npm run lint     # Runs tsc --noEmit
npm run build    # Builds dist/
```

---

## API Endpoints (`/api`)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/interviews/ai-health` | Verify active text provider (`anthropic` / `gemini-fallback`), multimodal models, and storage readiness |
| `POST` | `/api/interview-sessions/start` | Create an interview session and generate the opening question |
| `GET` | `/api/interview-sessions` | List saved interview sessions |
| `GET` | `/api/interview-sessions/{sessionId}` | Retrieve session turns, rubric evaluations, and final report |
| `DELETE` | `/api/interview-sessions/{sessionId}` | Delete a saved interview session |
| `GET` | `/api/interview-sessions/{sessionId}/question` | Fetch the current active question for an in-progress session |
| `POST` | `/api/interview-sessions/{sessionId}/answer` | Grade an answer across five categories and adapt the next question |
| `POST` | `/api/interview-sessions/{sessionId}/complete` | Finalize the session and build the summary report |
| `GET` | `/api/interview-sessions/{sessionId}/audio` | Synthesize interviewer question speech as WAV audio |
| `POST` | `/api/interview-sessions/{sessionId}/transcribe` | Transcribe a candidate audio recording chunk |
| `POST` | `/api/interview-sessions/{sessionId}/visual` | Analyze webcam framing for posture and gaze alignment |
