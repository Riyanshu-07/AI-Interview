import type {
  Difficulty,
  EvaluateAnswerResponse,
  ExperienceLevel,
  InterviewSession,
  InterviewType,
  TranscriptionResponse,
  VisualAnalysis,
} from '../types';

function isTransientNetworkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    err.name === 'TypeError' &&
    (msg.includes('load failed') ||
      msg.includes('failed to fetch') ||
      msg.includes('networkerror') ||
      msg.includes('network request failed'))
  );
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const maxRetries = method === 'GET' || method === 'DELETE' ? 2 : 1;
  const requestInit: RequestInit = {
    credentials: 'same-origin',
    ...init,
  };
  let lastErr: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fetch(input, requestInit);
    } catch (err) {
      lastErr = err;
      if (!isTransientNetworkError(err) || attempt === maxRetries) {
        break;
      }
      await sleep(400 * (attempt + 1));
    }
  }

  if (isTransientNetworkError(lastErr)) {
    throw new Error(
      'Unable to reach the interview server right now. Please try again.'
    );
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error('Network request failed.');
}

async function extractResponseError(res: Response, fallback: string): Promise<string> {
  if (res.status === 401) {
    return 'Preview session expired (401). Please refresh the AI Studio page or reopen the app preview.';
  }
  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      const data = (await res.json()) as { error?: string; detail?: string };
      if (data.error || data.detail) {
        return data.error || data.detail || fallback;
      }
    } catch {
      // ignore JSON parse failure
    }
  }
  if (!contentType.includes('text/html')) {
    const text = await res.text().catch(() => '');
    if (text && !text.trimStart().startsWith('<')) {
      return text;
    }
  }
  return fallback;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const message = await extractResponseError(
      res,
      `Request failed (${res.status})`
    );
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export async function listSessions(): Promise<InterviewSession[]> {
  const res = await apiFetch('/api/interview-sessions');
  return parseJsonOrThrow<InterviewSession[]>(res);
}

export async function getSession(sessionId: number): Promise<InterviewSession> {
  const res = await apiFetch(`/api/interview-sessions/${sessionId}`);
  return parseJsonOrThrow<InterviewSession>(res);
}

export async function deleteSession(sessionId: number): Promise<void> {
  const res = await apiFetch(`/api/interview-sessions/${sessionId}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const message = await extractResponseError(res, 'Could not delete session');
    throw new Error(message);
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
  const res = await apiFetch('/api/interview-sessions/start', {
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
  const res = await apiFetch(`/api/interview-sessions/${sessionId}/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answer }),
  });
  return parseJsonOrThrow<EvaluateAnswerResponse>(res);
}

export async function completeInterview(
  sessionId: number
): Promise<InterviewSession> {
  const res = await apiFetch(`/api/interview-sessions/${sessionId}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await parseJsonOrThrow<{ session: InterviewSession }>(res);
  return data.session;
}

export async function fetchQuestionAudio(
  sessionId: number,
  questionIndex?: number
): Promise<Blob> {
  const query =
    typeof questionIndex === 'number' && Number.isInteger(questionIndex)
      ? `?questionIndex=${questionIndex}`
      : '';
  const res = await apiFetch(`/api/interview-sessions/${sessionId}/audio${query}`);
  if (!res.ok) {
    const message = await extractResponseError(
      res,
      `Speech synthesis failed (${res.status})`
    );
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
  const res = await apiFetch(`/api/interview-sessions/${sessionId}/transcribe`, {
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
  const res = await apiFetch(`/api/interview-sessions/${sessionId}/visual`, {
    method: 'POST',
    body: formData,
  });
  return parseJsonOrThrow<VisualAnalysis>(res);
}
