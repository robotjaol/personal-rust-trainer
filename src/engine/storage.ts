import type { ProgressState, UserPreferences } from '../types/learning';
import {
  createInitialProgress,
  MASTERY_DIMENSIONS,
  PROGRESS_SCHEMA_VERSION,
} from './progression';

const PREFS_KEY = 'lattice_prefs_v1';
const PROGRESS_FALLBACK_KEY = 'lattice_progress_v1';
const IDB_NAME = 'lattice_learning_db';
const IDB_STORE = 'state';
const IDB_RECORD_KEY = 'progress';

export const DEFAULT_PREFS: UserPreferences = {
  theme: 'system',
  reducedMotion: 'system',
  dailyXpGoal: 60,
  preferredDistro: 'jazzy',
  editorFontSize: 13,
  remindersEnabled: false,
  reminderTime: '09:00',
  toastsEnabled: true,
};

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      theme:
        parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
          ? parsed.theme
          : DEFAULT_PREFS.theme,
      reducedMotion: parsed.reducedMotion === 'on' ? 'on' : 'system',
      dailyXpGoal:
        typeof parsed.dailyXpGoal === 'number' && parsed.dailyXpGoal >= 20 && parsed.dailyXpGoal <= 300
          ? parsed.dailyXpGoal
          : DEFAULT_PREFS.dailyXpGoal,
      preferredDistro:
        parsed.preferredDistro === 'humble' ||
        parsed.preferredDistro === 'iron' ||
        parsed.preferredDistro === 'jazzy'
          ? parsed.preferredDistro
          : DEFAULT_PREFS.preferredDistro,
      editorFontSize:
        parsed.editorFontSize === 13 || parsed.editorFontSize === 14 || parsed.editorFontSize === 15
          ? parsed.editorFontSize
          : DEFAULT_PREFS.editorFontSize,
      remindersEnabled: Boolean(parsed.remindersEnabled),
      reminderTime:
        typeof parsed.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.reminderTime)
          ? parsed.reminderTime
          : DEFAULT_PREFS.reminderTime,
      toastsEnabled: parsed.toastsEnabled !== false,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors in restricted sandboxes
  }
}

