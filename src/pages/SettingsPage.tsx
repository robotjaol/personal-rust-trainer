import { useRef, useState } from 'react';
import { Award, Compass, Download, Trash2, Upload } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import {
  exportProgressJson,
  parseImportedProgress,
} from '../engine/storage';
import { useApp } from '../state/AppContext';
import type { Ros2Distro } from '../types/learning';
import { Button, ConfirmDialog, PageHeader } from '../components/ui';

export function SettingsPage() {
  const {
    progress,
    prefs,
    updatePrefs,
    replaceProgress,
    resetAllProgress,
    pushToast,
    setTourOpen,
    navigate,
  } = useApp();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const json = exportProgressJson(progress, prefs);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `robotjaol-rust-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported progress backup JSON.', 'success');
  };

  const handleImportFile = async (file: File | null) => {
    setImportError(null);
    if (!file) return;
    const text = await file.text();
    const res = parseImportedProgress(text);
    if (!res.valid || !res.progress) {
      setImportError(res.error || 'Could not validate imported file.');
      return;
    }
    replaceProgress(res.progress);
    pushToast('Progress imported and saved locally.', 'success');
  };

  return (
    <div className="space-y-10 max-w-3xl">
      <PageHeader
        meta="Preferences & browser-local storage"
        title="Settings"
        description="Configure appearance, daily objectives, ROS 2 defaults, and portable JSON backups. All progress stays strictly on this device."
      />

      {/* Appearance & Motion */}
      <section className="space-y-4">
        <h2 className="text-[16px] font-semibold text-ink">Display &amp; accessibility</h2>
        <div className="border border-line rounded-[var(--radius-card)] bg-elevated divide-y divide-line">
          <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-ink">Theme</p>
              <p className="text-[12.5px] text-ink-muted">Follow system appearance or pin light/dark.</p>
            </div>
            <select
              aria-label="Theme preference"
              value={prefs.theme}
              onChange={(e) =>
                updatePrefs({ theme: e.target.value as 'light' | 'dark' | 'system' })
              }
              className="h-9 px-3 rounded-[var(--radius-control)] border border-line bg-canvas text-[13px] text-ink"
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>

          <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-ink">Motion</p>
              <p className="text-[12.5px] text-ink-muted">Respect system reduced-motion or enforce minimal motion.</p>
            </div>
            <select
              aria-label="Motion preference"
              value={prefs.reducedMotion}
              onChange={(e) =>
                updatePrefs({ reducedMotion: e.target.value as 'system' | 'on' })
              }
              className="h-9 px-3 rounded-[var(--radius-control)] border border-line bg-canvas text-[13px] text-ink"
            >
              <option value="system">System default</option>
              <option value="on">Reduced motion</option>
            </select>
          </div>

          <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-ink">Code font size</p>
              <p className="text-[12.5px] text-ink-muted">Applies across examples and the Code Laboratory.</p>
            </div>
            <select
              aria-label="Code editor font size"
              value={prefs.editorFontSize}
              onChange={(e) =>
                updatePrefs({ editorFontSize: Number(e.target.value) as 13 | 14 | 15 })
              }
              className="h-9 px-3 rounded-[var(--radius-control)] border border-line bg-canvas text-[13px] text-ink tabular-nums"
            >
              <option value={13}>13 px</option>
              <option value={14}>14 px</option>
              <option value={15}>15 px</option>
            </select>
          </div>
        </div>
      </section>

      {/* Learning Preferences */}
      <section className="space-y-4">
        <h2 className="text-[16px] font-semibold text-ink">Learning preferences</h2>
        <div className="border border-line rounded-[var(--radius-card)] bg-elevated divide-y divide-line">
          <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-ink">Daily XP goal</p>
              <p className="text-[12.5px] text-ink-muted">Target tracked on the Overview page.</p>
            </div>
            <select
              aria-label="Daily XP goal"
              value={prefs.dailyXpGoal}
              onChange={(e) => updatePrefs({ dailyXpGoal: Number(e.target.value) })}
              className="h-9 px-3 rounded-[var(--radius-control)] border border-line bg-canvas text-[13px] text-ink tabular-nums"
            >
              <option value={30}>30 XP (Light)</option>
              <option value={60}>60 XP (Steady)</option>
              <option value={100}>100 XP (Intensive)</option>
              <option value={150}>150 XP (Deep work)</option>
            </select>
          </div>

          <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-ink">Default ROS 2 distribution</p>
              <p className="text-[12.5px] text-ink-muted">Highlights compatibility notes on curriculum maps.</p>
            </div>
            <select
              aria-label="Preferred ROS 2 distribution"
              value={prefs.preferredDistro}
              onChange={(e) => updatePrefs({ preferredDistro: e.target.value as Ros2Distro })}
              className="h-9 px-3 rounded-[var(--radius-control)] border border-line bg-canvas text-[13px] text-ink"
            >
              <option value="jazzy">Jazzy Jalisco (LTS)</option>
              <option value="humble">Humble Hawksbill (LTS)</option>
              <option value="iron">Iron Irwini (EOL note)</option>
            </select>
          </div>

          <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[14px] font-medium text-ink">Toast notifications</p>
              <p className="text-[12.5px] text-ink-muted">Brief inline confirmations after saves and checks.</p>
            </div>
            <input
              type="checkbox"
              aria-label="Enable toast notifications"
              checked={prefs.toastsEnabled}
              onChange={(e) => updatePrefs({ toastsEnabled: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
            />
          </div>

          <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[14px] font-medium text-ink">Local study reminder preference</p>
              <p className="text-[12.5px] text-ink-muted">
                Stored locally for reference (browsers cannot push scheduled reminders without a server).
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                type="checkbox"
                aria-label="Enable reminder preference"
                checked={prefs.remindersEnabled}
                onChange={(e) => updatePrefs({ remindersEnabled: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent-primary)] cursor-pointer"
              />
              <input
                type="time"
                aria-label="Reminder time"
                disabled={!prefs.remindersEnabled}
                value={prefs.reminderTime}
                onChange={(e) => updatePrefs({ reminderTime: e.target.value })}
                className="h-9 px-2.5 rounded-[var(--radius-control)] border border-line bg-canvas text-[13px] text-ink disabled:opacity-50"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Achievements */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[16px] font-semibold text-ink">Achievements</h2>
          <span className="text-[12.5px] text-ink-muted tabular-nums">
            {progress.unlockedAchievements.length} / {ACHIEVEMENTS.length} unlocked
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ACHIEVEMENTS.map((a) => {
            const unlocked = progress.unlockedAchievements.includes(a.id);
            return (
              <div
                key={a.id}
                className={`p-4 border rounded-[var(--radius-card)] flex items-start gap-3 apple-card ${
                  unlocked ? 'border-accent/40 bg-accent-soft/40' : 'border-line bg-elevated opacity-70'
                }`}
              >
                <Award
                  className={`w-[18px] h-[18px] mt-0.5 shrink-0 ${
                    unlocked ? 'text-accent' : 'text-ink-muted'
                  }`}
                  strokeWidth={1.75}
                />
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-ink">{a.title}</p>
                  <p className="text-[12.5px] text-ink-secondary mt-0.5">{a.description}</p>
                  <p className="text-[11.5px] text-ink-muted mt-1">{a.criterion}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Local Data Import / Export / Reset */}
      <section className="space-y-4">
        <h2 className="text-[16px] font-semibold text-ink">Local data &amp; backup</h2>
        <div className="p-5 border border-line rounded-[var(--radius-card)] bg-elevated space-y-4">
          <p className="text-[13.5px] leading-[1.6] text-ink-secondary">
            Your progress is stored exclusively in this browser (IndexedDB with localStorage fallback)
            and is <span className="font-medium text-ink">not synchronized across devices</span>.
            Export a versioned JSON backup before clearing browser storage.
          </p>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <Button variant="secondary" className="min-h-[42px] sm:min-h-0" onClick={handleExport}>
              <Download className="w-4 h-4" strokeWidth={1.75} />
              <span>Export JSON</span>
            </Button>
            <Button variant="secondary" className="min-h-[42px] sm:min-h-0" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-4 h-4" strokeWidth={1.75} />
              <span>Import JSON</span>
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                void handleImportFile(e.target.files?.[0] || null);
                e.target.value = '';
              }}
            />
            <Button variant="ghost" className="col-span-2 sm:col-span-1 min-h-[42px] sm:min-h-0 text-danger hover:bg-danger-soft" onClick={() => setConfirmResetOpen(true)}>
              <Trash2 className="w-4 h-4" strokeWidth={1.75} />
              <span>Reset progress</span>
            </Button>
          </div>

          {importError && (
            <p className="text-[13px] text-danger font-medium">{importError}</p>
          )}
        </div>
      </section>

      {/* Guided tour & keyboard shortcuts */}
      <section className="space-y-3">
        <h2 className="text-[16px] font-semibold text-ink">Walkthrough &amp; keyboard shortcuts</h2>
        <div className="border border-line rounded-[var(--radius-card)] bg-elevated divide-y divide-line text-[13px]">
          <div className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div>
              <p className="font-medium text-ink">Interactive spotlight tour</p>
              <p className="text-[12px] text-ink-muted">Walk through all 9 highlighted features across tracks and labs.</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                navigate({ page: 'overview' });
                setTourOpen(true);
              }}
            >
              <Compass className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Replay tour</span>
            </Button>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-ink-secondary">Quick search</span>
            <span className="font-mono-code text-ink">/ · ⌘K</span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-ink-secondary">Open shortcuts modal</span>
            <span className="font-mono-code text-ink">?</span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-ink-secondary">Jump to Practice Drills / Projects</span>
            <span className="font-mono-code text-ink">G+Q / G+W</span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-ink-secondary">Close dialogs or drawer</span>
            <span className="font-mono-code text-ink">Esc</span>
          </div>
          <div className="px-4 py-3 flex justify-between">
            <span className="text-ink-secondary">Navigate search results</span>
            <span className="font-mono-code text-ink">↑ / ↓ / Enter</span>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset all local progress?"
        description="This clears your XP, streak, completed lessons, mastery profile, bookmarks, and review schedule from this browser. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Reset progress"
        destructive
        onConfirm={() => {
          resetAllProgress();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}
