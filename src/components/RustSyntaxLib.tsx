import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  RUST_SYNTAX_GROUPS,
  RUST_SYNTAX_TOPICS,
} from '../data/rustSyntaxLib';
import { useApp } from '../state/AppContext';
import { CodeBlock } from './CodeBlock';
import { InlineText } from './InlineText';
import { Button } from './ui';

/**
 * W3Schools-style interactive Rust Syntax Learning Library.
 * Features a categorized left chapter rail, concise syntax signature,
 * annotated example, editable "Try It Yourself" runner with deterministic
 * token/syntax verification, key rules, and Previous/Next chapter controls.
 */
export function RustSyntaxLib({ query }: { query: string }) {
  const { prefs } = useApp();
  const [selectedId, setSelectedId] = useState(RUST_SYNTAX_TOPICS[0].id);
  const [codeValue, setCodeValue] = useState(RUST_SYNTAX_TOPICS[0].tryItStarter);
  const [runResult, setRunResult] = useState<{
    passed: boolean;
    output: string;
    message: string;
  } | null>(null);
  const [hintOpen, setHintOpen] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredTopics = RUST_SYNTAX_TOPICS.filter((t) => {
    if (!normalizedQuery) return true;
    return (
      t.title.toLowerCase().includes(normalizedQuery) ||
      t.syntax.toLowerCase().includes(normalizedQuery) ||
      t.summary.toLowerCase().includes(normalizedQuery) ||
      t.group.toLowerCase().includes(normalizedQuery)
    );
  });

  const activeIdx = Math.max(
    0,
    filteredTopics.findIndex((t) => t.id === selectedId)
  );
  const activeTopic = filteredTopics[activeIdx] || filteredTopics[0] || RUST_SYNTAX_TOPICS[0];

  useEffect(() => {
    setCodeValue(activeTopic.tryItStarter);
    setRunResult(null);
    setHintOpen(false);
  }, [activeTopic.id, activeTopic.tryItStarter]);

  const handleRun = () => {
    const missing = activeTopic.tryItCheckTokens.filter(
      (tok) => !codeValue.includes(tok)
    );
    if (missing.length === 0) {
      setRunResult({
        passed: true,
        output: activeTopic.sampleOutput,
        message: 'Deterministic check passed — expected syntax patterns verified.',
      });
    } else {
      setRunResult({
        passed: false,
        output: `check failed · missing pattern: ${missing.join(', ')}`,
        message: `Include ${missing.map((m) => `\`${m}\``).join(' and ')} to satisfy this chapter check.`,
      });
    }
  };

  if (filteredTopics.length === 0) {
    return (
      <p className="py-12 text-center text-[13.5px] text-ink-secondary">
        No Rust syntax chapters match &ldquo;{query}&rdquo;.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] gap-6 items-start animate-enter">
      {/* Left W3Schools-style categorized chapter rail */}
      <aside
        aria-label="Rust syntax chapters"
        className="border border-line rounded-[var(--radius-card)] bg-elevated/85 backdrop-blur-md p-3 space-y-4 lg:sticky lg:top-18 max-h-[340px] lg:max-h-[calc(100vh-6rem)] overflow-y-auto"
      >
        {RUST_SYNTAX_GROUPS.map((group) => {
          const items = filteredTopics.filter((t) => t.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group} className="space-y-1">
              <p className="px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
                {group}
              </p>
              <div className="space-y-0.5">
                {items.map((topic) => {
                  const active = topic.id === activeTopic.id;
                  const globalIdx = RUST_SYNTAX_TOPICS.findIndex((x) => x.id === topic.id) + 1;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setSelectedId(topic.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full px-2.5 py-1.5 rounded-[7px] text-left text-[12.5px] flex items-center gap-2 cursor-pointer transition-colors ${
                        active
                          ? 'bg-accent-soft text-accent font-semibold'
                          : 'text-ink-secondary hover:text-ink hover:bg-hover/70 font-medium'
                      }`}
                    >
                      <span className="font-mono-code text-[10.5px] opacity-65 tabular-nums w-4 shrink-0">
                        {String(globalIdx).padStart(2, '0')}
                      </span>
                      <span className="truncate">{topic.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </aside>

      {/* Main chapter reading + Try It Yourself stage */}
      <article
        key={activeTopic.id}
        className="border border-line rounded-[var(--radius-panel)] liquid-glass-panel p-5 sm:p-7 space-y-6 animate-reveal"
      >
        <div className="space-y-2 border-b border-line pb-5">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-accent">
            {activeTopic.group} · Chapter {RUST_SYNTAX_TOPICS.findIndex((x) => x.id === activeTopic.id) + 1} of {RUST_SYNTAX_TOPICS.length}
          </p>
          <h2 className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.025em] text-ink">
            {activeTopic.title}
          </h2>
          <p className="text-[14.5px] leading-[1.68] text-ink-secondary max-w-2xl">
            <InlineText text={activeTopic.summary} />
          </p>
        </div>

        {/* Syntax signature strip */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Syntax signature
          </p>
          <div className="px-4 py-3 rounded-[var(--radius-control)] border border-line bg-subtle font-mono-code text-[12.5px] text-ink overflow-x-auto">
            {activeTopic.syntax}
          </div>
        </div>

        {/* Annotated Example */}
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Example
          </p>
          <CodeBlock
            title={`${activeTopic.id}.rs`}
            language="rust"
            code={activeTopic.exampleCode}
            fontSize={prefs.editorFontSize}
          />
        </div>

        {/* Key rules */}
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            Key rules
          </p>
          <ul className="divide-y divide-line border border-line rounded-[var(--radius-card)] bg-subtle/35">
            {activeTopic.keyRules.map((rule, rIdx) => (
              <li
                key={rIdx}
                className="px-4 py-2.5 text-[13px] leading-[1.55] text-ink-secondary flex items-start gap-2.5"
              >
                <span className="font-mono-code text-[11px] text-accent mt-0.5 shrink-0">
                  {rIdx + 1}.
                </span>
                <span>
                  <InlineText text={rule} />
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* W3Schools-style Try It Yourself sandbox */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-accent">
                Try it yourself
              </p>
              <p className="text-[12px] text-ink-muted">
                Edit the snippet and run deterministic static verification (not live rustc).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCodeValue(activeTopic.tryItStarter);
                  setRunResult(null);
                }}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-[7px] text-[12px] font-medium text-ink-muted hover:text-ink hover:bg-hover cursor-pointer apple-press"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Reset</span>
              </button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleRun}
                className="liquid-glass-btn"
              >
                <Play className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Run check</span>
              </Button>
            </div>
          </div>

          <textarea
            value={codeValue}
            onChange={(e) => setCodeValue(e.target.value)}
            rows={6}
            spellCheck={false}
            aria-label={`Interactive Rust editor for ${activeTopic.title}`}
            className="w-full p-4 rounded-[var(--radius-card)] border border-line bg-subtle font-mono-code text-[13px] leading-[1.6] text-ink outline-none focus:border-accent transition-colors resize-y"
          />

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setHintOpen((h) => !h)}
              className="inline-flex items-center gap-1.5 text-[12.5px] text-ink-muted hover:text-ink cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>{hintOpen ? 'Hide hint' : 'Show hint'}</span>
            </button>
            <span className="text-[11.5px] font-mono-code text-ink-muted">
              Expected: {activeTopic.tryItExpected}
            </span>
          </div>

          {hintOpen && (
            <p className="text-[12.5px] text-ink-secondary pl-3 border-l-2 border-accent/60 animate-reveal">
              <InlineText text={activeTopic.tryItHint} />
            </p>
          )}

          {runResult && (
            <div
              role="status"
              aria-live="polite"
              className={`p-3.5 rounded-[var(--radius-card)] space-y-1.5 animate-reveal ${
                runResult.passed ? 'glass-verdict-correct' : 'glass-verdict-wrong'
              }`}
            >
              <div
                className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${
                  runResult.passed ? 'text-success' : 'text-danger'
                }`}
              >
                {runResult.passed ? (
                  <CheckCircle2 className="w-4 h-4 animate-glass-icon" strokeWidth={2} />
                ) : (
                  <AlertCircle className="w-4 h-4 animate-glass-icon" strokeWidth={2} />
                )}
                <span>{runResult.passed ? 'Output verified' : 'Check needs adjustment'}</span>
              </div>
              <pre className="font-mono-code text-[12px] text-ink overflow-x-auto">
                {runResult.output}
              </pre>
              <p className="text-[12.5px] text-ink-secondary">
                <InlineText text={runResult.message} />
              </p>
            </div>
          )}
        </div>

        {/* Previous / Next chapter navigation */}
        <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
          <Button
            variant="secondary"
            size="sm"
            disabled={activeIdx <= 0}
            onClick={() => setSelectedId(filteredTopics[Math.max(0, activeIdx - 1)].id)}
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Previous</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={activeIdx >= filteredTopics.length - 1}
            onClick={() =>
              setSelectedId(
                filteredTopics[Math.min(filteredTopics.length - 1, activeIdx + 1)].id
              )
            }
          >
            <span>Next chapter</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </Button>
        </div>
      </article>
    </div>
  );
}
