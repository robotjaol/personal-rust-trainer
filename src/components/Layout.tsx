import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  BookOpen,
  Code2,
  Compass,
  Cpu,
  FolderKanban,
  Home,
  Keyboard,
  Library,
  Menu,
  Moon,
  Pin,
  PinOff,
  RotateCcw,
  Search,
  Settings,
  Shuffle,
  Sun,
  X,
} from 'lucide-react';
import { useApp } from '../state/AppContext';
import type { AppRoute } from '../types/learning';
import { BrandMark, ToastContainer } from './ui';
import { SearchModal } from './SearchModal';
import { ShortcutsModal } from './ShortcutsModal';
import { GuidedTour } from './GuidedTour';

interface NavEntry {
  id: string;
  label: string;
  shortLabel: string;
  route: AppRoute;
  icon: ReactNode;
  match: (r: AppRoute) => boolean;
}

const PIN_STORAGE_KEY = 'lattice.sidebarPinned';

export function AppShell({ children }: { children: ReactNode }) {
  const {
    route,
    navigate,
    dueReviewCount,
    progress,
    setSearchOpen,
    setShortcutsOpen,
    setTourOpen,
    sidebarOpen,
    setSidebarOpen,
    resolvedTheme,
    updatePrefs,
    toasts,
    dismissToast,
  } = useApp();

  const [scrolled, setScrolled] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(PIN_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [sidebarFocused, setSidebarFocused] = useState(false);
  const leaveTimerRef = useRef<number | null>(null);

  const sidebarExpanded = sidebarPinned || sidebarHovered || sidebarFocused;

  const togglePin = () => {
    setSidebarPinned((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(PIN_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };

  const handleSidebarEnter = () => {
    if (leaveTimerRef.current) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setSidebarHovered(true);
  };

  const handleSidebarLeave = () => {
    if (leaveTimerRef.current) window.clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = window.setTimeout(() => {
      setSidebarHovered(false);
    }, 90);
  };

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current) window.clearTimeout(leaveTimerRef.current);
    };
  }, []);

  const sidebarNavRef = useRef<HTMLElement>(null);
  const sidebarBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [navPill, setNavPill] = useState<{ top: number; height: number; ready: boolean }>({
    top: 0,
    height: 36,
    ready: false,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: NavEntry[] = [
    {
      id: 'overview',
      label: 'Overview',
      shortLabel: 'Home',
      route: { page: 'overview' },
      icon: <Home className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      match: (r) => r.page === 'overview',
    },
    {
      id: 'paths',
      label: 'Learning Paths',
      shortLabel: 'Paths',
      route: { page: 'paths' },
      icon: <BookOpen className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      match: (r) => r.page === 'paths' || r.page === 'lesson',
    },
    {
      id: 'practice',
      label: 'Practice Drills',
      shortLabel: 'Drills',
      route: { page: 'practice' },
      icon: <Shuffle className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      match: (r) => r.page === 'practice',
    },
    {
      id: 'projects',
      label: 'Mini Projects',
      shortLabel: 'Projects',
      route: { page: 'projects' },
      icon: <FolderKanban className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      match: (r) => r.page === 'projects',
    },
    {
      id: 'review',
      label: 'Adaptive Review',
      shortLabel: 'Review',
      route: { page: 'review' },
      icon: <RotateCcw className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      match: (r) => r.page === 'review',
    },
    {
      id: 'code-lab',
      label: 'Code Laboratory',
      shortLabel: 'Code',
      route: { page: 'code-lab' },
      icon: <Code2 className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      match: (r) => r.page === 'code-lab',
    },
    {
      id: 'ros2-lab',
      label: 'ROS 2 Laboratory',
      shortLabel: 'ROS 2',
      route: { page: 'ros2-lab' },
      icon: <Cpu className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      match: (r) => r.page === 'ros2-lab',
    },
    {
      id: 'reference',
      label: 'Reference',
      shortLabel: 'Ref',
      route: { page: 'reference' },
      icon: <Library className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      match: (r) => r.page === 'reference',
    },
    {
      id: 'settings',
      label: 'Settings',
      shortLabel: 'Settings',
      route: { page: 'settings' },
      icon: <Settings className="w-[18px] h-[18px]" strokeWidth={1.75} />,
      match: (r) => r.page === 'settings',
    },
  ];

  const activeNavId = navItems.find((n) => n.match(route))?.id ?? 'overview';
  const mobileTabs = navItems.slice(0, 5);
  const activeMobileIdx = Math.max(
    0,
    mobileTabs.findIndex((n) => n.match(route))
  );
  const showMobileIndicator = mobileTabs.some((n) => n.match(route));

  const measureNavPill = useCallback(() => {
    const el = sidebarBtnRefs.current[activeNavId];
    if (!el) return;
    setNavPill({
      top: el.offsetTop,
      height: el.offsetHeight,
      ready: true,
    });
  }, [activeNavId]);

  useLayoutEffect(() => {
    if (route.page === 'lesson') return;
    measureNavPill();
  }, [measureNavPill, route.page, sidebarExpanded]);

  useEffect(() => {
    if (route.page === 'lesson') return;
    const navEl = sidebarNavRef.current;
    if (!navEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measureNavPill);
    ro.observe(navEl);
    return () => ro.disconnect();
  }, [measureNavPill, route.page]);

  // Full-screen focused Duolingo-inspired session layout during active lessons
  if (route.page === 'lesson') {
    return (
      <div className="min-h-screen bg-canvas text-ink flex flex-col">
        <div key={`lesson-${route.lessonId}`} className="flex-1 flex flex-col animate-enter">
          {children}
        </div>
        <SearchModal />
        <ShortcutsModal />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  const renderSidebarButton = (item: NavEntry) => {
    const active = item.match(route);
    return (
      <button
        key={item.id}
        ref={(el) => {
          sidebarBtnRefs.current[item.id] = el;
        }}
        type="button"
        onClick={() => navigate(item.route)}
        aria-current={active ? 'page' : undefined}
        aria-label={item.label}
        className={`group relative z-10 w-full flex items-center h-9 rounded-[var(--radius-control)] text-[13.5px] font-medium cursor-pointer whitespace-nowrap transition-colors duration-200 active:scale-[0.975] ${
          active
            ? 'text-accent'
            : 'text-ink-secondary hover:text-ink hover:bg-hover/70'
        }`}
      >
        {/* Crisp floating micro-tooltip for collapsed icon state */}
        {!sidebarExpanded && (
          <span
            role="tooltip"
            className="pointer-events-none fixed left-[72px] z-50 px-2.5 py-1 rounded-[6px] bg-ink text-canvas text-[11.5px] font-medium shadow-md opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150"
          >
            {item.label}
          </span>
        )}
        {/* Fixed 40px optical axis keeps every icon stationary during rail collapse/expand */}
        <span className="relative w-10 h-9 flex items-center justify-center shrink-0">
          <span
            className={`transition-transform duration-200 ${
              active
                ? 'scale-105'
                : 'group-hover:scale-110 group-hover:-translate-y-[0.5px]'
            }`}
          >
            {item.icon}
          </span>
          {item.id === 'review' && dueReviewCount > 0 && !sidebarExpanded && (
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-accent animate-icon-pop"
            />
          )}
        </span>

        <span
          className={`apple-sidebar-label flex-1 text-left truncate pr-1 ${
            sidebarExpanded
              ? 'opacity-100 translate-x-0 delay-75'
              : 'opacity-0 -translate-x-1.5 pointer-events-none'
          }`}
        >
          {item.label}
        </span>

        {item.id === 'review' && dueReviewCount > 0 && (
          <span
            className={`apple-sidebar-label pr-3 text-[11.5px] font-semibold tabular-nums text-accent shrink-0 ${
              sidebarExpanded ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {dueReviewCount}
          </span>
        )}
      </button>
    );
  };

  const renderDrawerButton = (item: NavEntry) => {
    const active = item.match(route);
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => navigate(item.route)}
        aria-current={active ? 'page' : undefined}
        className={`w-full flex items-center gap-3 h-10 px-3 rounded-[var(--radius-control)] text-[14px] font-medium cursor-pointer whitespace-nowrap transition-colors duration-200 active:scale-[0.985] ${
          active
            ? 'bg-accent-soft text-accent'
            : 'text-ink-secondary hover:text-ink hover:bg-hover/70'
        }`}
      >
        <span className="shrink-0">{item.icon}</span>
        <span className="truncate flex-1 text-left">{item.label}</span>
        {item.id === 'review' && dueReviewCount > 0 && (
          <span className="text-[12px] font-semibold tabular-nums text-accent">
            {dueReviewCount}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Compact sticky top bar with whisper-quiet scroll elevation */}
      <header
        className={`sticky top-0 z-30 h-13 border-b flex items-center justify-between gap-4 px-4 lg:px-5 shrink-0 transition-[background-color,border-color,box-shadow] duration-250 ease-out ${
          scrolled
            ? 'bg-canvas/85 backdrop-blur-xl border-line shadow-[0_1px_0_rgba(14,17,22,0.03)]'
            : 'bg-canvas/98 border-line/70'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 -ml-2 rounded-[var(--radius-control)] text-ink-secondary hover:text-ink hover:bg-hover cursor-pointer apple-press"
          >
            <Menu className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'overview' })}
            className="group inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.02em] text-ink whitespace-nowrap shrink-0 cursor-pointer apple-press"
          >
            <span className="inline-flex transition-transform duration-300 ease-out group-hover:scale-105 group-hover:-rotate-3">
              <BrandMark size={24} />
            </span>
            <span className="transition-opacity duration-200 group-hover:opacity-80">robotjaol-rust</span>
          </button>
        </div>

        <button
          type="button"
          data-tour="search"
          onClick={() => setSearchOpen(true)}
          aria-label="Search curriculum"
          className="group hidden sm:flex items-center gap-2.5 h-8 w-full max-w-xs px-3 rounded-[var(--radius-control)] bg-subtle/80 border border-line text-[13px] text-ink-muted hover:text-ink hover:bg-elevated hover:border-line-strong hover:shadow-[0_4px_14px_-8px_rgba(14,17,22,0.14)] cursor-pointer apple-press"
        >
          <Search
            className="w-[15px] h-[15px] shrink-0 transition-transform duration-200 group-hover:scale-110"
            strokeWidth={1.75}
          />
          <span className="flex-1 text-left truncate">Search lessons and concepts</span>
          <span className="font-mono-code text-[11px] text-ink-muted shrink-0 inline-flex items-center gap-1 transition-colors group-hover:text-ink-secondary">
            <span>/</span>
            <span aria-hidden="true" className="opacity-45">·</span>
            <span>⌘K</span>
          </span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Open search"
            className="sm:hidden p-2 rounded-[var(--radius-control)] text-ink-secondary hover:text-ink hover:bg-hover cursor-pointer apple-press"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>
          <span className="hidden md:inline-flex items-center gap-2 text-[12.5px] text-ink-secondary tabular-nums whitespace-nowrap pr-2">
            <span key={`xp-${progress.xp}`} className="animate-icon-pop inline-block">
              {progress.xp} XP
            </span>
            <span aria-hidden="true" className="text-ink-muted">·</span>
            <span>{progress.streakDays}d streak</span>
          </span>
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            aria-label="Start guided tour"
            title="Guided tour"
            className="w-8 h-8 inline-flex items-center justify-center rounded-[var(--radius-control)] text-ink-secondary hover:text-accent hover:bg-hover cursor-pointer apple-press"
          >
            <Compass className="w-[17px] h-[17px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            data-tour="shortcuts"
            onClick={() => setShortcutsOpen(true)}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            className="hidden sm:inline-flex w-8 h-8 items-center justify-center rounded-[var(--radius-control)] text-ink-secondary hover:text-ink hover:bg-hover cursor-pointer apple-press"
          >
            <Keyboard className="w-[17px] h-[17px]" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() =>
              updatePrefs({ theme: resolvedTheme === 'dark' ? 'light' : 'dark' })
            }
            aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={resolvedTheme === 'dark' ? 'Light theme' : 'Dark theme'}
            className="group w-8 h-8 inline-flex items-center justify-center rounded-[var(--radius-control)] text-ink-secondary hover:text-ink hover:bg-hover cursor-pointer apple-press"
          >
            <span
              key={resolvedTheme}
              className="inline-flex animate-icon-pop transition-transform duration-300 group-hover:rotate-12"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-[18px] h-[18px]" strokeWidth={1.75} />
              ) : (
                <Moon className="w-[18px] h-[18px]" strokeWidth={1.75} />
              )}
            </span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-w-0">
        {/* Reserved spacer keeps main content rock-solid while unpinned rail expands over canvas */}
        <div
          aria-hidden="true"
          className={`hidden lg:block shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            sidebarPinned ? 'w-60' : 'w-16'
          }`}
        />

        {/* Desktop Auto-Collapsing & Auto-Expanding Navigation Rail */}
        <aside
          data-tour="sidebar"
          onMouseEnter={handleSidebarEnter}
          onMouseLeave={handleSidebarLeave}
          onFocusCapture={() => setSidebarFocused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setSidebarFocused(false);
            }
          }}
          aria-label="Sidebar navigation"
          className={`hidden lg:flex flex-col fixed left-0 top-13 bottom-0 z-20 border-r px-3 py-4 overflow-x-hidden overflow-y-auto apple-sidebar-rail ${
            sidebarExpanded
              ? sidebarPinned
                ? 'w-60 bg-subtle/40 border-line'
                : 'w-60 bg-canvas/94 backdrop-blur-xl border-line-strong/70 shadow-[12px_0_32px_-16px_rgba(14,17,22,0.16)] dark:shadow-[12px_0_36px_-16px_rgba(0,0,0,0.65)]'
              : 'w-16 bg-subtle/35 border-line'
          }`}
        >
          <nav
            ref={sidebarNavRef}
            aria-label="Primary navigation"
            className="relative space-y-1 flex-1"
          >
            {/* Gliding active background pill */}
            <div
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 rounded-[var(--radius-control)] bg-accent-soft pointer-events-none ${
                navPill.ready ? 'opacity-100 apple-nav-thumb' : 'opacity-0'
              }`}
              style={{
                transform: `translate3d(0, ${navPill.top}px, 0)`,
                height: `${navPill.height}px`,
              }}
            />

            {navItems.slice(0, 8).map(renderSidebarButton)}
            <div className="my-4 border-t border-line" />
            {renderSidebarButton(navItems[8])}
          </nav>

          {/* Subtle pin control & local-only notice */}
          <div className="pt-3 mt-4 border-t border-line flex flex-col gap-2">
            <button
              type="button"
              onClick={togglePin}
              aria-label={sidebarPinned ? 'Auto-collapse sidebar' : 'Pin sidebar open'}
              title={sidebarPinned ? 'Auto-collapse sidebar' : 'Pin sidebar open'}
              className="group w-full h-8 flex items-center rounded-[var(--radius-control)] text-[12px] font-medium text-ink-muted hover:text-ink hover:bg-hover/70 cursor-pointer overflow-hidden whitespace-nowrap transition-colors duration-200 active:scale-[0.975]"
            >
              <span className="w-10 h-8 flex items-center justify-center shrink-0">
                {sidebarPinned ? (
                  <PinOff className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" strokeWidth={1.75} />
                ) : (
                  <Pin className="w-4 h-4 transition-transform duration-200 group-hover:scale-110 group-hover:rotate-12" strokeWidth={1.75} />
                )}
              </span>
              <span
                className={`apple-sidebar-label truncate ${
                  sidebarExpanded
                    ? 'opacity-100 translate-x-0 delay-75'
                    : 'opacity-0 -translate-x-1.5 pointer-events-none'
                }`}
              >
                {sidebarPinned ? 'Auto-collapse' : 'Keep expanded'}
              </span>
            </button>

            <p
              className={`apple-sidebar-label px-2.5 text-[11.5px] leading-[1.45] text-ink-muted whitespace-nowrap overflow-hidden text-ellipsis ${
                sidebarExpanded ? 'opacity-100 delay-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              Local-only browser progress
            </p>
          </div>
        </aside>

        {/* Mobile slide-over drawer */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden flex bg-black/40 backdrop-blur-[2px] animate-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            onClick={() => setSidebarOpen(false)}
          >
            <div
              className="w-72 max-w-[82vw] h-full bg-canvas border-r border-line p-4 flex flex-col popover-shadow animate-drawer"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-4 mb-3 border-b border-line">
                <div className="inline-flex items-center gap-2.5 text-[15px] font-semibold">
                  <BrandMark size={22} />
                  <span>robotjaol-rust</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-[var(--radius-control)] text-ink-secondary hover:text-ink hover:bg-hover cursor-pointer apple-press"
                >
                  <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
                </button>
              </div>
              <nav aria-label="Mobile drawer navigation" className="space-y-1 flex-1">
                {navItems.map(renderDrawerButton)}
              </nav>
              <div className="pt-4 border-t border-line text-[12px] text-ink-muted tabular-nums">
                {progress.xp} XP · {progress.streakDays}-day streak
              </div>
            </div>
          </div>
        )}

        {/* Main content viewport */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-6 lg:py-9 pb-24 lg:pb-12">
          <div
            key={route.page}
            className="max-w-5xl mx-auto animate-enter"
          >
            {children}
          </div>
        </main>
      </div>

      {/* Mobile bottom tab bar with gliding hairline active indicator */}
      <nav
        aria-label="Mobile tab navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-canvas/90 backdrop-blur-xl border-t border-line pb-[env(safe-area-inset-bottom)]"
      >
        <div className="relative grid grid-cols-5">
          {showMobileIndicator && (
            <span
              aria-hidden="true"
              className="absolute top-0 left-0 w-1/5 flex justify-center pointer-events-none apple-mobile-indicator"
              style={{
                transform: `translate3d(${activeMobileIdx * 100}%, 0, 0)`,
              }}
            >
              <span className="w-8 h-[2px] rounded-full bg-accent" />
            </span>
          )}
          {mobileTabs.map((item) => {
            const active = item.match(route);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.route)}
                aria-current={active ? 'page' : undefined}
                className={`h-14 flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors duration-200 active:scale-[0.92] ${
                  active ? 'text-accent' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span className={`transition-transform duration-200 ${active ? 'scale-110 -translate-y-[1px]' : ''}`}>
                  {item.icon}
                </span>
                <span className="truncate max-w-full px-1">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <SearchModal />
      <ShortcutsModal />
      <GuidedTour />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
