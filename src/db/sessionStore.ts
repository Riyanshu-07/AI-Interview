import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  AnswerEvaluation,
  Difficulty,
  EvaluationCategoryScores,
  InterviewConfig,
  InterviewQuestion,
  InterviewSession,
  SessionFinalReport,
  VisualAnalysis,
} from '../types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json');

const META_PREFIX = '__INTERVIEW_META_V1__\n';
const RESUME_MARKER = '\n__RESUME__\n';

interface PackedSessionMeta {
  config?: InterviewConfig;
  finalReport?: SessionFinalReport;
  evaluationExtras?: Record<
    number,
    {
      categoryScores?: EvaluationCategoryScores;
      betterApproach?: string;
    }
  >;
}

function encodeResumeEnvelope(session: InterviewSession): string | null {
  const evaluationExtras: PackedSessionMeta['evaluationExtras'] = {};
  for (const ev of session.evaluations) {
    if (ev.categoryScores || ev.betterApproach) {
      evaluationExtras[ev.questionNumber] = {
        categoryScores: ev.categoryScores,
        betterApproach: ev.betterApproach,
      };
    }
  }

  const hasMeta =
    Boolean(session.config) ||
    Boolean(session.finalReport) ||
    Object.keys(evaluationExtras).length > 0;

  const cleanResume = session.resumeSummary?.trim() || '';
  if (!hasMeta) {
    return cleanResume || null;
  }

  const meta: PackedSessionMeta = {
    config: session.config,
    finalReport: session.finalReport,
    evaluationExtras:
      Object.keys(evaluationExtras).length > 0 ? evaluationExtras : undefined,
  };

  return `${META_PREFIX}${JSON.stringify(meta)}${RESUME_MARKER}${cleanResume}`;
}

function decodeResumeEnvelope(raw: string | null): {
  resumeSummary?: string;
  meta: PackedSessionMeta;
} {
  if (!raw) {
    return { meta: {} };
  }
  if (!raw.startsWith(META_PREFIX)) {
    return { resumeSummary: raw, meta: {} };
  }
  const rest = raw.slice(META_PREFIX.length);
  const markerIdx = rest.indexOf(RESUME_MARKER);
  if (markerIdx === -1) {
    return { resumeSummary: raw, meta: {} };
  }
  const jsonPart = rest.slice(0, markerIdx);
  const resumePart = rest.slice(markerIdx + RESUME_MARKER.length).trim();
  try {
    const parsed = JSON.parse(jsonPart) as PackedSessionMeta;
    return {
      resumeSummary: resumePart || undefined,
      meta: parsed ?? {},
    };
  } catch {
    return { resumeSummary: resumePart || undefined, meta: {} };
  }
}

// --------------------------------------------------
// Supabase Client Initialization (Server-Side Only)
// --------------------------------------------------

let supabaseClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return Boolean(url && key && url.startsWith('https://'));
}

function getSupabase(): SupabaseClient {
  if (!supabaseClient) {
    const url = process.env.SUPABASE_URL?.trim();
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!url || !key) {
      throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
    }
    supabaseClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseClient;
}

// --------------------------------------------------
// In-Memory Hot Cache (Zero-latency active session reads)
// --------------------------------------------------

const hotSessionCache = new Map<number, InterviewSession>();
let cachedMaxSessionId: number | null = null;
let supportsExtendedAnswerCols: boolean | null = null;
let supportsResumeSummaryCol: boolean | null = null;

function cacheSession(session: InterviewSession): void {
  hotSessionCache.set(session.sessionId, session);
  if (cachedMaxSessionId === null || session.sessionId > cachedMaxSessionId) {
    cachedMaxSessionId = session.sessionId;
  }
  if (hotSessionCache.size > 100) {
    const oldestKey = hotSessionCache.keys().next().value;
    if (typeof oldestKey === 'number') {
      hotSessionCache.delete(oldestKey);
    }
  }
}

// --------------------------------------------------
// Local JSON Fallback Helpers (when Supabase secrets unset)
// --------------------------------------------------

