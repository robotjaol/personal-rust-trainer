import type {
  Lesson,
  LessonAttempt,
  MasteryDimension,
  ProgressState,
  SpacedRepetitionItem,
  TrackId,
} from '../types/learning';

export const PROGRESS_SCHEMA_VERSION = 1;

export const MASTERY_DIMENSIONS: MasteryDimension[] = [
  'conceptual',
  'syntax',
  'debugging',
  'implementation',
  'application',
];

export const MASTERY_LABELS: Record<MasteryDimension, string> = {
  conceptual: 'Conceptual Understanding',
  syntax: 'Syntax Recognition',
  debugging: 'Debugging Ability',
  implementation: 'Implementation Competency',
  application: 'Practical Application',
};

export function createInitialProgress(now: Date = new Date()): ProgressState {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    xp: 0,
    streakDays: 0,
    lastActiveDate: null,
    completedLessonIds: [],
    attempts: {},
    mastery: {
      conceptual: 0,
      syntax: 0,
      debugging: 0,
      implementation: 0,
      application: 0,
    },
    reviewQueue: {},
    bookmarks: [],
    dailyActivity: {},
    unlockedAchievements: [],
    labStats: {
      codeChecksRun: 0,
      ros2MessagesSent: 0,
      ros2ServicesCalled: 0,
      ros2ActionsCompleted: 0,
      tf2Adjustments: 0,
    },
    updatedAt: now.toISOString(),
  };
}

export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysBetweenDateKeys(older: string, newer: string): number {
  const [oy, om, od] = older.split('-').map(Number);
  const [ny, nm, nd] = newer.split('-').map(Number);
  const a = Date.UTC(oy, om - 1, od);
  const b = Date.UTC(ny, nm - 1, nd);
  return Math.round((b - a) / 86_400_000);
}

export function computeUpdatedStreak(
  currentStreak: number,
  lastActiveDate: string | null,
  todayKey: string
): number {
  if (!lastActiveDate) return 1;
  const diff = daysBetweenDateKeys(lastActiveDate, todayKey);
  if (diff <= 0) return Math.max(1, currentStreak);
  if (diff === 1) return Math.max(1, currentStreak) + 1;
  return 1;
}

/**
 * SM-2 inspired spaced repetition scheduler.
 * Quality scale: 0..5 (UI maps Again=1, Hard=3, Good=4, Easy=5)
 */
export function scheduleSpacedRepetition(
  existing: SpacedRepetitionItem | undefined,
  lessonId: string,
  quality: number,
  now: Date = new Date()
): SpacedRepetitionItem {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let ease = existing?.easeFactor ?? 2.5;
  let reps = existing?.repetitions ?? 0;
  let interval = existing?.intervalDays ?? 0;

  if (q < 3) {
    reps = 0;
    interval = 1;
  } else {
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 3;
    else interval = Math.max(1, Math.round(interval * ease));
    if (q === 3) interval = Math.max(1, Math.round(interval * 0.8));
    if (q === 5) interval = Math.max(interval + 1, Math.round(interval * 1.25));
  }

  ease = Math.max(1.3, Number((ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2)));
  const next = new Date(now.getTime() + interval * 86_400_000);

  return {
    lessonId,
    intervalDays: interval,
    easeFactor: ease,
    repetitions: reps,
    nextReviewAt: next.toISOString(),
    lastReviewedAt: now.toISOString(),
    lastQuality: q,
  };
}

/**
 * Updates 5-dimensional competency scores using exponential moving weighting
 * rather than simply counting completed lessons. High performance with no prior
 * evidence builds mastery gradually and decays slightly on weak re-attempts.
 */
export function updateMasteryDimensions(
  current: Record<MasteryDimension, number>,
  dimensionScores: Partial<Record<MasteryDimension, number>>,
  alreadyCompleted: boolean
): Record<MasteryDimension, number> {
  const next = { ...current };
  for (const dim of MASTERY_DIMENSIONS) {
    const sample = dimensionScores[dim];
    if (typeof sample !== 'number' || Number.isNaN(sample)) continue;
    const clamped = Math.max(0, Math.min(100, sample));
    const prev = next[dim] ?? 0;
    if (prev === 0 && !alreadyCompleted) {
      // First evidence introduces measured progress without granting instant 100%
      next[dim] = Math.round(clamped * 0.42);
    } else {
      const weight = alreadyCompleted ? 0.25 : 0.35;
      const blended = prev * (1 - weight) + clamped * weight;
      next[dim] = Math.max(0, Math.min(100, Math.round(blended)));
    }
  }
  return next;
}

export function isLessonUnlocked(
  lesson: Lesson,
  completedLessonIds: string[],
  allLessons: Lesson[]
): boolean {
  if (!lesson.prerequisites || lesson.prerequisites.length === 0) return true;
  const knownIds = new Set(allLessons.map((l) => l.id));
  return lesson.prerequisites.every((reqId) => {
    if (!knownIds.has(reqId)) return true;
    return completedLessonIds.includes(reqId);
  });
}

export function getDueReviews(
  queue: Record<string, SpacedRepetitionItem>,
  now: Date = new Date()
): SpacedRepetitionItem[] {
  const nowMs = now.getTime();
  return Object.values(queue)
    .filter((item) => new Date(item.nextReviewAt).getTime() <= nowMs)
    .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime());
}

export function computeOverallMastery(mastery: Record<MasteryDimension, number>): number {
  const sum = MASTERY_DIMENSIONS.reduce((acc, dim) => acc + (mastery[dim] ?? 0), 0);
  return Math.round(sum / MASTERY_DIMENSIONS.length);
}

