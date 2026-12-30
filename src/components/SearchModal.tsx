import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Compass, Search, Terminal, X } from 'lucide-react';
import { ALL_LESSONS } from '../data/curriculum';
import { CONCEPTS_INDEX } from '../data/conceptsIndex';
import { RUST_SYNTAX_TOPICS } from '../data/rustSyntaxLib';
import { searchKnowledge } from '../engine/search';
import { useApp } from '../state/AppContext';
import type { TrackId } from '../types/learning';

export function SearchModal() {
  const { searchOpen, setSearchOpen, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [track, setTrack] = useState<TrackId | 'all'>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const base = searchKnowledge(query, ALL_LESSONS, CONCEPTS_INDEX, track);
    if (track !== 'all' && track !== 'rust') return base;
    const q = query.trim().toLowerCase();
    const syntaxMatches = q
      ? RUST_SYNTAX_TOPICS.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.syntax.toLowerCase().includes(q) ||
            t.group.toLowerCase().includes(q)
        ).slice(0, 5)
      : RUST_SYNTAX_TOPICS.slice(0, 2);

    const mapped = syntaxMatches.map((t) => ({
      id: t.id,
      kind: 'syntax' as const,
      title: t.title,
      subtitle: `Syntax Lab · ${t.group}`,
      track: 'rust' as TrackId,
      lessonId: undefined as string | undefined,
    }));
    return [...base, ...mapped];
  }, [query, track]);

  useEffect(() => {
    if (searchOpen) {
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [searchOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, track]);

  if (!searchOpen) return null;

  const openResult = (idx: number) => {
    const item = results[idx];
    if (!item) return;
    if (item.kind === 'syntax') {
      navigate({ page: 'reference', tab: 'syntax' });
    } else if (item.lessonId) {
      navigate({ page: 'lesson', lessonId: item.lessonId });
    } else {
      navigate({ page: 'reference' });
    }
    setSearchOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-4 sm:pt-[10vh] px-3 sm:px-4 bg-black/40 backdrop-blur-[2px] animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Search curriculum and reference"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-elevated border border-line rounded-[var(--radius-panel)] overflow-hidden popover-shadow animate-dialog max-h-[88dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 h-12 border-b border-line">
          <Search className="w-[18px] h-[18px] text-ink-muted shrink-0" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(results.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && results.length > 0) {
                e.preventDefault();
                openResult(activeIndex);
              }
            }}
            placeholder="Search Rust, ROS 2, topics, errors, or lessons..."
            className="flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-muted outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="p-1.5 text-ink-muted hover:text-ink rounded-[6px] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex items-center gap-1 px-4 py-2 border-b border-line bg-subtle/50 overflow-x-auto">
          {(['all', 'rust', 'ros2', 'integrated'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTrack(t)}
              className={`px-2.5 h-7 rounded-[7px] text-[12px] font-medium whitespace-nowrap cursor-pointer apple-press ${
                track === t
                  ? 'bg-elevated text-ink border border-line thumb-shadow'
                  : 'text-ink-secondary hover:text-ink hover:bg-hover/60 border border-transparent'
              }`}
            >
              {t === 'all' ? 'All Tracks' : t === 'rust' ? 'Rust' : t === 'ros2' ? 'ROS 2' : 'Integrated'}
            </button>
          ))}
        </div>

        <div className="max-h-[52vh] overflow-y-auto py-1.5">
          {results.length === 0 ? (
            <div className="py-10 px-6 text-center text-[13.5px] text-ink-secondary">
              No matching lessons or technical concepts found for "{query}".
            </div>
          ) : (
            results.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => openResult(idx)}
                  className={`w-full flex items-center gap-3 px-4 py-3 sm:py-2.5 text-left transition-all duration-150 cursor-pointer active:scale-[0.992] ${
                    selected ? 'bg-hover' : ''
                  }`}
                >
                  {item.kind === 'lesson' ? (
                    <BookOpen className="w-[18px] h-[18px] text-ink-muted shrink-0" strokeWidth={1.75} />
                  ) : item.kind === 'syntax' ? (
                    <Terminal className="w-[18px] h-[18px] text-accent shrink-0" strokeWidth={1.75} />
                  ) : (
                    <Compass className="w-[18px] h-[18px] text-ink-muted shrink-0" strokeWidth={1.75} />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-[13.5px] font-medium text-ink truncate">{item.title}</div>
                    <div className="text-[12px] text-ink-muted truncate">
                      {item.track === 'rust' ? 'Rust' : item.track === 'ros2' ? 'ROS 2' : 'Integrated'} · {item.subtitle}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-ink-muted shrink-0" strokeWidth={1.75} />
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between px-4 h-9 border-t border-line bg-subtle/40 text-[11.5px] text-ink-muted">
          <span>Use arrow keys to navigate · Enter to open</span>
          <span className="tabular-nums">{results.length} results</span>
        </div>
      </div>
    </div>
  );
}
