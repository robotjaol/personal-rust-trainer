import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EXERCISES_BY_TRACK,
  TOTAL_EXERCISES,
  countExercisesInBank,
  getExerciseFromBank,
  sampleDrillSession,
  scrambleLines,
} from './exerciseBank';
import { ALL_LESSONS } from './curriculum';
import { MINI_PROJECTS } from './miniProjects';
import { getProjectGuideline } from './projectGuidelines';
import { RUST_SYNTAX_TOPICS } from './rustSyntaxLib';
import type { TrackId } from '../types/learning';

const TRACKS: TrackId[] = ['rust', 'ros2', 'integrated'];

test('Rust has >= 5,000 unique exercises, ROS 2 >= 1,000, and Integrated >= 1,000 with zero-to-pro coverage', () => {
  assert.ok(EXERCISES_BY_TRACK.rust >= 5000, `Expected >= 5,000 Rust exercises, got ${EXERCISES_BY_TRACK.rust}`);
  assert.ok(EXERCISES_BY_TRACK.ros2 >= 1000, `Expected >= 1,000 ROS 2 exercises, got ${EXERCISES_BY_TRACK.ros2}`);
  assert.ok(EXERCISES_BY_TRACK.integrated >= 1000, `Expected >= 1,000 Integrated exercises, got ${EXERCISES_BY_TRACK.integrated}`);
  assert.equal(TOTAL_EXERCISES, EXERCISES_BY_TRACK.rust + EXERCISES_BY_TRACK.ros2 + EXERCISES_BY_TRACK.integrated);

  let foundMacros = false;
  let foundUnsafe = false;
  let foundAtomics = false;
  let foundNoStd = false;
  let foundZenohOrSros2 = false;

  for (const track of TRACKS) {
    const expected = EXERCISES_BY_TRACK[track];
    assert.equal(countExercisesInBank(track, 'all'), expected);
    const ids = new Set<string>();
    for (let i = 0; i < expected; i++) {
      const ex = getExerciseFromBank(track, i);
      assert.ok(!ids.has(ex.id), `Duplicate ID ${ex.id}`);
      ids.add(ex.id);
      assert.ok(ex.prompt.length > 10, `Empty prompt on ${ex.id}`);
      assert.ok(ex.explanation.length > 10, `Empty explanation on ${ex.id}`);

      const txt = `${ex.prompt} ${ex.explanation}`;
      if (txt.includes('macro_rules!') || txt.includes('proc_macro')) foundMacros = true;
      if (txt.includes('unsafe') || txt.includes('NonNull')) foundUnsafe = true;
      if (txt.includes('Ordering::') || txt.includes('Atomic')) foundAtomics = true;
      if (txt.includes('no_std') || txt.includes('heapless')) foundNoStd = true;
      if (txt.includes('rmw_zenoh') || txt.includes('SROS2')) foundZenohOrSros2 = true;

      if (ex.kind === 'fill_blank') {
        assert.ok(ex.blankTemplate?.includes('___'), `Missing blank slot on ${ex.id}`);
        assert.ok(ex.blankAnswer && ex.blankTokens?.includes(ex.blankAnswer), `Invalid blank answer on ${ex.id}`);
      } else if (ex.kind === 'order_lines') {
        assert.ok((ex.correctLines?.length ?? 0) >= 3, `Too few lines on ${ex.id}`);
      } else {
        assert.ok(
          ex.correctOptionId && ex.options?.some((o) => o.id === ex.correctOptionId),
          `Invalid option answer on ${ex.id}`
        );
      }
    }
  }

  assert.ok(foundMacros, 'Expected macro exercises in bank');
  assert.ok(foundUnsafe, 'Expected unsafe soundness exercises in bank');
  assert.ok(foundAtomics, 'Expected lock-free atomic ordering exercises in bank');
  assert.ok(foundNoStd, 'Expected no_std/heapless exercises in bank');
  assert.ok(foundZenohOrSros2, 'Expected rmw_zenoh or SROS2 exercises in bank');
});

