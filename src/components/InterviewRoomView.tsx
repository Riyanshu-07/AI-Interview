import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Eye,
  Loader2,
  Mic,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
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
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [autoVisualCheck, setAutoVisualCheck] = useState(true);
  const [isAnalyzingVisual, setIsAnalyzingVisual] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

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
    };
  }, [stopCamera]);

  const handleToggleCamera = async () => {
    if (cameraEnabled) {
      stopCamera();
      return;
    }
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });
      cameraStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraEnabled(true);
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Camera unavailable: ${err.message}`
          : 'Camera permission denied or unavailable.'
      );
    }
  };

  const handleCaptureVisual = useCallback(async () => {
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
    setRoomError(null);
    try {
      await analyzeVisualFrame(
        session.sessionId,
        blob,
        canvas.width,
        canvas.height
      );
      const refreshed = await onRefreshSession(session.sessionId);
      onSessionUpdated(refreshed);
    } catch (err) {
      setRoomError(
        err instanceof Error ? err.message : 'Visual analysis failed.'
      );
    } finally {
      setIsAnalyzingVisual(false);
    }
  }, [cameraEnabled, onRefreshSession, onSessionUpdated, session]);

  useEffect(() => {
    if (!cameraEnabled || !autoVisualCheck || !session || session.completed) {
      return;
    }
    const timer = window.setInterval(() => {
      void handleCaptureVisual();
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
    setIsLoadingAudio(true);
    try {
      const wavBlob = await fetchQuestionAudio(session.sessionId);
      const url = URL.createObjectURL(wavBlob);
      const audio = new Audio(url);
      audioPlayerRef.current = audio;
      audio.onended = () => {
        setIsPlayingAudio(false);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setIsPlayingAudio(false);
        URL.revokeObjectURL(url);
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
      return;
    }

    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(audioStream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        audioStream.getTracks().forEach((t) => t.stop());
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
      await submitAnswer(session.sessionId, answerText.trim());
      const refreshed = await onRefreshSession(session.sessionId);
      onSessionUpdated(refreshed);
      setAnswerText('');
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
        <h2 className="text-xl font-semibold text-slate-900">
          No Active Interview Session
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Configure a candidate role and starting difficulty to launch a live
          adaptive session.
        </p>
        <button
          type="button"
          onClick={onGoToSetup}
          className="mt-6 inline-flex items-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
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
        <h2 className="text-xl font-semibold text-slate-900">
          Session #{session.sessionId} Has No Questions
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          This legacy record does not have saved questions yet. Start a new
          adaptive interview session to practice.
        </p>
        <button
          type="button"
          onClick={onGoToSetup}
          className="mt-6 inline-flex items-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          Go to Practice Setup
        </button>
      </div>
    );
  }
  const latestEvaluation: AnswerEvaluation | undefined =
    session.evaluations[session.evaluations.length - 1];
  const latestVisual: VisualAnalysis | undefined =
    session.visualAnalyses[session.visualAnalyses.length - 1];

  const averageScore =
    session.evaluations.length > 0
      ? Math.round(
          session.evaluations.reduce((sum, item) => sum + item.score, 0) /
            session.evaluations.length
        )
      : null;

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
            Session #{session.sessionId}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-slate-900">
            {session.candidateName}
          </span>
          <span aria-hidden="true">·</span>
          <span>{session.role}</span>
          <span aria-hidden="true">·</span>
          <span>Level: {session.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-xs tabular-nums">
            Question {session.currentQuestionIndex + 1} of 3–10
          </span>
        </div>

        <div className="flex items-center gap-3">
          {averageScore !== null && (
            <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
              Running Avg: {averageScore}/100
            </span>
          )}
          <span
            className={`text-xs font-medium ${
              session.completed ? 'text-emerald-700' : 'text-sky-700'
            }`}
          >
            {session.completed ? 'Completed' : 'Active Session'}
          </span>
        </div>
      </div>

      {roomError && (
        <div
          role="alert"
          className="mb-6 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{roomError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left Zone: Interactive Interview Stage */}
        <div className="space-y-6 lg:col-span-7">
          {session.completed ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-sm font-semibold">
                  Interview Session Completed
                </span>
              </div>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">
                Assessment Ready for {session.candidateName}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {latestEvaluation?.completionReason ||
                  'Sufficient evidence collected across adaptive questions.'}
              </p>

              <div className="mt-6 grid grid-cols-3 divide-x divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 py-4 text-center">
                <div>
                  <p className="text-xs text-slate-500">Overall Score</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {averageScore ?? 0}/100
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Questions</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {session.answers.length}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Final Level</p>
                  <p className="mt-1 text-base font-semibold text-slate-900">
                    {session.difficulty}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onGoToHistory}
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  Open Detailed Report
                </button>
                <button
                  type="button"
                  onClick={onGoToSetup}
                  className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  Start Another Interview
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500">
                  Question {currentQuestion.questionNumber} ·{' '}
                  {currentQuestion.difficulty}
                </span>
                <button
                  type="button"
                  onClick={handlePlayQuestionAudio}
                  disabled={isLoadingAudio}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isLoadingAudio ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isPlayingAudio ? (
                    <VolumeX className="h-3.5 w-3.5 text-sky-700" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-sky-700" />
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

              <h2 className="mt-3 text-xl font-semibold leading-snug text-slate-900">
                {currentQuestion.question}
              </h2>

              <form onSubmit={handleSubmitAnswer} className="mt-6">
                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="candidate-answer"
                    className="text-sm font-medium text-slate-700"
                  >
                    Your Response
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleRecording}
                      disabled={isTranscribing || isSubmitting}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isRecording
                          ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isRecording ? (
                        <>
                          <Square className="h-3.5 w-3.5 fill-current" />
                          <span>Stop & Transcribe</span>
                        </>
                      ) : isTranscribing ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Transcribing...</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5 text-sky-700" />
                          <span>Record Voice Answer</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <textarea
                  id="candidate-answer"
                  rows={6}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Type your response here, or record your spoken answer above to transcribe it automatically..."
                  className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                />

                <div className="mt-4 flex items-center justify-between gap-4">
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {answerText.trim()
                      ? `${answerText.trim().split(/\s+/).length} words`
                      : '0 words'}
                  </span>
                  <button
                    type="submit"
                    disabled={isSubmitting || !answerText.trim()}
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Evaluating & Adapting...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>Submit Answer</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Candidate Camera Stage */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Camera & Visual Delivery Check
                </h3>
                <p className="text-xs text-slate-500">
                  Inspects shoulder posture and gaze direction from snapshots.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {cameraEnabled && !session.completed && (
                  <>
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                      <input
                        type="checkbox"
                        checked={autoVisualCheck}
                        onChange={(e) => setAutoVisualCheck(e.target.checked)}
                        className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                      />
                      <span>Auto (15s)</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleCaptureVisual}
                      disabled={isAnalyzingVisual}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap"
                    >
                      {isAnalyzingVisual ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Eye className="h-3.5 w-3.5 text-sky-700" />
                      )}
                      <span>Analyze Frame</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleToggleCamera}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  {cameraEnabled ? (
                    <>
                      <CameraOff className="h-3.5 w-3.5 text-slate-600" />
                      <span>Disable Camera</span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-3.5 w-3.5 text-sky-700" />
                      <span>Enable Camera</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {cameraError && (
              <p className="mt-3 text-xs text-amber-700">{cameraError}</p>
            )}

            <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
              <div className={cameraEnabled ? 'block' : 'hidden'}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="aspect-video w-full object-cover"
                />
              </div>
              {!cameraEnabled && (
                <div className="flex aspect-video w-full flex-col items-center justify-center px-4 text-center text-slate-300">
                  <Camera className="h-7 w-7 text-slate-400" />
                  <p className="mt-2 text-sm font-medium text-white">
                    Camera Preview Off
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-slate-400">
                    Enable your camera to measure shoulder alignment and gaze
                    direction during your interview.
                  </p>
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>
          </div>
        </div>

        {/* Right Zone: Live Evaluation & Behavioral Deck */}
        <div className="space-y-6 lg:col-span-5">
          {/* Latest Rubric Evaluation */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                Latest Answer Evaluation
              </h3>
              {latestEvaluation && (
                <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {latestEvaluation.score}/100
                </span>
              )}
            </div>

            {!latestEvaluation ? (
              <p className="mt-3 text-sm text-slate-500">
                Submit your answer to Question 1 to see relevance, technical
                accuracy, strengths, and adaptive difficulty feedback.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Relevance</span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {latestEvaluation.relevance}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-sky-600 transition-all"
                        style={{ width: `${latestEvaluation.relevance}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Technical Accuracy</span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {latestEvaluation.technicalAccuracy}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full bg-emerald-600 transition-all"
                        style={{
                          width: `${latestEvaluation.technicalAccuracy}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-slate-700">
                  {latestEvaluation.feedback}
                </p>

                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-emerald-700">
                    Strengths
                  </p>
                  <ul className="mt-1.5 space-y-1 text-sm text-slate-700">
                    {latestEvaluation.strengths.map((s, idx) => (
                      <li key={idx}>• {s}</li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-amber-700">
                    Areas to Improve
                  </p>
                  <ul className="mt-1.5 space-y-1 text-sm text-slate-700">
                    {latestEvaluation.improvements.map((imp, idx) => (
                      <li key={idx}>• {imp}</li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                  Adaptive Decision: Recommended{' '}
                  <span className="font-medium text-slate-800">
                    {latestEvaluation.nextDifficulty}
                  </span>{' '}
                  · {latestEvaluation.completionReason}
                </div>
              </div>
            )}
          </div>

          {/* Visual Analysis Readout */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                Visual & Posture Indicators
              </h3>
              {latestVisual && (
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {new Date(latestVisual.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              )}
            </div>

            {!latestVisual ? (
              <p className="mt-3 text-sm text-slate-500">
                Enable your camera and click Analyze Frame to inspect shoulder
                alignment and gaze cues.
              </p>
            ) : (
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-600">Posture</span>
                  <span className="font-medium text-slate-900">
                    {latestVisual.poseAnalysis.postureIndicator.replaceAll(
                      '_',
                      ' '
                    )}
                    {latestVisual.poseAnalysis.shoulderTiltDegrees !== null &&
                      ` (${latestVisual.poseAnalysis.shoulderTiltDegrees}°)`}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-600">Gaze Direction</span>
                  <span className="font-medium text-slate-900">
                    {latestVisual.faceAnalysis.gazeDirection.replaceAll(
                      '_',
                      ' '
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-600">Face & Shoulders</span>
                  <span className="font-medium text-slate-900">
                    {latestVisual.faceAnalysis.detected ? 'Face detected' : 'No face'}{' '}
                    ·{' '}
                    {latestVisual.poseAnalysis.shouldersVisible
                      ? 'Shoulders visible'
                      : 'Shoulders out of frame'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-500">
                  {latestVisual.limitations[0]} {latestVisual.limitations[2]}
                </p>
              </div>
            )}
          </div>

          {/* Question Timeline */}
          {session.evaluations.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-semibold text-slate-900">
                Session Question Log
              </h3>
              <ul className="mt-3 divide-y divide-slate-100">
                {session.evaluations.map((ev, idx) => (
                  <li key={ev.questionNumber} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        Q{ev.questionNumber} ·{' '}
                        {session.questions[idx]?.difficulty}
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {ev.score}/100
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-700">
                      {session.questions[idx]?.question}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
