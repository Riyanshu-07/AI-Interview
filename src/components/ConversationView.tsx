import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Briefcase,
  Camera,
  CameraOff,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Eye,
  FileText,
  Flag,
  Loader2,
  Paperclip,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  analyzeVisualFrame,
  completeInterview,
  fetchQuestionAudio,
  submitAnswer,
  transcribeAudioChunk,
} from '../api/interviewApi';
import type { StartInterviewPayload } from '../api/interviewApi';
import type {
  AnswerEvaluation,
  Difficulty,
  ExperienceLevel,
  InterviewQuestion,
  InterviewSession,
  InterviewType,
} from '../types';
import {
  analyzeSpeechDelivery,
  formatDurationClock,
} from '../utils/speechCoaching';
import {
  queryMediaPermissions,
  requestCameraAndMicAccess,
  type MediaPermissionStatus,
} from '../utils/mediaPermissions';
import type { SavedQuestionItem, UserSettings } from '../utils/userWorkspace';
import { AudioWaveform } from './AudioWaveform';
import { Composer } from './Composer';
import { HighlightedAnswer } from './HighlightedAnswer';
import { MediaFrame } from './MediaFrame';
import { MessageContent } from './MessageContent';
import { ScoreTrendChart } from './ScoreTrendChart';
import emptyStudioPreviewImg from '../assets/images/empty_studio_preview_1797647505840.jpg';

interface ConversationViewProps {
  session: InterviewSession | null;
  settings: UserSettings;
  savedQuestions: SavedQuestionItem[];
  pendingStartPrompt?: {
    role: string;
    difficulty?: Difficulty;
    interviewType?: InterviewType;
  } | null;
  onConsumePendingPrompt?: () => void;
  onStartInterview: (payload: StartInterviewPayload) => Promise<InterviewSession>;
  onSessionStarted: (session: InterviewSession) => void;
  onSessionUpdated: (session: InterviewSession) => void;
  onRefreshSession: (sessionId: number) => Promise<InterviewSession>;
  onToggleSaveQuestion: (item: {
    question: string;
    role: string;
    difficulty: Difficulty;
    idealAnswerOutline?: string;
    sessionId?: number;
  }) => void;
  onNewInterview: () => void;
  onOpenDashboard: () => void;
  showCameraDrawer: boolean;
  onToggleCameraDrawer: () => void;
}

const INTERVIEW_TYPES: {
  value: InterviewType;
  label: string;
  defaultRole: string;
}[] = [
  {
    value: 'TECHNICAL',
    label: 'Technical',
    defaultRole: 'Full-Stack Software Engineer',
  },
  {
    value: 'HR',
    label: 'HR',
    defaultRole: 'HR & Culture Fit Interview',
  },
  {
    value: 'BEHAVIORAL',
    label: 'Behavioral',
    defaultRole: 'Behavioral Leadership Interview',
  },
  {
    value: 'MIXED',
    label: 'Mixed',
    defaultRole: 'Software Engineer Full-Loop',
  },
];

const EXPERIENCE_LEVELS: { value: ExperienceLevel; label: string }[] = [
  { value: 'ENTRY', label: 'Entry / Junior' },
  { value: 'MID', label: 'Mid-Level' },
  { value: 'SENIOR', label: 'Senior' },
  { value: 'LEAD', label: 'Staff / Lead' },
];

const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
];

const LANGUAGES = [
  'General / Any',
  'TypeScript / JavaScript',
  'Java',
  'Python',
  'Go',
  'C++',
  'SQL',
];

const QUESTION_COUNTS = [3, 5, 7, 10];
const DURATIONS = [10, 20, 30, 45];

