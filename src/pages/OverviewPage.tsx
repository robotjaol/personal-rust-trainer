import { ArrowRight, Bookmark, Code2, Cpu, FolderKanban, RotateCcw, Shuffle } from 'lucide-react';
import { ALL_LESSONS, getLessonById, TRACK_META } from '../data/curriculum';
import { EXERCISES_PER_TRACK } from '../data/exerciseBank';
import { MINI_PROJECTS } from '../data/miniProjects';
import {
  computeOverallMastery,
  computeTrackProgress,
  formatDateKey,
  MASTERY_DIMENSIONS,
  MASTERY_LABELS,
} from '../engine/progression';
import { useApp } from '../state/AppContext';
import { Button, PageHeader, ProgressBar } from '../components/ui';
import type { TrackId } from '../types/learning';

export function OverviewPage() {
  const { progress, prefs, navigate, dueReviewCount } = useApp();
  const todayKey = formatDateKey();
  const todayActivity = progress.dailyActivity[todayKey];
  const dailyXp = todayActivity?.xp ?? 0;
  const overallMastery = computeOverallMastery(progress.mastery);

  const nextLesson =
    ALL_LESSONS.find((l) => !progress.completedLessonIds.includes(l.id)) || ALL_LESSONS[0];
  const completedCount = progress.completedLessonIds.length;
  const totalLessons = ALL_LESSONS.length;

  const bookmarkedLessons = progress.bookmarks
    .map((id) => getLessonById(id))
    .filter((l): l is NonNullable<typeof l> => Boolean(l))
    .slice(0, 4);

  const tracks: TrackId[] = ['rust', 'ros2', 'integrated'];

  const last14Days = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - idx));
    const key = formatDateKey(d);
    const label = d.toLocaleDateString(undefined, { weekday: 'narrow' });
    const fullLabel = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const xp = progress.dailyActivity[key]?.xp ?? 0;
    return { key, label, fullLabel, xp, isToday: idx === 13 };
  });
  const last7Days = last14Days.slice(7);
  const weeklyMaxXp = Math.max(prefs.dailyXpGoal, ...last7Days.map((d) => d.xp), 1);
  const weeklyTotalXp = last7Days.reduce((acc, d) => acc + d.xp, 0);

  return (
    <div className="space-y-10">
      <PageHeader
        meta="Browser-local workspace · Rust & ROS 2"
        title="Overview"
        description="Structured systems engineering practice combining spaced repetition, deterministic code checks, and interactive robotics simulations."
        actions={
          <Button
            variant="primary"
            onClick={() => navigate({ page: 'lesson', lessonId: nextLesson.id })}
          >
            <span>{completedCount === 0 ? 'Start first lesson' : 'Continue learning'}</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </Button>
        }
      />

      {/* Quiet typographic KPI strip — single hairline container depth, zero clutter */}
      <section aria-label="Progress metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 sm:p-5 border border-line rounded-[var(--radius-card)] bg-elevated apple-hover-lift liquid-sheen animate-stagger stagger-1">
          <p className="text-[12px] font-medium text-ink-muted">Daily objective</p>
          <p className="mt-2 text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] tabular-nums text-ink">
            {dailyXp} / {prefs.dailyXpGoal}
            <span className="text-[13px] font-normal text-ink-muted ml-1">XP</span>
          </p>
          <div className="mt-3">
            <ProgressBar
              value={dailyXp}
              max={prefs.dailyXpGoal}
              tone={dailyXp >= prefs.dailyXpGoal ? 'success' : 'accent'}
              label="Daily XP goal"
            />
          </div>
        </div>

        <div className="p-4 sm:p-5 border border-line rounded-[var(--radius-card)] bg-elevated apple-hover-lift liquid-sheen animate-stagger stagger-2">
          <p className="text-[12px] font-medium text-ink-muted">Measured mastery</p>
          <p className="mt-2 text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] tabular-nums text-ink">
            {overallMastery}%
          </p>
          <p className="mt-2 text-[12px] text-ink-secondary">
            Weighted across 5 dimensions
          </p>
        </div>

        <div className="p-4 sm:p-5 border border-line rounded-[var(--radius-card)] bg-elevated apple-hover-lift liquid-sheen animate-stagger stagger-3">
          <p className="text-[12px] font-medium text-ink-muted">Active streak</p>
          <p className="mt-2 text-[22px] sm:text-[24px] font-semibold tracking-[-0.02em] tabular-nums text-ink">
            {progress.streakDays}
            <span className="text-[13px] font-normal text-ink-muted ml-1">
              {progress.streakDays === 1 ? 'day' : 'days'}
            </span>
          </p>
          <p className="mt-2 text-[12px] text-ink-secondary tabular-nums">
            {completedCount} of {totalLessons} lessons done
          </p>
        </div>

        <div className="p-4 sm:p-5 border border-line rounded-[var(--radius-card)] bg-elevated apple-hover-lift liquid-sheen animate-stagger stagger-4">
          <p className="text-[12px] font-medium text-ink-muted">Due for review</p>
          <p className="mt-2 text-[24px] font-semibold tracking-[-0.02em] tabular-nums text-ink">
            {dueReviewCount}
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'review' })}
            className="group mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-accent cursor-pointer apple-hover-link"
          >
            <span>Open review queue</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.75} />
          </button>
        </div>
      </section>

      {/* Primary focus split: Recommended Lesson + 5D Competency Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6 items-stretch">
        <div className="lg:col-span-3 p-5 sm:p-6 border border-line rounded-[var(--radius-card)] bg-elevated flex flex-col justify-between apple-hover-lift liquid-sheen animate-stagger stagger-3">
          <div>
            <p className="text-[12px] font-medium text-ink-muted">
              Next up · {TRACK_META[nextLesson.track].title} · {nextLesson.estimatedMinutes} min
            </p>
            <h2 className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-ink">
              {nextLesson.title}
            </h2>
            <p className="mt-2 text-[14px] leading-[1.6] text-ink-secondary max-w-xl">
              {nextLesson.objective}
            </p>
            <p className="mt-3 text-[12.5px] text-ink-muted">
              {nextLesson.unitTitle} · {nextLesson.level} · +{nextLesson.xpReward} XP
            </p>
          </div>
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-2">
            <Button
              variant="primary"
              className="group w-full sm:w-auto min-h-[42px] sm:min-h-0"
              onClick={() => navigate({ page: 'lesson', lessonId: nextLesson.id })}
            >
              <span>Open lesson</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.75} />
            </Button>
            <Button
              variant="secondary"
              className="w-full sm:w-auto min-h-[42px] sm:min-h-0"
              onClick={() => navigate({ page: 'paths', track: nextLesson.track })}
            >
              View curriculum map
            </Button>
          </div>
        </div>

        <div className="lg:col-span-2 p-5 sm:p-6 border border-line rounded-[var(--radius-card)] bg-elevated apple-hover-lift animate-stagger stagger-4">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-[15px] font-semibold text-ink">Competency profile</h2>
            <span className="text-[12px] text-ink-muted">Not lesson count</span>
          </div>
          <div className="space-y-3.5">
            {MASTERY_DIMENSIONS.map((dim) => {
              const score = progress.mastery[dim] ?? 0;
              return (
                <div key={dim} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-ink-secondary">{MASTERY_LABELS[dim]}</span>
                    <span className="font-mono-code text-[12px] tabular-nums text-ink">
                      {score}%
                    </span>
                  </div>
                  <ProgressBar value={score} max={100} tone={score >= 70 ? 'success' : 'accent'} />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Weekly XP Chart & 14-day Streak Activity Strip */}
      <section data-tour="overview-weekly" className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
        <div className="lg:col-span-3 p-5 sm:p-6 border border-line rounded-[var(--radius-card)] bg-elevated space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-ink">Weekly XP</h2>
              <p className="text-[12px] text-ink-muted tabular-nums">
                {weeklyTotalXp} XP across the last 7 days · goal {prefs.dailyXpGoal}/day
              </p>
            </div>
            <span className="text-[12px] text-ink-muted">Local log</span>
          </div>
          <div className="h-32 flex items-end justify-between gap-2.5 pt-2" role="img" aria-label="7-day XP bar chart">
            {last7Days.map((d) => {
              const pct = Math.max(4, Math.round((d.xp / weeklyMaxXp) * 100));
              const metGoal = d.xp >= prefs.dailyXpGoal && d.xp > 0;
              return (
                <div key={d.key} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10.5px] tabular-nums text-ink-muted opacity-0 group-hover:opacity-100 transition-opacity">
                    {d.xp}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 bg-subtle rounded-[6px] flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-[6px] transition-all duration-500 ${
                        d.xp === 0
                          ? 'bg-line-strong/30'
                          : metGoal
                          ? 'bg-success'
                          : 'bg-accent'
                      }`}
                      style={{ height: `${pct}%` }}
                      title={`${d.fullLabel}: ${d.xp} XP`}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      d.isToday ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 p-5 sm:p-6 border border-line rounded-[var(--radius-card)] bg-elevated flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">14-day rhythm</h2>
            <p className="mt-1 text-[12px] text-ink-muted">
              Consistent sessions lock concepts into long-term recall.
            </p>
          </div>
          <div className="grid grid-cols-7 gap-2" aria-label="14-day activity strip">
            {last14Days.map((d) => {
              const level =
                d.xp === 0
                  ? 'bg-subtle border-line'
                  : d.xp >= prefs.dailyXpGoal
                  ? 'bg-success border-success'
                  : 'bg-accent/70 border-accent/70';
              return (
                <div
                  key={d.key}
                  title={`${d.fullLabel}: ${d.xp} XP`}
                  className={`aspect-square rounded-[6px] border transition-transform hover:scale-110 ${level} ${
                    d.isToday ? 'ring-2 ring-accent/35 ring-offset-2 ring-offset-elevated' : ''
                  }`}
                />
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[11.5px] text-ink-muted tabular-nums">
            <span>2 weeks ago</span>
            <span>Today</span>
          </div>
        </div>
      </section>

      {/* Independent Learning Paths */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-ink">
            Learning paths
          </h2>
          <button
            type="button"
            onClick={() => navigate({ page: 'paths' })}
            className="text-[13px] font-medium text-accent cursor-pointer apple-hover-link"
          >
            Browse all paths
          </button>
        </div>
        <div className="border border-line rounded-[var(--radius-card)] bg-elevated divide-y divide-line">
          {tracks.map((trackId) => {
            const meta = TRACK_META[trackId];
            const stats = computeTrackProgress(ALL_LESSONS, progress.completedLessonIds, trackId);
            return (
                <button
                  key={trackId}
                  type="button"
                  onClick={() => navigate({ page: 'paths', track: trackId })}
                  className="group w-full p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left hover:bg-hover/65 transition-all duration-200 active:scale-[0.996] cursor-pointer"
                >
                  <div className="min-w-0 max-w-xl">
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <span className="text-[15px] font-semibold text-ink">{meta.title}</span>
                      <span className="text-[12px] text-ink-muted">{meta.subtitle}</span>
                    </div>
                    <p className="mt-1 text-[13.5px] leading-[1.55] text-ink-secondary">
                      {meta.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 sm:w-52">
                    <div className="flex-1 space-y-1">
                      <div className="flex justify-between text-[12px] text-ink-muted tabular-nums">
                        <span>
                          {stats.completed} / {stats.total} lessons
                        </span>
                        <span>{stats.percent}%</span>
                      </div>
                      <ProgressBar value={stats.percent} tone={stats.percent === 100 ? 'success' : 'accent'} />
                    </div>
                    <ArrowRight className="w-4 h-4 text-ink-muted shrink-0 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={1.75} />
                  </div>
                </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Laboratories & Bookmarks */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-ink">
            Interactive laboratories
          </h2>
          <div className="border border-line rounded-[var(--radius-card)] bg-elevated divide-y divide-line">
            <button
              type="button"
              onClick={() => navigate({ page: 'code-lab' })}
              className="group w-full p-4 flex items-center gap-3.5 text-left hover:bg-hover/65 transition-all duration-200 active:scale-[0.994] cursor-pointer"
            >
              <Code2 className="w-5 h-5 text-ink-secondary shrink-0 transition-transform duration-200 group-hover:scale-110" strokeWidth={1.75} />
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-medium text-ink">Code Laboratory</p>
                <p className="text-[12.5px] text-ink-muted truncate">
                  Deterministic static analysis for Rust and ROS 2 YAML
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-ink-muted shrink-0 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'ros2-lab', tab: 'graph' })}
              className="group w-full p-4 flex items-center gap-3.5 text-left hover:bg-hover/65 transition-all duration-200 active:scale-[0.994] cursor-pointer"
            >
              <Cpu className="w-5 h-5 text-ink-secondary shrink-0 transition-transform duration-200 group-hover:scale-110" strokeWidth={1.75} />
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-medium text-ink">ROS 2 Laboratory</p>
                <p className="text-[12.5px] text-ink-muted truncate">
                  Simulate DDS QoS matching, actions, and TF2 transforms
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-ink-muted shrink-0 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'practice' })}
              className="group w-full p-4 flex items-center gap-3.5 text-left hover:bg-hover/65 transition-all duration-200 active:scale-[0.994] cursor-pointer"
            >
              <Shuffle className="w-5 h-5 text-ink-secondary shrink-0 transition-transform duration-200 group-hover:scale-110" strokeWidth={1.75} />
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-medium text-ink">Practice Drills</p>
                <p className="text-[12.5px] text-ink-muted truncate">
                  {(EXERCISES_PER_TRACK * 3).toLocaleString()}+ unlimited exercises across 5 formats
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-ink-muted shrink-0 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'projects' })}
              className="group w-full p-4 flex items-center gap-3.5 text-left hover:bg-hover/65 transition-all duration-200 active:scale-[0.994] cursor-pointer"
            >
              <FolderKanban className="w-5 h-5 text-ink-secondary shrink-0 transition-transform duration-200 group-hover:scale-110" strokeWidth={1.75} />
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-medium text-ink">Mini Projects</p>
                <p className="text-[12.5px] text-ink-muted truncate">
                  {MINI_PROJECTS.length} guided Rust, ROS 2, and robotics builds
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-ink-muted shrink-0 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'review' })}
              className="group w-full p-4 flex items-center gap-3.5 text-left hover:bg-hover/65 transition-all duration-200 active:scale-[0.994] cursor-pointer"
            >
              <RotateCcw className="w-5 h-5 text-ink-secondary shrink-0 transition-transform duration-200 group-hover:-rotate-12" strokeWidth={1.75} />
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-medium text-ink">Spaced Repetition</p>
                <p className="text-[12.5px] text-ink-muted truncate">
                  {dueReviewCount > 0
                    ? `${dueReviewCount} item${dueReviewCount === 1 ? '' : 's'} ready for active recall`
                    : 'All scheduled intervals are up to date'}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-ink-muted shrink-0 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-ink">
            Saved bookmarks
          </h2>
          {bookmarkedLessons.length === 0 ? (
            <div className="p-6 border border-dashed border-line rounded-[var(--radius-card)] bg-subtle/40 flex items-center gap-3.5">
              <Bookmark className="w-5 h-5 text-ink-muted shrink-0" strokeWidth={1.75} />
              <div>
                <p className="text-[13.5px] font-medium text-ink">No bookmarks yet</p>
                <p className="text-[12.5px] text-ink-muted mt-0.5">
                  Save any lesson while reading to revisit its examples quickly.
                </p>
              </div>
            </div>
          ) : (
            <div className="border border-line rounded-[var(--radius-card)] bg-elevated divide-y divide-line">
              {bookmarkedLessons.map((lesson) => (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => navigate({ page: 'lesson', lessonId: lesson.id })}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-hover/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-ink truncate">{lesson.title}</p>
                    <p className="text-[12px] text-ink-muted">
                      {TRACK_META[lesson.track].title} · {lesson.estimatedMinutes} min
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-ink-muted shrink-0" strokeWidth={1.75} />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
