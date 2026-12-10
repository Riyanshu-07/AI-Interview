import { useCallback, useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  deleteSession,
  getSession,
  listSessions,
  startInterview,
} from './api/interviewApi';
import { HistoryView } from './components/HistoryView';
import { InterviewRoomView } from './components/InterviewRoomView';
import { SetupView } from './components/SetupView';
import type { InterviewSession } from './types';

type ActiveTab = 'setup' | 'room' | 'history';
type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'interview-sim-theme';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('setup');
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(
    null
  );
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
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

  const handleSessionStarted = (session: InterviewSession) => {
    setActiveSession(session);
    setSessions((prev) => [
      session,
      ...prev.filter((s) => s.sessionId !== session.sessionId),
    ]);
    setActiveTab('room');
  };

  const handleSessionUpdated = (updated: InterviewSession) => {
    setActiveSession(updated);
    setSessions((prev) =>
      prev.map((s) => (s.sessionId === updated.sessionId ? updated : s))
    );
  };

  const handleOpenSession = (session: InterviewSession) => {
    setActiveSession(session);
    setActiveTab('room');
  };

  const handleDeleteSession = async (sessionId: number) => {
    await deleteSession(sessionId);
    setSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
    if (activeSession?.sessionId === sessionId) {
      setActiveSession(null);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
        {/* Ambient Studio Spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_-5%,rgba(37,99,235,0.07),transparent_70%)] dark:bg-[radial-gradient(ellipse_80%_50%_at_50%_-5%,rgba(56,189,248,0.14),transparent_72%)]"
        />

        {/* Three-Zone Top Bar */}
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/80">
          <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-3.5">
            <button
              type="button"
              onClick={() => setActiveTab('setup')}
              className="text-left text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
            >
              Adaptive Interview Simulator
            </button>

            <nav
              aria-label="Primary Navigation"
              className="flex items-center gap-6 text-sm font-medium"
            >
              <button
                type="button"
                onClick={() => setActiveTab('setup')}
                className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'setup'
                    ? 'border-blue-600 text-slate-900 dark:border-sky-400 dark:text-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Practice Setup
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('room')}
                className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'room'
                    ? 'border-blue-600 text-slate-900 dark:border-sky-400 dark:text-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Live Room
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('history');
                  void refreshAllSessions();
                }}
                className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'history'
                    ? 'border-blue-600 text-slate-900 dark:border-sky-400 dark:text-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Assessment History
              </button>
            </nav>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() =>
                  setActiveTab(activeTab === 'room' ? 'history' : 'setup')
                }
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap shrink-0"
              >
                {activeTab === 'room' ? 'View History' : 'New Session'}
              </button>
            </div>
          </div>
        </header>

        {/* Workspace Toolbar (Theme Switch + Context) */}
        <div className="relative z-10 border-b border-slate-200/70 bg-white/60 backdrop-blur-sm dark:border-slate-800/70 dark:bg-slate-900/45">
          <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-6 py-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {activeTab === 'setup' && 'Session Setup · Adaptive 3–10 Question Flow'}
              {activeTab === 'room' &&
                (activeSession
                  ? `Active Workspace · ${activeSession.candidateName} · ${activeSession.role}`
                  : 'Live Interview Studio')}
              {activeTab === 'history' && 'Persisted Candidate Assessment Archive'}
            </span>

            <div
              role="group"
              aria-label="Color Theme"
              className="flex items-center gap-1 rounded-lg bg-slate-100/90 p-0.5 dark:bg-slate-800/90"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  theme === 'dark'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Studio Dark</span>
              </button>
            </div>
          </div>
        </div>

        <main className="relative z-10">
          <AnimatePresence mode="wait">
            {activeTab === 'setup' && (
              <motion.div
                key="setup"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                <SetupView
                  recentSessions={sessions}
                  onSessionStarted={handleSessionStarted}
                  onOpenSession={handleOpenSession}
                  onStartInterview={startInterview}
                />
              </motion.div>
            )}

            {activeTab === 'room' && (
              <motion.div
                key="room"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                <InterviewRoomView
                  session={activeSession}
                  onSessionUpdated={handleSessionUpdated}
                  onRefreshSession={getSession}
                  onGoToSetup={() => setActiveTab('setup')}
                  onGoToHistory={() => {
                    setActiveTab('history');
                    void refreshAllSessions();
                  }}
                />
              </motion.div>
            )}

            {activeTab === 'history' && (
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                <HistoryView
                  sessions={sessions}
                  isLoading={isLoadingHistory}
                  onResumeSession={handleOpenSession}
                  onDeleteSession={handleDeleteSession}
                  onStartNew={() => setActiveTab('setup')}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </MotionConfig>
  );
}
