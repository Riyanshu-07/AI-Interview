import React, { useEffect, useRef } from 'react';
import { Loader2, Mic, Send, Square } from 'lucide-react';
import { AudioWaveform } from './AudioWaveform';
import { formatDurationClock } from '../utils/speechCoaching';

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder: string;
  disabled?: boolean;
  isSubmitting?: boolean;
  canSubmit?: boolean;
  showMic?: boolean;
  isRecording?: boolean;
  isTranscribing?: boolean;
  recordingSec?: number;
  micStream?: MediaStream | null;
  onToggleRecording?: () => void;
  speechMetricHint?: string | null;
}

export const Composer: React.FC<ComposerProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder,
  disabled = false,
  isSubmitting = false,
  canSubmit,
  showMic = false,
  isRecording = false,
  isTranscribing = false,
  recordingSec = 0,
  micStream = null,
  onToggleRecording,
  speechMetricHint = null,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 84), 200)}px`;
  }, [value]);

  const submitAllowed =
    (canSubmit !== undefined ? canSubmit : value.trim().length > 0) &&
    !disabled &&
    !isSubmitting &&
    !isTranscribing;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (submitAllowed) {
        onSubmit();
      }
    }
  };

  return (
    <div className="border-t border-slate-200/80 bg-white px-4 py-3.5 dark:border-slate-800/80 dark:bg-[#0e1420]">
      <div className="mx-auto w-full max-w-[780px] space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Your answer
          </span>
          <div className="flex items-center gap-3">
            {speechMetricHint && (
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {speechMetricHint}
              </span>
            )}
            <span className="hidden text-[11px] text-slate-400 dark:text-slate-500 sm:inline">
              Ctrl + Enter to submit
            </span>
          </div>
        </div>

        {isRecording && (
          <AudioWaveform
            mode="recording"
            stream={micStream}
            active={isRecording}
          />
        )}

        <textarea
          ref={textareaRef}
          rows={3}
          value={value}
          disabled={disabled || isSubmitting}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="min-h-[84px] max-h-52 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[14.5px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none disabled:opacity-60 dark:border-slate-700/90 dark:bg-[#111827] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-[#111827]"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {showMic && onToggleRecording && (
              <button
                type="button"
                onClick={onToggleRecording}
                disabled={disabled || isSubmitting || isTranscribing}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  isRecording
                    ? 'border-red-600 bg-red-600 text-white hover:bg-red-700 dark:border-red-500 dark:bg-red-500 dark:hover:bg-red-400'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="h-3 w-3 fill-current" />
                    <span className="font-mono tabular-nums">
                      Stop ({formatDurationClock(recordingSec)})
                    </span>
                  </>
                ) : isTranscribing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Transcribing...</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" />
                    <span>Record voice</span>
                  </>
                )}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onSubmit}
            disabled={!submitAllowed}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 whitespace-nowrap"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Evaluating...</span>
              </>
            ) : (
              <>
                <span>Submit answer</span>
                <Send className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
