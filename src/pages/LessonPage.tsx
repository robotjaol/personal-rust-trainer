import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  HelpCircle,
  Infinity as InfinityIcon,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { getLessonById, getNextLesson, TRACK_META } from '../data/curriculum';
import { evaluateRustRules, type EvaluationResult } from '../engine/evaluator';
import { MASTERY_LABELS } from '../engine/progression';
import { useApp } from '../state/AppContext';
import type { Exercise, MasteryDimension } from '../types/learning';
import { Button, EmptyState, ProgressBar } from '../components/ui';
import { CodeBlock } from '../components/CodeBlock';
import { InlineText } from '../components/InlineText';
import { FillBlankWidget, OrderLinesWidget } from '../components/ExerciseWidgets';
import { AnswerOverlay } from '../components/AnswerOverlay';

type StepItem =
  | { kind: 'intro'; id: string }
  | { kind: 'concept'; id: string; heading: string; body: string; index: number }
  | { kind: 'example'; id: string }
  | { kind: 'exercise'; id: string; exercise: Exercise; isRetry?: boolean };

export function LessonPage({ lessonId }: { lessonId: string }) {
  const {
    progress,
    prefs,
    navigate,
    completeLesson,
    toggleBookmark,
    pushToast,
  } = useApp();

  const lesson = getLessonById(lessonId);
  const nextLesson = lesson ? getNextLesson(lesson.id) : undefined;
  const bookmarked = lesson ? progress.bookmarks.includes(lesson.id) : false;

  const baseSteps = useMemo<StepItem[]>(() => {
    if (!lesson) return [];
    const list: StepItem[] = [{ kind: 'intro', id: 'intro' }];
    lesson.sections.forEach((sec, i) => {
      list.push({
        kind: 'concept',
        id: `concept-${i}`,
        heading: sec.heading,
        body: sec.body,
        index: i + 1,
      });
    });
    if (lesson.example) {
      list.push({ kind: 'example', id: 'example' });
    }
    lesson.exercises.forEach((ex) => {
      list.push({ kind: 'exercise', id: `ex-${ex.id}`, exercise: ex });
    });
    return list;
  }, [lesson]);

  const [steps, setSteps] = useState<StepItem[]>(baseSteps);
  const [stepIdx, setStepIdx] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [blankToken, setBlankToken] = useState<string>('');
  const [orderedLines, setOrderedLines] = useState<string[]>([]);
  const [codeValue, setCodeValue] = useState<string>('');
  const [hintVisible, setHintVisible] = useState(false);
  const [checkedState, setCheckedState] = useState<{
    correct: boolean;
    feedback: string;
    evalResult?: EvaluationResult;
    attemptKey: number;
  } | null>(null);
  const [exerciseOutcomes, setExerciseOutcomes] = useState<
    Record<string, { firstTryCorrect: boolean; dimension: MasteryDimension }>
  >({});
  const [completedSummary, setCompletedSummary] = useState<{
    xp: number;
    correct: number;
    total: number;
    accuracy: number;
    bestCombo: number;
  } | null>(null);

  useEffect(() => {
    setSteps(baseSteps);
    setStepIdx(0);
    setCombo(0);
    setBestCombo(0);
    setSelectedOption('');
    setBlankToken('');
    setOrderedLines([]);
    setHintVisible(false);
    setCheckedState(null);
    setExerciseOutcomes({});
    setCompletedSummary(null);
  }, [baseSteps, lessonId]);

  const currentStep = steps[stepIdx];

  useEffect(() => {
    if (currentStep?.kind === 'exercise') {
      setSelectedOption('');
      setBlankToken('');
      setOrderedLines([]);
      setCodeValue(currentStep.exercise.starterCode ?? '');
      setHintVisible(false);
      setCheckedState(null);
    }
  }, [currentStep?.id]);

  const handleCheck = useCallback(() => {
    if (!currentStep || currentStep.kind !== 'exercise') return;
    const ex = currentStep.exercise;

    const recordResult = (correct: boolean, feedback: string, evalResult?: EvaluationResult) => {
      setCheckedState((prev) => ({
        correct,
        feedback,
        evalResult,
        attemptKey: (prev?.attemptKey ?? 0) + 1,
      }));
      if (correct) {
        setCombo((c) => {
          const next = c + 1;
          setBestCombo((b) => Math.max(b, next));
          return next;
        });
      } else {
        setCombo(0);
        if (!currentStep.isRetry && ex.kind !== 'debugging' && !ex.evaluationRules) {
          setSteps((prev) => {
            const alreadyQueued = prev.some((s) => s.id === `retry-${ex.id}`);
            if (alreadyQueued) return prev;
            return [
              ...prev,
              { kind: 'exercise', id: `retry-${ex.id}`, exercise: ex, isRetry: true },
            ];
          });
        }
      }
      setExerciseOutcomes((prev) => {
        if (prev[ex.id]) return prev;
        return { ...prev, [ex.id]: { firstTryCorrect: correct, dimension: ex.dimension } };
      });
    };

    if (ex.kind === 'fill_blank' && ex.blankAnswer) {
      if (!blankToken) {
        pushToast('Pick a token to fill the blank.', 'warning');
        return;
      }
      recordResult(blankToken === ex.blankAnswer, ex.explanation);
      return;
    }

    if (ex.kind === 'order_lines' && ex.correctLines) {
      if (orderedLines.length !== ex.correctLines.length) {
        pushToast('Place every line into sequence first.', 'warning');
        return;
      }
      const correct = orderedLines.every((l, i) => l === ex.correctLines![i]);
      recordResult(correct, ex.explanation);
      return;
    }

    if (ex.options && ex.correctOptionId) {
      if (!selectedOption) {
        pushToast('Pick an option to check your answer.', 'warning');
        return;
      }
      recordResult(selectedOption === ex.correctOptionId, ex.explanation);
      return;
    }

    if (ex.evaluationRules) {
      const evalResult = evaluateRustRules(codeValue, ex.evaluationRules);
      recordResult(evalResult.passed, evalResult.passed ? ex.explanation : evalResult.summary, evalResult);
    }
  }, [blankToken, codeValue, currentStep, orderedLines, pushToast, selectedOption]);

  const finishSession = useCallback(() => {
    if (!lesson) return;
    const total = Math.max(1, lesson.exercises.length);
    let correct = 0;
    const dimBuckets: Partial<Record<MasteryDimension, { sum: number; count: number }>> = {};

    for (const ex of lesson.exercises) {
      const outcome = exerciseOutcomes[ex.id];
      const ok = outcome ? outcome.firstTryCorrect : true;
      if (ok) correct += 1;
      const bucket = dimBuckets[ex.dimension] ?? { sum: 0, count: 0 };
      bucket.sum += ok ? 100 : 40;
      bucket.count += 1;
      dimBuckets[ex.dimension] = bucket;
    }

    const dimensionScores: Partial<Record<MasteryDimension, number>> = {};
    for (const [dim, b] of Object.entries(dimBuckets)) {
      if (b && b.count > 0) {
        dimensionScores[dim as MasteryDimension] = Math.round(b.sum / b.count);
      }
    }

    const xpEarned = completeLesson(lesson.id, correct, total, dimensionScores);
    setCompletedSummary({
      xp: xpEarned,
      correct,
      total,
      accuracy: Math.round((correct / total) * 100),
      bestCombo,
    });
  }, [bestCombo, completeLesson, exerciseOutcomes, lesson]);

  const handleContinue = useCallback(() => {
    if (stepIdx + 1 >= steps.length) {
      finishSession();
      return;
    }
    setStepIdx((i) => i + 1);
  }, [finishSession, stepIdx, steps.length]);

  // Keyboard shortcuts: 1-3 select options, Enter checks or continues
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (completedSummary) return;
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'textarea' || tag === 'input') return;
      if (currentStep?.kind === 'exercise' && currentStep.exercise.options && !checkedState) {
        const num = Number(e.key);
        if (num >= 1 && num <= currentStep.exercise.options.length) {
          setSelectedOption(currentStep.exercise.options[num - 1].id);
        }
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (currentStep?.kind === 'exercise') {
          if (checkedState) handleContinue();
          else if (
            selectedOption ||
            blankToken ||
            (currentStep.exercise.correctLines &&
              orderedLines.length === currentStep.exercise.correctLines.length) ||
            currentStep.exercise.starterCode
          ) {
            handleCheck();
          }
        } else {
          handleContinue();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [blankToken, checkedState, completedSummary, currentStep, handleCheck, handleContinue, orderedLines.length, selectedOption]);

  if (!lesson) {
    return (
      <div className="p-8 max-w-lg mx-auto mt-16">
        <EmptyState
          icon={<AlertCircle className="w-5 h-5" strokeWidth={1.75} />}
          title="Lesson not found"
          description="This lesson identifier does not match any curriculum item."
          action={
            <Button variant="primary" onClick={() => navigate({ page: 'paths' })}>
              Browse Learning Paths
            </Button>
          }
        />
      </div>
    );
  }

  const progressPct = completedSummary
    ? 100
    : Math.round(((stepIdx + (checkedState?.correct ? 1 : 0)) / Math.max(1, steps.length)) * 100);

  // --- CELEBRATION SCREEN ---
  if (completedSummary) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10 bg-canvas">
        <div className="w-full max-w-md text-center space-y-6 animate-celebrate">
          <div className="w-18 h-18 mx-auto rounded-full bg-accent-soft border border-accent/25 flex items-center justify-center text-accent">
            <Sparkles className="w-8 h-8 animate-icon-pop" strokeWidth={1.75} />
          </div>

          <div className="space-y-1.5">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-accent">
              Lesson complete
            </p>
            <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-ink">
              {lesson.title}
            </h1>
            <p className="text-[14px] text-ink-secondary">
              Mastery profile updated and queued for spaced repetition.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-[var(--radius-card)] border border-line bg-elevated animate-stagger stagger-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
                XP Earned
              </p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-accent">
                +{completedSummary.xp}
              </p>
            </div>
            <div className="p-4 rounded-[var(--radius-card)] border border-line bg-elevated animate-stagger stagger-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
                Accuracy
              </p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-ink">
                {completedSummary.accuracy}%
              </p>
            </div>
            <div className="p-4 rounded-[var(--radius-card)] border border-line bg-elevated animate-stagger stagger-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted">
                Best Run
              </p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-ink">
                {completedSummary.bestCombo}x
              </p>
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2.5">
            {nextLesson ? (
              <Button
                variant="primary"
                size="lg"
                className="w-full h-12 duo-btn-primary"
                onClick={() => navigate({ page: 'lesson', lessonId: nextLesson.id })}
              >
                <span>Continue: {nextLesson.title}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </Button>
            ) : (
              <Button
                variant="primary"
                size="lg"
                className="w-full h-12 duo-btn-primary"
                onClick={() => navigate({ page: 'paths', track: lesson.track })}
              >
                Return to Learning Path
              </Button>
            )}
            <Button
              variant="secondary"
              size="lg"
              className="w-full h-11 duo-btn-secondary"
              onClick={() => navigate({ page: 'paths', track: lesson.track })}
            >
              Back to Path
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const isExercise = currentStep?.kind === 'exercise';
  const canCheck =
    isExercise &&
    (currentStep.exercise.kind === 'fill_blank'
      ? Boolean(blankToken)
      : currentStep.exercise.kind === 'order_lines'
      ? orderedLines.length === (currentStep.exercise.correctLines?.length ?? 0)
      : currentStep.exercise.options
      ? Boolean(selectedOption)
      : codeValue.trim().length > 0);

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      {/* Focused Duolingo-style Top Session Header */}
      <header className="sticky top-0 z-20 bg-canvas/95 backdrop-blur-md border-b border-line/70 px-4 sm:px-6 h-15 flex items-center justify-center">
        <div className="w-full max-w-3xl flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => navigate({ page: 'paths', track: lesson.track })}
            aria-label="Exit lesson"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-ink-secondary hover:text-ink hover:bg-hover cursor-pointer apple-press shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={2} />
          </button>

          <div className="flex-1 min-w-0">
            <ProgressBar
              size="md"
              value={progressPct}
              tone={progressPct === 100 ? 'success' : 'accent'}
              label="Lesson session progress"
            />
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 tabular-nums">
            <span
              className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-secondary"
              aria-label="Unlimited practice"
              title="Unlimited practice"
            >
              <InfinityIcon className="w-4 h-4 text-accent" strokeWidth={2} />
            </span>
            {combo >= 2 && (
              <span
                key={`combo-${combo}`}
                className="text-[12.5px] font-semibold text-accent animate-icon-pop"
              >
                {combo}x
              </span>
            )}
            <span className="text-[12.5px] font-semibold text-ink">
              +{lesson.xpReward} XP
            </span>
            <button
              type="button"
              onClick={() => toggleBookmark(lesson.id)}
              aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark lesson'}
              className={`hidden sm:inline-flex w-8 h-8 items-center justify-center rounded-full cursor-pointer apple-press ${
                bookmarked ? 'text-accent bg-accent-soft' : 'text-ink-muted hover:text-ink hover:bg-hover'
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
        </div>
      </header>

      {/* Main single-card centered stage */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-8 sm:py-10 pb-36">
        <div
          key={currentStep?.id}
          className="w-full max-w-2xl space-y-6 animate-step-in"
        >
          {/* STEP: INTRO */}
          {currentStep?.kind === 'intro' && (
            <div className="space-y-5">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                {TRACK_META[lesson.track].title} · {lesson.unitTitle} · {lesson.estimatedMinutes} min
              </p>
              <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] leading-[1.18] text-ink [text-wrap:balance]">
                {lesson.title}
              </h1>
              <p className="text-[16px] leading-[1.65] text-ink-secondary">
                {lesson.objective}
              </p>
              {lesson.ros2Compatibility && (
                <div className="p-4 rounded-[var(--radius-card)] bg-subtle border border-line text-[13px] leading-[1.55] text-ink-secondary">
                  <span className="font-semibold text-ink">Compatibility: </span>
                  Humble ({lesson.ros2Compatibility.humble}) · Iron ({lesson.ros2Compatibility.iron}) · Jazzy ({lesson.ros2Compatibility.jazzy}).{' '}
                  {lesson.ros2Compatibility.note}
                </div>
              )}
              <div className="pt-2 flex items-center gap-4 text-[13px] text-ink-muted tabular-nums">
                <span>{steps.length - 1} quick steps</span>
                <span>·</span>
                <span>+{lesson.xpReward} XP</span>
                <span>·</span>
                <span>{lesson.level}</span>
              </div>
            </div>
          )}

          {/* STEP: CONCEPT */}
          {currentStep?.kind === 'concept' && (
            <div className="space-y-4">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-accent">
                Concept {currentStep.index}
              </p>
              <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.02em] leading-[1.25] text-ink">
                {currentStep.heading}
              </h2>
              <div className="p-5 sm:p-6 rounded-[var(--radius-panel)] border border-line bg-elevated">
                <p className="text-[15.5px] leading-[1.72] text-ink-secondary">
                  <InlineText text={currentStep.body} />
                </p>
              </div>
            </div>
          )}

          {/* STEP: EXAMPLE */}
          {currentStep?.kind === 'example' && lesson.example && (
            <div className="space-y-4">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-accent">
                Practical example
              </p>
              <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-ink">
                {lesson.example.title}
              </h2>
              <CodeBlock
                title={lesson.example.title}
                language={lesson.example.language}
                code={lesson.example.code}
                fontSize={prefs.editorFontSize}
              />
              <p className="text-[13.5px] leading-[1.6] text-ink-secondary">
                <InlineText text={lesson.example.annotation} />
              </p>
            </div>
          )}

          {/* STEP: EXERCISE */}
          {currentStep?.kind === 'exercise' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-accent">
                  {currentStep.isRetry
                    ? 'Let’s revisit this one'
                    : MASTERY_LABELS[currentStep.exercise.dimension]}
                </p>
                {currentStep.exercise.errorCategory && (
                  <span className="text-[12px] text-ink-muted capitalize">
                    {currentStep.exercise.errorCategory} focus
                  </span>
                )}
              </div>

              <h2 className="text-[20px] sm:text-[23px] font-semibold tracking-[-0.015em] leading-[1.35] text-ink">
                <InlineText text={currentStep.exercise.prompt} />
              </h2>

              {currentStep.exercise.codeContext && (
                <CodeBlock
                  code={currentStep.exercise.codeContext}
                  language={currentStep.exercise.language || 'rust'}
                  title="Inspect snippet"
                  fontSize={prefs.editorFontSize}
                />
              )}

              {currentStep.exercise.kind === 'fill_blank' &&
                currentStep.exercise.blankTemplate &&
                currentStep.exercise.blankTokens && (
                  <FillBlankWidget
                    template={currentStep.exercise.blankTemplate}
                    tokens={currentStep.exercise.blankTokens}
                    selectedToken={blankToken}
                    correctToken={currentStep.exercise.blankAnswer}
                    checkedState={checkedState}
                    onSelect={setBlankToken}
                  />
                )}

              {currentStep.exercise.kind === 'order_lines' &&
                currentStep.exercise.correctLines && (
                  <OrderLinesWidget
                    exerciseId={currentStep.exercise.id}
                    correctLines={currentStep.exercise.correctLines}
                    assembledLines={orderedLines}
                    checkedState={checkedState}
                    onChange={setOrderedLines}
                  />
                )}

              {currentStep.exercise.options && (
                <div className="space-y-2.5" role="radiogroup" aria-label="Answer choices">
                  {currentStep.exercise.options.map((opt, idx) => {
                    const chosen = selectedOption === opt.id;
                    const isCorrectOpt =
                      checkedState && opt.id === currentStep.exercise.correctOptionId;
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
                        className={`w-full min-h-[54px] p-4 rounded-[var(--radius-card)] border-2 text-left flex items-center gap-3.5 cursor-pointer disabled:cursor-default ${
                          isCorrectOpt
                            ? `border-success bg-success-soft duo-choice-correct ${isCorrectChosen ? 'animate-choice-correct' : ''}`
                            : isWrongChosen
                            ? 'border-danger bg-danger-soft duo-choice-wrong animate-choice-wrong'
                            : chosen
                            ? 'border-accent bg-accent-soft duo-choice-selected'
                            : 'border-line bg-elevated duo-choice-card'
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
                        <div className="flex-1 min-w-0">
                          <div className="text-[14.5px] font-medium text-ink">
                            <InlineText text={opt.label} />
                          </div>
                          {opt.detail && (
                            <div className="text-[12.5px] text-ink-secondary mt-0.5">
                              <InlineText text={opt.detail} />
                            </div>
                          )}
                        </div>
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

              {currentStep.exercise.starterCode !== undefined && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px] text-ink-muted">
                    <span>Deterministic static evaluation (not live rustc)</span>
                    <button
                      type="button"
                      disabled={Boolean(checkedState)}
                      onClick={() => setCodeValue(currentStep.exercise.starterCode || '')}
                      className="inline-flex items-center gap-1 hover:text-ink cursor-pointer disabled:opacity-40 apple-press"
                    >
                      <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Reset</span>
                    </button>
                  </div>
                  <textarea
                    value={codeValue}
                    disabled={Boolean(checkedState)}
                    onChange={(e) => setCodeValue(e.target.value)}
                    rows={7}
                    spellCheck={false}
                    aria-label="Exercise code editor"
                    className="w-full p-4 rounded-[var(--radius-card)] border-2 border-line bg-subtle font-mono-code text-[13px] leading-[1.6] text-ink outline-none focus:border-accent transition-colors duration-200 resize-y"
                  />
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
                {currentStep.exercise.options && (
                  <span className="hidden sm:inline text-[12px] text-ink-muted tabular-nums">
                    Keys 1–{currentStep.exercise.options.length} · Enter
                  </span>
                )}
              </div>

              {hintVisible && (
                <p className="p-3.5 rounded-[var(--radius-card)] border border-line bg-subtle text-[13px] leading-[1.55] text-ink-secondary animate-reveal">
                  Hint: <InlineText text={currentStep.exercise.hint} />
                </p>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Minimal bottom action bar when answering or advancing reading steps */}
      <footer className="fixed bottom-0 inset-x-0 z-30 safe-pb px-4 sm:px-6 pt-3 pb-5 bg-gradient-to-t from-canvas via-canvas/95 to-transparent pointer-events-none">
        <div className="max-w-2xl mx-auto flex flex-col items-center text-center gap-3 pointer-events-auto">
          {!checkedState && (
            <span className="text-[12px] text-ink-muted tabular-nums">
              Step {stepIdx + 1} of {steps.length}
            </span>
          )}

          {isExercise && !checkedState ? (
            <Button
              variant="primary"
              disabled={!canCheck}
              onClick={handleCheck}
              className="w-full sm:w-auto sm:min-w-[188px] h-11 duo-btn-primary text-[14px] tracking-[0.02em]"
            >
              Check
            </Button>
          ) : !checkedState ? (
            <Button
              variant="primary"
              onClick={handleContinue}
              className="w-full sm:w-auto sm:min-w-[188px] h-11 text-[14px] tracking-[0.02em] duo-btn-primary"
            >
              <span>
                {stepIdx + 1 >= steps.length
                  ? 'Finish'
                  : currentStep?.kind === 'intro'
                  ? 'Start'
                  : 'Continue'}
              </span>
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </Button>
          ) : null}
        </div>
      </footer>

      {/* Frameless centered floating glass verdict overlay */}
      <AnswerOverlay
        open={Boolean(checkedState)}
        correct={Boolean(checkedState?.correct)}
        combo={combo}
        xpEarned={checkedState?.correct && currentStep?.kind === 'exercise' ? 10 : undefined}
        feedback={checkedState?.feedback ?? ''}
        ctaLabel={stepIdx + 1 >= steps.length ? 'Finish lesson' : 'Continue'}
        attemptKey={checkedState?.attemptKey}
        onContinue={handleContinue}
      />
    </div>
  );
}
