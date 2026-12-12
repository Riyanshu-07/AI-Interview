import { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  Moon,
  PanelLeftOpen,
  SquarePen,
  Sun,
} from 'lucide-react';
import { MotionConfig } from 'motion/react';
import {
  deleteSession,
  getSession,
  listSessions,
  startInterview,
} from './api/interviewApi';
import { ConversationView } from './components/ConversationView';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { LandingView } from './components/LandingView';
import { SavedQuestionsView } from './components/SavedQuestionsView';
import { SettingsView } from './components/SettingsView';
import { Sidebar, type WorkspaceView } from './components/Sidebar';
import { TopicsView } from './components/TopicsView';
import type { Difficulty, InterviewSession, InterviewType } from './types';
import {
  loadSavedQuestions,
  loadUserSettings,
  saveQuestionsList,
  saveUserSettings,
  type SavedQuestionItem,
  type UserSettings,
} from './utils/userWorkspace';

type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'interview-sim-theme';
const USER_EMAIL = 'riyanshukandwal7@gmail.com';

const PRESET_DEFAULT_ROLES: Record<InterviewType, string> = {
  TECHNICAL: 'Full-Stack Software Engineer',
  HR: 'HR & Culture Fit Interview',
  BEHAVIORAL: 'Behavioral Leadership Interview',
  MIXED: 'Software Engineer Full-Loop',
};

