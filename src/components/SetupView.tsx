import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  FileText,
  Loader2,
  Mic,
  Upload,
} from 'lucide-react';
import type { Difficulty, InterviewSession } from '../types';
import {
  queryMediaPermissions,
  requestCameraAndMicAccess,
  type MediaPermissionStatus,
} from '../utils/mediaPermissions';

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
  const [permStatus, setPermStatus] = useState<MediaPermissionStatus>({
    camera: 'unknown',
    microphone: 'unknown',
  });
  const [isRequestingPerms, setIsRequestingPerms] = useState(false);
  const [permMessage, setPermMessage] = useState<string | null>(null);

  useEffect(() => {
    void queryMediaPermissions().then(setPermStatus);
  }, []);

  const handleRequestPermissions = async () => {
    setIsRequestingPerms(true);
    setPermMessage(null);
    const res = await requestCameraAndMicAccess();
    const updated = await queryMediaPermissions();
    setPermStatus({
      camera: res.cameraGranted ? 'granted' : updated.camera,
      microphone: res.micGranted ? 'granted' : updated.microphone,
    });
    if (res.error) {
      setPermMessage(res.error);
    } else if (res.cameraGranted && res.micGranted) {
      setPermMessage('Camera and microphone access allowed.');
    }
    setIsRequestingPerms(false);
  };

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
        <p className="mb-2 text-xs font-medium tracking-wide text-blue-700 dark:text-sky-400">
          Practice · Analyze · Understand · Improve
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl [text-wrap:balance]">
          Adaptive Technical Interview Simulator
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          Conduct a 3 to 10 question adaptive interview with real-time voice
          playback, speech transcription, camera posture checks, and per-question
          rubric evaluation.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200/90 bg-white/90 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75 sm:p-8 lg:col-span-7"
        >
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Configure Interview Session
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Questions adapt dynamically based on your accuracy and clarity.
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="candidate-name"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Candidate Name
              </label>
              <input
                id="candidate-name"
                type="text"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="e.g., Aarav Sharma"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
              />
            </div>

            <div>
              <label
                htmlFor="target-role"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Target Job Role
              </label>
              <input
                id="target-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g., Java Spring Boot Engineer"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
              />
              <div className="mt-2.5 flex flex-wrap gap-2">
                {ROLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRole(preset)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      role === preset
                        ? 'border-blue-600 bg-blue-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Starting Difficulty
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                {DIFFICULTIES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setDifficulty(item.value)}
                    className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      difficulty === item.value
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {DIFFICULTIES.find((d) => d.value === difficulty)?.hint}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="resume-context"
                  className="block text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Resume or Skills Summary (Optional)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 dark:text-sky-400 dark:hover:text-sky-300 whitespace-nowrap shrink-0">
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
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
              />
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-slate-200/80 bg-slate-50/75 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-100">
                  <Camera className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                  <span>
                    Camera:{' '}
                    {permStatus.camera === 'granted'
                      ? 'Allowed'
                      : permStatus.camera === 'denied'
                        ? 'Blocked'
                        : 'Needs permission'}
                  </span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-100">
                  <Mic className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                  <span>
                    Mic:{' '}
                    {permStatus.microphone === 'granted'
                      ? 'Allowed'
                      : permStatus.microphone === 'denied'
                        ? 'Blocked'
                        : 'Needs permission'}
                  </span>
                </span>
              </div>

              {permStatus.camera === 'granted' &&
              permStatus.microphone === 'granted' ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Devices Ready</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestPermissions}
                  disabled={isRequestingPerms}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  {isRequestingPerms ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Requesting...</span>
                    </>
                  ) : (
                    <span>Allow Camera & Mic</span>
                  )}
                </button>
              )}
            </div>
            {permMessage && (
              <p
                className={`mt-2 text-xs ${
                  permStatus.camera === 'granted' &&
                  permStatus.microphone === 'granted'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {permMessage}
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-100 pt-5 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              3–10 adaptive questions · Instant rubric scoring
            </span>
            <button
              type="submit"
              disabled={isStarting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap shrink-0"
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
          <div className="rounded-xl border border-slate-200/90 bg-white/90 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              How Each Session Works
            </h2>
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              <div className="pb-3.5">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  01. Adaptive Question Flow
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Difficulty scales up or down between Beginner, Intermediate,
                  and Advanced based on your technical accuracy and relevance.
                </p>
              </div>
              <div className="py-3.5">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  02. Voice Playback & Speech Transcription
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Listen to each question spoken aloud and answer using your
                  microphone with real-time audio level monitoring.
                </p>
              </div>
              <div className="py-3.5">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  03. Camera Posture & Gaze Checks
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Optional webcam snapshots measure shoulder alignment and gaze
                  centering with explicit geometric limits.
                </p>
              </div>
              <div className="pt-3.5">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  04. Persisted Assessment History
                </p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Every session, question, response, and score progression chart
                  is saved in Supabase for review across visits.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white/90 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Sessions
              </h2>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {recentSessions.length} saved
              </span>
            </div>

            {recentSessions.length === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center dark:border-slate-800">
                <FileText className="mx-auto h-5 w-5 text-slate-400" />
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  No interview sessions recorded yet. Start your first session on
                  the left.
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {recentSessions.slice(0, 4).map((session) => {
                  const avgScore =
                    session.evaluations.length > 0
                      ? Math.round(
                          session.evaluations.reduce((acc, e) => acc + e.score, 0) /
                            session.evaluations.length
                        )
                      : null;

                  return (
                    <li
                      key={session.sessionId}
                      className="py-3 first:pt-0 last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenSession(session)}
                        className="flex w-full items-center justify-between gap-3 text-left transition-colors hover:text-blue-700 dark:hover:text-sky-400"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {session.candidateName} · {session.role}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            #{session.sessionId} · {session.difficulty} ·{' '}
                            {session.completed ? 'Completed' : 'In Progress'}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums">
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
