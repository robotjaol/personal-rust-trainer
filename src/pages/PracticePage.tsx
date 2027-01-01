import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  HelpCircle,
  Infinity as InfinityIcon,
  Layers,
  Shuffle,
  Terminal,
} from 'lucide-react';
import {
  EXERCISES_BY_TRACK,
  TOTAL_EXERCISES,
  countExercisesInBank,
  sampleDrillSession,
} from '../data/exerciseBank';
import { MASTERY_LABELS } from '../engine/progression';
import { useApp } from '../state/AppContext';
import type { ExerciseKind, TrackId } from '../types/learning';
import { Button, PageHeader, SegmentedTabs } from '../components/ui';
import { CodeBlock } from '../components/CodeBlock';
import { InlineText } from '../components/InlineText';
import { FillBlankWidget, OrderLinesWidget } from '../components/ExerciseWidgets';
import { AnswerOverlay } from '../components/AnswerOverlay';

const MODE_OPTIONS: { id: ExerciseKind | 'all'; label: string }[] = [
  { id: 'all', label: 'Mixed modes' },
  { id: 'multiple_choice', label: 'Concept quiz' },
  { id: 'output_prediction', label: 'Output trace' },
  { id: 'fill_blank', label: 'Fill blank' },
  { id: 'debugging', label: 'Debugging' },
  { id: 'order_lines', label: 'Order lines' },
];

