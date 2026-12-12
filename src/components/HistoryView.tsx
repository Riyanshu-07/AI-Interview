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
      <div className="mx-auto max-w-[960px] px-6 py-10">
        <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-[#111827]" />
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="mx-auto max-w-[720px] px-6 py-16 text-center">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          No saved sessions yet
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Your finished and in-progress interviews will appear here.
        </p>
        <button
          type="button"
          onClick={onStartNew}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          <span>New interview</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1040px] space-y-6 px-6 py-8">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Interview history
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Search past interviews or open any session to review feedback and continue.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by candidate, role, or ID..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#111827] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/70 p-1 dark:border-slate-800 dark:bg-[#0e1420]">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'completed', label: 'Completed' },
              { id: 'active', label: 'In progress' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#111827] dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail View */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0e1420] lg:col-span-5">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800/80">
            <h2 className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Sessions ({filteredSessions.length})
            </h2>
          </div>
          {filteredSessions.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
              No sessions match your filter.
            </p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {filteredSessions.map((s) => {
                const isSelected = selectedSession?.sessionId === s.sessionId;
                const avg =
                  s.finalReport?.overallScore ??
                  (s.evaluations.length > 0
                    ? Math.round(
                        s.evaluations.reduce((a, b) => a + b.score, 0) /
                          s.evaluations.length
                      )
                    : null);
                return (
                  <li
                    key={s.sessionId}
                    className={`flex items-center justify-between gap-3 px-4 py-3.5 transition-colors ${
                      isSelected
                        ? 'bg-slate-100/90 dark:bg-[#161f30]'
                        : 'hover:bg-slate-50 dark:hover:bg-[#111827]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(s.sessionId)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {s.role}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {s.candidateName} · #{s.sessionId} ·{' '}
                        {s.completed ? 'Completed' : 'In progress'}
                        {s.config?.interviewType ? ` · ${s.config.interviewType}` : ''}
                      </p>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                        {avg !== null ? `${avg}/100` : '—'}
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete session ${s.sessionId}`}
                        disabled={deletingId === s.sessionId}
                        onClick={() => handleDelete(s.sessionId)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Selected Thread Detail */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/80 dark:bg-[#0e1420] lg:col-span-7">
          {selectedSession ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800/80">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Session #{selectedSession.sessionId} ·{' '}
                    {selectedSession.completed ? 'Completed' : 'In progress'} ·{' '}
                    {selectedSession.difficulty}
                    {selectedSession.config?.interviewType
                      ? ` · ${selectedSession.config.interviewType}`
                      : ''}
                    {selectedSession.config?.experienceLevel
                      ? ` · ${selectedSession.config.experienceLevel}`
                      : ''}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {selectedSession.candidateName} — {selectedSession.role}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onResumeSession(selectedSession)}
                  className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap"
                >
                  {selectedSession.completed ? 'Open report' : 'Continue'}
                </button>
              </div>

              {selectedSession.evaluations.length > 0 && (
                <div className="mt-5 border-b border-slate-200 pb-5 dark:border-slate-800/80">
                  <h3 className="mb-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Score progression
                  </h3>
                  <ScoreTrendChart
                    evaluations={selectedSession.evaluations}
                    questions={selectedSession.questions}
                    compact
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
                      className="border-b border-slate-100 pb-5 last:border-b-0 last:pb-0 dark:border-slate-800/70"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          Question {q.questionNumber} · {q.difficulty}
                        </span>
                        {ev && (
                          <span className="font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                            {ev.score}/100 · Rel {ev.relevance}% · Acc{' '}
                            {ev.technicalAccuracy}%
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-slate-900 dark:text-slate-100">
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
                          Not answered yet.
                        </p>
                      )}

                      {ev && (
                        <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {ev.feedback}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
