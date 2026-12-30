import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeUpdatedStreak,
  createInitialProgress,
  getDueReviews,
  isLessonUnlocked,
  recordLessonCompletion,
  recordReviewResult,
  scheduleSpacedRepetition,
  updateMasteryDimensions,
} from './progression';
import type { Lesson } from '../types/learning';

const sampleLesson: Lesson = {
  id: 'rs-test-1',
  track: 'rust',
  unitId: 'u1',
  unitTitle: 'Foundations',
  unitOrder: 1,
  order: 1,
  title: 'Ownership Basics',
  summary: 'Move semantics.',
  objective: 'Understand moves.',
  prerequisites: [],
  estimatedMinutes: 8,
  xpReward: 40,
  level: 'Foundations',
  concepts: ['ownership', 'move'],
  sections: [{ heading: 'Intro', body: 'Every value has one owner.' }],
  completionCriteria: 'Pass exercises.',
  exercises: [],
};

const dependentLesson: Lesson = {
  ...sampleLesson,
  id: 'rs-test-2',
  order: 2,
  prerequisites: ['rs-test-1'],
};

test('SM-2 spaced repetition increases interval on good recall and resets on lapse', () => {
  const now = new Date('2026-12-30T10:00:00Z');
  const first = scheduleSpacedRepetition(undefined, 'rs-1', 4, now);
  assert.equal(first.repetitions, 1);
  assert.equal(first.intervalDays, 1);

  const second = scheduleSpacedRepetition(first, 'rs-1', 4, now);
  assert.equal(second.repetitions, 2);
  assert.equal(second.intervalDays, 3);

  const third = scheduleSpacedRepetition(second, 'rs-1', 5, now);
  assert.ok(third.intervalDays > second.intervalDays);

  const lapse = scheduleSpacedRepetition(third, 'rs-1', 1, now);
  assert.equal(lapse.repetitions, 0);
  assert.equal(lapse.intervalDays, 1);
});

test('mastery dimensions update gradually and never equate completion with 100% mastery', () => {
  const initial = createInitialProgress().mastery;
  const updated = updateMasteryDimensions(initial, { conceptual: 100, debugging: 50 }, false);
  assert.equal(updated.conceptual, 42);
  assert.equal(updated.debugging, 21);
  assert.equal(updated.implementation, 0);
});

test('streak increments on consecutive days and resets after gap', () => {
  assert.equal(computeUpdatedStreak(0, null, '2026-12-30'), 1);
  assert.equal(computeUpdatedStreak(3, '2026-12-30', '2026-12-30'), 3);
  assert.equal(computeUpdatedStreak(3, '2026-12-29', '2026-12-30'), 4);
  assert.equal(computeUpdatedStreak(5, '2026-12-25', '2026-12-30'), 1);
});

test('lesson completion awards XP, unlocks prerequisites, schedules review, and unlocks achievement', () => {
  const state = createInitialProgress(new Date('2026-12-30T10:00:00Z'));
  assert.equal(isLessonUnlocked(sampleLesson, state.completedLessonIds, [sampleLesson, dependentLesson]), true);
  assert.equal(isLessonUnlocked(dependentLesson, state.completedLessonIds, [sampleLesson, dependentLesson]), false);

  const { nextState, xpEarned } = recordLessonCompletion(
    state,
    sampleLesson,
    3,
    3,
    { conceptual: 100, syntax: 100 },
    new Date('2026-12-30T10:00:00Z')
  );

  assert.equal(xpEarned, 40);
  assert.equal(nextState.xp, 40);
  assert.equal(nextState.streakDays, 1);
  assert.ok(nextState.completedLessonIds.includes('rs-test-1'));
  assert.ok(nextState.unlockedAchievements.includes('first-lesson'));
  assert.equal(isLessonUnlocked(dependentLesson, nextState.completedLessonIds, [sampleLesson, dependentLesson]), true);

  const future = new Date('2027-01-02T10:00:00Z');
  assert.equal(getDueReviews(nextState.reviewQueue, future).length, 1);

  const reviewed = recordReviewResult(nextState, 'rs-test-1', 4, future);
  assert.equal(reviewed.xp, 55);
  assert.equal(reviewed.reviewQueue['rs-test-1'].repetitions, 2);
});