function loadLocalSessions(): Map<number, InterviewSession> {
  const map = new Map<number, InterviewSession>();
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const raw = fs.readFileSync(SESSIONS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as InterviewSession[];
      if (Array.isArray(parsed)) {
        for (const s of parsed) {
          if (typeof s?.sessionId === 'number') {
            map.set(s.sessionId, {
              ...s,
              evaluations: Array.isArray(s.evaluations) ? s.evaluations : [],
              visualAnalyses: Array.isArray(s.visualAnalyses)
                ? s.visualAnalyses
                : [],
            });
          }
        }
      }
    }
  } catch (err) {
    console.error('Failed to load local sessions:', err);
  }
  return map;
}

function saveLocalSessions(map: Map<number, InterviewSession>): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const list = Array.from(map.values()).sort(
      (a, b) => b.sessionId - a.sessionId
    );
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist local sessions:', err);
  }
}

const localSessions = loadLocalSessions();

// --------------------------------------------------
// Supabase Row Types & Hydration
// --------------------------------------------------

interface DbSessionRow {
  session_id: number;
  candidate_name: string;
  role: string;
  difficulty: Difficulty;
  resume_summary: string | null;
  current_question_index: number;
  completed: boolean;
  created_at: string;
}

interface DbQuestionRow {
  session_id: number;
  question_number: number;
  role: string;
  difficulty: Difficulty;
  question: string;
}

interface DbAnswerRow {
  session_id: number;
  question_number: number;
  answer: string;
  score: number | null;
  relevance: number | null;
  technical_accuracy: number | null;
  strengths: string[] | null;
  improvements: string[] | null;
  feedback: string | null;
  suggested_difficulty: Difficulty | null;
  next_difficulty: Difficulty | null;
  completed: boolean | null;
  completion_reason: string | null;
  highlighted_keywords?: string[] | null;
  missing_concepts?: string[] | null;
  ideal_answer_outline?: string | null;
}

interface DbVisualRow {
  session_id: number;
  timestamp: string;
  frame_width: number;
  frame_height: number;
  pose_analysis: VisualAnalysis['poseAnalysis'];
  face_analysis: VisualAnalysis['faceAnalysis'];
  limitations: string[] | null;
}

function hydrateSession(
  row: DbSessionRow,
  questionRows: DbQuestionRow[],
  answerRows: DbAnswerRow[],
  visualRows: DbVisualRow[]
): InterviewSession {
  const { resumeSummary, meta } = decodeResumeEnvelope(row.resume_summary);

  const sortedQuestions = [...questionRows].sort(
    (a, b) => a.question_number - b.question_number
  );
  const sortedAnswers = [...answerRows].sort(
    (a, b) => a.question_number - b.question_number
  );
  const sortedVisuals = [...visualRows].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const questions: InterviewQuestion[] = sortedQuestions.map((q) => ({
    questionNumber: q.question_number,
    role: q.role,
    difficulty: q.difficulty,
    question: q.question,
  }));

  const answers: string[] = sortedAnswers.map((a) => a.answer);

  const evaluations: AnswerEvaluation[] = sortedAnswers
    .filter((a) => a.score != null)
    .map((a) => {
      const extras = meta.evaluationExtras?.[a.question_number];
      return {
        questionNumber: a.question_number,
        score: Number(a.score ?? 0),
        relevance: Number(a.relevance ?? 0),
        technicalAccuracy: Number(a.technical_accuracy ?? 0),
        categoryScores: extras?.categoryScores,
        strengths: Array.isArray(a.strengths) ? a.strengths : [],
        improvements: Array.isArray(a.improvements) ? a.improvements : [],
        feedback: a.feedback ?? '',
        betterApproach: extras?.betterApproach,
        suggestedDifficulty: a.suggested_difficulty ?? row.difficulty,
        nextDifficulty: a.next_difficulty ?? row.difficulty,
        completed: Boolean(a.completed),
        completionReason: a.completion_reason ?? '',
        highlightedKeywords: Array.isArray(a.highlighted_keywords)
          ? a.highlighted_keywords
          : undefined,
        missingConcepts: Array.isArray(a.missing_concepts)
          ? a.missing_concepts
          : undefined,
        idealAnswerOutline: a.ideal_answer_outline ?? undefined,
      };
    });

  const visualAnalyses: VisualAnalysis[] = sortedVisuals.map((v) => ({
    timestamp: v.timestamp,
    frameWidth: v.frame_width,
    frameHeight: v.frame_height,
    poseAnalysis: v.pose_analysis,
    faceAnalysis: v.face_analysis,
    limitations: Array.isArray(v.limitations) ? v.limitations : [],
  }));

  return {
    sessionId: Number(row.session_id),
    candidateName: row.candidate_name,
    role: row.role,
    difficulty: row.difficulty,
    resumeSummary,
    config: meta.config,
    finalReport: meta.finalReport,
    currentQuestionIndex: row.current_question_index,
    completed: row.completed,
    createdAt: row.created_at ?? '',
    questions,
    answers,
    evaluations,
    visualAnalyses,
  };
}

