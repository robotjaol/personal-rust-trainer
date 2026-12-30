import type { AchievementDef } from '../types/learning';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-lesson',
    title: 'First Step',
    description: 'Completed your first structured lesson.',
    criterion: 'Complete 1 lesson',
  },
  {
    id: 'five-lessons',
    title: 'Consistent Builder',
    description: 'Sustained momentum across five lessons.',
    criterion: 'Complete 5 lessons',
  },
  {
    id: 'ten-lessons',
    title: 'Systems Apprentice',
    description: 'Covered core concepts across modules.',
    criterion: 'Complete 10 lessons',
  },
  {
    id: 'streak-3',
    title: 'Three-Day Cadence',
    description: 'Practiced on three consecutive calendar days.',
    criterion: '3-day streak',
  },
  {
    id: 'xp-250',
    title: 'Momentum I',
    description: 'Earned 250 XP through lessons, reviews, and labs.',
    criterion: 'Reach 250 XP',
  },
  {
    id: 'xp-1000',
    title: 'Momentum II',
    description: 'Reached 1,000 XP of deliberate engineering practice.',
    criterion: 'Reach 1,000 XP',
  },
  {
    id: 'debugger-50',
    title: 'Diagnostic Eye',
    description: 'Built 50%+ measured mastery in Debugging Ability.',
    criterion: '50% Debugging mastery',
  },
  {
    id: 'mastery-50',
    title: 'Balanced Competency',
    description: 'Maintained 50%+ average mastery across all five dimensions.',
    criterion: '50% overall mastery',
  },
  {
    id: 'code-lab-3',
    title: 'Static Analyzer',
    description: 'Ran three deterministic checks inside the Code Laboratory.',
    criterion: '3 code lab checks',
  },
  {
    id: 'ros2-pub-5',
    title: 'Message Broker',
    description: 'Published five simulated messages across the ROS 2 graph.',
    criterion: '5 simulated messages',
  },
  {
    id: 'ros2-action-1',
    title: 'Goal Completed',
    description: 'Drove a simulated ROS 2 Action to completion.',
    criterion: '1 completed action',
  },
  {
    id: 'tf2-frames-3',
    title: 'Frame Calibrator',
    description: 'Adjusted three coordinate frames in the TF2 Laboratory.',
    criterion: '3 TF2 adjustments',
  },
];