export function computeTrackProgress(
  lessons: Lesson[],
  completedLessonIds: string[],
  track: TrackId
): { completed: number; total: number; percent: number } {
  const filtered = lessons.filter((l) => l.track === track);
  const completedSet = new Set(completedLessonIds);
  const completed = filtered.filter((l) => completedSet.has(l.id)).length;
  const total = filtered.length;
  return {
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export function evaluateAchievements(state: ProgressState): string[] {
  const unlocked = new Set(state.unlockedAchievements);
  const completedCount = state.completedLessonIds.length;
  const overallMastery = computeOverallMastery(state.mastery);

  if (completedCount >= 1) unlocked.add('first-lesson');
  if (completedCount >= 5) unlocked.add('five-lessons');
  if (completedCount >= 10) unlocked.add('ten-lessons');
  if (state.streakDays >= 3) unlocked.add('streak-3');
  if (state.xp >= 250) unlocked.add('xp-250');
  if (state.xp >= 1000) unlocked.add('xp-1000');
  if (state.mastery.debugging >= 50) unlocked.add('debugger-50');
  if (overallMastery >= 50) unlocked.add('mastery-50');
  if (state.labStats.codeChecksRun >= 3) unlocked.add('code-lab-3');
  if (state.labStats.ros2MessagesSent >= 5) unlocked.add('ros2-pub-5');
  if (state.labStats.ros2ActionsCompleted >= 1) unlocked.add('ros2-action-1');
  if (state.labStats.tf2Adjustments >= 3) unlocked.add('tf2-frames-3');

  return Array.from(unlocked);
}

export function recordLessonCompletion(
  state: ProgressState,
  lesson: Lesson,
  correctCount: number,
  totalExercises: number,
  dimensionScores: Partial<Record<MasteryDimension, number>>,
  now: Date = new Date()
): { nextState: ProgressState; attempt: LessonAttempt; xpEarned: number } {
  const safeTotal = Math.max(1, totalExercises);
  const score = Math.round((correctCount / safeTotal) * 100);
  const alreadyCompleted = state.completedLessonIds.includes(lesson.id);
  const accuracyMultiplier = score >= 80 ? 1 : score >= 50 ? 0.75 : 0.5;
  const baseXp = alreadyCompleted ? Math.round(lesson.xpReward * 0.4) : lesson.xpReward;
  const xpEarned = Math.max(10, Math.round(baseXp * accuracyMultiplier));

  const todayKey = formatDateKey(now);
  const streakDays = computeUpdatedStreak(state.streakDays, state.lastActiveDate, todayKey);
  const prevDaily = state.dailyActivity[todayKey] ?? {
    date: todayKey,
    xp: 0,
    lessonsCompleted: 0,
    reviewsCompleted: 0,
  };

  const completedLessonIds = alreadyCompleted
    ? state.completedLessonIds
    : [...state.completedLessonIds, lesson.id];

  const attempt: LessonAttempt = {
    lessonId: lesson.id,
    completedAt: now.toISOString(),
    score,
    correctCount,
    totalExercises: safeTotal,
    xpEarned,
    dimensionScores,
  };

  const quality = score >= 95 ? 5 : score >= 80 ? 4 : score >= 60 ? 3 : 2;
  const reviewItem = scheduleSpacedRepetition(
    state.reviewQueue[lesson.id],
    lesson.id,
    quality,
    now
  );

  const nextState: ProgressState = {
    ...state,
    xp: state.xp + xpEarned,
    streakDays,
    lastActiveDate: todayKey,
    completedLessonIds,
    attempts: {
      ...state.attempts,
      [lesson.id]: attempt,
    },
    mastery: updateMasteryDimensions(state.mastery, dimensionScores, alreadyCompleted),
    reviewQueue: {
      ...state.reviewQueue,
      [lesson.id]: reviewItem,
    },
    dailyActivity: {
      ...state.dailyActivity,
      [todayKey]: {
        ...prevDaily,
        xp: prevDaily.xp + xpEarned,
        lessonsCompleted: prevDaily.lessonsCompleted + (alreadyCompleted ? 0 : 1),
      },
    },
    updatedAt: now.toISOString(),
  };

  nextState.unlockedAchievements = evaluateAchievements(nextState);
  return { nextState, attempt, xpEarned };
}

export function recordReviewResult(
  state: ProgressState,
  lessonId: string,
  quality: number,
  now: Date = new Date()
): ProgressState {
  const todayKey = formatDateKey(now);
  const xpEarned = quality >= 3 ? 15 : 5;
  const prevDaily = state.dailyActivity[todayKey] ?? {
    date: todayKey,
    xp: 0,
    lessonsCompleted: 0,
    reviewsCompleted: 0,
  };
  const updatedItem = scheduleSpacedRepetition(
    state.reviewQueue[lessonId],
    lessonId,
    quality,
    now
  );
  const nextState: ProgressState = {
    ...state,
    xp: state.xp + xpEarned,
    streakDays: computeUpdatedStreak(state.streakDays, state.lastActiveDate, todayKey),
    lastActiveDate: todayKey,
    reviewQueue: {
      ...state.reviewQueue,
      [lessonId]: updatedItem,
    },
    dailyActivity: {
      ...state.dailyActivity,
      [todayKey]: {
        ...prevDaily,
        xp: prevDaily.xp + xpEarned,
        reviewsCompleted: prevDaily.reviewsCompleted + 1,
      },
    },
    updatedAt: now.toISOString(),
  };
  nextState.unlockedAchievements = evaluateAchievements(nextState);
  return nextState;
}
