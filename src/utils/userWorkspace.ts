import type { Difficulty } from '../types';

export interface UserSettings {
  candidateName: string;
  defaultDifficulty: Difficulty;
  autoPlayQuestionAudio: boolean;
  showCameraCheck: boolean;
}

export interface SavedQuestionItem {
  id: string;
  question: string;
  role: string;
  difficulty: Difficulty;
  idealAnswerOutline?: string;
  savedAt: string;
  sessionId?: number;
}

const SETTINGS_KEY = 'interview-studio-settings';
const SAVED_QUESTIONS_KEY = 'interview-studio-saved-questions';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  candidateName: 'Riyanshu',
  defaultDifficulty: 'INTERMEDIATE',
  autoPlayQuestionAudio: false,
  showCameraCheck: true,
};

export function loadUserSettings(): UserSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_USER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      candidateName:
        typeof parsed.candidateName === 'string' && parsed.candidateName.trim()
          ? parsed.candidateName.trim()
          : DEFAULT_USER_SETTINGS.candidateName,
      defaultDifficulty:
        parsed.defaultDifficulty === 'BEGINNER' ||
        parsed.defaultDifficulty === 'INTERMEDIATE' ||
        parsed.defaultDifficulty === 'ADVANCED'
          ? parsed.defaultDifficulty
          : DEFAULT_USER_SETTINGS.defaultDifficulty,
      autoPlayQuestionAudio: Boolean(parsed.autoPlayQuestionAudio),
      showCameraCheck:
        typeof parsed.showCameraCheck === 'boolean'
          ? parsed.showCameraCheck
          : DEFAULT_USER_SETTINGS.showCameraCheck,
    };
  } catch {
    return DEFAULT_USER_SETTINGS;
  }
}

export function saveUserSettings(settings: UserSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function loadSavedQuestions(): SavedQuestionItem[] {
  try {
    const raw = window.localStorage.getItem(SAVED_QUESTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedQuestionItem[]) : [];
  } catch {
    return [];
  }
}

export function saveQuestionsList(items: SavedQuestionItem[]): void {
  try {
    window.localStorage.setItem(SAVED_QUESTIONS_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}
