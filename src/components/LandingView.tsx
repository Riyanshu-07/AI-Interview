import React from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  Code2,
  FileText,
  Mic,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import type { InterviewType } from '../types';

interface LandingViewProps {
  onStartInterview: (presetType?: InterviewType) => void;
  onOpenDashboard: () => void;
  hasExistingSessions: boolean;
}

const FEATURES = [
  {
    title: 'Adaptive question engine',
    description:
      'Evaluates each response before generating the next question, stepping difficulty up or down and probing gaps without repeating topics.',
    icon: SlidersHorizontal,
    wide: true,
  },
  {
    title: 'Multi-category scoring',
    description:
      'Breaks down technical knowledge, problem solving, communication, relevance, and conceptual depth with model answer outlines.',
    icon: BarChart3,
    wide: false,
  },
  {
    title: 'Voice and audio workflow',
    description:
      'Listen to interviewer questions spoken aloud and record spoken answers with automatic transcription and pacing metrics.',
    icon: Mic,
    wide: false,
  },
  {
    title: 'Resume & job description tailoring',
    description:
      'Upload a resume or paste a target job description so opening and follow-up questions reflect your real experience.',
    icon: FileText,
    wide: false,
  },
  {
    title: 'Optional posture & gaze check',
    description:
      'Inspect shoulder alignment and screen gaze from webcam snapshots with transparent framing-only limitations.',
    icon: ShieldCheck,
    wide: false,
  },
];

const HOW_IT_WORKS = [
  {
    step: '01.',
    title: 'Configure the interview',
    detail:
      'Choose your role, experience level, interview type, difficulty, language, question count, and duration.',
  },
  {
    step: '02.',
    title: 'Respond one turn at a time',
    detail:
      'Answer by typing or recording your voice while tracking elapsed time, remaining budget, and speaking pace.',
  },
  {
    step: '03.',
    title: 'Review structured evaluation',
    detail:
      'See category scores, missed concepts, better framing approaches, and a senior-level sample answer.',
  },
  {
    step: '04.',
    title: 'Track skills over time',
    detail:
      'Inspect score trends, strongest areas, and recurring gaps across saved sessions in your performance dashboard.',
  },
];

const CATEGORIES: {
  type: InterviewType;
  title: string;
  description: string;
}[] = [
  {
    type: 'TECHNICAL',
    title: 'Technical Interview',
    description:
      'Architecture trade-offs, backend APIs, databases, debugging, and production reliability.',
  },
  {
    type: 'MIXED',
    title: 'Coding & Mixed Loop',
    description:
      'Language-specific implementation, complexity reasoning, and technical problem solving.',
  },
  {
    type: 'BEHAVIORAL',
    title: 'Behavioral Interview',
    description:
      'Structured STAR stories covering ownership, cross-team alignment, and conflict resolution.',
  },
  {
    type: 'HR',
    title: 'HR & Screening',
    description:
      'Motivation, communication clarity, role alignment, and career trajectory questions.',
  },
];

