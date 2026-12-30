import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { getLessonById, TRACK_META } from '../data/curriculum';
import { getDueReviews } from '../engine/progression';
import { useApp } from '../state/AppContext';
import { Button, EmptyState, PageHeader } from '../components/ui';

export function ReviewPage() {
  const { progress, submitReview, navigate } = useApp();
  const [revealed, setRevealed] = useState(false);

  const dueItems = useMemo(() => getDueReviews(progress.reviewQueue), [progress.reviewQueue]);
  const current = dueItems[0];
  const currentLesson = current ? getLessonById(current.lessonId) : undefined;

  const scheduledItems = useMemo(
    () =>
      Object.values(progress.reviewQueue)
        .sort((a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime()),
    [progress.reviewQueue]
  );

  const rate = (quality: number) => {
    if (!current) return;
    submitReview(current.lessonId, quality);
    setRevealed(false);
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <PageHeader
        meta="Spaced repetition · SM-2 schedule"
        title="Adaptive Review"
        description="Strengthen retention by recalling core Rust invariants and ROS 2 architecture rules right before forgetting."
      />

      {!current || !currentLesson ? (
        <EmptyState
          icon={<CheckCircle2 className="w-5 h-5 text-success" strokeWidth={1.75} />}
          title="All scheduled reviews are complete"
          description={
            scheduledItems.length === 0
              ? 'Complete a lesson to automatically add its concepts to your spaced repetition queue.'
              : 'No items are due right now. Upcoming review intervals are listed below.'
          }
          action={
            <Button variant="primary" onClick={() => navigate({ page: 'paths' })}>
              <span>Browse lessons</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Button>
          }
        />
      ) : (
        <section className="p-6 sm:p-8 border border-line rounded-[var(--radius-card)] bg-elevated space-y-6">
          <div className="flex items-center justify-between text-[12.5px] text-ink-muted tabular-nums">
            <span>
              {TRACK_META[currentLesson.track].title} · {currentLesson.unitTitle}
            </span>
            <span>{dueItems.length} due</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">
              {currentLesson.title}
            </h2>
            <p className="text-[15px] leading-[1.6] text-ink-secondary">
              {currentLesson.exercises[0]?.prompt || currentLesson.objective}
            </p>
          </div>

          {!revealed ? (
            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <Button variant="primary" className="w-full sm:w-auto min-h-[44px] sm:min-h-0" onClick={() => setRevealed(true)}>
                Reveal explanation
              </Button>
              <Button
                variant="secondary"
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0"
                onClick={() => navigate({ page: 'lesson', lessonId: currentLesson.id })}
              >
                Open full lesson
              </Button>
            </div>
          ) : (
            <div className="space-y-5 pt-4 border-t border-line animate-reveal">
              <div className="space-y-1.5">
                <p className="text-[12px] font-medium text-ink-muted">Key takeaway</p>
                <p className="text-[14.5px] leading-[1.65] text-ink">
                  {currentLesson.exercises[0]?.explanation || currentLesson.summary}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-[12px] text-ink-muted">How accurately did you recall this?</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <Button variant="secondary" className="min-h-[42px] sm:min-h-0" onClick={() => rate(1)}>
                    Again (1d)
                  </Button>
                  <Button variant="secondary" className="min-h-[42px] sm:min-h-0" onClick={() => rate(3)}>
                    Hard
                  </Button>
                  <Button variant="primary" className="min-h-[42px] sm:min-h-0" onClick={() => rate(4)}>
                    Good
                  </Button>
                  <Button variant="secondary" className="min-h-[42px] sm:min-h-0" onClick={() => rate(5)}>
                    Easy
                  </Button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {scheduledItems.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-ink-muted" strokeWidth={1.75} />
            <h2 className="text-[15px] font-semibold text-ink">Upcoming review schedule</h2>
          </div>
          <div className="border border-line rounded-[var(--radius-card)] bg-elevated overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[480px]">
              <thead>
                <tr className="border-b border-line bg-subtle/60 text-[12px] font-medium text-ink-muted">
                  <th className="py-2.5 px-4">Lesson</th>
                  <th className="py-2.5 px-4 text-right">Interval</th>
                  <th className="py-2.5 px-4 text-right">Ease</th>
                  <th className="py-2.5 px-4 text-right">Next due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-[13px]">
                {scheduledItems.map((item) => {
                  const l = getLessonById(item.lessonId);
                  return (
                    <tr key={item.lessonId} className="hover:bg-hover/40">
                      <td className="py-3 px-4 font-medium text-ink">
                        {l ? l.title : item.lessonId}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-ink-secondary">
                        {item.intervalDays}d
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-ink-secondary">
                        {item.easeFactor.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-ink-muted">
                        {new Date(item.nextReviewAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
