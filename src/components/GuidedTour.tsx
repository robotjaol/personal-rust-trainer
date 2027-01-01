import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react';
import { useApp } from '../state/AppContext';
import type { AppRoute } from '../types/learning';
import { Button } from './ui';

export const TOUR_STORAGE_KEY = 'robotjaol.tourCompleted.v1';

interface TourStep {
  id: string;
  route: AppRoute;
  selector: string;
  eyebrow: string;
  title: string;
  body: string;
  spec: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'overview-weekly',
    route: { page: 'overview' },
    selector: '[data-tour="overview-weekly"]',
    eyebrow: 'Telemetry & Rhythm',
    title: 'Zero guesswork on progress',
    body: 'Track daily XP against your target, weighted 5-dimension competency, and a live 14-day study rhythm strip — all persisted locally inside IndexedDB with automatic backup export.',
    spec: 'Local-only · Zero backend · Instant hydration',
  },
  {
    id: 'sidebar',
    route: { page: 'overview' },
    selector: '[data-tour="sidebar"]',
    eyebrow: 'Navigation Rail',
    title: 'Auto-collapses to 64px',
    body: 'Hover or keyboard-focus the left rail to spring-expand from 64px to 240px without shifting page layout. Pin it open anytime or navigate blind with floating micro-tooltips.',
    spec: 'Spring 320ms · Fixed 40px icon axis',
  },
  {
    id: 'search',
    route: { page: 'overview' },
    selector: '[data-tour="search"]',
    eyebrow: 'Instant Lookup',
    title: 'Jump anywhere with / or ⌘K',
    body: 'Press / from any non-input surface (or ⌘K / Ctrl+K anywhere) to search all 50 lessons, syntax chapters, macros, unsafe invariants, ROS 2 QoS rules, and glossary terms in under a frame.',
    spec: 'Shortcut: / · ⌘K · ↑ ↓ Enter',
  },
  {
    id: 'paths-summary',
    route: { page: 'paths', track: 'rust' },
    selector: '[data-tour="paths-summary"]',
    eyebrow: 'Structured Curriculum',
    title: '50 lessons: Hello World to no_std RT',
    body: 'Start at fn main(), variables, compound types, functions, and control flow, then climb through ownership, collections, traits, Pin/Unpin async, macro_rules!, unsafe FFI, atomics, no_std firmware, rmw_zenoh, SROS2, and Nav2.',
    spec: '3 tracks · 8 Rust units · ROS 2 · Integrated',
  },
  {
    id: 'practice-controls',
    route: { page: 'practice', track: 'rust' },
    selector: '[data-tour="practice-controls"]',
    eyebrow: 'Infinite Drills',
    title: '8,000+ exercises, zero hearts',
    body: 'Hearts are gone. Drill 5,000+ Rust exercises, 1,500+ ROS 2 exercises, and 1,500+ Integrated exercises across 5 formats (quiz, output trace, fill-blank, debugging, line assembly). Every check fires a floating glass spring overlay.',
    spec: 'Combo & XP only · Shortcut: G then Q',
  },
  {
    id: 'projects-grid',
    route: { page: 'projects', track: 'rust' },
    selector: '[data-tour="projects-grid"]',
    eyebrow: 'End-to-End Builds',
    title: '36 projects with brutal specs',
    body: 'Every build ships complete Cargo/colcon setup, exact file tree, step-by-step architecture guidelines, verification commands, failure modes, starter blueprint, and persistent checklists.',
    spec: '12 Rust · 12 ROS 2 · 12 Integrated · G then W',
  },
  {
    id: 'reference-tabs',
    route: { page: 'reference', tab: 'syntax' },
    selector: '[data-tour="reference-tabs"]',
    eyebrow: 'Rapid Recall & Syntax',
    title: 'Syntax Lab, cheats & slide cards',
    body: 'Browse 18 W3Schools-style Rust chapters with editable Try It Yourself checks, plus the compatibility glossary, copy-ready syntax cheat sheets, and keyboard-driven flashcards.',
    spec: '18 Syntax chapters · Space flip · G then D',
  },
  {
    id: 'ros2-failures',
    route: { page: 'ros2-lab', tab: 'graph' },
    selector: '[data-tour="ros2-failures"]',
    eyebrow: 'ROS 2 Simulation',
    title: 'Inject real middleware faults',
    body: 'Break /scan with QoS Reliability drops, trigger VOLATILE late-joiner misses on /map, or simulate TF2 clock-skew and duplicate parent cycles — then watch live telemetry resume when fixed.',
    spec: '1.1 Hz telemetry · 4 fault injectors · G then L',
  },
  {
    id: 'shortcuts',
    route: { page: 'overview' },
    selector: '[data-tour="shortcuts"]',
    eyebrow: 'Keyboard-First',
    title: 'Command the entire workspace',
    body: 'Press ? anytime for the complete shortcut matrix (G+H Home, G+P Paths, G+Q Drills, G+W Projects, G+L Lab, T Theme). Replay this tour anytime from the compass button or Settings.',
    spec: 'Shortcut: ? · Tour replay ready',
  },
];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function GuidedTour() {
  const { tourOpen, setTourOpen, navigate } = useApp();
  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [viewport, setViewport] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  const step = TOUR_STEPS[stepIdx];

  const closeTour = useCallback(
    (markDone = true) => {
      if (markDone) {
        try {
          window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
        } catch {
          // Ignore storage restrictions
        }
      }
      setTourOpen(false);
    },
    [setTourOpen]
  );

  // Reset step to 0 whenever tour opens
  useEffect(() => {
    if (tourOpen) {
      setStepIdx(0);
      navigate(TOUR_STEPS[0].route);
    }
  }, [tourOpen, navigate]);

  const measureTarget = useCallback(() => {
    if (!tourOpen || !step) return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });

    const el = document.querySelector(step.selector) as HTMLElement | null;
    if (!el) {
      setTargetRect(null);
      return;
    }

    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) {
      setTargetRect(null);
      return;
    }

    const pad = 8;
    const clampedTop = Math.max(8, r.top - pad);
    const clampedLeft = Math.max(8, r.left - pad);
    const clampedWidth = Math.min(window.innerWidth - clampedLeft - 8, r.width + pad * 2);
    const clampedHeight = Math.min(window.innerHeight - clampedTop - 8, r.height + pad * 2);

    setTargetRect({
      top: clampedTop,
      left: clampedLeft,
      width: Math.max(24, clampedWidth),
      height: Math.max(24, clampedHeight),
    });
  }, [tourOpen, step]);

  // Navigate to step's route and smoothly scroll target into view
  useEffect(() => {
    if (!tourOpen || !step) return;
    navigate(step.route);

    let attempts = 0;
    let rafId = 0;
    const timers: number[] = [];

    const locate = () => {
      const el = document.querySelector(step.selector) as HTMLElement | null;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const isFixedSidebar = step.id === 'sidebar' || step.id === 'search' || step.id === 'shortcuts';
          if (!isFixedSidebar && (rect.top < 76 || rect.bottom > window.innerHeight - 160)) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          measureTarget();
          return;
        }
      }
      attempts += 1;
      if (attempts < 12) {
        timers.push(window.setTimeout(locate, 80));
      } else {
        setTargetRect(null);
      }
    };

    rafId = window.requestAnimationFrame(() => {
      timers.push(window.setTimeout(locate, 140));
      timers.push(window.setTimeout(measureTarget, 420));
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [tourOpen, stepIdx, step, navigate, measureTarget]);

  useLayoutEffect(() => {
    if (!tourOpen) return;
    const onResizeOrScroll = () => measureTarget();
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
    };
  }, [tourOpen, measureTarget]);

  const goNext = useCallback(() => {
    if (stepIdx + 1 >= TOUR_STEPS.length) {
      closeTour(true);
    } else {
      setStepIdx((i) => i + 1);
    }
  }, [stepIdx, closeTour]);

  const goPrev = useCallback(() => {
    setStepIdx((i) => Math.max(0, i - 1));
  }, []);

  // Keyboard navigation while tour is open
  useEffect(() => {
    if (!tourOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeTour(true);
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tourOpen, closeTour, goNext, goPrev]);

  if (!tourOpen || !step) return null;

  const isMobile = viewport.w < 640;
  const cardWidth = Math.min(372, viewport.w - 32);
  const stepNum = String(stepIdx + 1).padStart(2, '0');
  const totalNum = String(TOUR_STEPS.length).padStart(2, '0');
  const pct = Math.round(((stepIdx + 1) / TOUR_STEPS.length) * 100);

  // Smart popover placement clamped strictly inside viewport
  let popoverStyle: React.CSSProperties;
  if (!targetRect || isMobile) {
    popoverStyle = {
      width: cardWidth,
      left: '50%',
      bottom: isMobile ? 20 : 'auto',
      top: isMobile ? 'auto' : '50%',
      transform: isMobile ? 'translateX(-50%)' : 'translate(-50%, -50%)',
    };
  } else {
    const spaceBelow = viewport.h - (targetRect.top + targetRect.height);
    const spaceRight = viewport.w - (targetRect.left + targetRect.width);
    const estimatedCardH = 260;

    if (step.id === 'sidebar' && spaceRight > cardWidth + 32) {
      popoverStyle = {
        width: cardWidth,
        left: Math.min(viewport.w - cardWidth - 16, targetRect.left + targetRect.width + 20),
        top: Math.max(72, Math.min(viewport.h - estimatedCardH - 20, targetRect.top + 48)),
      };
    } else if (spaceBelow >= estimatedCardH + 24) {
      popoverStyle = {
        width: cardWidth,
        top: targetRect.top + targetRect.height + 16,
        left: Math.max(16, Math.min(viewport.w - cardWidth - 16, targetRect.left + targetRect.width / 2 - cardWidth / 2)),
      };
    } else if (targetRect.top >= estimatedCardH + 24) {
      popoverStyle = {
        width: cardWidth,
        bottom: viewport.h - targetRect.top + 16,
        left: Math.max(16, Math.min(viewport.w - cardWidth - 16, targetRect.left + targetRect.width / 2 - cardWidth / 2)),
      };
    } else {
      popoverStyle = {
        width: cardWidth,
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={`Guided tour step ${stepIdx + 1} of ${TOUR_STEPS.length}: ${step.title}`}
    >
      {/* Dimmed backdrop when no visible DOM target exists (e.g., mobile collapsed rail) */}
      {!targetRect ? (
        <div
          className="absolute inset-0 bg-black/62 backdrop-blur-[2px] animate-glass-backdrop"
          onClick={() => closeTour(true)}
        />
      ) : (
        /* Dynamic spotlight cutout ring with smooth spring resize/position transition */
        <>
          <div
            className="absolute inset-0 bg-transparent"
            onClick={() => closeTour(true)}
          />
          <div
            aria-hidden="true"
            className="fixed rounded-[12px] pointer-events-none animate-tour-spotlight transition-[top,left,width,height] duration-300 ease-[cubic-bezier(0.22,1.06,0.36,1)]"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
            }}
          />
        </>
      )}

      {/* Floating glass tour popover */}
      <div
        style={popoverStyle}
        onClick={(e) => e.stopPropagation()}
        className="fixed z-10 rounded-[20px] border border-line/80 bg-elevated/92 backdrop-blur-2xl p-5 popover-shadow space-y-4 transition-[top,left,bottom] duration-300 ease-[cubic-bezier(0.22,1.06,0.36,1)] animate-dialog"
      >
        {/* Top metadata row */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-accent">
            <Compass className="w-3.5 h-3.5" strokeWidth={2} />
            <span>{step.eyebrow}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono-code text-[11.5px] tabular-nums text-ink-muted">
              {stepNum} / {totalNum}
            </span>
            <button
              type="button"
              onClick={() => closeTour(true)}
              aria-label="Close guided tour"
              className="w-6 h-6 -mr-1 inline-flex items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-hover cursor-pointer apple-press"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Hairline progress bar */}
        <div className="h-[2px] w-full bg-line rounded-full overflow-hidden">
          <div
            className="h-full bg-accent transition-[width] duration-300 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Brutally specific copy */}
        <div key={step.id} className="space-y-2 animate-reveal">
          <h3 className="text-[17px] font-semibold tracking-[-0.02em] leading-[1.25] text-ink">
            {step.title}
          </h3>
          <p className="text-[13.5px] leading-[1.58] text-ink-secondary">
            {step.body}
          </p>
          <p className="pt-1 font-mono-code text-[11px] text-ink-muted">
            {step.spec}
          </p>
        </div>

        {/* Controls */}
        <div className="pt-1 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => closeTour(true)}
            className="text-[12.5px] font-medium text-ink-muted hover:text-ink cursor-pointer px-1 py-1 apple-press"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <Button variant="secondary" size="sm" onClick={goPrev} aria-label="Previous tour step">
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Back</span>
              </Button>
            )}
            <Button variant="primary" size="sm" onClick={goNext}>
              <span>{stepIdx + 1 >= TOUR_STEPS.length ? 'Finish' : 'Next'}</span>
              {stepIdx + 1 < TOUR_STEPS.length && (
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