export const ConversationView: React.FC<ConversationViewProps> = ({
  session,
  settings,
  savedQuestions,
  pendingStartPrompt,
  onConsumePendingPrompt,
  onStartInterview,
  onSessionStarted,
  onSessionUpdated,
  onRefreshSession,
  onToggleSaveQuestion,
  onNewInterview,
  onOpenDashboard,
  showCameraDrawer,
  onToggleCameraDrawer,
}) => {
  // Configuration state
  const [interviewType, setInterviewType] = useState<InterviewType>('TECHNICAL');
  const [setupRole, setSetupRole] = useState<string>('Full-Stack Software Engineer');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('MID');
  const [setupDifficulty, setSetupDifficulty] = useState<Difficulty>(
    settings.defaultDifficulty
  );
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [durationMinutes, setDurationMinutes] = useState<number>(20);
  const [programmingLanguage, setProgrammingLanguage] =
    useState<string>('General / Any');
  const [setupName, setSetupName] = useState<string>(settings.candidateName);
  const [jobDescription, setJobDescription] = useState<string>('');
  const [showJobDescInput, setShowJobDescInput] = useState<boolean>(false);

  const [composerText, setComposerText] = useState<string>('');
  const [resumeSummary, setResumeSummary] = useState<string>('');
  const [resumeFileName, setResumeFileName] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  // Active interview state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [sessionElapsedSec, setSessionElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [expandedEvalMap, setExpandedEvalMap] = useState<Record<number, boolean>>({});

  // Audio playback & recording state
  const [playingQuestionNum, setPlayingQuestionNum] = useState<number | null>(null);
  const [loadingAudioNum, setLoadingAudioNum] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [micStream, setMicStream] = useState<MediaStream | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [spokenSeconds, setSpokenSeconds] = useState(0);

  // Camera posture check state
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [autoVisualCheck, setAutoVisualCheck] = useState(true);
  const [isAnalyzingVisual, setIsAnalyzingVisual] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [permStatus, setPermStatus] = useState<MediaPermissionStatus>({
    camera: 'unknown',
    microphone: 'unknown',
  });
  const [isRequestingPerms, setIsRequestingPerms] = useState(false);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioBufferSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const recordingStartMsRef = useRef<number | null>(null);
  const audioBlobCacheRef = useRef<Map<string, Blob>>(new Map());
  const audioBlobUrlCacheRef = useRef<Map<string, string>>(new Map());
  const autoPlayedKeyRef = useRef<string>('');

  useEffect(() => {
    setSetupDifficulty(settings.defaultDifficulty);
    setSetupName(settings.candidateName);
  }, [settings.candidateName, settings.defaultDifficulty]);

  useEffect(() => {
    if (pendingStartPrompt) {
      if (pendingStartPrompt.role) setSetupRole(pendingStartPrompt.role);
      if (pendingStartPrompt.difficulty) {
        setSetupDifficulty(pendingStartPrompt.difficulty);
      }
      if (pendingStartPrompt.interviewType) {
        setInterviewType(pendingStartPrompt.interviewType);
      }
      onConsumePendingPrompt?.();
    }
  }, [pendingStartPrompt, onConsumePendingPrompt]);

  useEffect(() => {
    void queryMediaPermissions().then(setPermStatus);
  }, []);

  const activeQuestionKey = session
    ? `${session.sessionId}:${session.currentQuestionIndex}`
    : '';

  useEffect(() => {
    setSpokenSeconds(0);
    setRecordingSec(0);
    setErrorMsg(null);
    setConfirmEnd(false);
  }, [activeQuestionKey]);

  // Reset elapsed timer when session changes
  useEffect(() => {
    setSessionElapsedSec(0);
    setConfirmEnd(false);
  }, [session?.sessionId]);

  useEffect(() => {
    if (!session || session.completed) return;
    const timer = window.setInterval(() => {
      setSessionElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session?.sessionId, session?.completed]);

  useEffect(() => {
    if (!session) return;
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [
    session?.sessionId,
    session?.questions.length,
    session?.answers.length,
    session?.completed,
    isSubmitting,
  ]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      if (recordingStartMsRef.current) {
        setRecordingSec(
          Math.max(0, Math.floor((Date.now() - recordingStartMsRef.current) / 1000))
        );
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const stopCamera = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraEnabled(false);
  }, []);

  const stopSpeechSynthesis = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const stopAllQuestionAudio = useCallback(() => {
    stopSpeechSynthesis();
    if (audioPlayerRef.current) {
      audioPlayerRef.current.onended = null;
      audioPlayerRef.current.onerror = null;
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
    }
    if (audioBufferSourceRef.current) {
      try {
        audioBufferSourceRef.current.onended = null;
        audioBufferSourceRef.current.stop();
      } catch {
        // already stopped
      }
      audioBufferSourceRef.current = null;
    }
  }, [stopSpeechSynthesis]);

  useEffect(() => {
    const urlCache = audioBlobUrlCacheRef.current;
    const blobCache = audioBlobCacheRef.current;
    return () => {
      stopCamera();
      stopAllQuestionAudio();
      if (audioContextRef.current) {
        void audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop();
      }
      urlCache.forEach((url) => URL.revokeObjectURL(url));
      urlCache.clear();
      blobCache.clear();
    };
  }, [stopAllQuestionAudio, stopCamera]);

  useEffect(() => {
    if (cameraEnabled && videoRef.current && cameraStreamRef.current) {
      videoRef.current.srcObject = cameraStreamRef.current;
    }
  }, [cameraEnabled, showCameraDrawer]);

  const speakWithBrowserFallback = useCallback(
    (text: string, questionNumber: number): boolean => {
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        typeof SpeechSynthesisUtterance === 'undefined'
      ) {
        return false;
      }

      const cleanText = text
        .replace(/```[\s\S]*?```/g, ' code snippet ')
        .replace(/[`*_#>-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!cleanText) return false;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const voices = window.speechSynthesis.getVoices();
      const englishVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('en') && v.localService) ??
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (englishVoice) {
        utterance.voice = englishVoice;
      }
      utterance.lang = 'en-US';
      utterance.rate = 0.98;
      utterance.onend = () => {
        setPlayingQuestionNum((prev) => (prev === questionNumber ? null : prev));
      };
      utterance.onerror = () => {
        setPlayingQuestionNum((prev) => (prev === questionNumber ? null : prev));
      };
      setPlayingQuestionNum(questionNumber);
      window.speechSynthesis.speak(utterance);
      return true;
    },
    []
  );

  const playBlobViaAudioContext = useCallback(
    async (wavBlob: Blob, questionNumber: number): Promise<boolean> => {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return false;

      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new AudioCtx();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const arrayBuf = await wavBlob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.connect(ctx.destination);
      source.onended = () => {
        if (audioBufferSourceRef.current === source) {
          audioBufferSourceRef.current = null;
        }
        setPlayingQuestionNum((prev) => (prev === questionNumber ? null : prev));
      };
      audioBufferSourceRef.current = source;
      setPlayingQuestionNum(questionNumber);
      source.start(0);
      return true;
    },
    []
  );

  const handlePlayQuestionAudio = useCallback(
    async (questionNumber: number, isAutoPlay = false) => {
      if (!session) return;
      if (playingQuestionNum === questionNumber) {
        stopAllQuestionAudio();
        setPlayingQuestionNum(null);
        return;
      }

      stopAllQuestionAudio();
      setPlayingQuestionNum(null);
      setErrorMsg(null);

      // Unlock audio contexts synchronously during user click for Safari / iOS
      if (!isAutoPlay && typeof window !== 'undefined') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
            audioContextRef.current = new AudioCtx();
          }
          if (audioContextRef.current.state === 'suspended') {
            void audioContextRef.current.resume().catch(() => {});
          }
        }
        if (!audioPlayerRef.current) {
          audioPlayerRef.current = new Audio();
        }
      }

      const qIdx = questionNumber - 1;
      const questionText = session.questions[qIdx]?.question ?? '';
      const cacheKey = `${session.sessionId}:${qIdx}`;
      let wavBlob = audioBlobCacheRef.current.get(cacheKey);
      let url = audioBlobUrlCacheRef.current.get(cacheKey);

      try {
        if (!wavBlob || !url) {
          setLoadingAudioNum(questionNumber);
          wavBlob = await fetchQuestionAudio(session.sessionId, qIdx);
          if (!wavBlob || wavBlob.size === 0) {
            throw new Error('Generated audio was empty.');
          }
          url = URL.createObjectURL(wavBlob);
          audioBlobCacheRef.current.set(cacheKey, wavBlob);
          audioBlobUrlCacheRef.current.set(cacheKey, url);
        }

        const audio = audioPlayerRef.current ?? new Audio();
        audioPlayerRef.current = audio;
        audio.preload = 'auto';
        audio.src = url;
        audio.onended = () => setPlayingQuestionNum(null);
        audio.onerror = () => {
          void playBlobViaAudioContext(wavBlob!, questionNumber)
            .then((ok) => {
              if (ok) return;
              setPlayingQuestionNum(null);
              if (!questionText || !speakWithBrowserFallback(questionText, questionNumber)) {
                setErrorMsg('Could not play generated audio for this question.');
              }
            })
            .catch(() => {
              setPlayingQuestionNum(null);
              if (!questionText || !speakWithBrowserFallback(questionText, questionNumber)) {
                setErrorMsg('Could not play generated audio for this question.');
              }
            });
        };

        try {
          await audio.play();
          setPlayingQuestionNum(questionNumber);
        } catch (playErr) {
          const isNotAllowed =
            playErr instanceof DOMException && playErr.name === 'NotAllowedError';
          if (isAutoPlay && isNotAllowed) {
            return;
          }
          const playedViaCtx = await playBlobViaAudioContext(
            wavBlob,
            questionNumber
          ).catch(() => false);
          if (!playedViaCtx) {
            throw playErr;
          }
        }
      } catch (err) {
        const isNotAllowed =
          err instanceof DOMException && err.name === 'NotAllowedError';
        if (isAutoPlay && isNotAllowed) {
          return;
        }
        if (questionText && speakWithBrowserFallback(questionText, questionNumber)) {
          return;
        }
        setErrorMsg(
          err instanceof Error ? err.message : 'Could not load question audio.'
        );
      } finally {
        setLoadingAudioNum(null);
      }
    },
    [
      playBlobViaAudioContext,
      playingQuestionNum,
      session,
      speakWithBrowserFallback,
      stopAllQuestionAudio,
    ]
  );

  useEffect(() => {
    if (
      !settings.autoPlayQuestionAudio ||
      !session ||
      session.completed ||
      !activeQuestionKey
    ) {
      return;
    }
    if (autoPlayedKeyRef.current === activeQuestionKey) return;
    autoPlayedKeyRef.current = activeQuestionKey;
    const activeQ = session.questions[session.currentQuestionIndex];
    if (activeQ) {
      void handlePlayQuestionAudio(activeQ.questionNumber, true);
    }
  }, [
    activeQuestionKey,
    handlePlayQuestionAudio,
    session,
    settings.autoPlayQuestionAudio,
  ]);

  const handleCaptureVisual = useCallback(
    async (isAuto = false) => {
      if (!session || session.completed || !cameraEnabled) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.videoWidth === 0) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82)
      );
      if (!blob) return;

      setIsAnalyzingVisual(true);
      if (!isAuto) setErrorMsg(null);
      try {
        const visual = await analyzeVisualFrame(
          session.sessionId,
          blob,
          canvas.width,
          canvas.height
        );
        onSessionUpdated({
          ...session,
          visualAnalyses: [...session.visualAnalyses, visual],
        });
      } catch (err) {
        if (!isAuto) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Camera check failed.'
          );
        }
      } finally {
        setIsAnalyzingVisual(false);
      }
    },
    [cameraEnabled, onSessionUpdated, session]
  );

  useEffect(() => {
    if (!cameraEnabled || !autoVisualCheck || !session || session.completed) {
      return;
    }
    const timer = window.setInterval(() => {
      void handleCaptureVisual(true);
    }, 15000);
    return () => window.clearInterval(timer);
  }, [autoVisualCheck, cameraEnabled, handleCaptureVisual, session]);

  const handleToggleCamera = async () => {
    if (cameraEnabled) {
      stopCamera();
      return;
    }
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Browser camera API is unavailable here.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });
      cameraStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraEnabled(true);
      setPermStatus((prev) => ({ ...prev, camera: 'granted' }));
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Camera unavailable: ${err.message}`
          : 'Camera permission denied.'
      );
    }
  };

  const handleRequestPerms = async () => {
    setIsRequestingPerms(true);
    setCameraError(null);
    const res = await requestCameraAndMicAccess();
    const updated = await queryMediaPermissions();
    setPermStatus({
      camera: res.cameraGranted ? 'granted' : updated.camera,
      microphone: res.micGranted ? 'granted' : updated.microphone,
    });
    if (res.error) setCameraError(res.error);
    setIsRequestingPerms(false);
  };

  const handleToggleRecording = async () => {
    if (!session || session.completed) return;
    setErrorMsg(null);

    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setMicStream(null);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Microphone API is unavailable in this browser.');
      return;
    }

    try {
      stopAllQuestionAudio();
      setPlayingQuestionNum(null);
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(audioStream);
      audioChunksRef.current = [];
      recordingStartMsRef.current = Date.now();
      setRecordingSec(0);
      setMicStream(audioStream);
      setPermStatus((prev) => ({ ...prev, microphone: 'granted' }));

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        audioStream.getTracks().forEach((t) => t.stop());
        setMicStream(null);
        const elapsed = recordingStartMsRef.current
          ? Math.max(1, (Date.now() - recordingStartMsRef.current) / 1000)
          : 0;
        recordingStartMsRef.current = null;
        if (elapsed > 0) {
          setSpokenSeconds((prev) => prev + elapsed);
        }

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (audioBlob.size === 0) return;

        setIsTranscribing(true);
        try {
          const result = await transcribeAudioChunk(
            session.sessionId,
            audioBlob,
            'candidate-answer.webm'
          );
          if (result.transcript) {
            setComposerText((prev) =>
              prev.trim()
                ? `${prev.trim()} ${result.transcript}`
                : result.transcript
            );
          }
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Voice transcription failed.'
          );
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      setMicStream(null);
      recordingStartMsRef.current = null;
      setErrorMsg(
        err instanceof Error
          ? `Microphone unavailable: ${err.message}`
          : 'Microphone access denied.'
      );
    }
  };

  const handleAttachResume = async (file: File) => {
    setResumeFileName(file.name);
    const text = await file.text();
    setResumeSummary(text.slice(0, 4000));
  };

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleStartFromEmptyState = async () => {
    if (isStarting) return;
    setErrorMsg(null);

    const resolvedRole = setupRole.trim() || 'Full-Stack Software Engineer';

    setIsStarting(true);
    try {
      const created = await onStartInterview({
        candidateName: setupName.trim() || 'Candidate',
        role: resolvedRole,
        difficulty: setupDifficulty,
        experienceLevel,
        interviewType,
        targetQuestionCount: questionCount,
        durationMinutes,
        programmingLanguage:
          programmingLanguage !== 'General / Any' &&
          (interviewType === 'TECHNICAL' || interviewType === 'MIXED')
            ? programmingLanguage
            : undefined,
        jobDescription: jobDescription.trim() || undefined,
        resumeSummary: resumeSummary || undefined,
      });
      setComposerText('');
      onSessionStarted(created);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to start interview.'
      );
    } finally {
      setIsStarting(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!session || session.completed || !composerText.trim() || isSubmitting) {
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    stopAllQuestionAudio();
    setPlayingQuestionNum(null);

    const answerPayload = composerText.trim();
    try {
      const result = await submitAnswer(session.sessionId, answerPayload);
      setComposerText('');
      if (result.session) {
        onSessionUpdated(result.session);
      } else {
        const refreshed = await onRefreshSession(session.sessionId);
        onSessionUpdated(refreshed);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not evaluate your answer.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEndInterview = async () => {
    if (!session || session.completed || isEnding) return;
    setErrorMsg(null);
    setIsEnding(true);
    stopAllQuestionAudio();
    setPlayingQuestionNum(null);
    try {
      const completedSession = await completeInterview(session.sessionId);
      onSessionUpdated(completedSession);
      setConfirmEnd(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not complete session.'
      );
    } finally {
      setIsEnding(false);
    }
  };

  const speechMetrics = useMemo(
    () => analyzeSpeechDelivery(composerText, spokenSeconds),
    [composerText, spokenSeconds]
  );

  const speechHint = useMemo(() => {
    if (!session || session.completed || composerText.trim().length === 0) {
      return null;
    }
    if (speechMetrics.wpm !== null) {
      return `${speechMetrics.wordCount} words · ${speechMetrics.wpm} WPM`;
    }
    return `${speechMetrics.wordCount} ${
      speechMetrics.wordCount === 1 ? 'word' : 'words'
    }`;
  }, [composerText, session, speechMetrics]);

  // Interview Configuration Screen
  if (!session) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center px-4 py-8">
        <div className="w-full max-w-[740px]">
          <MediaFrame
            src={emptyStudioPreviewImg}
            alt="Minimalist video interview desk setup with open laptop, plant, notebook, and glass of water in soft daylight"
            className="h-36 w-full rounded-xl border border-slate-200 dark:border-slate-800 sm:h-44"
            fallbackLabel="Interview Studio Setup"
            fallbackIcon={<Camera className="h-6 w-6 opacity-70" aria-hidden="true" />}
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                Set up your interview
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-200/90 sm:text-sm">
                Choose your target role, experience level, and session format to begin.
              </p>
            </div>
          </MediaFrame>

          {/* Interview Type Selector */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {INTERVIEW_TYPES.map((item) => {
              const isSelected = interviewType === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setInterviewType(item.value);
                    if (
                      INTERVIEW_TYPES.some((t) => t.defaultRole === setupRole)
                    ) {
                      setSetupRole(item.defaultRole);
                    }
                  }}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'border-blue-600 bg-blue-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {item.label} Interview
                </button>
              );
            })}
          </div>

          {/* Configuration Form */}
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Target job role
                </span>
                <input
                  type="text"
                  value={setupRole}
                  onChange={(e) => setSetupRole(e.target.value)}
                  placeholder="e.g., Java Spring Boot Engineer"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100 dark:focus:border-sky-400"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Candidate name
                </span>
                <input
                  type="text"
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  placeholder="Your name"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100 dark:focus:border-sky-400"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Experience level
                </span>
                <select
                  value={experienceLevel}
                  onChange={(e) =>
                    setExperienceLevel(e.target.value as ExperienceLevel)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
                >
                  {EXPERIENCE_LEVELS.map((lvl) => (
                    <option key={lvl.value} value={lvl.value}>
                      {lvl.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Difficulty
                </span>
                <select
                  value={setupDifficulty}
                  onChange={(e) =>
                    setSetupDifficulty(e.target.value as Difficulty)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Questions
                  </span>
                  <select
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
                  >
                    {QUESTION_COUNTS.map((cnt) => (
                      <option key={cnt} value={cnt}>
                        {cnt} questions
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Duration
                  </span>
                  <select
                    value={durationMinutes}
                    onChange={(e) =>
                      setDurationMinutes(Number(e.target.value))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
                  >
                    {DURATIONS.map((mins) => (
                      <option key={mins} value={mins}>
                        {mins} min
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {(interviewType === 'TECHNICAL' ||
                interviewType === 'MIXED') && (
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Programming language
                  </span>
                  <select
                    value={programmingLanguage}
                    onChange={(e) => setProgrammingLanguage(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {/* Optional Resume Upload */}
              <div className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Resume (optional, .txt / .md)
                </span>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-200 dark:hover:bg-slate-800">
                    <Paperclip className="h-3.5 w-3.5" />
                    <span>{resumeFileName ? 'Replace file' : 'Upload resume'}</span>
                    <input
                      type="file"
                      accept=".txt,.md,.csv,.json"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleAttachResume(file);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  {resumeFileName && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#0e1420] dark:text-slate-300">
                      <FileText className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                      <span className="max-w-[180px] truncate">{resumeFileName}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setResumeFileName(null);
                          setResumeSummary('');
                        }}
                        aria-label="Remove resume file"
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowJobDescInput((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-sky-400 dark:hover:text-sky-300"
              >
                <span>
                  {showJobDescInput
                    ? 'Hide job description'
                    : '+ Add target job description (optional)'}
                </span>
              </button>

              {showJobDescInput && (
                <textarea
                  rows={3}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste key responsibilities or requirements from the job posting..."
                  className="mt-2.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Questions adapt dynamically after each answer.
              </p>
              <button
                type="button"
                onClick={() => void handleStartFromEmptyState()}
                disabled={isStarting || !setupRole.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap"
              >
                {isStarting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Starting interview...</span>
                  </>
                ) : (
                  <>
                    <span>Start Interview</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  const latestEvaluation: AnswerEvaluation | undefined =
    session.evaluations[session.evaluations.length - 1];
  const latestVisual =
    session.visualAnalyses[session.visualAnalyses.length - 1];
  const targetCount = session.config?.targetQuestionCount ?? 5;
  const durationBudgetSec = (session.config?.durationMinutes ?? 20) * 60;
  const remainingSec = Math.max(0, durationBudgetSec - sessionElapsedSec);
  const currentQNum = session.completed
    ? session.answers.length
    : (session.questions[session.currentQuestionIndex]?.questionNumber ??
      session.questions.length);

  const averageScore =
    session.evaluations.length > 0
      ? Math.round(
          session.evaluations.reduce((sum, item) => sum + item.score, 0) /
            session.evaluations.length
        )
      : null;

  const isQuestionSaved = (qText: string) =>
    savedQuestions.some((item) => item.question === qText);

  const finalReport = session.finalReport;

  return (
    <div className="relative flex h-full flex-col">
      {/* Interview Session Status & Controls Bar */}
      <div className="border-b border-slate-200/80 bg-slate-50/80 px-4 py-2.5 dark:border-slate-800/80 dark:bg-[#0e1420]/90">
        <div className="mx-auto flex max-w-[780px] flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5 text-slate-600 dark:text-slate-400">
            <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
              {session.completed
                ? `${session.answers.length} answered`
                : `Question ${currentQNum} of ${targetCount}`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{session.config?.interviewType ?? 'TECHNICAL'}</span>
            <span aria-hidden="true">·</span>
            <span>{session.difficulty}</span>
            {!session.completed && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                  <span>
                    {formatDurationClock(sessionElapsedSec)} /{' '}
                    {formatDurationClock(remainingSec)} left
                  </span>
                </span>
              </>
            )}
          </div>

          {!session.completed && (
            <div className="flex items-center gap-2">
              {confirmEnd ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleEndInterview()}
                    disabled={isEnding}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50 whitespace-nowrap"
                  >
                    {isEnding ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : null}
                    <span>Confirm end</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmEnd(false)}
                    className="px-2 py-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmEnd(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <Flag className="h-3 w-3" />
                  <span>End interview</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Optional Compact Camera Check Drawer */}
      {showCameraDrawer && (
        <div className="border-b border-slate-200/80 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-[#0e1420]">
          <div className="mx-auto flex max-w-[780px] flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="relative h-16 w-28 overflow-hidden rounded-lg border border-slate-200 bg-slate-950 dark:border-slate-700">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={
                    cameraEnabled ? 'h-full w-full object-cover' : 'hidden'
                  }
                />
                {!cameraEnabled && (
                  <div className="flex h-full w-full items-center justify-center text-slate-500">
                    <CameraOff className="h-4 w-4" />
                  </div>
                )}
                <canvas ref={canvasRef} className="hidden" />
              </div>

              <div className="text-xs">
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  Camera & posture check
                </p>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                  {latestVisual
                    ? `${latestVisual.faceAnalysis.gazeDirection.replaceAll('_', ' ')} · ${latestVisual.poseAnalysis.postureIndicator.replaceAll('_', ' ')}`
                    : cameraError ||
                      'Optional shoulder alignment and screen gaze check.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(permStatus.camera !== 'granted' ||
                permStatus.microphone !== 'granted') && (
                <button
                  type="button"
                  onClick={() => void handleRequestPerms()}
                  disabled={isRequestingPerms}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {isRequestingPerms ? 'Requesting...' : 'Allow camera & mic'}
                </button>
              )}

              {cameraEnabled && !session.completed && (
                <>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={autoVisualCheck}
                      onChange={(e) => setAutoVisualCheck(e.target.checked)}
                      className="rounded border-slate-300 dark:border-slate-600"
                    />
                    <span>Auto</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleCaptureVisual(false)}
                    disabled={isAnalyzingVisual}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {isAnalyzingVisual ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Eye className="h-3 w-3" />
                    )}
                    <span>Check frame</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => void handleToggleCamera()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {cameraEnabled ? (
                  <>
                    <CameraOff className="h-3.5 w-3.5" />
                    <span>Turn off</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-3.5 w-3.5" />
                    <span>Turn on</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleCameraDrawer}
                className="px-2 py-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              >
                Hide
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Centered Conversation Stream */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[780px] space-y-8 px-4 pb-10 pt-6 sm:px-6">
          {session.questions.map((q: InterviewQuestion, idx: number) => {
            const answer = session.answers[idx];
            const evaluation = session.evaluations.find(
              (ev) => ev.questionNumber === q.questionNumber
            );
            const isLatestEval =
              evaluation &&
              latestEvaluation &&
              evaluation.questionNumber === latestEvaluation.questionNumber;
            const isExpanded =
              expandedEvalMap[q.questionNumber] ?? Boolean(isLatestEval);
            const saved = isQuestionSaved(q.question);
            const isThisPlaying = playingQuestionNum === q.questionNumber;
            const isThisLoadingAudio = loadingAudioNum === q.questionNumber;

            return (
              <div key={q.questionNumber} className="space-y-6">
                {/* Interviewer Question */}
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-600 dark:border-slate-700 dark:bg-[#111827] dark:text-sky-400">
                    <Briefcase className="h-3.5 w-3.5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-900 dark:text-slate-200">
                        Interviewer
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Question {q.questionNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{q.difficulty}</span>
                    </div>

                    <MessageContent text={q.question} />

                    {isThisPlaying && (
                      <div className="mt-3 max-w-xs">
                        <AudioWaveform mode="playing" active={isThisPlaying} />
                      </div>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <button
                        type="button"
                        onClick={() => void handlePlayQuestionAudio(q.questionNumber)}
                        disabled={isThisLoadingAudio}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        {isThisLoadingAudio ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : isThisPlaying ? (
                          <VolumeX className="h-3.5 w-3.5" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isThisLoadingAudio
                            ? 'Loading...'
                            : isThisPlaying
                              ? 'Stop'
                              : 'Read aloud'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(`q-${q.questionNumber}`, q.question)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        {copiedKey === `q-${q.questionNumber}` ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onToggleSaveQuestion({
                            question: q.question,
                            role: session.role,
                            difficulty: q.difficulty,
                            idealAnswerOutline: evaluation?.idealAnswerOutline,
                            sessionId: session.sessionId,
                          })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100 ${
                          saved ? 'text-blue-600 dark:text-sky-400' : ''
                        }`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`}
                        />
                        <span>{saved ? 'Saved' : 'Save'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Candidate Response (Right) */}
                {answer && (
                  <div className="group flex flex-col items-end">
                    <div className="max-w-[84%] rounded-2xl border border-slate-200/70 bg-slate-100 px-4 py-3 text-[15px] leading-relaxed text-slate-900 dark:border-slate-700/70 dark:bg-[#172033] dark:text-slate-100">
                      <p className="whitespace-pre-wrap">{answer}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(`a-${q.questionNumber}`, answer)
                      }
                      className="mt-1 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-slate-400 opacity-0 transition-opacity hover:text-slate-700 group-hover:opacity-100 focus:opacity-100 dark:hover:text-slate-200"
                    >
                      {copiedKey === `a-${q.questionNumber}` ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Interviewer Evaluation & Category Scores */}
                {evaluation && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-7 shrink-0" aria-hidden="true" />
                    <div className="min-w-0 flex-1 border-t border-slate-200/70 pt-4 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                          <span className="font-semibold text-blue-600 dark:text-sky-400">
                            Score {evaluation.score}/100
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Relevance {evaluation.relevance}%</span>
                          <span aria-hidden="true">·</span>
                          <span>Accuracy {evaluation.technicalAccuracy}%</span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedEvalMap((prev) => ({
                              ...prev,
                              [q.questionNumber]: !isExpanded,
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                        >
                          <span>
                            {isExpanded ? 'Hide breakdown' : 'View breakdown'}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      <p className="mt-2 text-[14.5px] leading-relaxed text-slate-700 dark:text-slate-300">
                        {evaluation.feedback}
                      </p>

                      {isExpanded && (
                        <div className="mt-4 space-y-3.5 border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800/80">
                          {evaluation.categoryScores && (
                            <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-[#0e1420] sm:grid-cols-5">
                              {[
                                {
                                  label: 'Knowledge',
                                  val: evaluation.categoryScores.technicalKnowledge,
                                },
                                {
                                  label: 'Problem solving',
                                  val: evaluation.categoryScores.problemSolving,
                                },
                                {
                                  label: 'Communication',
                                  val: evaluation.categoryScores.communication,
                                },
                                {
                                  label: 'Relevance',
                                  val: evaluation.categoryScores.relevance,
                                },
                                {
                                  label: 'Concepts',
                                  val: evaluation.categoryScores.conceptualUnderstanding,
                                },
                              ].map((cat) => (
                                <div key={cat.label}>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {cat.label}
                                  </p>
                                  <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                                    {cat.val}%
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}

                          {evaluation.strengths.length > 0 && (
                            <div>
                              <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                                Strengths
                              </p>
                              <ul className="mt-1 space-y-1 text-[13.5px] text-slate-700 dark:text-slate-300">
                                {evaluation.strengths.map((s, sIdx) => (
                                  <li key={sIdx}>• {s}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {evaluation.improvements.length > 0 && (
                            <div>
                              <p className="font-semibold text-amber-700 dark:text-amber-400">
                                Weaknesses & improvements
                              </p>
                              <ul className="mt-1 space-y-1 text-[13.5px] text-slate-700 dark:text-slate-300">
                                {evaluation.improvements.map((imp, iIdx) => (
                                  <li key={iIdx}>• {imp}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {evaluation.betterApproach && (
                            <div>
                              <p className="font-semibold text-blue-700 dark:text-sky-400">
                                Better approach
                              </p>
                              <p className="mt-1 text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-300">
                                {evaluation.betterApproach}
                              </p>
                            </div>
                          )}

                          {answer && (
                            <HighlightedAnswer
                              answerText={answer}
                              highlightedKeywords={evaluation.highlightedKeywords}
                              missingConcepts={evaluation.missingConcepts}
                              idealAnswerOutline={evaluation.idealAnswerOutline}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {isSubmitting && (
            <div className="flex items-center gap-3.5 text-sm text-slate-500 dark:text-slate-400">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#111827]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600 dark:text-sky-400" />
              </div>
              <span>Analyzing your response and preparing the next question...</span>
            </div>
          )}

          {/* Detailed Post-Interview Evaluation Report */}
          {session.completed && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    Interview evaluation report
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {latestEvaluation?.completionReason ||
                      'Session marked complete.'}
                  </p>
                </div>
                <div className="flex items-center gap-3 font-mono text-sm tabular-nums">
                  <span className="font-semibold text-blue-600 dark:text-sky-400">
                    Overall {finalReport?.overallScore ?? averageScore ?? 0}/100
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {session.answers.length} answered
                  </span>
                </div>
              </div>

              {finalReport && session.evaluations.length > 0 && (
                <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="space-y-3 lg:col-span-6">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Category breakdown
                    </p>
                    {[
                      {
                        label: 'Technical knowledge',
                        val: finalReport.categoryAverages.technicalKnowledge,
                      },
                      {
                        label: 'Problem solving',
                        val: finalReport.categoryAverages.problemSolving,
                      },
                      {
                        label: 'Communication',
                        val: finalReport.categoryAverages.communication,
                      },
                      {
                        label: 'Answer relevance',
                        val: finalReport.categoryAverages.relevance,
                      },
                      {
                        label: 'Conceptual understanding',
                        val: finalReport.categoryAverages.conceptualUnderstanding,
                      },
                    ].map((row) => (
                      <div key={row.label}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-700 dark:text-slate-300">
                            {row.label}
                          </span>
                          <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                            {row.val}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full bg-blue-600 dark:bg-sky-400"
                            style={{ width: `${row.val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 text-xs lg:col-span-6">
                    {finalReport.strengthsSummary.length > 0 && (
                      <div>
                        <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                          Key strengths
                        </p>
                        <ul className="mt-1 space-y-1 text-slate-700 dark:text-slate-300">
                          {finalReport.strengthsSummary.slice(0, 3).map((s, i) => (
                            <li key={i}>• {s}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {finalReport.recommendations.length > 0 && (
                      <div>
                        <p className="font-semibold text-amber-700 dark:text-amber-400">
                          Personalized recommendations
                        </p>
                        <ul className="mt-1 space-y-1 text-slate-700 dark:text-slate-300">
                          {finalReport.recommendations.map((rec, i) => (
                            <li key={i}>• {rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {finalReport.confidenceAndClarityNote && (
                      <p className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-[#0e1420] dark:text-slate-400">
                        {finalReport.confidenceAndClarityNote}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {session.evaluations.length > 0 && (
                <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                  <ScoreTrendChart
                    evaluations={session.evaluations}
                    questions={session.questions}
                    compact
                  />
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onNewInterview}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap"
                >
                  Start new interview
                </button>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  View dashboard
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div ref={threadEndRef} />
        </div>
      </div>

      {/* Interview Answer Input */}
      {!session.completed && (
        <Composer
          value={composerText}
          onChange={setComposerText}
          onSubmit={() => void handleSubmitAnswer()}
          placeholder="Write your response here..."
          isSubmitting={isSubmitting || isEnding}
          showMic
          isRecording={isRecording}
          isTranscribing={isTranscribing}
          recordingSec={recordingSec}
          micStream={micStream}
          onToggleRecording={() => void handleToggleRecording()}
          speechMetricHint={speechHint}
        />
      )}
    </div>
  );
};
