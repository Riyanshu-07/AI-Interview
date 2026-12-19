import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bookmark,
  Camera,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  Layers,
  Menu,
  Mic,
  Server,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { InterviewType } from '../types';
import heroInterviewDeskImg from '../assets/images/hero_interview_desk_1797647504407.jpg';
import moduleVoiceAudioImg from '../assets/images/module_voice_audio_1797647503872.jpg';
import moduleAnalyticsSetupImg from '../assets/images/module_analytics_setup_1797647505233.jpg';
import { MediaFrame } from './MediaFrame';

interface LandingViewProps {
  onStartInterview: (presetType?: InterviewType) => void;
  onOpenDashboard: () => void;
  hasExistingSessions: boolean;
}

const INTERVIEW_PRESETS: {
  type: InterviewType;
  title: string;
  subtitle: string;
}[] = [
  {
    type: 'TECHNICAL',
    title: 'Technical Round',
    subtitle: 'APIs, databases, architecture & debugging',
  },
  {
    type: 'MIXED',
    title: 'Mixed Full-Loop',
    subtitle: 'Coding concepts & problem-solving follow-ups',
  },
  {
    type: 'BEHAVIORAL',
    title: 'Behavioral Round',
    subtitle: 'STAR-format leadership & conflict scenarios',
  },
  {
    type: 'HR',
    title: 'HR Screening',
    subtitle: 'Role fit, communication & background clarity',
  },
];

const CORE_MODULES = [
  {
    title: '1. Adaptive Question Engine',
    detail:
      'Supports Technical, HR, Behavioral, and Mixed interviews across Beginner, Intermediate, and Advanced difficulty with 3 to 10 configurable questions.',
    meta: 'Anthropic Claude Sonnet · Non-repeating follow-ups',
    icon: SlidersHorizontal,
  },
  {
    title: '2. 5-Category Answer Evaluation',
    detail:
      'Scores technical knowledge, problem solving, communication, relevance, and conceptual depth while listing strengths, improvements, and missing concepts.',
    meta: 'Claude structured JSON rubric · 0–100 bounded scores',
    icon: CheckCircle2,
  },
  {
    title: '3. Voice Recording & TTS Audio',
    detail:
      'Captures microphone answers in the browser, transcribes speech via /transcribe, plays AI-synthesized question audio, and measures speaking pace (WPM).',
    meta: 'MediaRecorder API · Google Gemini TTS & Transcription',
    icon: Mic,
  },
  {
    title: '4. Webcam Posture & Gaze Check',
    detail:
      'Analyzes optional camera snapshots for shoulder alignment, face visibility, and screen gaze direction—strictly scoped to framing geometry only.',
    meta: 'Google Gemini visual analysis · Transparent limits',
    icon: Camera,
  },
  {
    title: '5. Performance Dashboard',
    detail:
      'Aggregates completed interviews, total questions answered, average rubric scores, score trend charts, and recurring strengths or gaps from saved sessions.',
    meta: 'Real session metrics · Trend visualization',
    icon: BarChart3,
  },
  {
    title: '6. History & Saved Question Bank',
    detail:
      'Search and resume past interviews, review full end-of-session reports, and bookmark key questions with ideal answer outlines for later revision.',
    meta: 'Supabase PostgreSQL · Question bookmarking',
    icon: Bookmark,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01.',
    title: 'Configure Interview Parameters',
    detail:
      'Set target role, interview type, experience level, difficulty, language, duration, and optional resume or job description.',
  },
  {
    step: '02.',
    title: 'Answer via Text or Voice',
    detail:
      'Listen to the question aloud, type or record your spoken response, and optionally run a webcam posture/gaze framing check.',
  },
  {
    step: '03.',
    title: 'Review Rubric & Adaptive Follow-Up',
    detail:
      'Inspect per-turn scores, keyword highlights, and missed concepts while difficulty adjusts automatically for the next question.',
  },
  {
    step: '04.',
    title: 'Inspect Reports & Trends',
    detail:
      'Complete the session to generate a final report and track average performance over time in the dashboard.',
  },
];