// --------------------------------------------------
// Public Store Operations
// --------------------------------------------------

export async function generateNextSessionId(): Promise<number> {
  if (!isSupabaseConfigured()) {
    const maxId = Math.max(1000, ...Array.from(localSessions.keys()));
    return maxId + 1;
  }

  if (cachedMaxSessionId !== null) {
    cachedMaxSessionId += 1;
    return cachedMaxSessionId;
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('interview_sessions')
    .select('session_id')
    .order('session_id', { ascending: false })
    .limit(1);

  if (error) {
    throw new Error(`Supabase error reading session IDs: ${error.message}`);
  }

  const latest = data?.[0]?.session_id ? Number(data[0].session_id) : 1000;
  cachedMaxSessionId = Math.max(1000, latest) + 1;
  return cachedMaxSessionId;
}

export async function listAllSessions(): Promise<InterviewSession[]> {
  if (!isSupabaseConfigured()) {
    return Array.from(localSessions.values()).sort(
      (a, b) => b.sessionId - a.sessionId
    );
  }

  const supabase = getSupabase();
  const [sessionsRes, questionsRes, answersRes, visualsRes] = await Promise.all([
    supabase
      .from('interview_sessions')
      .select('*')
      .order('session_id', { ascending: false }),
    supabase.from('interview_questions').select('*'),
    supabase.from('interview_answers').select('*'),
    supabase.from('interview_visual_analyses').select('*'),
  ]);

  if (sessionsRes.error) {
    throw new Error(
      `Supabase error listing sessions: ${sessionsRes.error.message}`
    );
  }
  if (questionsRes.error) {
    throw new Error(
      `Supabase error loading questions: ${questionsRes.error.message}`
    );
  }
  if (answersRes.error) {
    throw new Error(
      `Supabase error loading answers: ${answersRes.error.message}`
    );
  }
  if (visualsRes.error) {
    throw new Error(
      `Supabase error loading visuals: ${visualsRes.error.message}`
    );
  }

  const sessionRows = (sessionsRes.data ?? []) as DbSessionRow[];
  const qBySession = new Map<number, DbQuestionRow[]>();
  const aBySession = new Map<number, DbAnswerRow[]>();
  const vBySession = new Map<number, DbVisualRow[]>();

  for (const q of (questionsRes.data ?? []) as DbQuestionRow[]) {
    const sid = Number(q.session_id);
    const arr = qBySession.get(sid) ?? [];
    arr.push(q);
    qBySession.set(sid, arr);
  }
  for (const a of (answersRes.data ?? []) as DbAnswerRow[]) {
    const sid = Number(a.session_id);
    const arr = aBySession.get(sid) ?? [];
    arr.push(a);
    aBySession.set(sid, arr);
  }
  for (const v of (visualsRes.data ?? []) as DbVisualRow[]) {
    const sid = Number(v.session_id);
    const arr = vBySession.get(sid) ?? [];
    arr.push(v);
    vBySession.set(sid, arr);
  }

  const sessions = sessionRows.map((row) => {
    const sid = Number(row.session_id);
    const hydrated = hydrateSession(
      row,
      qBySession.get(sid) ?? [],
      aBySession.get(sid) ?? [],
      vBySession.get(sid) ?? []
    );
    const cached = hotSessionCache.get(sid);
    if (cached) {
      hydrated.config ??= cached.config;
      hydrated.finalReport ??= cached.finalReport;
      for (let i = 0; i < hydrated.evaluations.length; i += 1) {
        const cachedEv = cached.evaluations[i];
        const dbEv = hydrated.evaluations[i];
        if (cachedEv && dbEv) {
          dbEv.highlightedKeywords ??= cachedEv.highlightedKeywords;
          dbEv.missingConcepts ??= cachedEv.missingConcepts;
          dbEv.idealAnswerOutline ??= cachedEv.idealAnswerOutline;
          dbEv.categoryScores ??= cachedEv.categoryScores;
          dbEv.betterApproach ??= cachedEv.betterApproach;
        }
      }
    }
    return hydrated;
  });

  if (sessions.length > 0 && cachedMaxSessionId === null) {
    cachedMaxSessionId = Math.max(1000, ...sessions.map((s) => s.sessionId));
  }

  return sessions;
}

export async function getSessionById(
  sessionId: number
): Promise<InterviewSession | null> {
  if (!Number.isFinite(sessionId)) return null;

  if (!isSupabaseConfigured()) {
    return localSessions.get(sessionId) ?? null;
  }

  const cached = hotSessionCache.get(sessionId);
  if (cached) {
    return cached;
  }

  const supabase = getSupabase();
  const [sessionRes, questionsRes, answersRes, visualsRes] = await Promise.all([
    supabase
      .from('interview_sessions')
      .select('*')
      .eq('session_id', sessionId)
      .maybeSingle(),
    supabase
      .from('interview_questions')
      .select('*')
      .eq('session_id', sessionId),
    supabase
      .from('interview_answers')
      .select('*')
      .eq('session_id', sessionId),
    supabase
      .from('interview_visual_analyses')
      .select('*')
      .eq('session_id', sessionId),
  ]);

  if (sessionRes.error) {
    throw new Error(
      `Supabase error fetching session: ${sessionRes.error.message}`
    );
  }
  if (!sessionRes.data) return null;
  if (questionsRes.error) {
    throw new Error(
      `Supabase error fetching questions: ${questionsRes.error.message}`
    );
  }
  if (answersRes.error) {
    throw new Error(
      `Supabase error fetching answers: ${answersRes.error.message}`
    );
  }
  if (visualsRes.error) {
    throw new Error(
      `Supabase error fetching visuals: ${visualsRes.error.message}`
    );
  }

  const hydrated = hydrateSession(
    sessionRes.data as DbSessionRow,
    (questionsRes.data ?? []) as DbQuestionRow[],
    (answersRes.data ?? []) as DbAnswerRow[],
    (visualsRes.data ?? []) as DbVisualRow[]
  );
  cacheSession(hydrated);
  return hydrated;
}

export async function createSessionRecord(
  session: InterviewSession
): Promise<void> {
  cacheSession(session);

  if (!isSupabaseConfigured()) {
    localSessions.set(session.sessionId, session);
    saveLocalSessions(localSessions);
    return;
  }

  const supabase = getSupabase();
  const encodedResume = encodeResumeEnvelope(session);
  let sessionErr: { message: string } | null = null;

  if (supportsResumeSummaryCol !== false) {
    const res = await supabase.from('interview_sessions').insert({
      session_id: session.sessionId,
      candidate_name: session.candidateName,
      role: session.role,
      difficulty: session.difficulty,
      resume_summary: encodedResume,
      current_question_index: session.currentQuestionIndex,
      completed: session.completed,
      created_at: session.createdAt,
    });
    sessionErr = res.error;
    if (!sessionErr) {
      supportsResumeSummaryCol = true;
    } else if (sessionErr.message.includes('schema cache')) {
      supportsResumeSummaryCol = false;
    }
  }

  if (supportsResumeSummaryCol === false) {
    const retry = await supabase.from('interview_sessions').insert({
      session_id: session.sessionId,
      candidate_name: session.candidateName,
      role: session.role,
      difficulty: session.difficulty,
      current_question_index: session.currentQuestionIndex,
      completed: session.completed,
    });
    sessionErr = retry.error;
  }

  if (sessionErr) {
    throw new Error(`Supabase error creating session: ${sessionErr.message}`);
  }

  const firstQuestion = session.questions[0];
  if (firstQuestion) {
    const { error: qErr } = await supabase.from('interview_questions').insert({
      session_id: session.sessionId,
      question_number: firstQuestion.questionNumber,
      role: firstQuestion.role,
      difficulty: firstQuestion.difficulty,
      question: firstQuestion.question,
    });
    if (qErr) {
      throw new Error(
        `Supabase error saving first question: ${qErr.message}`
      );
    }
  }
}

export async function saveAnswerEvaluationRecord(
  session: InterviewSession,
  answerText: string,
  evaluation: AnswerEvaluation,
  nextQuestionObj: InterviewQuestion | null
): Promise<void> {
  cacheSession(session);

  if (!isSupabaseConfigured()) {
    localSessions.set(session.sessionId, session);
    saveLocalSessions(localSessions);
    return;
  }

  const supabase = getSupabase();

  const insertAnswer = async () => {
    let ansErr: { message: string } | null = null;

    if (supportsExtendedAnswerCols !== false) {
      const fullRes = await supabase.from('interview_answers').insert({
        session_id: session.sessionId,
        question_number: evaluation.questionNumber,
        answer: answerText,
        score: evaluation.score,
        relevance: evaluation.relevance,
        technical_accuracy: evaluation.technicalAccuracy,
        strengths: evaluation.strengths,
        improvements: evaluation.improvements,
        feedback: evaluation.feedback,
        suggested_difficulty: evaluation.suggestedDifficulty,
        next_difficulty: evaluation.nextDifficulty,
        completed: evaluation.completed,
        completion_reason: evaluation.completionReason,
        highlighted_keywords: evaluation.highlightedKeywords ?? [],
        missing_concepts: evaluation.missingConcepts ?? [],
        ideal_answer_outline: evaluation.idealAnswerOutline ?? null,
      });
      ansErr = fullRes.error;
      if (!ansErr) {
        supportsExtendedAnswerCols = true;
      } else if (ansErr.message.includes('schema cache')) {
        supportsExtendedAnswerCols = false;
      }
    }

    if (supportsExtendedAnswerCols === false) {
      const retryBase = await supabase.from('interview_answers').insert({
        session_id: session.sessionId,
        question_number: evaluation.questionNumber,
        answer: answerText,
        score: evaluation.score,
        relevance: evaluation.relevance,
        technical_accuracy: evaluation.technicalAccuracy,
        strengths: evaluation.strengths,
        improvements: evaluation.improvements,
        feedback: evaluation.feedback,
        suggested_difficulty: evaluation.suggestedDifficulty,
        next_difficulty: evaluation.nextDifficulty,
        completed: evaluation.completed,
        completion_reason: evaluation.completionReason,
      });
      ansErr = retryBase.error;
    }

    if (ansErr && ansErr.message.includes('schema cache')) {
      const retryMinimal = await supabase.from('interview_answers').insert({
        session_id: session.sessionId,
        question_number: evaluation.questionNumber,
        answer: answerText,
      });
      ansErr = retryMinimal.error;
    }

    if (ansErr) {
      throw new Error(`Supabase error saving answer: ${ansErr.message}`);
    }
  };

  const insertNextQuestion = async () => {
    if (!nextQuestionObj) return;
    const { error: qErr } = await supabase.from('interview_questions').insert({
      session_id: session.sessionId,
      question_number: nextQuestionObj.questionNumber,
      role: nextQuestionObj.role,
      difficulty: nextQuestionObj.difficulty,
      question: nextQuestionObj.question,
    });
    if (qErr) {
      throw new Error(
        `Supabase error saving next question: ${qErr.message}`
      );
    }
  };

  const updateSession = async () => {
    const encodedResume = encodeResumeEnvelope(session);
    let updateErr: { message: string } | null = null;

    if (supportsResumeSummaryCol !== false) {
      const fullUpdate = await supabase
        .from('interview_sessions')
        .update({
          difficulty: session.difficulty,
          current_question_index: session.currentQuestionIndex,
          completed: session.completed,
          resume_summary: encodedResume,
        })
        .eq('session_id', session.sessionId);
      updateErr = fullUpdate.error;
      if (!updateErr) {
        supportsResumeSummaryCol = true;
      } else if (updateErr.message.includes('schema cache')) {
        supportsResumeSummaryCol = false;
      }
    }

    if (supportsResumeSummaryCol === false) {
      const retry = await supabase
        .from('interview_sessions')
        .update({
          difficulty: session.difficulty,
          current_question_index: session.currentQuestionIndex,
          completed: session.completed,
        })
        .eq('session_id', session.sessionId);
      updateErr = retry.error;
    }

    if (updateErr) {
      throw new Error(`Supabase error updating session: ${updateErr.message}`);
    }
  };

  await Promise.all([insertAnswer(), insertNextQuestion(), updateSession()]);
}

export async function completeSessionRecord(
  session: InterviewSession
): Promise<void> {
  cacheSession(session);

  if (!isSupabaseConfigured()) {
    localSessions.set(session.sessionId, session);
    saveLocalSessions(localSessions);
    return;
  }

  const supabase = getSupabase();
  const encodedResume = encodeResumeEnvelope(session);
  let { error: updateErr } = await supabase
    .from('interview_sessions')
    .update({
      completed: true,
      resume_summary: encodedResume,
    })
    .eq('session_id', session.sessionId);

  if (updateErr && updateErr.message.includes('schema cache')) {
    const retry = await supabase
      .from('interview_sessions')
      .update({ completed: true })
      .eq('session_id', session.sessionId);
    updateErr = retry.error;
  }

  if (updateErr) {
    throw new Error(`Supabase error completing session: ${updateErr.message}`);
  }
}

export async function saveVisualAnalysisRecord(
  session: InterviewSession,
  analysis: VisualAnalysis
): Promise<void> {
  cacheSession(session);

  if (!isSupabaseConfigured()) {
    localSessions.set(session.sessionId, session);
    saveLocalSessions(localSessions);
    return;
  }

  const supabase = getSupabase();
  const { error } = await supabase.from('interview_visual_analyses').insert({
    session_id: session.sessionId,
    timestamp: analysis.timestamp,
    frame_width: analysis.frameWidth,
    frame_height: analysis.frameHeight,
    pose_analysis: analysis.poseAnalysis,
    face_analysis: analysis.faceAnalysis,
    limitations: analysis.limitations,
  });

  if (error) {
    throw new Error(
      `Supabase error saving visual analysis: ${error.message}`
    );
  }
}

export async function deleteSessionRecord(sessionId: number): Promise<boolean> {
  hotSessionCache.delete(sessionId);

  if (!isSupabaseConfigured()) {
    if (!localSessions.has(sessionId)) return false;
    localSessions.delete(sessionId);
    saveLocalSessions(localSessions);
    return true;
  }

  const supabase = getSupabase();

  await Promise.all([
    supabase.from('interview_visual_analyses').delete().eq('session_id', sessionId),
    supabase.from('interview_answers').delete().eq('session_id', sessionId),
    supabase.from('interview_questions').delete().eq('session_id', sessionId),
  ]);

  const { data, error } = await supabase
    .from('interview_sessions')
    .delete()
    .eq('session_id', sessionId)
    .select('session_id');

  if (error) {
    throw new Error(`Supabase error deleting session: ${error.message}`);
  }

  return Array.isArray(data) && data.length > 0;
}