const USE_CASES = [
  {
    audience: 'Final-year students & new grads',
    outcome:
      'Turn textbook concepts into clear, structured verbal answers before campus and entry-level technical rounds.',
  },
  {
    audience: 'Engineers preparing to switch roles',
    outcome:
      'Practice senior system design, trade-off articulation, and job-description-specific follow-ups under a real timer.',
  },
  {
    audience: 'Candidates refining spoken delivery',
    outcome:
      'Monitor words per minute, catch filler words, and compare your response structure against senior outlines.',
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  onStartInterview,
  onOpenDashboard,
  hasExistingSessions,
}) => {
  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100">
      {/* Top Bar Contract: 3 zones */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0b0f17]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-sky-400 shrink-0"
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
            <span>Interview Studio</span>
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-7 text-sm font-medium text-slate-400 md:flex"
          >
            <a
              href="#features"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#categories"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Categories
            </a>
            <a
              href="#analytics"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Analytics
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onStartInterview()}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0"
            >
              <span>Start Interview</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-800/70 bg-[radial-gradient(ellipse_75%_55%_at_50%_-10%,rgba(56,189,248,0.12),transparent_70%)]">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-6 py-20 lg:grid-cols-12 lg:py-24">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium text-sky-400">
                Adaptive Technical, Behavioral & HR Mock Interviews
              </p>
              <h1 className="mt-3 text-[clamp(2.15rem,4vw,3.35rem)] font-semibold leading-[1.12] tracking-tight text-white [text-wrap:balance]">
                Practice realistic interviews with structured feedback after
                every answer.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
                Configure your target role, experience level, question count,
                and tech stack. Respond by text or voice while an adaptive
                interviewer probes follow-ups and scores technical depth,
                problem solving, and clarity.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onStartInterview()}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap shrink-0"
                >
                  <span>Start Interview</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <span>
                    {hasExistingSessions ? 'View Dashboard' : 'Explore Workspace'}
                  </span>
                </button>
              </div>
            </div>

            {/* Clean Illustrative Conversation Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-slate-800 bg-[#111827]/90 p-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 text-xs text-slate-400">
                  <span className="font-medium text-slate-200">
                    Java Spring Boot Engineer · Question 2 of 5
                  </span>
                  <span className="font-mono tabular-nums">Intermediate</span>
                </div>

                <div className="mt-4 space-y-4 text-sm">
                  <div>
                    <p className="text-xs font-medium text-sky-400">
                      Interviewer
                    </p>
                    <p className="mt-1 leading-relaxed text-slate-200">
                      Your service calls an external payment gateway inside a
                      database transaction. How would you prevent connection
                      pool exhaustion under slow responses?
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-800/80 px-3.5 py-2.5 text-slate-200">
                    I would move the external HTTP call outside the
                    @Transactional boundary, persist an outbox record first, and
                    enforce strict timeouts with a circuit breaker.
                  </div>

                  <div className="border-t border-slate-800 pt-3">
                    <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                      <span className="font-semibold text-emerald-400">
                        Score 88/100
                      </span>
                      <span className="text-slate-400">
                        Knowledge 90 · Problem Solving 86
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      Strong separation of transaction scope and transactional
                      outbox pattern. Next: explain idempotency keys on retries.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Highlights (Asymmetric Bento Grid) */}
        <section id="features" className="mx-auto max-w-[1200px] px-6 py-20">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Built for serious interview preparation
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
              Every turn combines contextual follow-up questioning, multi-axis
              rubric grading, and optional speech and camera checks.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className={`rounded-xl border border-slate-800/90 bg-[#111827]/65 p-6 ${
                    feat.wide ? 'md:col-span-4' : 'md:col-span-2'
                  }`}
                >
                  <Icon className="h-5 w-5 text-sky-400" />
                  <h3 className="mt-4 text-base font-semibold text-white">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-slate-800/70 bg-[#0e1420]"
        >
          <div className="mx-auto max-w-[1200px] px-6 py-20">
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              How it works
            </h2>
            <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((item) => (
                <div key={item.step} className="space-y-2.5">
                  <span className="font-mono text-xs font-semibold text-sky-400">
                    {item.step}
                  </span>
                  <h3 className="text-base font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-400">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interview Categories */}
        <section id="categories" className="mx-auto max-w-[1200px] px-6 py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Interview categories
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Select a format to pre-configure your session.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartInterview()}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-400 hover:text-sky-300"
            >
              <span>Custom configuration</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.type}
                type="button"
                onClick={() => onStartInterview(cat.type)}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#111827]/70 p-5 text-left transition-colors hover:border-slate-700 hover:bg-[#151e30]"
              >
                <div>
                  <Code2 className="h-4 w-4 text-sky-400" />
                  <h3 className="mt-3 text-base font-semibold text-white">
                    {cat.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                    {cat.description}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-sky-400">
                  <span>Configure</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Benefits & Example Performance Analytics */}
        <section
          id="analytics"
          className="border-t border-slate-800/70 bg-[#0e1420]"
        >
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-12 px-6 py-20 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="text-2xl font-semibold tracking-tight text-white">
                Who it helps
              </h2>
              <div className="mt-6 space-y-6">
                {USE_CASES.map((u) => (
                  <div
                    key={u.audience}
                    className="border-b border-slate-800/80 pb-5 last:border-b-0 last:pb-0"
                  >
                    <h3 className="text-sm font-semibold text-white">
                      {u.audience}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                      {u.outcome}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Explicitly labeled illustrative preview */}
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-slate-800 bg-[#111827]/85 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-xs font-medium text-sky-400">
                      Sample evaluation preview
                    </p>
                    <h3 className="mt-0.5 text-base font-semibold text-white">
                      Post-interview category breakdown
                    </h3>
                  </div>
                  <span className="font-mono text-sm font-semibold text-white tabular-nums">
                    Example: 84/100
                  </span>
                </div>

                <div className="mt-5 space-y-3.5">
                  {[
                    { label: 'Technical knowledge', score: 86 },
                    { label: 'Problem solving', score: 82 },
                    { label: 'Communication', score: 88 },
                    { label: 'Answer relevance', score: 85 },
                    { label: 'Conceptual understanding', score: 79 },
                  ].map((row) => (
                    <div key={row.label}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">{row.label}</span>
                        <span className="font-mono text-slate-200 tabular-nums">
                          {row.score}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-sky-400"
                          style={{ width: `${row.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 text-xs sm:grid-cols-2">
                  <div>
                    <p className="font-semibold text-emerald-400">
                      Example strengths captured
                    </p>
                    <ul className="mt-1.5 space-y-1 text-slate-400">
                      <li className="flex items-start gap-1.5">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>Clear latency vs consistency trade-offs</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span>Direct structured explanation under timer</span>
                      </li>
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-amber-400">
                      Actionable recommendations
                    </p>
                    <p className="mt-1.5 leading-relaxed text-slate-400">
                      Your live dashboard replaces this preview strictly with
                      scores and missing concepts from your saved interviews.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-[#0b0f17] py-10">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 px-6 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-200">
              Interview Studio
            </span>
            <span aria-hidden="true">·</span>
            <span>Adaptive AI Interview Preparation Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-slate-300">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-300">
              How It Works
            </a>
            <a href="#categories" className="hover:text-slate-300">
              Categories
            </a>
            <button
              type="button"
              onClick={() => onStartInterview()}
              className="font-medium text-sky-400 hover:text-sky-300"
            >
              Launch Simulator
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
