import React, { useEffect, useState } from 'react';
import { Check, Loader2, Moon, Sun } from 'lucide-react';
import type { Difficulty } from '../types';
import {
  queryMediaPermissions,
  requestCameraAndMicAccess,
  type MediaPermissionStatus,
} from '../utils/mediaPermissions';
import type { UserSettings } from '../utils/userWorkspace';

interface SettingsViewProps {
  theme: 'light' | 'dark';
  onChangeTheme: (theme: 'light' | 'dark') => void;
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  userEmail: string;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  onChangeTheme,
  settings,
  onUpdateSettings,
  userEmail,
}) => {
  const [nameInput, setNameInput] = useState(settings.candidateName);
  const [savedNotice, setSavedNotice] = useState(false);
  const [permStatus, setPermStatus] = useState<MediaPermissionStatus>({
    camera: 'unknown',
    microphone: 'unknown',
  });
  const [isRequestingPerms, setIsRequestingPerms] = useState(false);
  const [permNote, setPermNote] = useState<string | null>(null);

  useEffect(() => {
    setNameInput(settings.candidateName);
  }, [settings.candidateName]);

  useEffect(() => {
    void queryMediaPermissions().then(setPermStatus);
  }, []);

  const handleSaveName = () => {
    const clean = nameInput.trim() || 'Candidate';
    onUpdateSettings({ ...settings, candidateName: clean });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1500);
  };

  const handleRequestPerms = async () => {
    setIsRequestingPerms(true);
    setPermNote(null);
    const res = await requestCameraAndMicAccess();
    const updated = await queryMediaPermissions();
    setPermStatus({
      camera: res.cameraGranted ? 'granted' : updated.camera,
      microphone: res.micGranted ? 'granted' : updated.microphone,
    });
    if (res.error) {
      setPermNote(res.error);
    } else if (res.cameraGranted && res.micGranted) {
      setPermNote('Camera and microphone access allowed.');
    }
    setIsRequestingPerms(false);
  };

  return (
    <div className="mx-auto w-full max-w-[720px] space-y-6 px-6 py-8">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Customize appearance, default interview preferences, and device access.
        </p>
      </div>

      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800/80 dark:border-slate-800/80 dark:bg-[#0e1420]">
        {/* Appearance */}
        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Theme
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switch between light and dark workspace surfaces.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 dark:border-slate-800 dark:bg-[#0b0f17]">
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                theme === 'dark'
                  ? 'bg-[#111827] text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>Dark</span>
            </button>
          </div>
        </div>

        {/* Profile */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Candidate profile
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {userEmail}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              aria-label="Default candidate name"
              className="w-40 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100 dark:focus:border-sky-400"
            />
            <button
              type="button"
              onClick={handleSaveName}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              {savedNotice && <Check className="h-3 w-3" />}
              <span>{savedNotice ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>

        {/* Default Difficulty */}
        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Default difficulty
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Initial difficulty for new interview sessions.
            </p>
          </div>
          <select
            value={settings.defaultDifficulty}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                defaultDifficulty: e.target.value as Difficulty,
              })
            }
            aria-label="Default starting difficulty"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100 dark:focus:border-sky-400"
          >
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </select>
        </div>

        {/* Auto-Read Questions */}
        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Auto-play question audio
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Automatically read new interviewer questions out loud.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoPlayQuestionAudio}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                autoPlayQuestionAudio: e.target.checked,
              })
            }
            aria-label="Auto-play question audio"
            className="h-4 w-4 rounded border-slate-300 accent-blue-600 dark:border-slate-600 dark:accent-sky-400"
          />
        </div>

        {/* Camera & Microphone Permissions */}
        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Camera & microphone access
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Camera: {permStatus.camera} · Microphone: {permStatus.microphone}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleRequestPerms()}
              disabled={isRequestingPerms}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {isRequestingPerms && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Allow camera & mic</span>
            </button>
          </div>
          {permNote && (
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              {permNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
