import React, { useState } from 'react';
import type { AnswerEvaluation, InterviewQuestion } from '../types';

interface ScoreTrendChartProps {
  evaluations: AnswerEvaluation[];
  questions: InterviewQuestion[];
  compact?: boolean;
}

const DIFFICULTY_SHORT: Record<string, string> = {
  BEGINNER: 'BEG',
  INTERMEDIATE: 'INT',
  ADVANCED: 'ADV',
};

export const ScoreTrendChart: React.FC<ScoreTrendChartProps> = ({
  evaluations,
  questions,
  compact = false,
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (evaluations.length === 0) {
    return null;
  }

  const width = 560;
  const height = compact ? 180 : 220;
  const padLeft = 36;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const count = evaluations.length;
  const getX = (index: number) =>
    count === 1
      ? padLeft + plotW / 2
      : padLeft + (index / (count - 1)) * plotW;

  const getY = (val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    return padTop + plotH - (clamped / 100) * plotH;
  };

  const buildPath = (values: number[]) =>
    values
      .map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(v).toFixed(1)}`)
      .join(' ');

  const scorePath = buildPath(evaluations.map((e) => e.score));
  const relevancePath = buildPath(evaluations.map((e) => e.relevance));
  const accuracyPath = buildPath(evaluations.map((e) => e.technicalAccuracy));

  const areaPath =
    count > 1
      ? `${scorePath} L ${getX(count - 1).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const hovered = hoveredIndex !== null ? evaluations[hoveredIndex] : null;

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
            <span className="h-2 w-2 rounded-xs bg-blue-600 dark:bg-sky-400" />
            Overall Score
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-emerald-600 dark:bg-emerald-400" />
            Technical Accuracy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-amber-500 dark:bg-amber-400" />
            Relevance
          </span>
        </div>

        {hovered ? (
          <span className="font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
            Q{hovered.questionNumber}: {hovered.score}/100 · Acc {hovered.technicalAccuracy}% · Rel {hovered.relevance}%
          </span>
        ) : (
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Hover a question point to inspect
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Interview score and difficulty progression chart"
      >
        <defs>
          <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {[0, 50, 100].map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeDasharray={tick === 50 ? '3 3' : undefined}
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Area fill under Overall Score */}
        {areaPath && <path d={areaPath} fill="url(#scoreAreaGrad)" />}

        {/* Secondary lines */}
        {count > 1 && (
          <>
            <path
              d={relevancePath}
              fill="none"
              className="stroke-amber-500/75 dark:stroke-amber-400/75"
              strokeWidth="1.75"
              strokeDasharray="4 3"
              strokeLinecap="round"
            />
            <path
              d={accuracyPath}
              fill="none"
              className="stroke-emerald-600/85 dark:stroke-emerald-400/85"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <path
              d={scorePath}
              fill="none"
              className="stroke-blue-600 dark:stroke-sky-400"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Question nodes & X-axis labels */}
        {evaluations.map((ev, idx) => {
          const x = getX(idx);
          const yScore = getY(ev.score);
          const yAcc = getY(ev.technicalAccuracy);
          const yRel = getY(ev.relevance);
          const diff =
            questions[idx]?.difficulty || ev.suggestedDifficulty || 'BEGINNER';
          const isHovered = hoveredIndex === idx;

          return (
            <g
              key={ev.questionNumber}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              className="cursor-pointer"
            >
              {isHovered && (
                <line
                  x1={x}
                  x2={x}
                  y1={padTop}
                  y2={padTop + plotH}
                  className="stroke-slate-300 dark:stroke-slate-700"
                  strokeWidth="1"
                />
              )}
              <circle
                cx={x}
                cy={yRel}
                r={isHovered ? 4 : 2.75}
                className="fill-amber-500 dark:fill-amber-400"
              />
              <circle
                cx={x}
                cy={yAcc}
                r={isHovered ? 4 : 3}
                className="fill-emerald-600 dark:fill-emerald-400"
              />
              <circle
                cx={x}
                cy={yScore}
                r={isHovered ? 5.5 : 4}
                className="fill-blue-600 stroke-white dark:fill-sky-400 dark:stroke-slate-900"
                strokeWidth="2"
              />
              <text
                x={x}
                y={height - 16}
                textAnchor="middle"
                className="fill-slate-700 dark:fill-slate-300 font-mono text-[10px] font-medium"
              >
                Q{ev.questionNumber}
              </text>
              <text
                x={x}
                y={height - 4}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 font-mono text-[9px]"
              >
                {DIFFICULTY_SHORT[diff] ?? 'BEG'}
              </text>
              {/* Invisible wider hit target */}
              <rect
                x={x - 16}
                y={padTop}
                width={32}
                height={plotH + 24}
                fill="transparent"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
};
