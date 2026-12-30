import { useMemo } from 'react';
import { ArrowDown, ArrowUp, RotateCcw } from 'lucide-react';
import { scrambleLines } from '../data/exerciseBank';

interface FillBlankWidgetProps {
  template: string;
  tokens: string[];
  selectedToken: string;
  correctToken?: string;
  checkedState: { correct: boolean } | null;
  onSelect: (token: string) => void;
}

/**
 * Minimal inline fill-in-the-blank slot with tactile token chips.
 */
export function FillBlankWidget({
  template,
  tokens,
  selectedToken,
  correctToken,
  checkedState,
  onSelect,
}: FillBlankWidgetProps) {
  const parts = template.split('___');
  const before = parts[0] ?? '';
  const after = parts.slice(1).join('___');

  const slotTone = checkedState
    ? checkedState.correct
      ? 'border-success bg-success-soft text-success'
      : 'border-danger bg-danger-soft text-danger'
    : selectedToken
    ? 'border-accent bg-accent-soft text-accent'
    : 'border-line-strong border-dashed bg-subtle text-ink-muted';

  return (
    <div className="space-y-4">
      <div className="p-5 sm:p-6 rounded-[var(--radius-card)] border border-line bg-elevated font-mono-code text-[14px] sm:text-[15px] leading-[1.8] text-ink overflow-x-auto">
        <span className="whitespace-pre-wrap">{before}</span>
        <span
          className={`inline-flex items-center justify-center min-w-[96px] px-2.5 py-0.5 mx-1 rounded-[7px] border font-medium transition-all duration-200 ${slotTone}`}
        >
          {selectedToken || '________'}
        </span>
        <span className="whitespace-pre-wrap">{after}</span>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Token choices">
        {tokens.map((tok) => {
          const isChosen = selectedToken === tok;
          const isCorrectTok = checkedState && tok === correctToken;
          const isWrongChosen = checkedState && isChosen && !checkedState.correct;

          return (
            <button
              key={tok}
              type="button"
              disabled={Boolean(checkedState)}
              onClick={() => onSelect(tok)}
              className={`h-10 px-3.5 rounded-[var(--radius-control)] border font-mono-code text-[13px] font-medium cursor-pointer disabled:cursor-default apple-press ${
                isCorrectTok
                  ? 'border-success bg-success-soft text-success'
                  : isWrongChosen
                  ? 'border-danger bg-danger-soft text-danger animate-choice-wrong'
                  : isChosen
                  ? 'border-accent bg-accent text-accent-ink'
                  : 'border-line bg-elevated text-ink hover:border-line-strong hover:bg-hover/70'
              }`}
            >
              {tok}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface OrderLinesWidgetProps {
  exerciseId: string;
  correctLines: string[];
  assembledLines: string[];
  checkedState: { correct: boolean } | null;
  onChange: (next: string[]) => void;
}

/**
 * Interactive line-ordering puzzle shared by LessonPage and PracticePage.
 * Supports tap-to-assemble, tap-to-remove, reorder arrows, and reset.
 */
export function OrderLinesWidget({
  exerciseId,
  correctLines,
  assembledLines,
  checkedState,
  onChange,
}: OrderLinesWidgetProps) {
  const bank = useMemo(
    () => scrambleLines(correctLines, exerciseId),
    [correctLines, exerciseId]
  );

  const remaining = useMemo(() => {
    const counts = new Map<string, number>();
    for (const line of assembledLines) {
      counts.set(line, (counts.get(line) ?? 0) + 1);
    }
    return bank.filter((line) => {
      const c = counts.get(line) ?? 0;
      if (c > 0) {
        counts.set(line, c - 1);
        return false;
      }
      return true;
    });
  }, [assembledLines, bank]);

  const move = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= assembledLines.length) return;
    const copy = [...assembledLines];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChange(copy);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[12px] text-ink-muted">
          <span>Your sequence ({assembledLines.length} / {correctLines.length})</span>
          {assembledLines.length > 0 && !checkedState && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="inline-flex items-center gap-1 hover:text-ink cursor-pointer apple-press"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div
          className={`min-h-[116px] p-2.5 rounded-[var(--radius-card)] border transition-colors space-y-2 ${
            checkedState
              ? checkedState.correct
                ? 'border-success/50 bg-success-soft/45'
                : 'border-danger/50 bg-danger-soft/45'
              : 'border-dashed border-line-strong bg-subtle/40'
          }`}
        >
          {assembledLines.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-ink-muted">
              Tap lines below in the right execution order.
            </p>
          ) : (
            assembledLines.map((line, idx) => (
              <div
                key={`${line}-${idx}`}
                className="flex items-center gap-2 px-3 py-2 rounded-[var(--radius-control)] border border-line bg-elevated text-[12.5px] font-mono-code text-ink animate-reveal"
              >
                <span className="text-[11px] text-ink-muted tabular-nums w-4 shrink-0">
                  {idx + 1}.
                </span>
                <button
                  type="button"
                  disabled={Boolean(checkedState)}
                  onClick={() => onChange(assembledLines.filter((_, i) => i !== idx))}
                  className="flex-1 text-left truncate sm:whitespace-normal cursor-pointer disabled:cursor-default hover:text-accent transition-colors"
                  title="Click to return line to pool"
                >
                  {line}
                </button>
                {!checkedState && (
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                      aria-label="Move line up"
                      className="p-1 text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === assembledLines.length - 1}
                      onClick={() => move(idx, 1)}
                      aria-label="Move line down"
                      className="p-1 text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" strokeWidth={2} />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {remaining.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[12px] text-ink-muted">Available lines</p>
          <div className="flex flex-col gap-2">
            {remaining.map((line, idx) => (
              <button
                key={`${line}-pool-${idx}`}
                type="button"
                disabled={Boolean(checkedState)}
                onClick={() => onChange([...assembledLines, line])}
                className="w-full px-3.5 py-2.5 rounded-[var(--radius-control)] border border-line bg-elevated text-left font-mono-code text-[12.5px] text-ink hover:border-line-strong hover:bg-hover/65 cursor-pointer disabled:opacity-50 apple-press"
              >
                {line}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
