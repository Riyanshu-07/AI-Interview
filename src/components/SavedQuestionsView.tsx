import React, { useState } from 'react';
import { ArrowRight, Bookmark, Check, Copy, Trash2 } from 'lucide-react';
import type { Difficulty } from '../types';
import type { SavedQuestionItem } from '../utils/userWorkspace';
import { MessageContent } from './MessageContent';

interface SavedQuestionsViewProps {
  items: SavedQuestionItem[];
  onRemove: (id: string) => void;
  onPracticeRole: (role: string, difficulty: Difficulty) => void;
}

export const SavedQuestionsView: React.FC<SavedQuestionsViewProps> = ({
  items,
  onRemove,
  onPracticeRole,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div className="mx-auto w-full max-w-[820px] space-y-6 px-6 py-8">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Saved questions
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Bookmark questions during any interview to review model outlines later.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 px-6 py-12 text-center dark:border-slate-800">
          <Bookmark className="mx-auto h-5 w-5 text-slate-400" />
          <p className="mt-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
            No saved questions yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click Save under any interviewer message to bookmark it.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800/80 dark:border-slate-800/80 dark:bg-[#0e1420]">
          {items.map((item) => (
            <div key={item.id} className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {item.role} · {item.difficulty} ·{' '}
                  {new Date(item.savedAt).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void handleCopy(item.id, item.question)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPracticeRole(item.role, item.difficulty)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    <span>Practice</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label="Remove saved question"
                    className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <MessageContent text={item.question} />

              {item.idealAnswerOutline && (
                <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:bg-[#111827] dark:text-slate-300">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    Suggested model answer:{' '}
                  </span>
                  {item.idealAnswerOutline}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