export default function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [activeView, setActiveView] = useState<WorkspaceView>('chat');
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(
    null
  );
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showCameraDrawer, setShowCameraDrawer] = useState(false);
  const [pendingTopicPrompt, setPendingTopicPrompt] = useState<{
    role: string;
    difficulty?: Difficulty;
    interviewType?: InterviewType;
  } | null>(null);

  const [settings, setSettings] = useState<UserSettings>(() =>
    loadUserSettings()
  );
  const [savedQuestions, setSavedQuestions] = useState<SavedQuestionItem[]>(() =>
    loadSavedQuestions()
  );

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleUpdateSettings = (next: UserSettings) => {
    setSettings(next);
    saveUserSettings(next);
  };

  const refreshAllSessions = useCallback(async () => {
    setIsLoadingHistory(true);
    try {
      const list = await listSessions();
      setSessions(list);
    } catch (err) {
      console.error('Could not load sessions:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    void refreshAllSessions();
  }, [refreshAllSessions]);

  const handleNewInterview = () => {
    setShowLanding(false);
    setActiveSession(null);
    setActiveView('chat');
    setShowCameraDrawer(false);
  };

  const handleStartFromLanding = (presetType?: InterviewType) => {
    setShowLanding(false);
    setActiveSession(null);
    setActiveView('chat');
    setShowCameraDrawer(false);
    if (presetType) {
      setPendingTopicPrompt({
        role: PRESET_DEFAULT_ROLES[presetType],
        difficulty: settings.defaultDifficulty,
        interviewType: presetType,
      });
    }
  };

  const handleSessionStarted = (session: InterviewSession) => {
    setShowLanding(false);
    setActiveSession(session);
    setSessions((prev) => [
      session,
      ...prev.filter((s) => s.sessionId !== session.sessionId),
    ]);
    setActiveView('chat');
  };

  const handleSessionUpdated = (updated: InterviewSession) => {
    setActiveSession(updated);
    setSessions((prev) =>
      prev.map((s) => (s.sessionId === updated.sessionId ? updated : s))
    );
  };

  const handleOpenSession = (session: InterviewSession) => {
    setShowLanding(false);
    setActiveSession(session);
    setActiveView('chat');
  };

  const handleDeleteSession = async (sessionId: number) => {
    await deleteSession(sessionId);
    setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
    if (activeSession?.sessionId === sessionId) {
      setActiveSession(null);
    }
  };

  const handleToggleSaveQuestion = (item: {
    question: string;
    role: string;
    difficulty: Difficulty;
    idealAnswerOutline?: string;
    sessionId?: number;
  }) => {
    setSavedQuestions((prev) => {
      const exists = prev.some((q) => q.question === item.question);
      const next = exists
        ? prev.filter((q) => q.question !== item.question)
        : [
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              question: item.question,
              role: item.role,
              difficulty: item.difficulty,
              idealAnswerOutline: item.idealAnswerOutline,
              savedAt: new Date().toISOString(),
              sessionId: item.sessionId,
            },
            ...prev,
          ];
      saveQuestionsList(next);
      return next;
    });
  };

  const handleRemoveSavedQuestion = (id: string) => {
    setSavedQuestions((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveQuestionsList(next);
      return next;
    });
  };

  const handleStartTopicFromCatalog = async (
    role: string,
    difficulty: Difficulty,
    interviewType: InterviewType = 'TECHNICAL'
  ) => {
    setShowLanding(false);
    setActiveView('chat');
    setActiveSession(null);
    setPendingTopicPrompt({ role, difficulty, interviewType });
    try {
      const created = await startInterview({
        candidateName: settings.candidateName || 'Candidate',
        role,
        difficulty,
        interviewType,
      });
      setPendingTopicPrompt(null);
      handleSessionStarted(created);
    } catch {
      // Fall back to prefilled empty state if starting immediately fails
    }
  };

  const activeQuestionNum = activeSession
    ? activeSession.completed
      ? activeSession.answers.length
      : (activeSession.questions[activeSession.currentQuestionIndex]
          ?.questionNumber ?? activeSession.questions.length)
    : null;

  const targetCount = activeSession?.config?.targetQuestionCount ?? 5;

  if (showLanding) {
    return (
      <MotionConfig reducedMotion="user">
        <LandingView
          onStartInterview={handleStartFromLanding}
          onOpenDashboard={() => {
            setShowLanding(false);
            setActiveView('dashboard');
            void refreshAllSessions();
          }}
          hasExistingSessions={sessions.length > 0}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#0b0f17] dark:text-slate-100">
        <Sidebar
          activeView={activeView}
          activeSessionId={activeSession?.sessionId ?? null}
          sessions={sessions}
          savedCount={savedQuestions.length}
          candidateName={settings.candidateName}
          userEmail={USER_EMAIL}
          isOpen={sidebarOpen}
          isMobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onToggleCollapse={() => setSidebarOpen((prev) => !prev)}
          onGoLanding={() => setShowLanding(true)}
          onNewInterview={handleNewInterview}
          onSelectView={(view) => {
            setActiveView(view);
            if (view === 'history' || view === 'dashboard') {
              void refreshAllSessions();
            }
          }}
          onSelectSession={handleOpenSession}
          onDeleteSession={handleDeleteSession}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Minimalist Top Header */}
          <header className="flex h-13 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-xs dark:border-slate-800/80 dark:bg-[#0e1420]/90">
            <div className="flex min-w-0 items-center gap-2">
              {/* Mobile Sidebar Trigger */}
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open sidebar"
                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:hidden"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>

              {/* Desktop Re-open Trigger when Collapsed */}
              {!sidebarOpen && (
                <div className="hidden items-center gap-1 lg:flex">
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(true)}
                    aria-label="Open sidebar"
                    className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    <PanelLeftOpen className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNewInterview}
                    aria-label="New interview"
                    className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    <SquarePen className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {activeView === 'chat'
                    ? activeSession
                      ? activeSession.role
                      : 'Interview Studio'
                    : activeView === 'dashboard'
                      ? 'Dashboard'
                      : activeView === 'history'
                        ? 'Interview history'
                        : activeView === 'topics'
                          ? 'Practice topics'
                          : activeView === 'saved'
                            ? 'Saved questions'
                            : 'Settings'}
                </span>

                {activeView === 'chat' && activeSession && (
                  <span className="hidden items-center gap-2 text-xs text-slate-500 dark:text-slate-400 sm:flex whitespace-nowrap">
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {activeSession.completed
                        ? 'Completed'
                        : `Question ${activeQuestionNum} of ${targetCount}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeSession.difficulty}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {activeView === 'chat' && activeSession && (
                <button
                  type="button"
                  onClick={() => setShowCameraDrawer((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    showCameraDrawer
                      ? 'bg-slate-200/80 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Camera check</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
                }
                aria-label={
                  theme === 'light'
                    ? 'Switch to dark mode'
                    : 'Switch to light mode'
                }
                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                {theme === 'light' ? (
                  <Moon className="h-4 w-4" />
                ) : (
                  <Sun className="h-4 w-4" />
                )}
              </button>
            </div>
          </header>

          {/* Active Workspace Content */}
          <main className="min-h-0 flex-1 overflow-y-auto">
            {activeView === 'chat' && (
              <ConversationView
                session={activeSession}
                settings={settings}
                savedQuestions={savedQuestions}
                pendingStartPrompt={pendingTopicPrompt}
                onConsumePendingPrompt={() => setPendingTopicPrompt(null)}
                onStartInterview={startInterview}
                onSessionStarted={handleSessionStarted}
                onSessionUpdated={handleSessionUpdated}
                onRefreshSession={getSession}
                onToggleSaveQuestion={handleToggleSaveQuestion}
                onNewInterview={handleNewInterview}
                onOpenDashboard={() => {
                  setActiveView('dashboard');
                  void refreshAllSessions();
                }}
                showCameraDrawer={showCameraDrawer}
                onToggleCameraDrawer={() =>
                  setShowCameraDrawer((prev) => !prev)
                }
              />
            )}

            {activeView === 'dashboard' && (
              <DashboardView
                sessions={sessions}
                isLoading={isLoadingHistory}
                onStartNew={handleNewInterview}
                onOpenSession={handleOpenSession}
              />
            )}

            {activeView === 'history' && (
              <HistoryView
                sessions={sessions}
                isLoading={isLoadingHistory}
                onResumeSession={handleOpenSession}
                onDeleteSession={handleDeleteSession}
                onStartNew={handleNewInterview}
              />
            )}

            {activeView === 'topics' && (
              <TopicsView
                defaultDifficulty={settings.defaultDifficulty}
                onStartTopic={(role, difficulty, interviewType) =>
                  void handleStartTopicFromCatalog(
                    role,
                    difficulty,
                    interviewType
                  )
                }
              />
            )}

            {activeView === 'saved' && (
              <SavedQuestionsView
                items={savedQuestions}
                onRemove={handleRemoveSavedQuestion}
                onPracticeRole={(role, difficulty) =>
                  void handleStartTopicFromCatalog(role, difficulty)
                }
              />
            )}

            {activeView === 'settings' && (
              <SettingsView
                theme={theme}
                onChangeTheme={setTheme}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                userEmail={USER_EMAIL}
              />
            )}
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