export function PracticePage({ initialTrack }: { initialTrack?: TrackId }) {
  const { prefs, navigate, addPracticeXp } = useApp();
  const [track, setTrack] = useState<TrackId>(initialTrack || 'rust');
  const [modeFilter, setModeFilter] = useState<ExerciseKind | 'all'>('all');
  const [seed, setSeed] = useState<number>(() => Date.now());
  const [batchIdx, setBatchIdx] = useState(0);

  const [selectedOption, setSelectedOption] = useState('');
  const [blankToken, setBlankToken] = useState('');
  const [orderedLines, setOrderedLines] = useState<string[]>([]);
  const [hintVisible, setHintVisible] = useState(false);

  const [combo, setCombo] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [checkedState, setCheckedState] = useState<{
    correct: boolean;
    feedback: string;
    attemptKey: number;
    xpEarned: number;
  } | null>(null);

  const matchingCount = useMemo(
    () => countExercisesInBank(track, modeFilter),
    [track, modeFilter]
  );

  const session = useMemo(
    () => sampleDrillSession(track, 15, seed, modeFilter),
    [track, seed, modeFilter]
  );

  const exercise = session[batchIdx % Math.max(1, session.length)];

  useEffect(() => {
    setSelectedOption('');
    setBlankToken('');
    setOrderedLines([]);
    setHintVisible(false);
    setCheckedState(null);
  }, [exercise?.id, track, modeFilter, seed]);

  const canCheck = useMemo(() => {
    if (!exercise) return false;
    if (exercise.kind === 'fill_blank') return Boolean(blankToken);
    if (exercise.kind === 'order_lines') {
      return orderedLines.length === (exercise.correctLines?.length ?? 0);
    }
    return Boolean(selectedOption);
  }, [blankToken, exercise, orderedLines.length, selectedOption]);

  const handleCheck = useCallback(() => {
    if (!exercise || checkedState) return;

    let correct = false;
    if (exercise.kind === 'fill_blank') {
      correct = blankToken === exercise.blankAnswer;
    } else if (exercise.kind === 'order_lines') {
      const target = exercise.correctLines ?? [];
      correct =
        orderedLines.length === target.length &&
        orderedLines.every((l, i) => l === target[i]);
    } else {
      correct = selectedOption === exercise.correctOptionId;
    }

    let gained = 0;
    if (correct) {
      const nextCombo = combo + 1;
      gained = 10 + Math.min(10, Math.floor(nextCombo / 3) * 2);
      setCombo(nextCombo);
      setSessionXp((x) => x + gained);
      addPracticeXp(gained, exercise.dimension, true);
    } else {
      setCombo(0);
      addPracticeXp(0, exercise.dimension, false);
    }

    setCheckedState((prev) => ({
      correct,
      feedback: exercise.explanation,
      attemptKey: (prev?.attemptKey ?? 0) + 1,
      xpEarned: gained,
    }));
    setAnsweredCount((c) => c + 1);
  }, [addPracticeXp, blankToken, checkedState, combo, exercise, orderedLines, selectedOption]);

  const handleNext = useCallback(() => {
    if (batchIdx + 1 >= session.length) {
      setSeed((s) => s + 997);
      setBatchIdx(0);
    } else {
      setBatchIdx((i) => i + 1);
    }
  }, [batchIdx, session.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (exercise?.options && !checkedState) {
        const num = Number(e.key);
        if (num >= 1 && num <= exercise.options.length) {
          setSelectedOption(exercise.options[num - 1].id);
        }
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (checkedState) handleNext();
        else if (canCheck) handleCheck();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canCheck, checkedState, exercise, handleCheck, handleNext]);

  const totalAllTracks = TOTAL_EXERCISES;

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`${totalAllTracks.toLocaleString()}+ parametric exercises · Unlimited practice`}
        title="Practice Drills"
        description="Endless bite-sized drills across concept checks, output tracing, fill-in-the-blank syntax, debugging, and line assembly. Combo and XP only — zero heart limits."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSeed(Date.now());
              setBatchIdx(0);
            }}
          >
            <Shuffle className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Shuffle batch</span>
          </Button>
        }
      />

      {/* Track selector + Mode filter + live Combo/XP strip */}
      <div
        data-tour="practice-controls"
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-3"
      >
        <SegmentedTabs<TrackId>
          ariaLabel="Select drill track"
          activeId={track}
          onChange={(t) => {
            setTrack(t);
            setBatchIdx(0);
            navigate({ page: 'practice', track: t }, { replace: true });
          }}
          items={[
            {
              id: 'rust',
              label: 'Rust Systems',
              shortLabel: 'Rust',
              icon: <Terminal className="w-4 h-4" strokeWidth={1.75} />,
              count: EXERCISES_BY_TRACK.rust,
            },
            {
              id: 'ros2',
              label: 'ROS 2 Robotics',
              shortLabel: 'ROS 2',
              icon: <Cpu className="w-4 h-4" strokeWidth={1.75} />,
              count: EXERCISES_BY_TRACK.ros2,
            },
            {
              id: 'integrated',
              label: 'Integrated',
              shortLabel: 'Capstone',
              icon: <Layers className="w-4 h-4" strokeWidth={1.75} />,
              count: EXERCISES_BY_TRACK.integrated,
            },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
          <select
            aria-label="Filter exercise format"
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value as ExerciseKind | 'all');
              setBatchIdx(0);
            }}
            className="h-9 pl-3 pr-7 rounded-[var(--radius-control)] border border-line bg-elevated text-[13px] font-medium text-ink outline-none focus:border-accent cursor-pointer"
          >
            {MODE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-3 text-[13px] tabular-nums text-ink-secondary">
            <span className="inline-flex items-center gap-1 text-ink font-medium" title="Unlimited practice">
              <InfinityIcon className="w-4 h-4 text-accent" strokeWidth={2} />
            </span>
            {combo >= 2 && (
              <>
                <span className="text-ink-muted">·</span>
                <span key={`pcombo-${combo}`} className="font-semibold text-accent animate-icon-pop">
                  {combo}x combo
                </span>
              </>
            )}
            <span className="text-ink-muted">·</span>
            <span className="font-semibold text-ink">+{sessionXp} XP</span>
          </div>
        </div>
      </div>

      {/* Main single-stage drill canvas */}
      {exercise ? (
        <section
          key={`${exercise.id}-${batchIdx}`}
          className="max-w-2xl mx-auto pt-4 pb-8 space-y-6 animate-step-in"
        >
          <div className="flex items-center justify-between gap-3 text-[12px] text-ink-muted">
            <span className="font-semibold uppercase tracking-[0.06em] text-accent truncate">
              {MASTERY_LABELS[exercise.dimension]} · {exercise.kind.replace('_', ' ')}
            </span>
            <span className="tabular-nums whitespace-nowrap shrink-0">
              {matchingCount.toLocaleString()} pool · #{answeredCount + 1}
            </span>
          </div>

          <h2 className="text-[20px] sm:text-[23px] font-semibold tracking-[-0.015em] leading-[1.35] text-ink">
            <InlineText text={exercise.prompt} />
          </h2>

          {exercise.codeContext && (
            <CodeBlock
              code={exercise.codeContext}
              language={exercise.language || 'rust'}
              title="Inspect snippet"
              fontSize={prefs.editorFontSize}
            />
          )}

          {exercise.kind === 'fill_blank' && exercise.blankTemplate && exercise.blankTokens && (
            <FillBlankWidget
              template={exercise.blankTemplate}
              tokens={exercise.blankTokens}
              selectedToken={blankToken}
              correctToken={exercise.blankAnswer}
              checkedState={checkedState}
              onSelect={setBlankToken}
            />
          )}

          {exercise.kind === 'order_lines' && exercise.correctLines && (
            <OrderLinesWidget
              exerciseId={exercise.id}
              correctLines={exercise.correctLines}
              assembledLines={orderedLines}
              checkedState={checkedState}
              onChange={setOrderedLines}
            />
          )}

          {exercise.options && (
            <div className="space-y-2.5" role="radiogroup" aria-label="Answer choices">
              {exercise.options.map((opt, idx) => {
                const chosen = selectedOption === opt.id;
                const isCorrectOpt = checkedState && opt.id === exercise.correctOptionId;
                const isWrongChosen = checkedState && chosen && !checkedState.correct;
                const isCorrectChosen = checkedState && chosen && checkedState.correct;

                return (
                  <button
                    key={`${opt.id}-${isWrongChosen || isCorrectChosen ? checkedState?.attemptKey : 0}`}
                    type="button"
                    role="radio"
                    disabled={Boolean(checkedState)}
                    aria-checked={chosen}
                    onClick={() => setSelectedOption(opt.id)}
                    className={`w-full min-h-[54px] p-4 rounded-[var(--radius-card)] border text-left flex items-center gap-3.5 cursor-pointer disabled:cursor-default transition-all duration-200 ${
                      isCorrectOpt
                        ? `border-success bg-success-soft/75 ${isCorrectChosen ? 'animate-choice-correct' : ''}`
                        : isWrongChosen
                        ? 'border-danger bg-danger-soft/75 animate-choice-wrong'
                        : chosen
                        ? 'border-accent bg-accent-soft'
                        : 'border-line bg-elevated hover:border-line-strong hover:bg-hover/50'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-[7px] border text-[12px] font-semibold tabular-nums flex items-center justify-center shrink-0 ${
                        isCorrectOpt
                          ? 'border-success bg-success text-white'
                          : isWrongChosen
                          ? 'border-danger bg-danger text-white'
                          : chosen
                          ? 'border-accent bg-accent text-accent-ink'
                          : 'border-line-strong text-ink-muted bg-subtle'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="flex-1 min-w-0 text-[14.5px] font-medium text-ink">
                      <InlineText text={opt.label} />
                    </span>
                    {isCorrectOpt && (
                      <CheckCircle2 className="w-5 h-5 text-success shrink-0 animate-icon-pop" strokeWidth={2} />
                    )}
                    {isWrongChosen && (
                      <AlertCircle className="w-5 h-5 text-danger shrink-0 animate-icon-pop" strokeWidth={2} />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setHintVisible((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted hover:text-ink cursor-pointer apple-press"
            >
              <HelpCircle className="w-4 h-4" strokeWidth={1.75} />
              <span>{hintVisible ? 'Hide hint' : 'Need a hint?'}</span>
            </button>
            <span className="hidden sm:inline text-[12px] text-ink-muted">
              {exercise.options ? `Keys 1–${exercise.options.length} · Enter` : 'Enter to continue'}
            </span>
          </div>

          {hintVisible && (
            <p className="text-[13px] leading-[1.6] text-ink-secondary animate-reveal">
              Hint: <InlineText text={exercise.hint} />
            </p>
          )}

          {/* Clean centered Check action; verdict renders as frameless floating glass overlay */}
          <div className="pt-4 flex flex-col items-center text-center gap-4">
            {!checkedState && (
              <Button
                variant="primary"
                disabled={!canCheck}
                onClick={handleCheck}
                className="min-w-[180px] h-11 duo-btn-primary text-[14px]"
              >
                Check answer
              </Button>
            )}
          </div>
        </section>
      ) : (
        <div className="py-12 text-center text-[14px] text-ink-secondary">
          No exercises match this format on the selected track. Switch back to Mixed modes.
        </div>
      )}

      {/* Frameless centered floating glass verdict overlay */}
      <AnswerOverlay
        open={Boolean(checkedState)}
        correct={Boolean(checkedState?.correct)}
        combo={combo}
        xpEarned={checkedState?.xpEarned}
        feedback={checkedState?.feedback ?? ''}
        ctaLabel="Next drill"
        attemptKey={checkedState?.attemptKey}
        onContinue={handleNext}
      />
    </div>
  );
}
