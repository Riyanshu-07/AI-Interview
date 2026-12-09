import { useCallback, useEffect, useState } from 'react';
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

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('setup');
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(
    null
  );
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-3.5">
          <button
            type="button"
            onClick={() => setActiveTab('setup')}
            className="text-left text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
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
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Practice Setup
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('room')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'room'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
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
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Assessment History
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'room' ? 'history' : 'setup')}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {activeTab === 'room' ? 'View History' : 'New Session'}
            </button>
          </div>
        </div>
      </header>

      <main>
        {activeTab === 'setup' && (
          <SetupView
            recentSessions={sessions}
            onSessionStarted={handleSessionStarted}
            onOpenSession={handleOpenSession}
            onStartInterview={startInterview}
          />
        )}

        {activeTab === 'room' && (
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
        )}

        {activeTab === 'history' && (
          <HistoryView
            sessions={sessions}
            isLoading={isLoadingHistory}
            onResumeSession={handleOpenSession}
            onDeleteSession={handleDeleteSession}
            onStartNew={() => setActiveTab('setup')}
          />
        )}
      </main>
    </div>
  );
}
