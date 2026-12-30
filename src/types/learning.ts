export type TrackId = 'rust' | 'ros2' | 'integrated';

export type Ros2Distro = 'humble' | 'iron' | 'jazzy';

export type StabilityTier = 'core' | 'community' | 'experimental';

export type MasteryDimension =
  | 'conceptual'
  | 'syntax'
  | 'debugging'
  | 'implementation'
  | 'application';

export type ErrorCategory = 'compiler' | 'runtime' | 'logical' | 'config';

export type ExerciseKind =
  | 'multiple_choice'
  | 'output_prediction'
  | 'code_completion'
  | 'debugging'
  | 'ownership_analysis'
  | 'error_diagnosis'
  | 'fill_blank'
  | 'order_lines';

export type ExerciseEvaluationRule = {
  id: string;
  label: string;
  pattern: string;
  mustMatch: boolean;
  diagnostic: string;
  category: ErrorCategory;
};

export interface Exercise {
  id: string;
  kind: ExerciseKind;
  prompt: string;
  codeContext?: string;
  language?: 'rust' | 'python' | 'yaml' | 'xml' | 'bash' | 'cpp';
  options?: { id: string; label: string; detail?: string }[];
  correctOptionId?: string;
  starterCode?: string;
  solutionCode?: string;
  evaluationRules?: ExerciseEvaluationRule[];
  blankTemplate?: string;
  blankTokens?: string[];
  blankAnswer?: string;
  correctLines?: string[];
  hint: string;
  explanation: string;
  dimension: MasteryDimension;
  errorCategory?: ErrorCategory;
}

export interface CodeExample {
  title: string;
  language: 'rust' | 'python' | 'yaml' | 'xml' | 'bash';
  code: string;
  annotation: string;
}

export interface ErrorDistinctionItem {
  category: ErrorCategory;
  symptom: string;
  cause: string;
  resolution: string;
}

export interface Lesson {
  id: string;
  track: TrackId;
  unitId: string;
  unitTitle: string;
  unitOrder: number;
  order: number;
  title: string;
  summary: string;
  objective: string;
  prerequisites: string[];
  estimatedMinutes: number;
  xpReward: number;
  isCheckpoint?: boolean;
  level: 'Foundations' | 'Core' | 'Systems' | 'Applied';
  ros2Compatibility?: {
    humble: StabilityTier | 'n/a';
    iron: StabilityTier | 'n/a';
    jazzy: StabilityTier | 'n/a';
    note: string;
  };
  concepts: string[];
  sections: {
    heading: string;
    body: string;
  }[];
  example?: CodeExample;
  errorDistinctions?: ErrorDistinctionItem[];
  completionCriteria: string;
  exercises: Exercise[];
}

export interface ConceptReference {
  id: string;
  term: string;
  track: TrackId;
  category: string;
  summary: string;
  relatedLessonId?: string;
  stability?: StabilityTier;
  humble?: 'Supported' | 'Partial' | 'EOL / Note' | 'N/A';
  iron?: 'Supported' | 'Partial' | 'EOL / Note' | 'N/A';
  jazzy?: 'Supported' | 'Partial' | 'EOL / Note' | 'N/A';
  syntax?: string;
}

export interface SpacedRepetitionItem {
  lessonId: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewAt: string;
  lastReviewedAt: string;
  lastQuality: number;
}

export interface LessonAttempt {
  lessonId: string;
  completedAt: string;
  score: number; // 0..100
  correctCount: number;
  totalExercises: number;
  xpEarned: number;
  dimensionScores: Partial<Record<MasteryDimension, number>>;
}

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  xp: number;
  lessonsCompleted: number;
  reviewsCompleted: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  criterion: string;
}

export interface ProgressState {
  schemaVersion: number;
  xp: number;
  streakDays: number;
  lastActiveDate: string | null;
  completedLessonIds: string[];
  attempts: Record<string, LessonAttempt>;
  mastery: Record<MasteryDimension, number>; // 0..100 weighted competency
  reviewQueue: Record<string, SpacedRepetitionItem>;
  bookmarks: string[];
  dailyActivity: Record<string, DailyActivity>;
  unlockedAchievements: string[];
  labStats: {
    codeChecksRun: number;
    ros2MessagesSent: number;
    ros2ServicesCalled: number;
    ros2ActionsCompleted: number;
    tf2Adjustments: number;
  };
  updatedAt: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  reducedMotion: 'system' | 'on';
  dailyXpGoal: number;
  preferredDistro: Ros2Distro;
  editorFontSize: 13 | 14 | 15;
  remindersEnabled: boolean;
  reminderTime: string;
  toastsEnabled: boolean;
}

export type AppRoute =
  | { page: 'overview' }
  | { page: 'paths'; track?: TrackId }
  | { page: 'lesson'; lessonId: string }
  | { page: 'practice'; track?: TrackId }
  | { page: 'projects'; track?: TrackId }
  | { page: 'review' }
  | { page: 'code-lab'; templateId?: string }
  | { page: 'ros2-lab'; tab?: 'graph' | 'services' | 'tf2' }
  | { page: 'reference'; tab?: 'glossary' | 'cheatsheet' | 'slides' | 'syntax' }
  | { page: 'settings' };

export type ReliabilityPolicy = 'reliable' | 'best_effort';
export type DurabilityPolicy = 'volatile' | 'transient_local';
export type LivelinessPolicy = 'automatic' | 'manual_by_topic';

export interface QosProfile {
  reliability: ReliabilityPolicy;
  durability: DurabilityPolicy;
  depth: number;
  liveliness: LivelinessPolicy;
}

export interface SimTopicEndpoint {
  id: string;
  topic: string;
  msgType: string;
  qos: QosProfile;
}

export interface SimNode {
  id: string;
  name: string;
  namespace: string;
  language: 'rust' | 'cpp' | 'python';
  x: number;
  y: number;
  publishers: SimTopicEndpoint[];
  subscribers: SimTopicEndpoint[];
}

export interface SimMessageLog {
  id: string;
  timestamp: string;
  topic: string;
  fromNode: string;
  toNode: string;
  status: 'delivered' | 'dropped_qos';
  reason?: string;
  payload: string;
}

export interface TfFrame {
  id: string;
  name: string;
  parentId: string | null;
  x: number; // meters relative to parent
  y: number; // meters relative to parent
  yawDeg: number; // degrees relative to parent
  description: string;
}

export type ActionState =
  | 'idle'
  | 'accepted'
  | 'executing'
  | 'canceling'
  | 'succeeded'
  | 'canceled'
  | 'aborted';
