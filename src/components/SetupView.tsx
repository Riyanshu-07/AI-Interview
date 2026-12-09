import React, { useState } from 'react';
import { ArrowRight, FileText, Loader2, Upload } from 'lucide-react';
import type { Difficulty, InterviewSession } from '../types';

interface SetupViewProps {
  recentSessions: InterviewSession[];
  onSessionStarted: (session: InterviewSession) => void;
  onOpenSession: (session: InterviewSession) => void;
  onStartInterview: (payload: {
    candidateName: string;
    role: string;
    difficulty: Difficulty;
    resumeSummary?: string;
  }) => Promise<InterviewSession>;
}

const ROLE_PRESETS = [
  'Java Spring Boot Engineer',
  'Full-Stack React Developer',
  'Python AI & ML Engineer',
  'Data Analyst',
];

const DIFFICULTIES: { value: Difficulty; label: string; hint: string }[] = [
  {
    value: 'BEGINNER',
    label: 'Beginner',
    hint: 'Core fundamentals & clear conceptual explanations',
  },
  {
    value: 'INTERMEDIATE',
    label: 'Intermediate',
    hint: 'Practical architecture, debugging, and trade-offs',
  },
  {
    value: 'ADVANCED',
    label: 'Advanced',
    hint: 'System design, edge cases, and scaling depth',
  },
];

export const SetupView: React.FC<SetupViewProps> = ({
  recentSessions,
  onSessionStarted,
  onOpenSession,
  onStartInterview,
}) => {
  const [candidateName, setCandidateName] = useState('');
  const [role, setRole] = useState('Java Spring Boot Engineer');
  const [difficulty, setDifficulty] = useState<Difficulty>('BEGINNER');
  const [resumeSummary, setResumeSummary] = useState('');
  const [resumeFileName, setResumeFileName] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeFileName(file.name);
    const text = await file.text();
    setResumeSummary(text.slice(0, 4000));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateName.trim() || !role.trim()) {
      setError('Please enter your name and target role to begin.');
      return;
    }
    setError(null);
    setIsStarting(true);
    try {
      const session = await onStartInterview({
        candidateName: candidateName.trim(),
        role: role.trim(),
        difficulty,
        resumeSummary: resumeSummary.trim() || undefined,
      });
      onSessionStarted(session);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to start interview session.'
      );
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10">
      <div className="mb-10 max-w-2xl">
        <p className="mb-2 text-xs font-medium tracking-wide text-sky-700">
          Practice · Analyze · Understand · Improve
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
          Adaptive Technical Interview Simulator
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Conduct a 3 to 10 question adaptive interview with real-time voice
          playback, speech transcription, camera posture checks, and per-question
          rubric evaluation.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7"
        >
          <h2 className="text-lg font-semibold text-slate-900">
            Configure Interview Session
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Questions adapt dynamically based on your accuracy and clarity.
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="candidate-name"
                className="block text-sm font-medium text-slate-700"
              >
                Candidate Name
              </label>
              <input
                id="candidate-name"
                type="text"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="e.g., Riyanshu Kandwal"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="target-role"
                className="block text-sm font-medium text-slate-700"
              >
                Target Job Role
              </label>
              <input
                id="target-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g., Java Spring Boot Engineer"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
              <div className="mt-2.5 flex flex-wrap gap-2">
                {ROLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRole(preset)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      role === preset
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700">
                Starting Difficulty
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                {DIFFICULTIES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setDifficulty(item.value)}
                    className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      difficulty === item.value
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {DIFFICULTIES.find((d) => d.value === difficulty)?.hint}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="resume-context"
                  className="block text-sm font-medium text-slate-700"
                >
                  Resume or Skills Summary (Optional)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-sky-700 hover:text-sky-800 whitespace-nowrap shrink-0">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{resumeFileName ? resumeFileName : 'Upload .txt / .md'}</span>
                  <input
                    type="file"
                    accept=".txt,.md,.csv,.json"
                    onChange={handleResumeUpload}
                    className="sr-only"
                  />
                </label>
              </div>
              <textarea
                id="resume-context"
                rows={4}
                value={resumeSummary}
                onChange={(e) => setResumeSummary(e.target.value)}
                placeholder="Paste key projects, skills, or coursework (e.g., Spring Boot REST APIs, PostgreSQL, React, Python FastAPI) to personalize questions..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <span className="text-xs text-slate-500">
              3–10 adaptive questions · Instant rubric scoring
            </span>
            <button
              type="submit"
              disabled={isStarting}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isStarting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating Question 1...</span>
                </>
              ) : (
                <>
                  <span>Start Interview</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              How Each Session Works
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              <div className="pb-3.5">
                <p className="text-sm font-medium text-slate-900">
                  01. Adaptive Question Flow
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Difficulty scales up or down between Beginner, Intermediate,
                  and Advanced based on your technical accuracy and relevance.
                </p>
              </div>
              <div className="py-3.5">
                <p className="text-sm font-medium text-slate-900">
                  02. Voice Playback & Speech Transcription
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Listen to each question spoken aloud and answer using your
                  microphone or typed response.
                </p>
              </div>
              <div className="py-3.5">
                <p className="text-sm font-medium text-slate-900">
                  03. Camera Posture & Gaze Checks
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Optional webcam snapshots measure shoulder alignment and gaze
                  centering with explicit geometric limits.
                </p>
              </div>
              <div className="pt-3.5">
                <p className="text-sm font-medium text-slate-900">
                  04. Persisted Assessment History
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Every session, question, response, and rubric breakdown is
                  saved for review across visits.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Sessions
              </h2>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {recentSessions.length} saved
              </span>
            </div>

            {recentSessions.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center">
                <FileText className="mx-auto h-5 w-5 text-slate-400" />
                <p className="mt-2 text-sm text-slate-600">
                  No interview sessions recorded yet. Start your first session on
                  the left.
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {recentSessions.slice(0, 4).map((session) => {
                  const avgScore =
                    session.evaluations.length > 0
                      ? Math.round(
                          session.evaluations.reduce((acc, e) => acc + e.score, 0) /
                            session.evaluations.length
                        )
                      : null;

                  return (
                    <li key={session.sessionId} className="py-3 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => onOpenSession(session)}
                        className="flex w-full items-center justify-between gap-3 text-left transition-colors hover:text-sky-700"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {session.candidateName} · {session.role}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            #{session.sessionId} · {session.difficulty} ·{' '}
                            {session.completed ? 'Completed' : 'In Progress'}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-medium text-slate-700 tabular-nums">
                          {avgScore !== null ? `${avgScore}/100` : 'Q1'}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
