import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  ChevronDown,
  FileCode2,
  Layers,
  RotateCw,
  Search,
  Shuffle,
  Terminal,
} from 'lucide-react';
import { CONCEPTS_INDEX } from '../data/conceptsIndex';
import { CHEAT_SHEETS, FLASHCARDS } from '../data/studyDeck';
import { RUST_SYNTAX_TOPICS } from '../data/rustSyntaxLib';
import { useApp } from '../state/AppContext';
import type { TrackId } from '../types/learning';
import { Button, PageHeader, SegmentedTabs } from '../components/ui';
import { CodeBlock } from '../components/CodeBlock';
import { InlineText } from '../components/InlineText';
import { RustSyntaxLib } from '../components/RustSyntaxLib';

type RefTab = 'glossary' | 'cheatsheet' | 'slides' | 'syntax';

export function ReferencePage({ initialTab }: { initialTab?: RefTab }) {
  const { navigate, prefs } = useApp();
  const [tab, setTab] = useState<RefTab>(initialTab || 'glossary');
  const [query, setQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState<TrackId | 'all'>('all');
  const [sortAsc, setSortAsc] = useState(true);

  // Flashcard deck state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = CONCEPTS_INDEX.filter((item) => {
      if (trackFilter !== 'all' && item.track !== trackFilter) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });
    return filtered.sort((a, b) =>
      sortAsc ? a.term.localeCompare(b.term) : b.term.localeCompare(a.term)
    );
  }, [query, trackFilter, sortAsc]);

  const sheets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEAT_SHEETS.filter((s) => {
      if (trackFilter !== 'all' && s.track !== trackFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q)
      );
    });
  }, [query, trackFilter]);

  const deck = useMemo(() => {
    const list = FLASHCARDS.filter(
      (c) => trackFilter === 'all' || c.track === trackFilter
    );
    if (shuffleSeed === 0) return list;
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (shuffleSeed * (i + 7) + 13) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [trackFilter, shuffleSeed]);

  const activeCard = deck[cardIdx % Math.max(1, deck.length)];

  useEffect(() => {
    setCardIdx(0);
    setFlipped(false);
  }, [trackFilter, shuffleSeed]);

  useEffect(() => {
    if (tab !== 'slides' || deck.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'ArrowRight') {
        setFlipped(false);
        setCardIdx((i) => (i + 1) % deck.length);
      } else if (e.key === 'ArrowLeft') {
        setFlipped(false);
        setCardIdx((i) => (i - 1 + deck.length) % deck.length);
      } else if (e.key === ' ') {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, deck.length]);

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Glossary · Cheat Sheets · Slide Cards · Rust Syntax Lab"
        title="Reference"
        description="Search Rust invariants, production crates, ROS 2 compatibility, W3Schools-style interactive Rust syntax chapters, copyable cheat sheets, and slide cards."
      />

      <div data-tour="reference-tabs" className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SegmentedTabs<RefTab>
          ariaLabel="Reference sections"
          activeId={tab}
          onChange={(t) => {
            setTab(t);
            navigate({ page: 'reference', tab: t }, { replace: true });
          }}
          items={[
            {
              id: 'syntax',
              label: 'Syntax Lab',
              shortLabel: 'Syntax',
              icon: <Terminal className="w-4 h-4" strokeWidth={1.75} />,
              count: RUST_SYNTAX_TOPICS.length,
            },
            {
              id: 'glossary',
              label: 'Glossary',
              icon: <BookMarked className="w-4 h-4" strokeWidth={1.75} />,
              count: CONCEPTS_INDEX.length,
            },
            {
              id: 'cheatsheet',
              label: 'Cheat Sheets',
              shortLabel: 'Cheats',
              icon: <FileCode2 className="w-4 h-4" strokeWidth={1.75} />,
              count: CHEAT_SHEETS.length,
            },
            {
              id: 'slides',
              label: 'Slide Cards',
              shortLabel: 'Slides',
              icon: <Layers className="w-4 h-4" strokeWidth={1.75} />,
              count: FLASHCARDS.length,
            },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          {tab !== 'slides' && (
            <div className="relative flex-1 sm:flex-none sm:w-56">
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tab === 'syntax' ? 'Filter Rust chapters...' : 'Filter entries...'}
                aria-label="Filter reference entries"
                className="w-full h-9 pl-9 pr-3 rounded-[var(--radius-control)] border border-line bg-elevated text-[13px] text-ink placeholder:text-ink-muted outline-none focus:border-accent transition-colors"
              />
            </div>
          )}

          {tab !== 'syntax' && (
            <div className="relative">
              <select
                aria-label="Filter by track"
                value={trackFilter}
                onChange={(e) => setTrackFilter(e.target.value as TrackId | 'all')}
                className="appearance-none h-9 pl-3 pr-8 rounded-[var(--radius-control)] border border-line hover:border-line-strong bg-elevated text-[13px] font-medium text-ink outline-none focus:border-accent transition-colors cursor-pointer"
              >
                <option value="all">All tracks</option>
                <option value="rust">Rust</option>
                <option value="ros2">ROS 2</option>
                <option value="integrated">Integrated</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-ink-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" strokeWidth={2} />
            </div>
          )}

          {tab === 'glossary' && (
            <button
              type="button"
              onClick={() => setSortAsc((s) => !s)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--radius-control)] border border-line bg-elevated text-[13px] font-medium text-ink-secondary hover:text-ink hover:bg-hover hover:border-line-strong cursor-pointer whitespace-nowrap apple-press"
            >
              <ArrowDownUp className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{sortAsc ? 'A–Z' : 'Z–A'}</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 0: W3SCHOOLS-STYLE RUST SYNTAX LAB */}
      {tab === 'syntax' && <RustSyntaxLib query={query} />}

      {/* TAB 1: GLOSSARY */}
      {tab === 'glossary' && (
        <div key="ref-glossary" className="border border-line rounded-[var(--radius-card)] bg-elevated overflow-x-auto animate-enter">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-line bg-subtle/60 text-[12px] font-medium text-ink-muted">
                <th className="py-2.5 px-4">Term / Package</th>
                <th className="py-2.5 px-4">Track</th>
                <th className="py-2.5 px-4">Tier</th>
                <th className="py-2.5 px-4">Humble / Iron / Jazzy</th>
                <th className="py-2.5 px-4">Summary</th>
                <th className="py-2.5 px-4 text-right">Lesson</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-[13px]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-ink-secondary">
                    No reference entries match "{query}".
                  </td>
                </tr>
              ) : (
                rows.map((item) => (
                  <tr key={item.id} className="hover:bg-hover/45 transition-colors duration-150">
                    <td className="py-3 px-4 font-medium text-ink align-top">
                      <div>{item.term}</div>
                      <div className="text-[11.5px] text-ink-muted font-normal mt-0.5">
                        {item.category}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-ink-secondary align-top whitespace-nowrap">
                      {item.track === 'rust'
                        ? 'Rust'
                        : item.track === 'ros2'
                        ? 'ROS 2'
                        : 'Integrated'}
                    </td>
                    <td className="py-3 px-4 text-ink-secondary capitalize align-top whitespace-nowrap">
                      {item.stability || 'Language'}
                    </td>
                    <td className="py-3 px-4 text-ink-muted align-top whitespace-nowrap text-[12px]">
                      {item.humble
                        ? `${item.humble} · ${item.iron} · ${item.jazzy}`
                        : 'Stable Rust'}
                    </td>
                    <td className="py-3 px-4 text-ink-secondary align-top max-w-sm">
                      <InlineText text={item.summary} />
                      {item.syntax && (
                        <div className="mt-1 font-mono-code text-[11.5px] text-ink-muted">
                          {item.syntax}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right align-top whitespace-nowrap">
                      {item.relatedLessonId ? (
                        <button
                          type="button"
                          onClick={() =>
                            navigate({ page: 'lesson', lessonId: item.relatedLessonId! })
                          }
                          className="group inline-flex items-center gap-1 text-[12.5px] font-medium text-accent hover:text-accent-hover cursor-pointer apple-press"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.75} />
                        </button>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: CHEAT SHEETS */}
      {tab === 'cheatsheet' && (
        <div key="ref-cheats" className="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-enter">
          {sheets.length === 0 ? (
            <p className="col-span-full py-10 text-center text-[13.5px] text-ink-secondary">
              No cheat sheets match "{query}".
            </p>
          ) : (
            sheets.map((sheet) => (
              <article
                key={sheet.id}
                className="p-5 rounded-[var(--radius-card)] border border-line bg-elevated space-y-3 apple-hover-lift"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                      {sheet.track === 'rust' ? 'Rust' : sheet.track === 'ros2' ? 'ROS 2' : 'Integrated'}
                    </p>
                    <h2 className="mt-0.5 text-[15.5px] font-semibold text-ink">
                      {sheet.title}
                    </h2>
                    <p className="mt-1 text-[13px] text-ink-secondary">
                      {sheet.summary}
                    </p>
                  </div>
                </div>
                <CodeBlock
                  title={sheet.language}
                  language={sheet.language}
                  code={sheet.code}
                  fontSize={prefs.editorFontSize}
                />
              </article>
            ))
          )}
        </div>
      )}

      {/* TAB 3: SLIDE CARDS (Interactive Flashcard Deck) */}
      {tab === 'slides' && activeCard && (
        <div key="ref-slides" className="max-w-xl mx-auto pt-2 space-y-5 animate-enter">
          <div className="flex items-center justify-between text-[12.5px] text-ink-muted tabular-nums">
            <span>
              Card {(cardIdx % deck.length) + 1} of {deck.length} · {activeCard.category}
            </span>
            <button
              type="button"
              onClick={() => setShuffleSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 text-ink-secondary hover:text-ink cursor-pointer apple-press"
            >
              <Shuffle className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Shuffle</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            aria-label={flipped ? 'Show front of card' : 'Flip card to reveal explanation'}
            className="w-full min-h-[290px] p-7 sm:p-9 rounded-[var(--radius-panel)] border border-line bg-elevated hover:border-line-strong text-left flex flex-col justify-between cursor-pointer apple-hover-lift transition-all duration-200"
          >
            <div className="flex items-center justify-between text-[11.5px] font-semibold uppercase tracking-[0.06em] text-accent">
              <span>{flipped ? 'Explanation & Use Case' : activeCard.track}</span>
              <span className="inline-flex items-center gap-1 text-ink-muted font-medium normal-case tracking-normal">
                <RotateCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>{flipped ? 'Flip back' : 'Tap or Space'}</span>
              </span>
            </div>

            {!flipped ? (
              <div key={`front-${activeCard.id}`} className="py-6 space-y-4 animate-reveal">
                <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] leading-[1.2] text-ink">
                  <InlineText text={activeCard.front} />
                </h2>
                <div className="p-3.5 rounded-[var(--radius-control)] bg-subtle border border-line font-mono-code text-[12.5px] text-ink-secondary overflow-x-auto whitespace-pre-wrap">
                  {activeCard.syntax}
                </div>
              </div>
            ) : (
              <div key={`back-${activeCard.id}`} className="py-6 space-y-4 animate-reveal">
                <p className="text-[16px] leading-[1.65] text-ink">
                  <InlineText text={activeCard.back} />
                </p>
                <div className="pt-3 border-t border-line">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-muted mb-1">
                    Robotics use case
                  </p>
                  <p className="text-[13.5px] leading-[1.55] text-ink-secondary">
                    <InlineText text={activeCard.useCase} />
                  </p>
                </div>
              </div>
            )}

            <div className="text-[12px] text-ink-muted">
              Use ← / → arrow keys to step through cards
            </div>
          </button>

          <div className="flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i - 1 + deck.length) % deck.length);
              }}
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
              <span>Previous</span>
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i + 1) % deck.length);
              }}
            >
              <span>Next card</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
