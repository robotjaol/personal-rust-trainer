import { ArrowRight, Check, X } from 'lucide-react';
import { InlineText } from './InlineText';
import { Button } from './ui';

interface AnswerOverlayProps {
  open: boolean;
  correct: boolean;
  combo?: number;
  xpEarned?: number;
  feedback: string;
  ctaLabel: string;
  attemptKey?: number;
  onContinue: () => void;
}

/**
 * Frameless centered floating glass verdict overlay for correct and incorrect
 * answers. Uses translucent frosted glass, soft radial tinting, and buttery
 * spring physics instead of opaque boxed banners.
 */
export function AnswerOverlay({
  open,
  correct,
  combo = 0,
  xpEarned,
  feedback,
  ctaLabel,
  attemptKey = 0,
  onContinue,
}: AnswerOverlayProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-5 sm:p-8 bg-canvas/72 backdrop-blur-[12px] animate-glass-backdrop cursor-pointer"
      onClick={onContinue}
      role="status"
      aria-live="polite"
      aria-label={correct ? 'Correct answer' : 'Incorrect answer'}
    >
      <div
        key={`glass-verdict-${attemptKey}-${correct ? 'ok' : 'err'}`}
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[440px] rounded-[28px] px-7 py-8 sm:px-9 sm:py-10 text-center space-y-5 cursor-default animate-glass-verdict ${
          correct ? 'glass-verdict-correct' : 'glass-verdict-wrong'
        }`}
      >
        {/* Spring-animated emblem */}
        <div className="flex justify-center">
          <span
            className={`w-14 h-14 rounded-full flex items-center justify-center animate-glass-icon ${
              correct
                ? 'bg-success/14 text-success'
                : 'bg-danger/14 text-danger'
            }`}
          >
            {correct ? (
              <Check className="w-7 h-7" strokeWidth={2.5} />
            ) : (
              <X className="w-7 h-7" strokeWidth={2.5} />
            )}
          </span>
        </div>

        {/* Verdict headline + subtle inline combo & XP delta */}
        <div className="space-y-2">
          <h3
            className={`text-[24px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-[1.15] ${
              correct ? 'text-success' : 'text-danger'
            }`}
          >
            {correct ? 'Correct' : 'Not quite'}
          </h3>

          {correct && (combo >= 2 || (xpEarned !== undefined && xpEarned > 0)) && (
            <div className="flex items-center justify-center gap-3 text-[13px] font-semibold tabular-nums animate-xp-float">
              {xpEarned !== undefined && xpEarned > 0 && (
                <span className="text-accent">+{xpEarned} XP</span>
              )}
              {xpEarned !== undefined && xpEarned > 0 && combo >= 2 && (
                <span aria-hidden="true" className="text-ink-muted">·</span>
              )}
              {combo >= 2 && (
                <span className="text-ink">{combo}x combo</span>
              )}
            </div>
          )}
        </div>

        {/* Concise explanation */}
        <p className="text-[14.5px] leading-[1.6] text-ink-secondary max-w-sm mx-auto">
          <InlineText text={feedback} />
        </p>

        {/* Primary advance action */}
        <div className="pt-2 flex flex-col items-center gap-2.5">
          <Button
            variant={correct ? 'primary' : 'secondary'}
            onClick={onContinue}
            className={`w-full sm:w-auto sm:min-w-[196px] h-11 text-[14px] tracking-[0.01em] ${
              correct ? 'duo-btn-primary' : 'duo-btn-secondary'
            }`}
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </Button>
          <span className="text-[11.5px] text-ink-muted">
            Press Enter or tap outside
          </span>
        </div>
      </div>
    </div>
  );
}
