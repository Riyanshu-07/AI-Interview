import type {
  Difficulty,
  EvaluateAnswerResponse,
  ExperienceLevel,
  InterviewSession,
  InterviewType,
  TranscriptionResponse,
  VisualAnalysis,
} from '../types';

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string; detail?: string };
      message = data.error || data.detail || message;
    } catch {
      const text = await res.text().catch(() => '');
      if (text) message = text;
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export async function listSessions(): Promise<InterviewSession[]> {
  const res = await fetch('/api/interview-sessions');
  return parseJsonOrThrow<InterviewSession[]>(res);
}

export async function getSession(sessionId: number): Promise<InterviewSession> {
  const res = await fetch(`/api/interview-sessions/${sessionId}`);
  return parseJsonOrThrow<InterviewSession>(res);
}

export async function deleteSession(sessionId: number): Promise<void> {
  const res = await fetch(`/api/interview-sessions/${sessionId}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    throw new Error('Could not delete session');
  }
}

export interface StartInterviewPayload {
  candidateName: string;
  role: string;
  difficulty: Difficulty;
  resumeSummary?: string;
  experienceLevel?: ExperienceLevel;
  interviewType?: InterviewType;
  targetQuestionCount?: number;
  programmingLanguage?: string;
  durationMinutes?: number;
  jobDescription?: string;
}

export async function startInterview(
  payload: StartInterviewPayload
): Promise<InterviewSession> {
  const res = await fetch('/api/interview-sessions/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<InterviewSession>(res);
}

export async function submitAnswer(
  sessionId: number,
  answer: string
): Promise<EvaluateAnswerResponse> {
  const res = await fetch(`/api/interview-sessions/${sessionId}/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answer }),
  });
  return parseJsonOrThrow<EvaluateAnswerResponse>(res);
}

export async function completeInterview(
  sessionId: number
): Promise<InterviewSession> {
  const res = await fetch(`/api/interview-sessions/${sessionId}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await parseJsonOrThrow<{ session: InterviewSession }>(res);
  return data.session;
}

export async function fetchQuestionAudio(sessionId: number): Promise<Blob> {
  const res = await fetch(`/api/interview-sessions/${sessionId}/audio`);
  if (!res.ok) {
    let message = `Speech synthesis failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // ignore parse failure
    }
    throw new Error(message);
  }
  return await res.blob();
}

export async function transcribeAudioChunk(
  sessionId: number,
  chunk: Blob,
  filename = 'answer.webm'
): Promise<TranscriptionResponse> {
  const formData = new FormData();
  formData.append('chunk', chunk, filename);
  const res = await fetch(`/api/interview-sessions/${sessionId}/transcribe`, {
    method: 'POST',
    body: formData,
  });
  return parseJsonOrThrow<TranscriptionResponse>(res);
}

export async function analyzeVisualFrame(
  sessionId: number,
  frame: Blob,
  width: number,
  height: number
): Promise<VisualAnalysis> {
  const formData = new FormData();
  formData.append('frame', frame, 'camera-frame.jpg');
  formData.append('width', String(width));
  formData.append('height', String(height));
  const res = await fetch(`/api/interview-sessions/${sessionId}/visual`, {
    method: 'POST',
    body: formData,
  });
  return parseJsonOrThrow<VisualAnalysis>(res);
}
