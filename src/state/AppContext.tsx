import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AppRoute,
  MasteryDimension,
  ProgressState,
  TrackId,
  UserPreferences,
} from '../types/learning';
import {
  createInitialProgress,
  evaluateAchievements,
  formatDateKey,
  getDueReviews,
  recordLessonCompletion,
  recordReviewResult,
} from '../engine/progression';
import {
  DEFAULT_PREFS,
  loadPreferences,
  loadProgress,
  savePreferences,
  saveProgress,
} from '../engine/storage';
import { getLessonById, TRACK_META } from '../data/curriculum';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'neutral' | 'success' | 'warning' | 'danger';
}

interface AppContextValue {
  route: AppRoute;
  navigate: (next: AppRoute, options?: { replace?: boolean }) => void;
  progress: ProgressState;
  prefs: UserPreferences;
  updatePrefs: (patch: Partial<UserPreferences>) => void;
  isHydrating: boolean;
  isRouteTransitioning: boolean;
  dueReviewCount: number;
  completeLesson: (
    lessonId: string,
    correctCount: number,
    totalExercises: number,
    dimensionScores: Partial<Record<MasteryDimension, number>>
  ) => number;
  submitReview: (lessonId: string, quality: number) => void;
  addPracticeXp: (xpDelta: number, dimension: MasteryDimension, correct: boolean) => void;
  toggleBookmark: (lessonId: string) => void;
  incrementLabStat: (key: keyof ProgressState['labStats']) => void;
  replaceProgress: (next: ProgressState) => void;
  resetAllProgress: () => void;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;
  tourOpen: boolean;
  setTourOpen: (open: boolean) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  resolvedTheme: 'light' | 'dark';
}

const AppContext = createContext<AppContextValue | null>(null);

function parseHashRoute(hash: string): AppRoute {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean || clean === '/') return { page: 'overview' };
  const [pathPart, queryPart] = clean.split('?');
  const params = new URLSearchParams(queryPart || '');
  const segments = pathPart.split('/').filter(Boolean);

  if (segments[0] === 'paths') {
    const t = segments[1] || params.get('track');
    const track: TrackId | undefined =
      t === 'rust' || t === 'ros2' || t === 'integrated' ? t : undefined;
    return { page: 'paths', track };
  }
  if (segments[0] === 'practice') {
    const t = segments[1] || params.get('track');
    const track: TrackId | undefined =
      t === 'rust' || t === 'ros2' || t === 'integrated' ? t : undefined;
    return { page: 'practice', track };
  }
  if (segments[0] === 'projects') {
    const t = segments[1] || params.get('track');
    const track: TrackId | undefined =
      t === 'rust' || t === 'ros2' || t === 'integrated' ? t : undefined;
    return { page: 'projects', track };
  }
  if (segments[0] === 'lesson' && segments[1]) {
    return { page: 'lesson', lessonId: decodeURIComponent(segments[1]) };
  }
  if (segments[0] === 'review') return { page: 'review' };
  if (segments[0] === 'lab') {
    if (segments[1] === 'ros2') {
      const tabParam = params.get('tab');
      const tab =
        tabParam === 'services' || tabParam === 'tf2' || tabParam === 'graph'
          ? tabParam
          : 'graph';
      return { page: 'ros2-lab', tab };
    }
    const templateId = params.get('template') || undefined;
    return { page: 'code-lab', templateId };
  }
  if (segments[0] === 'reference') {
    const tabParam = params.get('tab');
    const tab =
      tabParam === 'cheatsheet' ||
      tabParam === 'slides' ||
      tabParam === 'glossary' ||
      tabParam === 'syntax'
        ? tabParam
        : undefined;
    return { page: 'reference', tab };
  }
  if (segments[0] === 'settings') return { page: 'settings' };
  return { page: 'overview' };
}

function serializeRoute(route: AppRoute): string {
  switch (route.page) {
    case 'overview':
      return '#/';
    case 'paths':
      return route.track ? `#/paths/${route.track}` : '#/paths';
    case 'practice':
      return route.track ? `#/practice/${route.track}` : '#/practice';
    case 'projects':
      return route.track ? `#/projects/${route.track}` : '#/projects';
    case 'lesson':
      return `#/lesson/${encodeURIComponent(route.lessonId)}`;
    case 'review':
      return '#/review';
    case 'code-lab':
      return route.templateId
        ? `#/lab/code?template=${encodeURIComponent(route.templateId)}`
        : '#/lab/code';
    case 'ros2-lab':
      return route.tab && route.tab !== 'graph'
        ? `#/lab/ros2?tab=${route.tab}`
        : '#/lab/ros2';
    case 'reference':
      return route.tab && route.tab !== 'glossary'
        ? `#/reference?tab=${route.tab}`
        : '#/reference';
    case 'settings':
      return '#/settings';
  }
}

