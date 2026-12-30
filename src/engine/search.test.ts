import test from 'node:test';
import assert from 'node:assert/strict';
import { searchKnowledge } from './search';
import type { ConceptReference, Lesson } from '../types/learning';

const lessons: Lesson[] = [
  {
    id: 'rs-own',
    track: 'rust',
    unitId: 'u1',
    unitTitle: 'Ownership',
    unitOrder: 1,
    order: 1,
    title: 'Moves and Borrowing',
    summary: 'Single owner invariant and shared references.',
    objective: 'Apply borrowing rules.',
    prerequisites: [],
    estimatedMinutes: 10,
    xpReward: 50,
    level: 'Foundations',
    concepts: ['ownership', 'borrowing', 'references'],
    sections: [{ heading: 'Rule', body: 'One mutable or many immutable references.' }],
    completionCriteria: 'Pass quiz.',
    exercises: [],
  },
  {
    id: 'ros-qos',
    track: 'ros2',
    unitId: 'u2',
    unitTitle: 'DDS & QoS',
    unitOrder: 2,
    order: 1,
    title: 'Quality of Service Profiles',
    summary: 'Reliability and durability matching.',
    objective: 'Configure QoS.',
    prerequisites: [],
    estimatedMinutes: 12,
    xpReward: 55,
    level: 'Core',
    concepts: ['qos', 'dds', 'reliability'],
    sections: [{ heading: 'RxO', body: 'Request vs offered compatibility.' }],
    completionCriteria: 'Pass check.',
    exercises: [],
  },
];

const concepts: ConceptReference[] = [
  {
    id: 'c-qos',
    term: 'Transient Local Durability',
    track: 'ros2',
    category: 'QoS',
    summary: 'Caches recent samples for late-joining subscribers.',
    relatedLessonId: 'ros-qos',
  },
];

test('searchKnowledge ranks matching lessons and concepts accurately and respects track filters', () => {
  const rs = searchKnowledge('borrowing', lessons, concepts);
  assert.equal(rs.length, 1);
  assert.equal(rs[0].lessonId, 'rs-own');

  const qos = searchKnowledge('transient', lessons, concepts);
  assert.equal(qos.length, 1);
  assert.equal(qos[0].kind, 'concept');

  const filtered = searchKnowledge('qos', lessons, concepts, 'rust');
  assert.equal(filtered.length, 0);
});
