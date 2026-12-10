import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface HighlightedAnswerProps {
  answerText: string;
  highlightedKeywords?: string[];
  missingConcepts?: string[];
  idealAnswerOutline?: string;
}

interface TextSegment {
  text: string;
  highlighted: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitHighlightedText(
  text: string,
  keywords?: string[]
): TextSegment[] {
  if (!text || !keywords || keywords.length === 0) {
    return [{ text, highlighted: false }];
  }

  const cleaned = Array.from(
    new Set(
      keywords
        .map((k) => k.trim())
        .filter((k) => k.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);

  if (cleaned.length === 0) {
    return [{ text, highlighted: false }];
  }

  const pattern = new RegExp(`(${cleaned.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  const lowerSet = new Set(cleaned.map((k) => k.toLowerCase()));

  return parts
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      highlighted: lowerSet.has(part.toLowerCase()),
    }));
}

export const HighlightedAnswer: React.FC<HighlightedAnswerProps> = ({
  answerText,
  highlightedKeywords,
  missingConcepts,
  idealAnswerOutline,
}) => {
  const [showIdeal, setShowIdeal] = useState(false);

  const segments = useMemo(
    () => splitHighlightedText(answerText, highlightedKeywords),
    [answerText, highlightedKeywords]
  );

  const hasKeywords = Boolean(highlightedKeywords && highlightedKeywords.length > 0);
  const hasMissing = Boolean(missingConcepts && missingConcepts.length > 0);
  const hasIdeal = Boolean(idealAnswerOutline && idealAnswerOutline.trim());

  return (
    <div className="space-y-2.5">
      <div className="rounded-lg bg-slate-50/90 px-3.5 py-2.5 text-sm leading-relaxed text-slate-700 dark:bg-slate-950/80 dark:text-slate-300">
        {segments.map((seg, idx) =>
          seg.highlighted ? (
            <mark
              key={idx}
              className="rounded bg-emerald-100/90 px-1 py-0.5 font-medium text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300"
            >
              {seg.text}
            </mark>
          ) : (
            <React.Fragment key={idx}>{seg.text}</React.Fragment>
          )
        )}
      </div>

      {(hasKeywords || hasMissing || hasIdeal) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500 dark:text-slate-400">
            {hasKeywords && (
              <span>
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  Strong terms:
                </span>{' '}
                {highlightedKeywords!.join(' · ')}
              </span>
            )}
            {hasMissing && (
              <span>
                <span className="font-medium text-amber-700 dark:text-amber-400">
                  Missed concepts:
                </span>{' '}
                {missingConcepts!.join(' · ')}
              </span>
            )}
          </div>

          {hasIdeal && (
            <button
              type="button"
              onClick={() => setShowIdeal((prev) => !prev)}
              className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800 dark:text-sky-400 dark:hover:text-sky-300 whitespace-nowrap shrink-0"
            >
              <span>
                {showIdeal
                  ? 'Hide Ideal Framing'
                  : 'How a Senior Engineer Would Frame This'}
              </span>
              {showIdeal ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>
      )}

      <AnimatePresence initial={false}>
        {showIdeal && hasIdeal && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-lg border border-blue-200/80 bg-blue-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-slate-300"
          >
            <p className="mb-1 font-semibold text-blue-800 dark:text-sky-300">
              Ideal Answer Structure
            </p>
            <p>{idealAnswerOutline}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