function getDocumentTitle(route: AppRoute): string {
  switch (route.page) {
    case 'overview':
      return 'Overview — robotjaol-rust';
    case 'paths':
      return route.track
        ? `${TRACK_META[route.track].title} — robotjaol-rust`
        : 'Learning Paths — robotjaol-rust';
    case 'practice':
      return 'Practice Drills — robotjaol-rust';
    case 'projects':
      return 'Mini Projects — robotjaol-rust';
    case 'lesson': {
      const l = getLessonById(route.lessonId);
      return l ? `${l.title} — robotjaol-rust` : 'Lesson — robotjaol-rust';
    }
    case 'review':
      return 'Adaptive Review — robotjaol-rust';
    case 'code-lab':
      return 'Code Laboratory — robotjaol-rust';
    case 'ros2-lab':
      return 'ROS 2 Laboratory — robotjaol-rust';
    case 'reference':
      return 'Reference & Compatibility — robotjaol-rust';
    case 'settings':
      return 'Settings & Local Data — robotjaol-rust';
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { page: 'overview' }
  );
  const [prefs, setPrefs] = useState<UserPreferences>(() =>
    typeof window !== 'undefined' ? loadPreferences() : DEFAULT_PREFS
  );
  const [progress, setProgress] = useState<ProgressState>(() => createInitialProgress());
  const [isHydrating, setIsHydrating] = useState(true);
  const [isRouteTransitioning, setIsRouteTransitioning] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const chordRef = useRef<{ key: string; ts: number } | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const hydratedRef = useRef(false);
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  const pushToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'neutral') => {
      if (!prefs.toastsEnabled && tone !== 'danger') return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [prefs.toastsEnabled]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Hydrate persisted progress once from IndexedDB / localStorage
  useEffect(() => {
    let active = true;
    loadProgress().then(({ state, recovered }) => {
      if (!active) return;
      hydratedRef.current = true;
      setProgress(state);
      setIsHydrating(false);
      if (recovered) {
        pushToast('Local progress record was corrupted and safely reset.', 'warning');
      }
    });
    return () => {
      active = false;
    };
  }, [pushToast]);

  // Persist changes to IndexedDB + localStorage after initial hydration
  useEffect(() => {
    if (!hydratedRef.current) return;
    void saveProgress(progress);
  }, [progress]);

  // Watch system color scheme
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    prefs.theme === 'system' ? (systemDark ? 'dark' : 'light') : prefs.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (prefs.reducedMotion === 'on') {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
  }, [resolvedTheme, prefs.reducedMotion]);

  // Sync browser document title
  useEffect(() => {
    document.title = getDocumentTitle(route);
  }, [route]);

  // Sync browser history back/forward
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      setSidebarOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: AppRoute, options?: { replace?: boolean }) => {
    const hash = serializeRoute(next);
    if (transitionTimerRef.current) {
      window.clearTimeout(transitionTimerRef.current);
    }
    // Brief honest frame transition only for distinct page switches (no artificial blocking delays)
    setIsRouteTransitioning(true);
    setRoute(next);
    setSidebarOpen(false);
    setSearchOpen(false);
    setShortcutsOpen(false);
    if (options?.replace) {
      window.history.replaceState(null, '', hash);
    } else if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    transitionTimerRef.current = window.setTimeout(() => {
      setIsRouteTransitioning(false);
    }, 90);
  }, []);

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }, []);

  // Global keyboard shortcuts (Cmd/Ctrl+K, /, ?, T, G-chords, Escape)
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target.isContentEditable
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShortcutsOpen(false);
        setSearchOpen((open) => !open);
        return;
      }

      if (e.key === 'Escape') {
        setSearchOpen(false);
        setShortcutsOpen(false);
        setSidebarOpen(false);
        chordRef.current = null;
        return;
      }

      if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey || tourOpen) {
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        setShortcutsOpen(false);
        setSearchOpen(true);
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setSearchOpen(false);
        setShortcutsOpen((open) => !open);
        return;
      }

      if (searchOpen || shortcutsOpen) return;

      const lower = e.key.toLowerCase();
      const now = Date.now();
      if (chordRef.current && chordRef.current.key === 'g' && now - chordRef.current.ts < 1000) {
        chordRef.current = null;
        const map: Record<string, AppRoute> = {
          h: { page: 'overview' },
          p: { page: 'paths' },
          q: { page: 'practice' },
          w: { page: 'projects' },
          r: { page: 'review' },
          c: { page: 'code-lab' },
          l: { page: 'ros2-lab' },
          d: { page: 'reference' },
          s: { page: 'settings' },
        };
        if (map[lower]) {
          e.preventDefault();
          navigate(map[lower]);
          return;
        }
      }

      if (lower === 'g') {
        chordRef.current = { key: 'g', ts: now };
        return;
      }

      if (lower === 't') {
        e.preventDefault();
        updatePrefs({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate, resolvedTheme, searchOpen, shortcutsOpen, tourOpen, updatePrefs]);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
    };
  }, []);

  const completeLesson = useCallback(
    (
      lessonId: string,
      correctCount: number,
      totalExercises: number,
      dimensionScores: Partial<Record<MasteryDimension, number>>
    ): number => {
      const lesson = getLessonById(lessonId);
      if (!lesson) return 0;
      let earned = 0;
      setProgress((prev) => {
        const res = recordLessonCompletion(
          prev,
          lesson,
          correctCount,
          totalExercises,
          dimensionScores
        );
        earned = res.xpEarned;
        return res.nextState;
      });
      return earned;
    },
    []
  );

  const submitReview = useCallback(
    (lessonId: string, quality: number) => {
      setProgress((prev) => recordReviewResult(prev, lessonId, quality));
      pushToast(quality >= 3 ? 'Review interval updated (+15 XP).' : 'Rescheduled for tomorrow (+5 XP).', 'success');
    },
    [pushToast]
  );

  const addPracticeXp = useCallback(
    (xpDelta: number, dimension: MasteryDimension, correct: boolean) => {
      setProgress((prev) => {
        const todayKey = formatDateKey();
        const today = prev.dailyActivity[todayKey] ?? {
          date: todayKey,
          xp: 0,
          lessonsCompleted: 0,
          reviewsCompleted: 0,
        };
        const currentScore = prev.mastery[dimension] ?? 0;
        const nextScore = Math.max(
          0,
          Math.min(100, Math.round(currentScore * 0.92 + (correct ? 100 : 35) * 0.08))
        );
        const next: ProgressState = {
          ...prev,
          xp: prev.xp + xpDelta,
          lastActiveDate: todayKey,
          mastery: { ...prev.mastery, [dimension]: nextScore },
          dailyActivity: {
            ...prev.dailyActivity,
            [todayKey]: { ...today, xp: today.xp + xpDelta },
          },
          updatedAt: new Date().toISOString(),
        };
        next.unlockedAchievements = evaluateAchievements(next);
        return next;
      });
    },
    []
  );

  const toggleBookmark = useCallback(
    (lessonId: string) => {
      setProgress((prev) => {
        const exists = prev.bookmarks.includes(lessonId);
        const bookmarks = exists
          ? prev.bookmarks.filter((id) => id !== lessonId)
          : [...prev.bookmarks, lessonId];
        pushToast(exists ? 'Removed from bookmarks.' : 'Saved to bookmarks.', 'neutral');
        return { ...prev, bookmarks, updatedAt: new Date().toISOString() };
      });
    },
    [pushToast]
  );

  const incrementLabStat = useCallback((key: keyof ProgressState['labStats']) => {
    setProgress((prev) => {
      const next: ProgressState = {
        ...prev,
        labStats: { ...prev.labStats, [key]: prev.labStats[key] + 1 },
        updatedAt: new Date().toISOString(),
      };
      next.unlockedAchievements = evaluateAchievements(next);
      return next;
    });
  }, []);

  const replaceProgress = useCallback((next: ProgressState) => {
    setProgress(next);
    void saveProgress(next);
  }, []);

  const resetAllProgress = useCallback(() => {
    const fresh = createInitialProgress();
    setProgress(fresh);
    void saveProgress(fresh);
    pushToast('All local learning progress has been reset.', 'neutral');
  }, [pushToast]);

  const dueReviewCount = useMemo(
    () => getDueReviews(progress.reviewQueue).length,
    [progress.reviewQueue]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      progress,
      prefs,
      updatePrefs,
      isHydrating,
      isRouteTransitioning,
      dueReviewCount,
      completeLesson,
      submitReview,
      addPracticeXp,
      toggleBookmark,
      incrementLabStat,
      replaceProgress,
      resetAllProgress,
      toasts,
      pushToast,
      dismissToast,
      searchOpen,
      setSearchOpen,
      shortcutsOpen,
      setShortcutsOpen,
      tourOpen,
      setTourOpen,
      sidebarOpen,
      setSidebarOpen,
      resolvedTheme,
    }),
    [
      route,
      navigate,
      progress,
      prefs,
      updatePrefs,
      isHydrating,
      isRouteTransitioning,
      dueReviewCount,
      completeLesson,
      submitReview,
      addPracticeXp,
      toggleBookmark,
      incrementLabStat,
      replaceProgress,
      resetAllProgress,
      toasts,
      pushToast,
      dismissToast,
      searchOpen,
      shortcutsOpen,
      tourOpen,
      sidebarOpen,
      resolvedTheme,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