const ARCHITECTURE_LAYERS = [
  {
    layer: 'Frontend UI',
    stack: 'React 19 · TypeScript · Vite · Tailwind CSS 4 · Lucide React',
    role: 'Interactive interview studio, audio capture, webcam snapshots, and analytics views.',
    icon: Layers,
  },
  {
    layer: 'LLM Interview Engine',
    stack: 'Anthropic Claude (claude-sonnet-5-5) · Structured Outputs',
    role: 'Opening questions, 5-category rubric grading, adaptive difficulty, and non-repeating follow-ups.',
    icon: Server,
  },
  {
    layer: 'Multimodal AI Services',
    stack: 'Google Gemini (TTS, Transcription & Visual Framing)',
    role: 'Interviewer voice playback, recorded answer transcription, and optional webcam posture/gaze checks.',
    icon: Cpu,
  },
  {
    layer: 'Runtime & Persistence',
    stack: 'Express.js (server.ts) · Java Spring Boot · Python FastAPI · Supabase PostgreSQL',
    role: 'Node.js cloud runtime for Render alongside the local Java + Python PBL stack and PostgreSQL storage.',
    icon: Database,
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  onStartInterview,
  onOpenDashboard,
  hasExistingSessions,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0b0f17] dark:text-slate-100">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-[#0e1420]/90">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-8 px-6 py-3.5">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-blue-600 dark:text-sky-400 shrink-0"
            >
              <rect
                x="3"
                y="4"
                width="14"
                height="11"
                rx="3"
                stroke="currentColor"
                strokeWidth="1.75"
              />
              <path
                d="M7 15v3.5L11.5 15"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M17 9h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1.5L15 21v-2h-4a2 2 0 0 1-2-2v-2"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>AI Interview Simulator</span>
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400 md:flex"
          >
            <a
              href="#modules"
              className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Modules
            </a>
            <a
              href="#workflow"
              className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#architecture"
              className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="transition-colors hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              {hasExistingSessions ? 'Dashboard' : 'Workspace'}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onStartInterview()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap shrink-0"
            >
              <span>Start Interview</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-300 md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-[#0e1420] md:hidden">
            <nav className="flex flex-col space-y-1 text-sm font-medium text-slate-700 dark:text-slate-300">
              <a
                href="#modules"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Modules
              </a>
              <a
                href="#workflow"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                How It Works
              </a>
              <a
                href="#architecture"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Architecture
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDashboard();
                }}
                className="flex min-h-[44px] items-center rounded-lg px-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {hasExistingSessions ? 'Dashboard' : 'Workspace'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStartInterview();
                }}
                className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white dark:bg-sky-500 dark:text-slate-950"
              >
                <span>Start Interview</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          </div>
        )}
      </header>

      <main id="top">
        {/* PBL Project Hero & Direct Demo Launcher */}
        <section className="border-b border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0e1420]/60">
          <div className="mx-auto grid max-w-[1160px] grid-cols-1 items-start gap-10 px-6 py-14 lg:grid-cols-12 lg:py-16">
            <div className="lg:col-span-7">
              <p className="font-mono text-xs font-medium text-blue-600 dark:text-sky-400">
                College PBL Project · React + Express / Spring Boot + Claude & Gemini
              </p>
              <h1 className="mt-3 text-[clamp(2rem,3.6vw,2.85rem)] font-semibold leading-[1.15] tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                AI Adaptive Interview Simulator
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                A full-stack mock interview platform powered by Anthropic Claude
                for adaptive questions and five-dimension rubric evaluation,
                paired with Google Gemini for voice transcription, TTS playback,
                and webcam framing checks—persisted in Supabase PostgreSQL.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onStartInterview()}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap shrink-0"
                >
                  <span>Start Live Interview</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <span>
                    {hasExistingSessions ? 'Open Dashboard' : 'Explore Workspace'}
                  </span>
                </button>
              </div>

              {/* System Data Flow Summary */}
              <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#111827]">
                <p className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
                  System Request Flow
                </p>
                <p className="mt-1.5 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                  React UI (:3000) → Express API (server.ts) → Anthropic Claude
                  (Q&amp;A) + Google Gemini (Voice/Camera) → Supabase PostgreSQL
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Also supports the local Java Spring Boot (:8080) + Python
                  FastAPI (:8000) PBL architecture when JAVA_BACKEND_URL is set.
                </p>
              </div>
            </div>

            {/* Quick Format Launcher Panel with Hero Photo */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#111827] lg:col-span-5">
              <MediaFrame
                src={heroInterviewDeskImg}
                alt="Student preparing for a mock technical interview at a clean study desk with a laptop, notebook, and headphones"
                className="aspect-[16/9] w-full border-b border-slate-200 dark:border-slate-800"
                fallbackLabel="Mock Interview Environment"
                fallbackIcon={<Camera className="h-6 w-6 opacity-70" aria-hidden="true" />}
              >
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 px-4 py-3 text-white">
                  <p className="text-xs font-semibold tracking-tight">
                    Quick Launch by Interview Type
                  </p>
                  <p className="text-[11px] text-slate-200/90">
                    Start a pre-configured practice round in one click.
                  </p>
                </div>
              </MediaFrame>

              <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {INTERVIEW_PRESETS.map((preset) => (
                  <button
                    key={preset.type}
                    type="button"
                    onClick={() => onStartInterview(preset.type)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-white dark:hover:bg-[#151e30]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {preset.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {preset.subtitle}
                      </p>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Implemented Functional Modules */}
        <section id="modules" className="mx-auto max-w-[1160px] px-6 py-16">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Implemented System Modules
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Six core modules built across the frontend studio, backend APIs,
              and Python AI service.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {CORE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-600 dark:border-slate-800 dark:bg-[#0e1420] dark:text-sky-400">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h3 className="mt-3.5 text-base font-semibold text-slate-900 dark:text-white">
                      {mod.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {mod.detail}
                    </p>
                  </div>
                  <p className="mt-4 border-t border-slate-100 pt-3 font-mono text-xs text-slate-500 dark:border-slate-800 dark:text-slate-500">
                    {mod.meta}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Visual Highlight Pair */}
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
              <MediaFrame
                src={moduleVoiceAudioImg}
                alt="Desk microphone and studio over-ear headphones representing browser voice recording and spoken interview playback"
                className="aspect-[16/10] w-full border-b border-slate-200 dark:border-slate-800"
                fallbackLabel="Voice & Audio Workflow"
                fallbackIcon={<Mic className="h-6 w-6 opacity-70" aria-hidden="true" />}
              />
              <div className="p-5">
                <p className="font-mono text-xs text-blue-600 dark:text-sky-400">
                  Google Gemini · Voice Interaction &amp; Pace Tracking
                </p>
                <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
                  Practice Speaking Out Loud
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Listen to each question read aloud with Gemini TTS, record your
                  answer in the browser, transcribe it automatically, and check
                  your speaking rate in words per minute.
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
              <MediaFrame
                src={moduleAnalyticsSetupImg}
                alt="Clean laptop beside a neat grid notebook with structured diagrams representing evaluation rubrics and interview review notes"
                className="aspect-[16/10] w-full border-b border-slate-200 dark:border-slate-800"
                fallbackLabel="Evaluation & Session Analytics"
                fallbackIcon={<BarChart3 className="h-6 w-6 opacity-70" aria-hidden="true" />}
              />
              <div className="p-5">
                <p className="font-mono text-xs text-blue-600 dark:text-sky-400">
                  Anthropic Claude · Structured Rubric &amp; Reports
                </p>
                <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
                  Clear Feedback After Every Answer
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Review highlighted keywords, missed concepts, and model
                  answer outlines right after each turn, then track real score
                  trends across saved sessions.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow & Architecture */}
        <section
          id="workflow"
          className="border-t border-slate-200 bg-white py-16 dark:border-slate-800/80 dark:bg-[#0e1420]/60"
        >
          <div className="mx-auto grid max-w-[1160px] grid-cols-1 gap-12 px-6 lg:grid-cols-12">
            {/* Step-by-step Workflow */}
            <div className="lg:col-span-5">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
                How the Interview Flow Works
              </h2>
              <div className="mt-6 space-y-5">
                {WORKFLOW_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="border-b border-slate-200 pb-4 last:border-b-0 last:pb-0 dark:border-slate-800"
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs font-semibold text-blue-600 dark:text-sky-400 tabular-nums">
                        {item.step}
                      </span>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Technical Architecture */}
            <div id="architecture" className="lg:col-span-7">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
                Project Architecture & Tech Stack
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {ARCHITECTURE_LAYERS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.layer}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#111827]"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 dark:border-slate-800 dark:bg-[#0e1420] dark:text-sky-400">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.layer}
                        </h3>
                      </div>
                      <p className="mt-2.5 font-mono text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {item.stack}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {item.role}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Simple Project Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-8 dark:border-slate-800 dark:bg-[#0b0f17]">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              AI Adaptive Interview Simulator
            </span>
            <span aria-hidden="true">·</span>
            <span>College PBL Project · React + Express / Spring Boot + Claude &amp; Gemini</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href="https://github.com/Riyanshu-07/AI-Interview"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
            >
              <span>GitHub Repository</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => onStartInterview()}
              className="font-medium text-blue-600 hover:text-blue-700 dark:text-sky-400 dark:hover:text-sky-300"
            >
              Open Simulator
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
