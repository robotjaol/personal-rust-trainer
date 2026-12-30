import { useEffect, useState } from 'react';
import { useApp } from '../state/AppContext';

/**
 * Ultra-minimal page loader ("Welcome Architect") that always appears when
 * entering or refreshing the website. Uses a whisper-quiet hairline sweep bar,
 * fades away cleanly into the workspace, and dismisses instantly on click or keypress.
 */
export function WelcomeSplash() {
  const { prefs } = useApp();
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'gone'>('visible');

  useEffect(() => {
    if (phase === 'gone') return;

    const dismissNow = () => {
      setPhase('exiting');
    };

    if (phase === 'visible') {
      const holdDuration = prefs.reducedMotion === 'on' ? 650 : 980;
      const holdTimer = window.setTimeout(dismissNow, holdDuration);
      window.addEventListener('keydown', dismissNow, { once: true });
      return () => {
        window.clearTimeout(holdTimer);
        window.removeEventListener('keydown', dismissNow);
      };
    }

    if (phase === 'exiting') {
      const exitDuration = prefs.reducedMotion === 'on' ? 240 : 480;
      const exitTimer = window.setTimeout(() => setPhase('gone'), exitDuration);
      return () => window.clearTimeout(exitTimer);
    }
  }, [phase, prefs.reducedMotion]);

  if (phase === 'gone') return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading robotjaol-rust"
      onClick={() => setPhase('exiting')}
      className={`fixed inset-0 z-[100] bg-canvas overflow-hidden flex flex-col items-center justify-center gap-6 cursor-default select-none transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        phase === 'exiting' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Whisper-quiet liquid glass ambient refraction orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] bg-accent/10 dark:bg-accent/14 blur-[90px] animate-liquid-orb -translate-x-14 -translate-y-8"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[280px] h-[280px] sm:w-[360px] sm:h-[360px] bg-ink/5 dark:bg-white/6 blur-[80px] animate-liquid-orb-slow translate-x-16 translate-y-12"
      />

      <h1
        className={`relative z-10 text-[30px] sm:text-[44px] font-semibold tracking-[-0.032em] text-ink animate-welcome-word transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          phase === 'exiting' ? '-translate-y-2 scale-[0.985]' : 'translate-y-0 scale-100'
        }`}
      >
        Welcome Architect
      </h1>
      <div
        aria-hidden="true"
        className="relative z-10 w-36 sm:w-44 h-[2px] rounded-full bg-line overflow-hidden"
      >
        <div className="w-full h-full bg-ink/80 animate-loader-fill" />
      </div>
    </div>
  );
}
