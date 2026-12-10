export type Difficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface InterviewQuestion {
  questionNumber: number;
  role: string;
  difficulty: Difficulty;
  question: string;
}

export interface AnswerEvaluation {
  questionNumber: number;
  score: number;
  relevance: number;
  technicalAccuracy: number;
  strengths: string[];
  improvements: string[];
  feedback: string;
  suggestedDifficulty: Difficulty;
  nextDifficulty: Difficulty;
  completed: boolean;
  completionReason: string;
  highlightedKeywords?: string[];
  missingConcepts?: string[];
  idealAnswerOutline?: string;
}

export interface VisualAnalysis {
  timestamp: string;
  frameWidth: number;
  frameHeight: number;
  poseAnalysis: {
    detected: boolean;
    shouldersVisible: boolean;
    shoulderTiltDegrees: number | null;
    postureIndicator: string;
  };
  faceAnalysis: {
    detected: boolean;
    gazeDirection: string;
    mouthOpenIndicator: number | null;
    smileLandmarkIndicator: number | null;
  };
  limitations: string[];
}

export interface InterviewSession {
  sessionId: number;
  candidateName: string;
  role: string;
  difficulty: Difficulty;
  resumeSummary?: string;
  currentQuestionIndex: number;
  completed: boolean;
  createdAt: string;
  questions: InterviewQuestion[];
  answers: string[];
  evaluations: AnswerEvaluation[];
  visualAnalyses: VisualAnalysis[];
}

export interface EvaluateAnswerResponse {
  score: number;
  relevance: number;
  technical_accuracy: number;
  strengths: string[];
  improvements: string[];
  feedback: string;
  suggested_difficulty: Difficulty;
  next_question: string | null;
  next_difficulty: Difficulty;
  nextDifficulty: Difficulty;
  completed: boolean;
  completion_reason: string;
  nextQuestion: InterviewQuestion | null;
  highlighted_keywords?: string[];
  missing_concepts?: string[];
  ideal_answer_outline?: string;
  session?: InterviewSession;
}

export interface TranscriptionResponse {
  message: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
  transcript: string;
  language: string;
}
