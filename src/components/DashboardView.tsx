import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import type { InterviewSession } from '../types';
import { ScoreTrendChart } from './ScoreTrendChart';

interface DashboardViewProps {
  sessions: InterviewSession[];
  isLoading: boolean;
  onStartNew: () => void;
  onOpenSession: (session: InterviewSession) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  sessions,
  isLoading,
  onStartNew,
  onOpenSession,
}) => {
  const analytics = useMemo(() => {
    const completedSessions = sessions.filter((s) => s.completed);
    const allEvaluations = sessions.flatMap((s) => s.evaluations);
    const avgScore =
      allEvaluations.length > 0
        ? Math.round(
            allEvaluations.reduce((a, b) => a + b.score, 0) /
              allEvaluations.length
          )
        : null;

    // Aggregate real strongest skills from highlighted keywords & high-scoring strengths
    const keywordCounts = new Map<string, number>();
    const missingCounts = new Map<string, number>();
    const recommendations: string[] = [];
    const seenRecs = new Set<string>();

    for (const s of sessions) {
      if (s.finalReport?.recommendations) {
        for (const rec of s.finalReport.recommendations) {
          const k = rec.trim().toLowerCase();
          if (rec.trim() && !seenRecs.has(k)) {
            seenRecs.add(k);
            recommendations.push(rec.trim());
          }
        }
      }
      for (const ev of s.evaluations) {
        for (const kw of ev.highlightedKeywords ?? []) {
          const clean = kw.trim();
          if (clean) {
            keywordCounts.set(clean, (keywordCounts.get(clean) ?? 0) + 1);
          }
        }
        for (const mc of ev.missingConcepts ?? []) {
          const clean = mc.trim();
          if (clean) {
            missingCounts.set(clean, (missingCounts.get(clean) ?? 0) + 1);
          }
        }
        for (const imp of ev.improvements) {
          const clean = imp.trim();
          const k = clean.toLowerCase();
          if (clean && !seenRecs.has(k) && recommendations.length < 5) {
            seenRecs.add(k);
            recommendations.push(clean);
          }
        }
      }
    }

    const strongestSkills = Array.from(keywordCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }));

    const weakestSkills = Array.from(missingCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }));

    return {
      totalCompleted: completedSessions.length,
      totalSessions: sessions.length,
      avgScore,
      totalAnswered: sessions.reduce((acc, s) => acc + s.answers.length, 0),
      strongestSkills,
      weakestSkills,
      recommendations: recommendations.slice(0, 4),
    };
  }, [sessions]);

  const latestEvaluatedSession = useMemo(
    () => sessions.find((s) => s.evaluations.length > 0) ?? null,
    [sessions]
  );

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[920px] px-6 py-10">
        <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#111827]" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[920px] space-y-8 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
            Performance dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real metrics aggregated across your saved interview sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartNew}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap"
        >
          <span>New interview</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 4 Real KPI Metrics */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Interviews completed
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {analytics.totalCompleted}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total sessions
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {analytics.totalSessions}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Average score
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {analytics.avgScore !== null ? `${analytics.avgScore}/100` : '—'}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Questions answered
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {analytics.totalAnswered}
          </p>
        </div>
      </div>

      {/* Performance Trend */}
      {latestEvaluatedSession ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Performance trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {latestEvaluatedSession.role} · Session #
                {latestEvaluatedSession.sessionId}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenSession(latestEvaluatedSession)}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-sky-400 dark:hover:text-sky-300"
            >
              Open session
            </button>
          </div>
          <ScoreTrendChart
            evaluations={latestEvaluatedSession.evaluations}
            questions={latestEvaluatedSession.questions}
          />
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
          Complete at least one evaluated question to view your score trend.
        </div>
      )}

      {/* Strongest & Weakest Skills + Real Recommendations */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Strongest skills
          </h2>
          {analytics.strongestSkills.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              No verified strengths captured yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs">
              {analytics.strongestSkills.map((item) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-300"
                >
                  <span className="truncate">{item.name}</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                    ×{item.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Weakest skills & gaps
          </h2>
          {analytics.weakestSkills.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              No recurring missing concepts detected yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs">
              {analytics.weakestSkills.map((item) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-300"
                >
                  <span className="truncate">{item.name}</span>
                  <span className="font-mono text-amber-700 dark:text-amber-400 tabular-nums">
                    ×{item.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Improvement focus
          </h2>
          {analytics.recommendations.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Personalized recommendations appear after evaluated answers.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {analytics.recommendations.map((rec, idx) => (
                <li key={idx}>• {rec}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent Interview History */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
          Recent interview history
        </h2>
        {sessions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
            No interview sessions recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]">
            {sessions.slice(0, 6).map((s) => {
              const avg =
                s.evaluations.length > 0
                  ? Math.round(
                      s.evaluations.reduce((sum, e) => sum + e.score, 0) /
                        s.evaluations.length
                    )
                  : null;
              return (
                <li key={s.sessionId}>
                  <button
                    type="button"
                    onClick={() => onOpenSession(s)}
                    className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {s.role}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {s.candidateName} · {s.config?.interviewType ?? 'TECHNICAL'} ·{' '}
                        {s.difficulty} · {s.completed ? 'Completed' : 'In progress'}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                      {avg !== null ? `${avg}/100` : `${s.questions.length} Q`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
