export interface SpeechCoachingMetrics {
  wordCount: number;
  fillerCount: number;
  fillerMatches: { phrase: string; count: number }[];
  wpm: number | null;
  paceLabel: string;
  paceTone: 'nominal' | 'elevated' | 'neutral';
}

const FILLER_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: 'um', regex: /\bum+\b/gi },
  { label: 'uh', regex: /\buh+\b/gi },
  { label: 'er', regex: /\ber+\b/gi },
  { label: 'basically', regex: /\bbasically\b/gi },
  { label: 'actually', regex: /\bactually\b/gi },
  { label: 'literally', regex: /\bliterally\b/gi },
  { label: 'you know', regex: /\byou know\b/gi },
  { label: 'sort of', regex: /\bsort of\b/gi },
  { label: 'kind of', regex: /\bkind of\b/gi },
  { label: 'I mean', regex: /\bi mean\b/gi },
  { label: 'like,', regex: /(?:,\s*like\b|\blike\s*,)/gi },
];

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function analyzeSpeechDelivery(
  text: string,
  spokenSeconds: number
): SpeechCoachingMetrics {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/) : [];
  const wordCount = words.length;

  const fillerMatches: { phrase: string; count: number }[] = [];
  let fillerCount = 0;

  if (trimmed) {
    for (const pattern of FILLER_PATTERNS) {
      const matches = trimmed.match(pattern.regex);
      if (matches && matches.length > 0) {
        fillerCount += matches.length;
        fillerMatches.push({ phrase: pattern.label, count: matches.length });
      }
    }
  }

  let wpm: number | null = null;
  let paceLabel = 'Awaiting voice pace';
  let paceTone: SpeechCoachingMetrics['paceTone'] = 'neutral';

  if (wordCount > 0 && spokenSeconds >= 3) {
    wpm = Math.round((wordCount / spokenSeconds) * 60);
    if (wpm < 105) {
      paceLabel = 'Measured · Room to flow';
      paceTone = 'neutral';
    } else if (wpm <= 155) {
      paceLabel = 'Ideal Speaking Pace';
      paceTone = 'nominal';
    } else {
      paceLabel = 'Fast · Pause slightly';
      paceTone = 'elevated';
    }
  } else if (wordCount > 0) {
    paceLabel = wordCount >= 35 ? 'Substantive depth' : 'Concise draft';
  }

  return {
    wordCount,
    fillerCount,
    fillerMatches,
    wpm,
    paceLabel,
    paceTone,
  };
}
