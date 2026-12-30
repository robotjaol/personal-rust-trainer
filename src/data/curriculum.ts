import { RUST_LESSONS } from './rustCurriculum';
import { RUST_ZERO_TO_PRO_EXTRA } from './rustFoundationsExtra';
import { ROS2_LESSONS } from './ros2Curriculum';
import { INTEGRATED_LESSONS } from './integratedCurriculum';
import { EXTRA_LESSONS } from './debuggingAndLibraries';
import { ADVANCED_LESSONS } from './advancedSystemsCurriculum';
import type { Lesson, TrackId } from '../types/learning';

export const ALL_LESSONS: Lesson[] = [
  ...RUST_LESSONS,
  ...RUST_ZERO_TO_PRO_EXTRA,
  ...ROS2_LESSONS,
  ...INTEGRATED_LESSONS,
  ...EXTRA_LESSONS,
  ...ADVANCED_LESSONS,
];

export const TRACK_META: Record<
  TrackId,
  { id: TrackId; title: string; subtitle: string; description: string }
> = {
  rust: {
    id: 'rust',
    title: 'Rust Systems',
    subtitle: 'Zero Syntax to no_std Pro',
    description: '8 progressive units starting from Hello World, variables, types, and control flow all the way to ownership, collections, traits, async Pin internals, macros, unsafe FFI, lock-free atomics, and no_std firmware.',
  },
  ros2: {
    id: 'ros2',
    title: 'ROS 2 Robotics',
    subtitle: 'Humble · Iron · Jazzy',
    description: 'Workspaces, executors, topics/services/actions, DDS QoS, lifecycle nodes, TF2, URDF, and Nav2.',
  },
  integrated: {
    id: 'integrated',
    title: 'Integrated Engineering',
    subtitle: 'Rust + ROS 2 Capstone',
    description: 'Connect pure Rust reliability and deterministic watchdogs to real ROS 2 communication architectures.',
  },
};

export function getLessonById(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}

export function getLessonsByTrack(track: TrackId): Lesson[] {
  return ALL_LESSONS.filter((l) => l.track === track).sort((a, b) => {
    if (a.unitOrder !== b.unitOrder) return a.unitOrder - b.unitOrder;
    return a.order - b.order;
  });
}

export function getNextLesson(currentId: string): Lesson | undefined {
  const current = getLessonById(currentId);
  if (!current) return undefined;
  const trackLessons = getLessonsByTrack(current.track);
  const idx = trackLessons.findIndex((l) => l.id === currentId);
  return idx >= 0 ? trackLessons[idx + 1] : undefined;
}