test('ALL_LESSONS has unique IDs, valid acyclic prerequisites, and zero-to-pro Rust Unit 1 order', () => {
  const byId = new Map(ALL_LESSONS.map((l) => [l.id, l]));
  assert.equal(byId.size, ALL_LESSONS.length, 'Duplicate lesson ID detected');
  assert.ok(ALL_LESSONS.length >= 50, `Expected >= 50 lessons, found ${ALL_LESSONS.length}`);
  for (const l of ALL_LESSONS) {
    for (const pre of l.prerequisites) {
      assert.ok(byId.has(pre), `Lesson ${l.id} references missing prerequisite ${pre}`);
    }
  }

  // Ensure Rust Unit 1 starts from absolute beginner syntax before Cargo tooling
  const rustU1 = ALL_LESSONS
    .filter((l) => l.track === 'rust' && l.unitOrder === 1)
    .sort((a, b) => a.order - b.order)
    .map((l) => l.id);
  assert.deepEqual(rustU1, [
    'rs-hello-syntax',
    'rs-variables-types',
    'rs-compound-types',
    'rs-functions-expressions',
    'rs-control-flow',
    'rs-cargo-structure',
  ]);

  // Verify prerequisite graph is strictly acyclic (DAG)
  const state = new Map<string, number>(); // 0=unvisited, 1=visiting, 2=done
  const visit = (id: string) => {
    const s = state.get(id) ?? 0;
    assert.notEqual(s, 1, `Cyclic prerequisite detected involving ${id}`);
    if (s === 2) return;
    state.set(id, 1);
    const lesson = byId.get(id)!;
    for (const pre of lesson.prerequisites) visit(pre);
    state.set(id, 2);
  };
  for (const id of byId.keys()) visit(id);
});

test('sampleDrillSession respects count and kind filter deterministically', () => {
  const a = sampleDrillSession('rust', 12, 42, 'all');
  const b = sampleDrillSession('rust', 12, 42, 'all');
  assert.equal(a.length, 12);
  assert.deepEqual(
    a.map((x) => x.id),
    b.map((x) => x.id)
  );

  const blanks = sampleDrillSession('ros2', 8, 99, 'fill_blank');
  assert.equal(blanks.length, 8);
  assert.ok(blanks.every((x) => x.kind === 'fill_blank'));
});

test('scrambleLines preserves all items and alters order without mutation', () => {
  const orig = ['line 1', 'line 2', 'line 3', 'line 4'];
  const out = scrambleLines(orig, 'seed-abc');
  assert.deepEqual(orig, ['line 1', 'line 2', 'line 3', 'line 4']);
  assert.deepEqual([...out].sort(), [...orig].sort());
  assert.notDeepEqual(out, orig);
});

test('every mini project has a complete brutally specific end-to-end guideline', () => {
  assert.equal(MINI_PROJECTS.length, 36);
  for (const project of MINI_PROJECTS) {
    const g = getProjectGuideline(project.id);
    assert.ok(g, `Missing guideline for ${project.id}`);
    assert.ok(g.objective.length > 30, `Short objective on ${project.id}`);
    assert.ok(g.setupCommands.length >= 2, `Need >= 2 setup commands on ${project.id}`);
    assert.ok(g.architectureTree.includes('/'), `Missing file tree on ${project.id}`);
    assert.ok(g.implementationSteps.length >= 3, `Need >= 3 implementation phases on ${project.id}`);
    assert.ok(g.verificationCommands.length >= 2, `Need >= 2 verification commands on ${project.id}`);
    assert.ok(g.acceptanceCriteria.length >= 2, `Need >= 2 acceptance criteria on ${project.id}`);
    assert.ok(g.pitfalls.length >= 2, `Need >= 2 pitfalls on ${project.id}`);
  }
});

test('Rust syntax library chapters have valid starter code and check tokens', () => {
  assert.ok(RUST_SYNTAX_TOPICS.length >= 18);
  const ids = new Set<string>();
  for (const t of RUST_SYNTAX_TOPICS) {
    assert.ok(!ids.has(t.id), `Duplicate syntax topic ${t.id}`);
    ids.add(t.id);
    assert.ok(t.tryItCheckTokens.length >= 1, `Missing check tokens on ${t.id}`);
    for (const tok of t.tryItCheckTokens) {
      assert.ok(t.tryItStarter.includes(tok), `Starter missing token "${tok}" on ${t.id}`);
    }
  }
});
