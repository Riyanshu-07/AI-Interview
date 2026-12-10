import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  LayoutPanelLeft,
  Loader2,
  Mic,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  analyzeVisualFrame,
  fetchQuestionAudio,
  submitAnswer,
  transcribeAudioChunk,
} from '../api/interviewApi';
import type {
  AnswerEvaluation,
  InterviewSession,
  VisualAnalysis,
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
import { AudioWaveform } from './AudioWaveform';
import { HighlightedAnswer } from './HighlightedAnswer';
import { ScoreTrendChart } from './ScoreTrendChart';

interface InterviewRoomViewProps {
  session: InterviewSession | null;
  onSessionUpdated: (updated: InterviewSession) => void;
  onRefreshSession: (sessionId: number) => Promise<InterviewSession>;
  onGoToSetup: () => void;
  onGoToHistory: () => void;
}

export const InterviewRoomView: React.FC<InterviewRoomViewProps> = ({
  session,
  onSessionUpdated,
  onRefreshSession,
  onGoToSetup,
  onGoToHistory,
}) => {
  const [answerText, setAnswerText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [micStream, setMicStream] = useState<MediaStream | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [autoVisualCheck, setAutoVisualCheck] = useState(true);
  const [isAnalyzingVisual, setIsAnalyzingVisual] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);

  // Studio coaching & focus states
  const [zenFocus, setZenFocus] = useState(false);
  const [questionElapsedSec, setQuestionElapsedSec] = useState(0);
  const [recordingSec, setRecordingSec] = useState(0);
  const [spokenSeconds, setSpokenSeconds] = useState(0);
  const [permStatus, setPermStatus] = useState<MediaPermissionStatus>({
    camera: 'unknown',
    microphone: 'unknown',
  });
  const [isRequestingPerms, setIsRequestingPerms] = useState(false);

  useEffect(() => {
    void queryMediaPermissions().then(setPermStatus);
  }, []);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const recordingStartMsRef = useRef<number | null>(null);
  const audioBlobUrlCacheRef = useRef<Map<string, string>>(new Map());

  const activeQuestionKey = session
    ? `${session.sessionId}:${session.currentQuestionIndex}`
    : '';

  // Reset per-question timers when question changes
  useEffect(() => {
    setQuestionElapsedSec(0);
    setSpokenSeconds(0);
    setRecordingSec(0);
  }, [activeQuestionKey]);

  // Response timer for current question
  useEffect(() => {
    if (!session || session.completed || isSubmitting) return;
    const timer = window.setInterval(() => {
      setQuestionElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isSubmitting, session]);

  // Live recording elapsed timer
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

  useEffect(() => {
    const urlCache = audioBlobUrlCacheRef.current;
    return () => {
      stopCamera();
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop();
      }
      urlCache.forEach((url) => URL.revokeObjectURL(url));
      urlCache.clear();
    };
  }, [stopCamera]);

  const speechMetrics = useMemo(
    () => analyzeSpeechDelivery(answerText, spokenSeconds),
    [answerText, spokenSeconds]
  );

  const handleRequestCameraAndMic = async () => {
    setIsRequestingPerms(true);
    setCameraError(null);
    setRoomError(null);
    const res = await requestCameraAndMicAccess();
    const updated = await queryMediaPermissions();
    setPermStatus({
      camera: res.cameraGranted ? 'granted' : updated.camera,
      microphone: res.micGranted ? 'granted' : updated.microphone,
    });
    if (res.error) {
      setCameraError(res.error);
    }
    setIsRequestingPerms(false);
  };

  const handleToggleCamera = async () => {
    if (cameraEnabled) {
      stopCamera();
      return;
    }
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Browser camera API is unavailable in this context.');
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
          ? `Camera unavailable: ${err.message}. Click the camera icon in your browser address bar to allow access.`
          : 'Camera permission denied or unavailable.'
      );
      void queryMediaPermissions().then(setPermStatus);
    }
  };

  useEffect(() => {
    if (cameraEnabled && videoRef.current && cameraStreamRef.current) {
      videoRef.current.srcObject = cameraStreamRef.current;
    }
  }, [cameraEnabled, zenFocus]);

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
      if (!isAuto) {
        setRoomError(null);
      }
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
          setRoomError(
            err instanceof Error ? err.message : 'Visual analysis failed.'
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

  const handlePlayQuestionAudio = async () => {
    if (!session || session.completed) return;
    if (isPlayingAudio && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      setIsPlayingAudio(false);
      return;
    }

    setRoomError(null);
    const cacheKey = `${session.sessionId}:${session.currentQuestionIndex}`;
    let url = audioBlobUrlCacheRef.current.get(cacheKey);

    try {
      if (!url) {
        setIsLoadingAudio(true);
        const wavBlob = await fetchQuestionAudio(session.sessionId);
        url = URL.createObjectURL(wavBlob);
        audioBlobUrlCacheRef.current.set(cacheKey, url);
      }
      const audio = new Audio(url);
      audioPlayerRef.current = audio;
      audio.onended = () => {
        setIsPlayingAudio(false);
      };
      audio.onerror = () => {
        setIsPlayingAudio(false);
        setRoomError('Could not play generated question audio.');
      };
      await audio.play();
      setIsPlayingAudio(true);
    } catch (err) {
      setRoomError(
        err instanceof Error ? err.message : 'Could not synthesize audio.'
      );
    } finally {
      setIsLoadingAudio(false);
    }
  };

  const handleToggleRecording = async () => {
    if (!session || session.completed) return;
    setRoomError(null);

    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setMicStream(null);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setRoomError('Browser microphone API is unavailable in this context.');
      return;
    }

    try {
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
            setAnswerText((prev) =>
              prev.trim() ? `${prev.trim()} ${result.transcript}` : result.transcript
            );
          }
        } catch (err) {
          setRoomError(
            err instanceof Error ? err.message : 'Audio transcription failed.'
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
      setRoomError(
        err instanceof Error
          ? `Microphone unavailable: ${err.message}`
          : 'Microphone access denied.'
      );
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || session.completed || !answerText.trim()) return;

    setRoomError(null);
    setIsSubmitting(true);
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setIsPlayingAudio(false);
    }

    try {
      const result = await submitAnswer(session.sessionId, answerText.trim());
      if (result.session) {
        onSessionUpdated(result.session);
      } else {
        const refreshed = await onRefreshSession(session.sessionId);
        onSessionUpdated(refreshed);
      }
      setAnswerText('');
      // Smoothly reveal evaluation feedback if Zen Focus was active
      setZenFocus(false);
    } catch (err) {
      setRoomError(
        err instanceof Error ? err.message : 'Failed to evaluate answer.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!session) {
    return (
      <div className="mx-auto max-w-[900px] px-6 py-16 text-center">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          No Active Interview Session
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Configure a candidate role and starting difficulty to launch a live
          adaptive session.
        </p>
        <button
          type="button"
          onClick={onGoToSetup}
          className="mt-6 inline-flex items-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          Go to Practice Setup
        </button>
      </div>
    );
  }

  const currentQuestion =
    session.questions[session.currentQuestionIndex] ?? session.questions[0];

  if (!currentQuestion && !session.completed) {
    return (
      <div className="mx-auto max-w-[900px] px-6 py-16 text-center">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          Session #{session.sessionId} Has No Questions
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          This legacy record does not have saved questions yet. Start a new
          adaptive interview session to practice.
        </p>
        <button
          type="button"
          onClick={onGoToSetup}
          className="mt-6 inline-flex items-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          Go to Practice Setup
        </button>
      </div>
    );
  }

  const latestEvaluation: AnswerEvaluation | undefined =
    session.evaluations[session.evaluations.length - 1];
  const latestAnswerText: string | undefined =
    session.answers[session.answers.length - 1];
  const latestVisual: VisualAnalysis | undefined =
    session.visualAnalyses[session.visualAnalyses.length - 1];

  const averageScore =
    session.evaluations.length > 0
      ? Math.round(
          session.evaluations.reduce((sum, item) => sum + item.score, 0) /
            session.evaluations.length
        )
      : null;

  const activeQuestionNum = session.completed
    ? session.answers.length
    : currentQuestion.questionNumber;

  const isZenActive = zenFocus && !session.completed;

  const hudStatus = (() => {
    if (!latestVisual) {
      return {
        label: 'Viewfinder Ready',
        nominal: true,
      };
    }
    const levelPosture =
      latestVisual.poseAnalysis.postureIndicator ===
      'shoulders_approximately_level';
    const centerGaze =
      latestVisual.faceAnalysis.gazeDirection === 'approximately_center';
    if (levelPosture && centerGaze) {
      return {
        label: 'Center Gaze · Level Posture',
        nominal: true,
      };
    }
    return {
      label: `${latestVisual.faceAnalysis.gazeDirection.replaceAll('_', ' ')} · ${latestVisual.poseAnalysis.postureIndicator.replaceAll('_', ' ')}`,
      nominal: false,
    };
  })();

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-8">
      {/* Metadata & Progress Header */}
      <div className="mb-6 space-y-3 border-b border-slate-200/80 pb-4 dark:border-slate-800/80">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <span className="font-mono text-xs font-medium text-slate-900 dark:text-white tabular-nums">
              Session #{session.sessionId}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {session.candidateName}
            </span>
            <span aria-hidden="true">·</span>
            <span>{session.role}</span>
            <span aria-hidden="true">·</span>
            <span>Level: {session.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-xs tabular-nums">
              Question {activeQuestionNum} of 3–10
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!session.completed && (
              <button
                type="button"
                onClick={() => setZenFocus((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isZenActive
                    ? 'border-blue-600 bg-blue-600 text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                    : 'border-slate-200 bg-white/90 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {isZenActive ? (
                  <>
                    <LayoutPanelLeft className="h-3.5 w-3.5" />
                    <span>Show Evaluation Deck</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Zen Focus</span>
                  </>
                )}
              </button>
            )}

            {averageScore !== null && !isZenActive && (
              <span className="font-mono text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                Running Avg: {averageScore}/100
              </span>
            )}
            <span
              className={`text-xs font-medium ${
                session.completed
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-blue-700 dark:text-sky-400'
              }`}
            >
              {session.completed
                ? 'Completed'
                : isZenActive
                  ? 'Zen Focus · Scores Hidden'
                  : 'Active Session'}
            </span>
          </div>
        </div>

        {/* 10-Step Question Progress Track */}
        <div
          className="grid grid-cols-10 gap-1.5"
          aria-label={`Progress: question ${activeQuestionNum} of 10`}
        >
          {Array.from({ length: 10 }, (_, idx) => {
            const qNum = idx + 1;
            const isAnswered = idx < session.answers.length;
            const isCurrent = !session.completed && qNum === activeQuestionNum;
            return (
              <div
                key={qNum}
                className={`h-1.5 rounded-full transition-colors ${
                  isAnswered
                    ? 'bg-emerald-600 dark:bg-emerald-400'
                    : isCurrent
                      ? 'bg-blue-600 dark:bg-sky-400'
                      : qNum <= 3
                        ? 'bg-slate-300 dark:bg-slate-700'
                        : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            );
          })}
        </div>
      </div>

      {roomError && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-800 backdrop-blur-sm dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{roomError}</span>
        </div>
      )}

      <div
        className={
          isZenActive
            ? 'mx-auto max-w-[840px] space-y-6'
            : 'grid grid-cols-1 items-start gap-8 lg:grid-cols-12'
        }
      >
        {/* Left Zone: Interactive Interview Stage */}
        <div className={isZenActive ? 'space-y-6' : 'space-y-6 lg:col-span-7'}>
          {session.completed ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-xl border border-slate-200/90 bg-white/90 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75 sm:p-8"
            >
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-sm font-semibold">
                  Interview Session Completed
                </span>
              </div>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
                Assessment Ready for {session.candidateName}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {latestEvaluation?.completionReason ||
                  'Sufficient evidence collected across adaptive questions.'}
              </p>

              <div className="mt-6 grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/90 py-4 text-center dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/80">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Overall Score
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                    {averageScore ?? 0}/100
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Questions
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                    {session.answers.length}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Final Level
                  </p>
                  <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                    {session.difficulty}
                  </p>
                </div>
              </div>

              {session.evaluations.length > 0 && (
                <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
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
                  onClick={onGoToHistory}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap"
                >
                  Open Detailed Report
                </button>
                <button
                  type="button"
                  onClick={onGoToSetup}
                  className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  Start Another Interview
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="relative rounded-xl border border-slate-200/90 bg-white/90 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>
                    Question {currentQuestion.questionNumber} ·{' '}
                    {currentQuestion.difficulty}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                    <span>{formatDurationClock(questionElapsedSec)}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handlePlayQuestionAudio}
                  disabled={isLoadingAudio}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/90 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  {isLoadingAudio ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isPlayingAudio ? (
                    <VolumeX className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                  )}
                  <span>
                    {isLoadingAudio
                      ? 'Synthesizing...'
                      : isPlayingAudio
                        ? 'Stop Audio'
                        : 'Listen to Question'}
                  </span>
                </button>
              </div>

              <AnimatePresence mode="wait">
                <motion.h2
                  key={currentQuestion.questionNumber}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-3 text-xl font-semibold leading-snug text-slate-900 dark:text-white"
                >
                  {currentQuestion.question}
                </motion.h2>
              </AnimatePresence>

              {isPlayingAudio && (
                <div className="mt-4">
                  <AudioWaveform mode="playing" active={isPlayingAudio} />
                </div>
              )}

              <form onSubmit={handleSubmitAnswer} className="mt-6">
                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="candidate-answer"
                    className="text-sm font-medium text-slate-700 dark:text-slate-200"
                  >
                    Your Response
                  </label>
                  <button
                    type="button"
                    onClick={handleToggleRecording}
                    disabled={isTranscribing || isSubmitting}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isRecording
                        ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300 dark:hover:bg-red-900/60'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" />
                        <span className="font-mono tabular-nums">
                          Stop & Transcribe · {formatDurationClock(recordingSec)}
                        </span>
                      </>
                    ) : isTranscribing ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Transcribing...</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                        <span>Record Voice Answer</span>
                      </>
                    )}
                  </button>
                </div>

                {isRecording && (
                  <div className="mt-3">
                    <AudioWaveform
                      mode="recording"
                      stream={micStream}
                      active={isRecording}
                    />
                  </div>
                )}

                <textarea
                  id="candidate-answer"
                  rows={6}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Type your response here, or record your spoken answer above to transcribe it automatically..."
                  className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white/95 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:ring-sky-400/20"
                />

                {/* Speech Pacing & Filler-Word Coach */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800/80">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                      {speechMetrics.wordCount}{' '}
                      {speechMetrics.wordCount === 1 ? 'word' : 'words'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        speechMetrics.paceTone === 'nominal'
                          ? 'font-medium text-emerald-700 dark:text-emerald-400'
                          : speechMetrics.paceTone === 'elevated'
                            ? 'font-medium text-amber-700 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-300'
                      }
                    >
                      {speechMetrics.wpm !== null
                        ? `${speechMetrics.wpm} WPM · ${speechMetrics.paceLabel}`
                        : speechMetrics.paceLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        speechMetrics.fillerCount > 0
                          ? 'font-medium text-amber-700 dark:text-amber-400 tabular-nums'
                          : 'text-slate-600 dark:text-slate-400 tabular-nums'
                      }
                    >
                      {speechMetrics.fillerCount === 0
                        ? '0 filler words'
                        : `${speechMetrics.fillerCount} ${
                            speechMetrics.fillerCount === 1 ? 'filler' : 'fillers'
                          } (${speechMetrics.fillerMatches
                            .map((m) => `${m.phrase} ×${m.count}`)
                            .join(', ')})`}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || !answerText.trim()}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap shrink-0"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Evaluating & Adapting...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>
                          {isZenActive ? 'Submit & Reveal Feedback' : 'Submit Answer'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Candidate Camera Stage with Broadcast Viewfinder HUD */}
          <div className="rounded-xl border border-slate-200/90 bg-white/90 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Camera & Visual Delivery Check
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Studio viewfinder inspects shoulder posture and gaze alignment.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(permStatus.camera !== 'granted' ||
                  permStatus.microphone !== 'granted') && (
                  <button
                    type="button"
                    onClick={handleRequestCameraAndMic}
                    disabled={isRequestingPerms}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/90 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-60 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300 dark:hover:bg-sky-900/60 whitespace-nowrap"
                  >
                    {isRequestingPerms ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {isRequestingPerms
                        ? 'Requesting...'
                        : 'Allow Camera & Mic'}
                    </span>
                  </button>
                )}
                {cameraEnabled && !session.completed && (
                  <>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={autoVisualCheck}
                        onChange={(e) => setAutoVisualCheck(e.target.checked)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-600 dark:border-slate-600 dark:bg-slate-800"
                      />
                      <span>Auto (15s)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => void handleCaptureVisual(false)}
                      disabled={isAnalyzingVisual}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                    >
                      {isAnalyzingVisual ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Eye className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                      )}
                      <span>Analyze Frame</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleToggleCamera}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  {cameraEnabled ? (
                    <>
                      <CameraOff className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
                      <span>Disable Camera</span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                      <span>Enable Camera</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {cameraError && (
              <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">
                {cameraError}
              </p>
            )}

            <div className="relative mt-4 overflow-hidden rounded-lg border border-slate-200 bg-slate-950 dark:border-slate-800">
              <div className={cameraEnabled ? 'relative block' : 'hidden'}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="aspect-video w-full object-cover"
                />

                {/* Broadcast HUD Top Scrim */}
                <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-4 bg-gradient-to-b from-black/75 via-black/35 to-transparent px-4 py-3 text-xs text-white">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-3 w-3 items-center justify-center rounded-full border-2 ${
                        hudStatus.nominal
                          ? 'border-emerald-400'
                          : 'border-amber-400'
                      }`}
                    />
                    <span className="font-medium capitalize tracking-tight">
                      {hudStatus.label}
                    </span>
                  </div>

                  {!session.completed && (
                    <span className="font-mono text-xs font-medium text-sky-300 tabular-nums">
                      Q{currentQuestion.questionNumber} ·{' '}
                      {formatDurationClock(questionElapsedSec)}
                    </span>
                  )}
                </div>

                {/* Broadcast Corner Viewfinder Brackets */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-3"
                >
                  <span className="absolute left-0 top-0 h-3.5 w-3.5 border-l-2 border-t-2 border-white/55" />
                  <span className="absolute right-0 top-0 h-3.5 w-3.5 border-r-2 border-t-2 border-white/55" />
                  <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-white/55" />
                  <span className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-white/55" />
                </div>
              </div>

              {!cameraEnabled && (
                <div className="flex aspect-video w-full flex-col items-center justify-center px-4 text-center text-slate-300">
                  <Camera className="h-7 w-7 text-slate-400" />
                  <p className="mt-2 text-sm font-medium text-white">
                    Camera Preview Off
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-slate-400">
                    Enable your camera to activate the studio viewfinder, posture
                    ring, and gaze alignment checks.
                  </p>
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>
          </div>
        </div>

        {/* Right Zone: Live Evaluation & Behavioral Deck (hidden in Zen Focus) */}
        {!isZenActive && (
          <div className="space-y-6 lg:col-span-5">
            {/* Latest Rubric Evaluation */}
            <div className="rounded-xl border border-slate-200/90 bg-white/90 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Latest Answer Evaluation
                </h3>
                {latestEvaluation && (
                  <span className="font-mono text-sm font-semibold text-blue-700 dark:text-sky-400 tabular-nums">
                    {latestEvaluation.score}/100
                  </span>
                )}
              </div>

              {!latestEvaluation ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  Submit your answer to Question 1 to see relevance, technical
                  accuracy, keyword highlights, and ideal answer framing.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-400">
                          Relevance
                        </span>
                        <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                          {latestEvaluation.relevance}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full bg-blue-600 transition-all dark:bg-sky-400"
                          style={{ width: `${latestEvaluation.relevance}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-400">
                          Technical Accuracy
                        </span>
                        <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                          {latestEvaluation.technicalAccuracy}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full bg-emerald-600 transition-all dark:bg-emerald-400"
                          style={{
                            width: `${latestEvaluation.technicalAccuracy}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {latestEvaluation.feedback}
                  </p>

                  {latestAnswerText && (
                    <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                      <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Submitted Response & Keyword Breakdown
                      </p>
                      <HighlightedAnswer
                        answerText={latestAnswerText}
                        highlightedKeywords={
                          latestEvaluation.highlightedKeywords
                        }
                        missingConcepts={latestEvaluation.missingConcepts}
                        idealAnswerOutline={latestEvaluation.idealAnswerOutline}
                      />
                    </div>
                  )}

                  <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Strengths
                    </p>
                    <ul className="mt-1.5 space-y-1 text-sm text-slate-700 dark:text-slate-300">
                      {latestEvaluation.strengths.map((s, idx) => (
                        <li key={idx}>• {s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                      Areas to Improve
                    </p>
                    <ul className="mt-1.5 space-y-1 text-sm text-slate-700 dark:text-slate-300">
                      {latestEvaluation.improvements.map((imp, idx) => (
                        <li key={idx}>• {imp}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    Adaptive Decision: Recommended{' '}
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {latestEvaluation.nextDifficulty}
                    </span>{' '}
                    · {latestEvaluation.completionReason}
                  </div>
                </div>
              )}
            </div>

            {/* Live Score Trajectory */}
            {!session.completed && session.evaluations.length >= 2 && (
              <div className="rounded-xl border border-slate-200/90 bg-white/90 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
                <h3 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
                  Score Trajectory
                </h3>
                <ScoreTrendChart
                  evaluations={session.evaluations}
                  questions={session.questions}
                  compact
                />
              </div>
            )}

            {/* Visual Analysis Readout */}
            <div className="rounded-xl border border-slate-200/90 bg-white/90 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Visual & Posture Indicators
                </h3>
                {latestVisual && (
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {new Date(latestVisual.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                )}
              </div>

              {!latestVisual ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  Enable your camera and click Analyze Frame to inspect shoulder
                  alignment and gaze cues.
                </p>
              ) : (
                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">
                      Posture
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {latestVisual.poseAnalysis.postureIndicator.replaceAll(
                        '_',
                        ' '
                      )}
                      {latestVisual.poseAnalysis.shoulderTiltDegrees !== null &&
                        ` (${latestVisual.poseAnalysis.shoulderTiltDegrees}°)`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">
                      Gaze Direction
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {latestVisual.faceAnalysis.gazeDirection.replaceAll(
                        '_',
                        ' '
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">
                      Face & Shoulders
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {latestVisual.faceAnalysis.detected
                        ? 'Face detected'
                        : 'No face'}{' '}
                      ·{' '}
                      {latestVisual.poseAnalysis.shouldersVisible
                        ? 'Shoulders visible'
                        : 'Shoulders out of frame'}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {latestVisual.limitations[0]} {latestVisual.limitations[2]}
                  </p>
                </div>
              )}
            </div>

            {/* Question Timeline */}
            {session.evaluations.length > 0 && (
              <div className="rounded-xl border border-slate-200/90 bg-white/90 p-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/75">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Session Question Log
                </h3>
                <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {session.evaluations.map((ev, idx) => (
                    <li
                      key={ev.questionNumber}
                      className="py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Q{ev.questionNumber} ·{' '}
                          {session.questions[idx]?.difficulty}
                        </span>
                        <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {ev.score}/100
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-700 dark:text-slate-300">
                        {session.questions[idx]?.question}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
