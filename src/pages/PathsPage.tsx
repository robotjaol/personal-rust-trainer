import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Cpu,
  Flag,
  Layers,
  List,
  Lock,
  Play,
  Route,
  Shuffle,
  Terminal,
} from 'lucide-react';
import { getTrackExerciseCount } from '../data/exerciseBank';
import { ALL_LESSONS, getLessonsByTrack, TRACK_META } from '../data/curriculum';
import { computeTrackProgress, isLessonUnlocked } from '../engine/progression';
import { useApp } from '../state/AppContext';
import type { Lesson, TrackId } from '../types/learning';
import { Button, PageHeader, ProgressBar, SegmentedTabs } from '../components/ui';
import { InlineText } from '../components/InlineText';

/**
 * Gentle horizontal wave pattern (px) for the winding progression map.
 * Scaled smoothly on mobile via CSS clamp so nodes never clip horizontally.
 */
const WINDING_OFFSETS = [0, 54, 72, 30, -34, -68, -42, 0];

export function PathsPage({ initialTrack }: { initialTrack?: TrackId }) {
  const { progress, prefs, navigate, toggleBookmark } = useApp();
  const [activeTrack, setActiveTrack] = useState<TrackId>(initialTrack || 'rust');
  const [viewMode, setViewMode] = useState<'path' | 'list'>('path');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);

  const trackLessons = useMemo(() => getLessonsByTrack(activeTrack), [activeTrack]);
  const trackStats = useMemo(
    () => computeTrackProgress(ALL_LESSONS, progress.completedLessonIds, activeTrack),
    [progress.completedLessonIds, activeTrack]
  );

  // First unlocked, incomplete lesson is the highlighted active node
  const nextRecommendedId = useMemo(() => {
    const found = trackLessons.find(
      (l) =>
        !progress.completedLessonIds.includes(l.id) &&
        isLessonUnlocked(l, progress.completedLessonIds, ALL_LESSONS)
    );
    return found?.id ?? trackLessons[0]?.id ?? null;
  }, [trackLessons, progress.completedLessonIds]);

  const units = useMemo(() => {
    const map = new Map<string, { unitId: string; title: string; order: number; lessons: Lesson[] }>();
    for (const lesson of trackLessons) {
      const done = progress.completedLessonIds.includes(lesson.id);
      if (statusFilter === 'pending' && done) continue;
      if (statusFilter === 'completed' && !done) continue;
      const existing = map.get(lesson.unitId);
      if (existing) {
        existing.lessons.push(lesson);
      } else {
        map.set(lesson.unitId, {
          unitId: lesson.unitId,
          title: lesson.unitTitle,
          order: lesson.unitOrder,
          lessons: [lesson],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [trackLessons, statusFilter, progress.completedLessonIds]);

  const meta = TRACK_META[activeTrack];

  return (
    <div className="space-y-7">
      <PageHeader
        meta="Gamified progression map"
        title="Learning Paths"
        description="Progress through winding units, earn XP, and unlock checkpoints."
      />

      {/* Track selector + view switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedTabs<TrackId>
          ariaLabel="Select learning track"
          activeId={activeTrack}
          onChange={(t) => {
            setActiveTrack(t);
            setActiveNodeId(null);
            navigate({ page: 'paths', track: t }, { replace: true });
          }}
          items={[
            {
              id: 'rust',
              label: 'Rust Systems',
              shortLabel: 'Rust',
              icon: <Terminal className="w-4 h-4" strokeWidth={1.75} />,
              count: getLessonsByTrack('rust').length,
            },
            {
              id: 'ros2',
              label: 'ROS 2 Robotics',
              shortLabel: 'ROS 2',
              icon: <Cpu className="w-4 h-4" strokeWidth={1.75} />,
              count: getLessonsByTrack('ros2').length,
            },
            {
              id: 'integrated',
              label: 'Integrated',
              shortLabel: 'Capstone',
              icon: <Layers className="w-4 h-4" strokeWidth={1.75} />,
              count: getLessonsByTrack('integrated').length,
            },
          ]}
        />

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <SegmentedTabs<'path' | 'list'>
            ariaLabel="Choose layout view"
            activeId={viewMode}
            onChange={setViewMode}
            items={[
              { id: 'path', label: 'Path', icon: <Route className="w-3.5 h-3.5" strokeWidth={1.75} /> },
              { id: 'list', label: 'List', icon: <List className="w-3.5 h-3.5" strokeWidth={1.75} /> },
            ]}
          />

          <div className="relative">
            <select
              aria-label="Filter lessons"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'pending' | 'completed')}
              className="appearance-none h-10 pl-3 pr-8 rounded-[var(--radius-control)] bg-elevated border border-line hover:border-line-strong text-[13px] font-medium text-ink outline-none focus:border-accent transition-colors cursor-pointer"
            >
              <option value="all">All</option>
              <option value="pending">Remaining</option>
              <option value="completed">Done</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-ink-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" strokeWidth={2} />
          </div>
        </div>
      </div>

      {/* Track progress banner (restrained Apple monochrome/cobalt style) */}
      <section
        key={`${activeTrack}-summary`}
        data-tour="paths-summary"
        className="p-4 sm:p-5 border border-line rounded-[var(--radius-card)] bg-subtle/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-enter"
      >
        <div className="max-w-xl">
          <h2 className="text-[16px] font-semibold text-ink">{meta.title}</h2>
          <p className="mt-1 text-[13.5px] leading-[1.55] text-ink-secondary">
            {meta.description}
          </p>
        </div>
        <div className="flex flex-col sm:items-end gap-3 shrink-0 sm:w-64">
          <div className="w-full space-y-1.5">
            <div className="flex justify-between text-[12px] text-ink-muted tabular-nums">
              <span>
                {trackStats.completed} / {trackStats.total} nodes cleared
              </span>
              <span>{trackStats.percent}%</span>
            </div>
            <ProgressBar
              value={trackStats.percent}
              tone={trackStats.percent === 100 ? 'success' : 'accent'}
            />
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate({ page: 'practice', track: activeTrack })}
          >
            <Shuffle className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Practice Drill ({getTrackExerciseCount(activeTrack).toLocaleString()}+)</span>
          </Button>
        </div>
      </section>

      {units.length === 0 ? (
        <div className="py-12 px-6 text-center border border-dashed border-line rounded-[var(--radius-card)] text-[14px] text-ink-secondary animate-enter">
          No lessons match this filter. Switch back to "All" to see the full path.
        </div>
      ) : viewMode === 'path' ? (
        /* DUOLINGO-STYLE WINDING GAMIFIED PATH (in restrained Apple cobalt/neutral palette) */
        <div key={`path-${activeTrack}-${statusFilter}`} className="space-y-10 animate-enter">
          {units.map((unit, uIdx) => {
            const unitDoneCount = unit.lessons.filter((l) =>
              progress.completedLessonIds.includes(l.id)
            ).length;
            const unitPct = Math.round((unitDoneCount / Math.max(1, unit.lessons.length)) * 100);
            return (
              <section
                key={unit.unitId}
                className={`max-w-xl mx-auto animate-stagger ${uIdx < 4 ? `stagger-${uIdx + 1}` : ''}`}
              >
                {/* Clean Unit Banner */}
                <div className="px-5 py-4 rounded-[var(--radius-panel)] border border-line bg-elevated flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                      Unit {unit.order}
                    </p>
                    <h3 className="mt-0.5 text-[16px] font-semibold tracking-[-0.015em] text-ink truncate">
                      {unit.title}
                    </h3>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <span className="text-[13px] font-semibold text-ink">
                      {unitDoneCount}/{unit.lessons.length}
                    </span>
                    <div className="w-16 mt-1">
                      <ProgressBar
                        value={unitPct}
                        tone={unitPct === 100 ? 'success' : 'accent'}
                      />
                    </div>
                  </div>
                </div>

                {/* Winding tactile stepping nodes */}
                <div className="relative py-8 flex flex-col items-center gap-7">
                  {unit.lessons.length > 1 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-14 bottom-16 left-1/2 -translate-x-1/2 w-px border-l-2 border-dashed border-line"
                    />
                  )}
                  {unit.lessons.map((lesson, idx) => {
                    const completed = progress.completedLessonIds.includes(lesson.id);
                    const unlocked = isLessonUnlocked(
                      lesson,
                      progress.completedLessonIds,
                      ALL_LESSONS
                    );
                    const isNext = lesson.id === nextRecommendedId && !completed;
                    const isSelected =
                      activeNodeId === lesson.id ||
                      (activeNodeId === null && isNext);
                    const bookmarked = progress.bookmarks.includes(lesson.id);
                    const offsetPx = WINDING_OFFSETS[(uIdx * 3 + idx) % WINDING_OFFSETS.length];
                    const compat = lesson.ros2Compatibility?.[prefs.preferredDistro];

                    return (
                      <div
                        key={lesson.id}
                        className="relative flex flex-col items-center w-full"
                      >
                        <div
                          className="flex flex-col items-center transition-transform duration-300"
                          style={{
                            transform: `translateX(clamp(-52px, ${offsetPx}px, 52px))`,
                          }}
                        >
                          {/* Subtle active Start indicator above current node */}
                          {isNext && !isSelected && (
                            <span className="mb-2 px-2.5 py-0.5 rounded-[6px] border border-accent/30 bg-accent-soft text-[11px] font-semibold uppercase tracking-[0.04em] text-accent">
                              Start
                            </span>
                          )}

                          <div className="relative">
                            {isNext && (
                              <span
                                aria-hidden="true"
                                className="absolute -inset-2 rounded-full border-2 border-accent/50 animate-node-halo pointer-events-none"
                              />
                            )}
                            <button
                              type="button"
                              aria-label={`${lesson.title} (${completed ? 'Completed' : unlocked ? 'Available' : 'Locked'})`}
                              aria-expanded={isSelected}
                              onClick={() =>
                                setActiveNodeId((prev) =>
                                  prev === lesson.id ? '' : lesson.id
                                )
                              }
                              className={`relative z-10 w-[68px] h-[68px] rounded-full flex items-center justify-center border cursor-pointer ${
                                completed
                                  ? 'bg-success text-white border-success duo-path-node duo-path-node-done'
                                  : isNext
                                  ? 'bg-accent text-accent-ink border-accent duo-path-node duo-path-node-active'
                                  : unlocked
                                  ? 'bg-elevated text-ink border-line-strong duo-path-node'
                                  : 'bg-subtle text-ink-muted border-line duo-path-node opacity-80'
                              }`}
                            >
                              {completed ? (
                                <Check className="w-7 h-7 animate-icon-pop" strokeWidth={2.5} />
                              ) : !unlocked ? (
                                <Lock className="w-5 h-5" strokeWidth={2} />
                              ) : lesson.isCheckpoint ? (
                                <Flag className="w-6 h-6" strokeWidth={2} />
                              ) : (
                                <Play className="w-6 h-6 ml-0.5" strokeWidth={2} />
                              )}
                            </button>
                          </div>

                          {!isSelected && (
                            <span className="relative z-10 mt-2.5 px-2 py-0.5 rounded-[6px] bg-canvas text-[12.5px] font-medium text-ink text-center max-w-[176px] leading-[1.3]">
                              {lesson.title}
                            </span>
                          )}
                        </div>

                        {/* Anchored liquid popover card for selected node */}
                        {isSelected && (
                          <div className="relative z-10 mt-4 w-full max-w-sm p-5 rounded-[var(--radius-panel)] border border-line bg-elevated popover-shadow animate-reveal space-y-3.5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-[11.5px] font-medium text-ink-muted tabular-nums">
                                  {lesson.level} · {lesson.estimatedMinutes} min · +{lesson.xpReward} XP
                                  {compat && compat !== 'n/a' ? ` · ${prefs.preferredDistro}` : ''}
                                </p>
                                <h4 className="mt-1 text-[15.5px] font-semibold text-ink leading-[1.3]">
                                  <InlineText text={lesson.title} />
                                </h4>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleBookmark(lesson.id)}
                                aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark lesson'}
                                className={`w-9 h-9 inline-flex items-center justify-center rounded-[var(--radius-control)] shrink-0 cursor-pointer apple-press ${
                                  bookmarked
                                    ? 'text-accent bg-accent-soft'
                                    : 'text-ink-muted hover:text-ink hover:bg-hover'
                                }`}
                              >
                                <Bookmark
                                  key={bookmarked ? 'on' : 'off'}
                                  className={`w-4 h-4 ${bookmarked ? 'animate-bookmark-pop' : ''}`}
                                  strokeWidth={1.75}
                                  fill={bookmarked ? 'currentColor' : 'none'}
                                />
                              </button>
                            </div>

                            <p className="text-[13px] leading-[1.55] text-ink-secondary">
                              <InlineText text={lesson.summary} />
                            </p>

                            <Button
                              variant="primary"
                              className="w-full h-11 duo-btn-primary text-[13.5px] tracking-[0.02em]"
                              onClick={() => navigate({ page: 'lesson', lessonId: lesson.id })}
                            >
                              <span>
                                {completed
                                  ? 'Practice again (+XP)'
                                  : unlocked
                                  ? `Start lesson · +${lesson.xpReward} XP`
                                  : 'Preview lesson'}
                              </span>
                              <ArrowRight className="w-4 h-4" strokeWidth={2} />
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* Compact Curriculum List View */
        <div key={`list-${activeTrack}-${statusFilter}`} className="space-y-9 animate-enter">
          {units.map((unit, uIdx) => (
            <section
              key={unit.unitId}
              className={`space-y-3 animate-stagger ${uIdx < 4 ? `stagger-${uIdx + 1}` : ''}`}
            >
              <div className="flex items-baseline justify-between gap-4 border-b border-line pb-2">
                <h3 className="text-[15px] font-semibold text-ink">
                  {unit.order}. {unit.title}
                </h3>
                <span className="text-[12px] text-ink-muted tabular-nums">
                  {unit.lessons.length} {unit.lessons.length === 1 ? 'lesson' : 'lessons'}
                </span>
              </div>

              <div className="border border-line rounded-[var(--radius-card)] bg-elevated divide-y divide-line">
                {unit.lessons.map((lesson) => {
                  const completed = progress.completedLessonIds.includes(lesson.id);
                  const unlocked = isLessonUnlocked(
                    lesson,
                    progress.completedLessonIds,
                    ALL_LESSONS
                  );
                  const bookmarked = progress.bookmarks.includes(lesson.id);
                  const attempt = progress.attempts[lesson.id];
                  const compat = lesson.ros2Compatibility?.[prefs.preferredDistro];

                  return (
                    <div
                      key={lesson.id}
                      className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 transition-colors ${
                        unlocked ? 'hover:bg-hover/40' : 'opacity-70'
                      }`}
                    >
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <div className="mt-0.5 shrink-0">
                          {completed ? (
                            <CheckCircle2 className="w-[18px] h-[18px] text-success" strokeWidth={1.75} />
                          ) : !unlocked ? (
                            <Lock className="w-[18px] h-[18px] text-ink-muted" strokeWidth={1.75} />
                          ) : lesson.isCheckpoint ? (
                            <Flag className="w-[18px] h-[18px] text-accent" strokeWidth={1.75} />
                          ) : (
                            <Circle className="w-[18px] h-[18px] text-ink-muted" strokeWidth={1.75} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="text-[14.5px] font-semibold text-ink">
                              <InlineText text={lesson.title} />
                            </span>
                            {lesson.isCheckpoint && (
                              <span className="text-[11.5px] font-medium text-accent">
                                Checkpoint
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[13px] leading-[1.55] text-ink-secondary">
                            <InlineText text={lesson.summary} />
                          </p>
                          <p className="mt-1.5 text-[12px] text-ink-muted tabular-nums">
                            {lesson.level} · {lesson.estimatedMinutes} min · {lesson.xpReward} XP
                            {attempt ? ` · Last score ${attempt.score}%` : ''}
                            {compat && compat !== 'n/a'
                              ? ` · ${prefs.preferredDistro} (${compat})`
                              : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 sm:pl-2">
                        <button
                          type="button"
                          onClick={() => toggleBookmark(lesson.id)}
                          aria-label={bookmarked ? `Remove bookmark for ${lesson.title}` : `Bookmark ${lesson.title}`}
                          className={`w-10 h-10 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-[var(--radius-control)] cursor-pointer apple-press ${
                            bookmarked
                              ? 'text-accent bg-accent-soft'
                              : 'text-ink-muted hover:text-ink hover:bg-hover'
                          }`}
                        >
                          <Bookmark
                            key={bookmarked ? 'saved' : 'unsaved'}
                            className={`w-4 h-4 ${bookmarked ? 'animate-bookmark-pop' : ''}`}
                            strokeWidth={1.75}
                            fill={bookmarked ? 'currentColor' : 'none'}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate({ page: 'lesson', lessonId: lesson.id })}
                          className="group flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 h-10 sm:h-8 px-4 sm:px-3 rounded-[var(--radius-control)] border border-line bg-elevated text-[13px] font-medium text-ink hover:bg-hover hover:border-line-strong cursor-pointer whitespace-nowrap apple-press"
                        >
                          <span>
                            {completed ? 'Review' : unlocked ? 'Open' : 'Preview'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-ink-muted transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
