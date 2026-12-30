import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastItem } from '../state/AppContext';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-[var(--radius-control)] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:pointer-events-none select-none apple-press';
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-accent text-accent-ink hover:bg-accent-hover shadow-[0_1px_2px_rgba(0,0,0,0.08)] hover:shadow-[0_6px_16px_-6px_color-mix(in_srgb,var(--accent-primary)_50%,transparent)]',
    secondary: 'bg-elevated text-ink border border-line hover:bg-hover hover:border-line-strong',
    ghost: 'text-ink-secondary hover:text-ink hover:bg-hover',
    danger: 'bg-danger text-white hover:opacity-92 shadow-[0_1px_2px_rgba(0,0,0,0.08)]',
  };
  const sizes: Record<ButtonSize, string> = {
    sm: 'h-8 px-3 text-[13px]',
    md: 'h-9 px-4 text-[13.5px]',
    lg: 'h-10 px-5 text-[14px]',
  };
  return (
    <button
      type={type}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    />
  );
}

export function PageHeader({
  title,
  description,
  meta,
  actions,
}: {
  title: string;
  description?: string;
  meta?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-line">
      <div className="min-w-0 max-w-2xl">
        {meta && (
          <p className="text-[12px] font-medium text-ink-muted mb-1.5 tracking-[0.01em]">
            {meta}
          </p>
        )}
        <h1 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] leading-[1.2] text-ink [text-wrap:balance]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-[14.5px] leading-[1.6] text-ink-secondary">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </header>
  );
}

export function ProgressBar({
  value,
  max = 100,
  label,
  tone = 'accent',
  size = 'sm',
}: {
  value: number;
  max?: number;
  label?: string;
  tone?: 'accent' | 'success' | 'neutral';
  size?: 'sm' | 'md';
}) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  const fill =
    tone === 'success'
      ? 'bg-success'
      : tone === 'neutral'
      ? 'bg-ink-secondary'
      : 'bg-accent';
  const heightCls = size === 'md' ? 'h-2.5' : 'h-1.5';
  return (
    <div
      className={`w-full ${heightCls} rounded-full bg-hover overflow-hidden`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label || 'Progress'}
    >
      <div
        className={`h-full rounded-full ${fill} apple-progress-fill`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function SegmentedTabs<T extends string>({
  items,
  activeId,
  onChange,
  ariaLabel,
}: {
  items: { id: T; label: string; shortLabel?: string; icon?: ReactNode; count?: number }[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [thumb, setThumb] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measure = useCallback(() => {
    const activeEl = buttonRefs.current[activeId];
    if (!activeEl) return;
    setThumb({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      ready: true,
    });
  }, [activeId]);

  useLayoutEffect(() => {
    measure();
    const activeEl = buttonRefs.current[activeId];
    if (activeEl && containerRef.current && containerRef.current.scrollWidth > containerRef.current.clientWidth) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [activeId, measure, items.length]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className="relative inline-flex items-center gap-0.5 p-1 rounded-[10px] bg-subtle border border-line max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {/* Liquid gliding Apple active thumb */}
      <div
        aria-hidden="true"
        className={`absolute top-1 bottom-1 left-0 rounded-[7px] bg-elevated border border-line thumb-shadow pointer-events-none ${
          thumb.ready ? 'opacity-100 apple-tab-thumb' : 'opacity-0'
        }`}
        style={{
          transform: `translate3d(${thumb.left}px, 0, 0)`,
          width: `${thumb.width}px`,
        }}
      />

      {items.map((item) => {
        const selected = item.id === activeId;
        return (
          <button
            key={item.id}
            ref={(el) => {
              buttonRefs.current[item.id] = el;
            }}
            role="tab"
            type="button"
            aria-selected={selected}
            onClick={() => onChange(item.id)}
            className={`relative z-10 inline-flex items-center gap-1 sm:gap-2 h-8 px-2 sm:px-3 rounded-[7px] text-[12.5px] sm:text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 active:scale-[0.97] ${
              selected ? 'text-ink' : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <span className={`hidden sm:inline-flex transition-transform duration-200 ${selected ? 'scale-105' : 'scale-100'}`}>
              {item.icon}
            </span>
            {item.shortLabel ? (
              <>
                <span className="sm:hidden">{item.shortLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </>
            ) : (
              <span>{item.label}</span>
            )}
            {typeof item.count === 'number' && (
              <span
                className={`hidden sm:inline text-[12px] tabular-nums transition-colors duration-200 ${
                  selected ? 'text-ink-secondary' : 'text-ink-muted'
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 border border-dashed border-line rounded-[var(--radius-card)] bg-subtle/40 animate-enter">
      <div className="w-10 h-10 rounded-[10px] bg-subtle border border-line flex items-center justify-center text-ink-muted mb-4">
        {icon}
      </div>
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 text-[13.5px] leading-[1.55] text-ink-secondary max-w-md">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px] animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md bg-elevated border border-line rounded-[var(--radius-panel)] p-6 popover-shadow animate-dialog"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-dialog-title" className="text-[16px] font-semibold text-ink">
          {title}
        </h2>
        <p className="mt-2 text-[14px] leading-[1.6] text-ink-secondary">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant={destructive ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-20 md:bottom-5 right-4 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const icon =
          t.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-success shrink-0 animate-icon-pop" strokeWidth={1.75} />
          ) : t.tone === 'danger' ? (
            <AlertCircle className="w-4 h-4 text-danger shrink-0 animate-icon-pop" strokeWidth={1.75} />
          ) : t.tone === 'warning' ? (
            <AlertCircle className="w-4 h-4 text-warning shrink-0 animate-icon-pop" strokeWidth={1.75} />
          ) : (
            <Info className="w-4 h-4 text-ink-muted shrink-0 animate-icon-pop" strokeWidth={1.75} />
          );
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] bg-elevated/95 backdrop-blur-md border border-line text-[13px] text-ink popover-shadow animate-toast"
          >
            {icon}
            <span className="flex-1 min-w-0">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="p-1 text-ink-muted hover:text-ink rounded-[6px] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" className="fill-[#0E1116] dark:fill-[#F4F6F9]" />
      <path
        d="M9 22V10L23 22V10"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-white dark:stroke-[#0C0E12]"
      />
      <circle cx="9" cy="10" r="2.25" className="fill-white dark:fill-[#0C0E12]" />
      <circle cx="9" cy="22" r="2.25" className="fill-white dark:fill-[#0C0E12]" />
      <circle cx="23" cy="10" r="2.25" className="fill-[#4C8DFF] dark:fill-[#0057D9]" />
      <circle cx="23" cy="22" r="2.25" className="fill-white dark:fill-[#0C0E12]" />
    </svg>
  );
}

interface BoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, message: error.message || 'Unexpected rendering error.' };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled cleanly in UI fallback
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-lg mx-auto mt-16 border border-line rounded-[var(--radius-card)] bg-elevated">
          <h2 className="text-[16px] font-semibold text-ink">View failed to render</h2>
          <p className="mt-2 text-[13.5px] text-ink-secondary">{this.state.message}</p>
          <div className="mt-5">
            <Button
              variant="primary"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.hash = '#/';
              }}
            >
              Return to Overview
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
