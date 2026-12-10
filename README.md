# Adaptive Technical Interview Simulator

Full-stack adaptive interview practice platform built with React, TypeScript, Express, and Supabase PostgreSQL. Originally designed around a polyglot Java Spring Boot + Python FastAPI architecture (`public/assets/aistudio/`), this production web implementation consolidates adaptive question generation, structured rubric grading, speech transcription, text-to-speech playback, and webcam alignment checks into a single deployable Node.js service.

---

## Core Architecture

```
Browser (React + Vite + Web Audio / MediaRecorder / Camera)
   |
   v
Express API Server (server.ts)
   |-- Adaptive Question & Rubric Engine (src/utils/adaptiveRules.ts)
   |-- Multimodal Inference (@google/genai)
   |-- Speech Coaching & Filler Analysis (src/utils/speechCoaching.ts)
   v
Persistence Layer (src/db/sessionStore.ts)
   |-- Supabase PostgreSQL (interview_sessions, interview_questions,
   |                        interview_answers, interview_visual_analyses)
   '-- Local JSON fallback when Supabase credentials are omitted
```

### Adaptive Flow (`3` to `10` Questions)
1. **Session Start (`POST /api/interview-sessions/start`)**: Validates candidate role, starting difficulty (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`), and optional resume summary; generates Question 1 and allocates the next `session_id` in parallel.
2. **Multimodal Answering**: Candidates can type or record spoken answers via `MediaRecorder`. Audio waveforms are rendered with the Web Audio `AnalyserNode`, transcribed via `/transcribe`, and analyzed client-side for speaking rate (WPM) and filler words.
3. **Structured Evaluation (`POST /api/interview-sessions/:id/answer`)**: Evaluates overall score, relevance, and technical accuracy (`0-100`), highlights strong verbatim keywords, lists missing concepts, provides an ideal framing comparison, and adjusts `next_difficulty`. Hard bounds enforce `MIN_QUESTIONS = 3` and `MAX_QUESTIONS = 10`.
4. **Camera Geometry Checks (`POST /api/interview-sessions/:id/visual`)**: Optional webcam frames inspect shoulder levelness and gaze alignment. Results explicitly report geometric limits and avoid inferring personality, emotion, or honesty.

---

## Project Structure

```
.
├── server.ts                        Express server, API routes, Vite/static serving
├── supabase/schema.sql              PostgreSQL schema and column migrations
├── render.yaml                      Render Web Service blueprint
├── src/
│   ├── App.tsx                      Shell, navigation, theme toggle, ambient spotlight
│   ├── types.ts                     Shared API and domain TypeScript contracts
│   ├── api/interviewApi.ts          Typed frontend API client
│   ├── db/sessionStore.ts           Supabase queries + hot cache + schema-fallback writes
│   ├── utils/
│   │   ├── adaptiveRules.ts         Score clamping, difficulty normalization, Q3-Q10 bounds
│   │   ├── speechCoaching.ts        WPM pacing & filler-word analyzer
│   │   └── mediaPermissions.ts      Browser camera/mic permission checks & fallback
│   └── components/
│       ├── SetupView.tsx            Role presets, resume upload, device permission check
│       ├── InterviewRoomView.tsx    Live Q&A, Zen Focus, Camera HUD, audio/pacing tools
│       ├── HistoryView.tsx          KPI summary, session archive, detailed breakdowns
│       ├── ScoreTrendChart.tsx      Interactive SVG progression chart
│       ├── AudioWaveform.tsx        Live mic & speech playback visualizer
│       └── HighlightedAnswer.tsx    Keyword highlights & ideal answer framing toggle
└── tests/
    ├── adaptiveRules.test.ts        Unit tests for adaptive rules and invariants
    └── speechCoaching.test.ts       Unit tests for WPM and filler detection
```

---

## Local Development

### Prerequisites
- Node.js `>= 22.12.0`
- A Gemini API key (`GEMINI_API_KEY`)
- Optional: Supabase project credentials (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`). Run `supabase/schema.sql` in the Supabase SQL Editor before connecting an empty database.

### Setup & Commands

```bash
npm install
cp .env.example .env
# Fill in GEMINI_API_KEY and optional Supabase credentials in .env

npm run dev      # Start Express + Vite dev server on http://localhost:3000
npm test         # Run unit tests for adaptive rules and speech coaching
npm run lint     # Type-check with tsc --noEmit
npm run build    # Build production frontend bundle into dist/
npm start        # Serve production app via node server.ts
```

---

## Deployment (Render)

1. Connect the repository as a **Web Service** on Render with Root Directory left empty (`.`).
2. **Build Command**: `npm install && npm run build`
3. **Start Command**: `npm start`
4. **Health Check Path**: `/api/interviews/ai-health`
5. Set environment variables: `NODE_ENV=production`, `GEMINI_API_KEY`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY`.
