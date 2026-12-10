import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, Trash2 } from 'lucide-react';
import type { InterviewSession } from '../types';
import { HighlightedAnswer } from './HighlightedAnswer';
import { ScoreTrendChart } from './ScoreTrendChart';

interface HistoryViewProps {
  sessions: InterviewSession[];
  isLoading: boolean;
  onResumeSession: (session: InterviewSession) => void;
  onDeleteSession: (sessionId: number) => Promise<void>;
  onStartNew: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessions,
  isLoading,
  onResumeSession,
  onDeleteSession,
  onStartNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'completed' | 'active'
  >('all');
  const [selectedId, setSelectedId] = useState<number | null>(
    sessions[0]?.sessionId ?? null
  );
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'completed' && s.completed) ||
        (statusFilter === 'active' && !s.completed);
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        s.candidateName.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q) ||
        String(s.sessionId).includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [sessions, searchQuery, statusFilter]);

  const selectedSession =
    filteredSessions.find((s) => s.sessionId === selectedId) ??
    filteredSessions[0] ??
    null;

  const stats = useMemo(() => {
    const completedCount = sessions.filter((s) => s.completed).length;
    const allScores = sessions.flatMap((s) => s.evaluations.map((e) => e.score));
    const avgScore =
      allScores.length > 0
        ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length)
        : 0;
    const totalAnswers = sessions.reduce((acc, s) => acc + s.answers.length, 0);
    return {
      totalSessions: sessions.length,
      completedCount,
      avgScore,
      totalAnswers,
    };
  }, [sessions]);

  const handleDelete = async (sessionId: number) => {
    setDeletingId(sessionId);
    try {
      await onDeleteSession(sessionId);
    } finally {
      setDeletingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1200px] px-6 py-10">
        <div className="grid grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="mx-auto max-w-[900px] px-6 py-16 text-center">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          No Assessment History Yet
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Completed and active interview sessions, scores, and visual snapshots
          will appear here once you start practicing.
        </p>
        <button
          type="button"
          onClick={onStartNew}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <span>Start First Interview</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-8">
      {/* KPI Strip */}
      <div className="mb-8 grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200/90 bg-white/90 backdrop-blur-md dark:divide-slate-800 dark:border-slate-800/80 dark:bg-slate-900/75 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total Sessions
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {stats.totalSessions}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Completed
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {stats.completedCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Average Score
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {stats.avgScore}/100
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Questions Answered
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {stats.totalAnswers}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by candidate, role, or session ID..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'all', label: 'All Sessions' },
              { id: 'completed', label: 'Completed' },
              { id: 'active', label: 'In Progress' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail View */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75 lg:col-span-5">
          <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Saved Sessions ({filteredSessions.length})
            </h2>
          </div>
          {filteredSessions.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
              No sessions match your filter.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredSessions.map((s) => {
                const isSelected = selectedSession?.sessionId === s.sessionId;
                const avg =
                  s.evaluations.length > 0
                    ? Math.round(
                        s.evaluations.reduce((a, b) => a + b.score, 0) /
                          s.evaluations.length
                      )
                    : null;
                return (
                  <li
                    key={s.sessionId}
                    className={`flex items-center justify-between gap-3 px-5 py-4 transition-colors ${
                      isSelected
                        ? 'bg-slate-50 dark:bg-slate-800/70'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(s.sessionId)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {s.candidateName} · {s.role}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        #{s.sessionId} · {s.difficulty} ·{' '}
                        {s.completed ? 'Completed' : 'In Progress'}
                        {s.createdAt
                          ? ` · ${new Date(s.createdAt).toLocaleDateString()}`
                          : ''}
                      </p>
                    </button>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {avg !== null ? `${avg}/100` : '—'}
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete session ${s.sessionId}`}
                        disabled={deletingId === s.sessionId}
                        onClick={() => handleDelete(s.sessionId)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-40 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Selected Session Detailed Report */}
        <div className="rounded-xl border border-slate-200/90 bg-white/90 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75 lg:col-span-7">
          {selectedSession ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Session #{selectedSession.sessionId} ·{' '}
                    {selectedSession.completed ? 'Completed' : 'In Progress'} ·{' '}
                    {selectedSession.difficulty}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">
                    {selectedSession.candidateName} — {selectedSession.role}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onResumeSession(selectedSession)}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap"
                >
                  {selectedSession.completed
                    ? 'Open in Room'
                    : 'Resume Interview'}
                </button>
              </div>

              {selectedSession.evaluations.length > 0 && (
                <div className="mt-5 border-b border-slate-100 pb-5 dark:border-slate-800">
                  <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
                    Score & Difficulty Progression
                  </h3>
                  <ScoreTrendChart
                    evaluations={selectedSession.evaluations}
                    questions={selectedSession.questions}
                  />
                </div>
              )}

              <div className="mt-5 space-y-6">
                {selectedSession.questions.map((q, idx) => {
                  const ans = selectedSession.answers[idx];
                  const ev = selectedSession.evaluations.find(
                    (e) => e.questionNumber === q.questionNumber
                  );
                  return (
                    <div
                      key={q.questionNumber}
                      className="border-b border-slate-100 pb-5 last:border-b-0 last:pb-0 dark:border-slate-800"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Question {q.questionNumber} · {q.difficulty}
                        </span>
                        {ev && (
                          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            Score: {ev.score}/100 · Relevance: {ev.relevance}% ·
                            Accuracy: {ev.technicalAccuracy}%
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                        {q.question}
                      </p>

                      {ans ? (
                        <div className="mt-2.5">
                          <HighlightedAnswer
                            answerText={ans}
                            highlightedKeywords={ev?.highlightedKeywords}
                            missingConcepts={ev?.missingConcepts}
                            idealAnswerOutline={ev?.idealAnswerOutline}
                          />
                        </div>
                      ) : (
                        <p className="mt-2 text-xs italic text-slate-400 dark:text-slate-500">
                          Awaiting candidate response.
                        </p>
                      )}

                      {ev && (
                        <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                          <p className="text-sm text-slate-700 dark:text-slate-300">
                            {ev.feedback}
                          </p>
                          {ev.strengths.length > 0 && (
                            <p>
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                Strengths:
                              </span>{' '}
                              {ev.strengths.join(' · ')}
                            </p>
                          )}
                          {ev.improvements.length > 0 && (
                            <p>
                              <span className="font-semibold text-amber-700 dark:text-amber-400">
                                Improvements:
                              </span>{' '}
                              {ev.improvements.join(' · ')}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {selectedSession.visualAnalyses.length > 0 && (
                <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Camera Snapshots ({selectedSession.visualAnalyses.length})
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {selectedSession.visualAnalyses.slice(-4).map((va, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                      >
                        <p className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {new Date(va.timestamp).toLocaleTimeString()}
                        </p>
                        <p className="mt-1">
                          Posture:{' '}
                          {va.poseAnalysis.postureIndicator.replaceAll('_', ' ')}
                        </p>
                        <p>
                          Gaze:{' '}
                          {va.faceAnalysis.gazeDirection.replaceAll('_', ' ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