export function validateAndMigrateProgress(raw: unknown): {
  valid: boolean;
  state: ProgressState;
  error?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return {
      valid: false,
      state: createInitialProgress(),
      error: 'Progress file must be a JSON object.',
    };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > PROGRESS_SCHEMA_VERSION + 1) {
    return {
      valid: false,
      state: createInitialProgress(),
      error: 'Unsupported or missing schemaVersion field.',
    };
  }
  if (typeof obj.xp !== 'number' || !Number.isFinite(obj.xp) || obj.xp < 0) {
    return {
      valid: false,
      state: createInitialProgress(),
      error: 'Field "xp" must be a non-negative number.',
    };
  }
  if (!Array.isArray(obj.completedLessonIds)) {
    return {
      valid: false,
      state: createInitialProgress(),
      error: 'Field "completedLessonIds" must be an array.',
    };
  }

  const base = createInitialProgress();
  const rawMastery = (obj.mastery && typeof obj.mastery === 'object'
    ? obj.mastery
    : {}) as Record<string, unknown>;
  for (const dim of MASTERY_DIMENSIONS) {
    const val = rawMastery[dim];
    if (typeof val === 'number' && Number.isFinite(val)) {
      base.mastery[dim] = Math.max(0, Math.min(100, Math.round(val)));
    }
  }

  const rawLab = (obj.labStats && typeof obj.labStats === 'object'
    ? obj.labStats
    : {}) as Record<string, unknown>;

  const migrated: ProgressState = {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    xp: Math.round(obj.xp),
    streakDays:
      typeof obj.streakDays === 'number' && obj.streakDays >= 0 ? Math.round(obj.streakDays) : 0,
    lastActiveDate: typeof obj.lastActiveDate === 'string' ? obj.lastActiveDate : null,
    completedLessonIds: Array.from(
      new Set(obj.completedLessonIds.filter((id): id is string => typeof id === 'string'))
    ),
    attempts:
      obj.attempts && typeof obj.attempts === 'object'
        ? (obj.attempts as ProgressState['attempts'])
        : {},
    mastery: base.mastery,
    reviewQueue:
      obj.reviewQueue && typeof obj.reviewQueue === 'object'
        ? (obj.reviewQueue as ProgressState['reviewQueue'])
        : {},
    bookmarks: Array.isArray(obj.bookmarks)
      ? Array.from(new Set(obj.bookmarks.filter((id): id is string => typeof id === 'string')))
      : [],
    dailyActivity:
      obj.dailyActivity && typeof obj.dailyActivity === 'object'
        ? (obj.dailyActivity as ProgressState['dailyActivity'])
        : {},
    unlockedAchievements: Array.isArray(obj.unlockedAchievements)
      ? Array.from(
          new Set(obj.unlockedAchievements.filter((id): id is string => typeof id === 'string'))
        )
      : [],
    labStats: {
      codeChecksRun: typeof rawLab.codeChecksRun === 'number' ? Math.max(0, rawLab.codeChecksRun) : 0,
      ros2MessagesSent:
        typeof rawLab.ros2MessagesSent === 'number' ? Math.max(0, rawLab.ros2MessagesSent) : 0,
      ros2ServicesCalled:
        typeof rawLab.ros2ServicesCalled === 'number' ? Math.max(0, rawLab.ros2ServicesCalled) : 0,
      ros2ActionsCompleted:
        typeof rawLab.ros2ActionsCompleted === 'number'
          ? Math.max(0, rawLab.ros2ActionsCompleted)
          : 0,
      tf2Adjustments:
        typeof rawLab.tf2Adjustments === 'number' ? Math.max(0, rawLab.tf2Adjustments) : 0,
    },
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };

  return { valid: true, state: migrated };
}

function openIdb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadProgress(): Promise<{
  state: ProgressState;
  recovered: boolean;
}> {
  // Try IndexedDB first for structured learning records
  const db = await openIdb();
  if (db) {
    try {
      const raw = await new Promise<unknown>((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(IDB_RECORD_KEY);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(undefined);
      });
      if (raw !== undefined) {
        const res = validateAndMigrateProgress(raw);
        return { state: res.state, recovered: !res.valid };
      }
    } catch {
      // Fall back to localStorage below
    }
  }

  try {
    const rawStr = localStorage.getItem(PROGRESS_FALLBACK_KEY);
    if (!rawStr) return { state: createInitialProgress(), recovered: false };
    const parsed = JSON.parse(rawStr);
    const res = validateAndMigrateProgress(parsed);
    return { state: res.state, recovered: !res.valid };
  } catch {
    return { state: createInitialProgress(), recovered: true };
  }
}

export async function saveProgress(state: ProgressState): Promise<void> {
  try {
    localStorage.setItem(PROGRESS_FALLBACK_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }

  const db = await openIdb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(state, IDB_RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Fallback already written to localStorage
  }
}

export function exportProgressJson(state: ProgressState, prefs: UserPreferences): string {
  return JSON.stringify(
    {
      application: 'robotjaol-rust',
      exportedAt: new Date().toISOString(),
      progress: state,
      preferences: prefs,
    },
    null,
    2
  );
}

export function parseImportedProgress(jsonText: string): {
  valid: boolean;
  progress?: ProgressState;
  error?: string;
} {
  try {
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    const candidate = parsed && typeof parsed === 'object' && 'progress' in parsed
      ? parsed.progress
      : parsed;
    const res = validateAndMigrateProgress(candidate);
    if (!res.valid) {
      return { valid: false, error: res.error || 'Invalid progress payload.' };
    }
    return { valid: true, progress: res.state };
  } catch {
    return { valid: false, error: 'File is not valid JSON.' };
  }
}
