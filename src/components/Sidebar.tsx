import React from 'react';
import {
  Bookmark,
  Briefcase,
  Compass,
  History,
  Home,
  LayoutDashboard,
  PanelLeftClose,
  Settings,
  SquarePen,
  Trash2,
} from 'lucide-react';
import type { InterviewSession } from '../types';

export type WorkspaceView =
  | 'chat'
  | 'dashboard'
  | 'history'
  | 'topics'
  | 'saved'
  | 'settings';

interface SidebarProps {
  activeView: WorkspaceView;
  activeSessionId: number | null;
  sessions: InterviewSession[];
  savedCount: number;
  candidateName: string;
  userEmail: string;
  isOpen: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
  onGoLanding: () => void;
  onNewInterview: () => void;
  onSelectView: (view: WorkspaceView) => void;
  onSelectSession: (session: InterviewSession) => void;
  onDeleteSession: (sessionId: number) => Promise<void>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  activeSessionId,
  sessions,
  savedCount,
  candidateName,
  userEmail,
  isOpen,
  isMobileOpen,
  onCloseMobile,
  onToggleCollapse,
  onGoLanding,
  onNewInterview,
  onSelectView,
  onSelectSession,
  onDeleteSession,
}) => {
  const navItems: {
    id: WorkspaceView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'history', label: 'Interview history', icon: History },
    { id: 'topics', label: 'Practice topics', icon: Compass },
    {
      id: 'saved',
      label: 'Saved questions',
      icon: Bookmark,
      count: savedCount > 0 ? savedCount : undefined,
    },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNavClick = (view: WorkspaceView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const handleNewClick = () => {
    onNewInterview();
    onCloseMobile();
  };

  const handleThreadClick = (session: InterviewSession) => {
    onSelectSession(session);
    onCloseMobile();
  };

  const sidebarBody = (
    <div className="flex h-full w-[264px] flex-col bg-slate-50 text-slate-800 dark:bg-[#0e1420] dark:text-slate-200">
      {/* Top Brand + Collapse */}
      <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
        <button
          type="button"
          onClick={() => {
            onGoLanding();
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-slate-200/70 dark:hover:bg-slate-800/70 whitespace-nowrap shrink-0"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="text-blue-600 dark:text-sky-400 shrink-0"
          >
            <rect
              x="3"
              y="4"
              width="14"
              height="11"
              rx="3"
              stroke="currentColor"
              strokeWidth="1.75"
            />
            <path
              d="M7 15v3.5L11.5 15"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M17 9h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-1.5L15 21v-2h-4a2 2 0 0 1-2-2v-2"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-[14px] font-semibold tracking-tight text-slate-900 dark:text-white">
            Interview Studio
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (isMobileOpen) {
              onCloseMobile();
            } else {
              onToggleCollapse();
            }
          }}
          aria-label="Close sidebar"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Primary New Interview Action */}
      <div className="space-y-0.5 px-2.5 pb-2">
        <button
          type="button"
          onClick={handleNewClick}
          className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
            activeView === 'chat' && activeSessionId === null
              ? 'bg-slate-200/80 text-slate-950 dark:bg-slate-800/90 dark:text-white'
              : 'text-slate-700 hover:bg-slate-200/60 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
          }`}
        >
          <SquarePen className="h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400" />
          <span>New interview</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onGoLanding();
            onCloseMobile();
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white whitespace-nowrap"
        >
          <Home className="h-4 w-4 shrink-0" />
          <span>Home</span>
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Workspace navigation" className="space-y-0.5 px-2.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13.5px] transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-slate-200/80 font-medium text-slate-950 dark:bg-slate-800/90 dark:text-white'
                  : 'text-slate-700 hover:bg-slate-200/60 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Recent Threads */}
      <div className="mt-5 flex-1 overflow-y-auto px-2.5">
        {sessions.length > 0 && (
          <>
            <p className="px-3 pb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Recent interviews
            </p>
            <ul className="space-y-0.5">
              {sessions.slice(0, 14).map((s) => {
                const isSelected =
                  activeView === 'chat' && activeSessionId === s.sessionId;
                return (
                  <li key={s.sessionId} className="group relative">
                    <button
                      type="button"
                      onClick={() => handleThreadClick(s)}
                      className={`flex w-full items-center gap-2 rounded-lg py-2 pl-3 pr-8 text-left text-[13px] transition-colors ${
                        isSelected
                          ? 'bg-slate-200/85 font-medium text-slate-950 dark:bg-slate-800/90 dark:text-white'
                          : 'text-slate-700 hover:bg-slate-200/60 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                      }`}
                    >
                      <Briefcase className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                      <span className="truncate">{s.role}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete interview ${s.sessionId}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        void onDeleteSession(s.sessionId);
                      }}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 opacity-0 transition-opacity hover:bg-slate-300/60 hover:text-red-600 group-hover:opacity-100 focus:opacity-100 dark:hover:bg-slate-700 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      {/* Bottom User Profile */}
      <div className="border-t border-slate-200/80 p-2.5 dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => handleNavClick('settings')}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-200/60 dark:hover:bg-slate-800/60"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white dark:bg-sky-500 dark:text-slate-950">
            {getInitials(candidateName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-slate-900 dark:text-slate-100">
              {candidateName}
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {userEmail}
            </p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 border-r border-slate-200/80 transition-[width] duration-200 dark:border-slate-800/80 lg:block ${
          isOpen ? 'w-[264px]' : 'w-0 overflow-hidden border-r-0'
        }`}
      >
        {sidebarBody}
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full border-r border-slate-200 shadow-xl dark:border-slate-800">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
};
