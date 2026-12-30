import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Play,
  RotateCcw,
} from 'lucide-react';
import { CODE_LAB_TEMPLATES } from '../data/labTemplates';
import {
  analyzeRustSnippet,
  evaluateRustRules,
  type EvaluationResult,
} from '../engine/evaluator';
import { tokenizeLine } from '../utils/highlight';
import { useApp } from '../state/AppContext';
import { Button, PageHeader } from '../components/ui';
import { InlineText } from '../components/InlineText';

export function CodeLabPage({ initialTemplateId }: { initialTemplateId?: string }) {
  const { prefs, incrementLabStat, pushToast } = useApp();
  const initialTemplate =
    CODE_LAB_TEMPLATES.find((t) => t.id === initialTemplateId) || CODE_LAB_TEMPLATES[0];

  const [templateId, setTemplateId] = useState(initialTemplate.id);
  const [code, setCode] = useState(initialTemplate.code);
  const [mode, setMode] = useState<'guided' | 'exploratory'>('guided');
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [runKey, setRunKey] = useState(0);

  const template = useMemo(
    () => CODE_LAB_TEMPLATES.find((t) => t.id === templateId) || CODE_LAB_TEMPLATES[0],
    [templateId]
  );

  const lines = useMemo(() => code.split('\n'), [code]);

  const switchTemplate = (id: string) => {
    const next = CODE_LAB_TEMPLATES.find((t) => t.id === id);
    if (!next) return;
    setTemplateId(next.id);
    setCode(next.code);
    setResult(null);
  };

  const runAnalysis = () => {
    const nextResult =
      mode === 'guided'
        ? evaluateRustRules(code, template.rules)
        : analyzeRustSnippet(code);
    setResult(nextResult);
    setRunKey((k) => k + 1);
    incrementLabStat('codeChecksRun');
    pushToast(
      nextResult.passed
        ? 'Static checks passed.'
        : 'Static analysis found items to review.',
      nextResult.passed ? 'success' : 'warning'
    );
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Deterministic client-side analyzer"
        title="Code Laboratory"
        description="Inspect Rust and ROS 2 configuration snippets with structural delimiter checks, rule-based diagnostics, and line-level feedback."
      />

      {/* Explicit technical honesty banner — zero fabricated compiler claims */}
      <div className="p-4 border border-line rounded-[var(--radius-card)] bg-subtle/60 flex items-start gap-3 text-[13px] leading-[1.6] text-ink-secondary">
        <Info className="w-4 h-4 text-ink-muted mt-0.5 shrink-0" strokeWidth={1.75} />
        <div>
          <span className="font-medium text-ink">Execution mode: Static analysis only.</span>{' '}
          A genuine browser-hosted <span className="font-mono-code text-[12px]">rustc</span> + LLVM
          toolchain requires hundreds of megabytes of WebAssembly binaries and server-side compilation
          workers. In this frontend-only workspace, evaluations perform deterministic client-side
          pattern and syntax-structure checks rather than executing compiled machine code.
        </div>
      </div>

      {/* Controls toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2">
          <label htmlFor="template-select" className="text-[12.5px] text-ink-muted sr-only sm:not-sr-only">
            Exercise
          </label>
          <select
            id="template-select"
            value={templateId}
            onChange={(e) => switchTemplate(e.target.value)}
            className="h-10 sm:h-9 w-full sm:w-auto px-3 rounded-[var(--radius-control)] bg-elevated border border-line text-[13px] text-ink outline-none focus:border-accent transition-colors"
          >
            {CODE_LAB_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} ({t.language.toUpperCase()})
              </option>
            ))}
          </select>

          <select
            aria-label="Analysis mode"
            value={mode}
            onChange={(e) => {
              setMode(e.target.value as 'guided' | 'exploratory');
              setResult(null);
            }}
            className="h-10 sm:h-9 w-full sm:w-auto px-3 rounded-[var(--radius-control)] bg-elevated border border-line text-[13px] text-ink outline-none focus:border-accent transition-colors"
          >
            <option value="guided">Guided rubric check</option>
            <option value="exploratory">General snippet inspection</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" className="flex-1 sm:flex-none min-h-[40px] sm:min-h-0" onClick={copyCode}>
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-success animate-icon-pop" strokeWidth={1.75} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Copy</span>
              </>
            )}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="flex-1 sm:flex-none min-h-[40px] sm:min-h-0"
            onClick={() => {
              setCode(template.code);
              setResult(null);
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Reset</span>
          </Button>
          <Button variant="primary" size="sm" className="w-full sm:w-auto min-h-[40px] sm:min-h-0" onClick={runAnalysis}>
            <Play className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Analyze code</span>
          </Button>
        </div>
      </div>

      {/* Editor + Diagnostics split */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch">
        <div className="lg:col-span-3 border border-line rounded-[var(--radius-card)] bg-elevated flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 h-10 border-b border-line bg-subtle/50 text-[12px] text-ink-secondary">
            <span className="font-medium truncate">{template.title}</span>
            <span className="font-mono-code uppercase text-ink-muted shrink-0">
              {template.language}
            </span>
          </div>

          <div className="px-4 py-2.5 border-b border-line text-[12.5px] text-ink-secondary">
            <InlineText text={template.description} />
          </div>

          {/* Line-numbered editable source + live syntax preview */}
          <div className="grid grid-cols-1 divide-y divide-line flex-1">
            <div className="relative flex bg-canvas min-h-[220px]">
              <div
                aria-hidden="true"
                className="select-none py-3.5 pl-2 pr-3 text-right font-mono-code text-ink-muted/60 border-r border-line bg-subtle/40 tabular-nums shrink-0"
                style={{ fontSize: `${prefs.editorFontSize}px`, lineHeight: '1.6' }}
              >
                {lines.map((_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                aria-label="Editable source code buffer"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                spellCheck={false}
                className="flex-1 py-3.5 px-4 bg-transparent font-mono-code text-ink outline-none resize-y min-h-[220px]"
                style={{ fontSize: `${prefs.editorFontSize}px`, lineHeight: '1.6' }}
              />
            </div>

            <div className="bg-subtle/40 overflow-x-auto">
              <div className="px-4 py-1.5 text-[11.5px] font-medium text-ink-muted border-b border-line">
                Syntax preview
              </div>
              <pre
                className="py-3 px-4 font-mono-code m-0 min-w-max"
                style={{ fontSize: `${prefs.editorFontSize - 0.5}px`, lineHeight: '1.55' }}
              >
                {lines.map((line, i) => (
                  <div key={i}>
                    {tokenizeLine(line, template.language).map((tok, ti) => (
                      <span key={ti} className={tok.className}>
                        {tok.text}
                      </span>
                    ))}
                  </div>
                ))}
              </pre>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-2 border border-line rounded-[var(--radius-card)] bg-elevated flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 h-10 border-b border-line bg-subtle/50">
            <span className="text-[12.5px] font-medium text-ink">Diagnostics &amp; feedback</span>
            {result && (
              <span className="text-[12px] font-mono-code tabular-nums text-ink-muted">
                {result.score}%
              </span>
            )}
          </div>

          <div className="p-4 flex-1 space-y-4 overflow-y-auto">
            {!result ? (
              <div className="space-y-4">
                <p className="text-[13.5px] leading-[1.6] text-ink-secondary">
                  Run static analysis to inspect delimiter balance, safety heuristics, and the active rubric checks.
                </p>
                {mode === 'guided' && (
                  <div className="space-y-2 pt-2 border-t border-line">
                    <p className="text-[12px] font-medium text-ink-muted">Evaluation checklist</p>
                    <ul className="space-y-2 text-[13px] text-ink-secondary">
                      {template.rules.map((r) => (
                        <li key={r.id} className="flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-line-strong mt-2 shrink-0" />
                          <span>
                            <InlineText text={r.label} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div key={`res-${runKey}`} className="space-y-4 animate-reveal">
                <div
                  className={`p-3.5 rounded-[var(--radius-control)] border text-[13px] ${
                    result.passed
                      ? 'border-success/40 bg-success-soft text-ink animate-choice-correct'
                      : 'border-danger/40 bg-danger-soft text-ink animate-choice-wrong'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {result.passed ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-success shrink-0 animate-icon-pop" strokeWidth={1.75} />
                        <span>Checks passed</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 text-danger shrink-0 animate-icon-pop" strokeWidth={1.75} />
                        <span>Revision required</span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 text-ink-secondary">{result.summary}</p>
                </div>

                <ul className="divide-y divide-line border border-line rounded-[var(--radius-control)] bg-canvas">
                  {result.diagnostics.map((d, idx) => (
                    <li
                      key={idx}
                      className={`p-3 space-y-1 text-[12.5px] animate-stagger ${idx < 4 ? `stagger-${idx + 1}` : ''}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-medium capitalize ${
                            d.severity === 'error'
                              ? 'text-danger'
                              : d.severity === 'warning'
                              ? 'text-warning'
                              : d.severity === 'pass'
                              ? 'text-success'
                              : 'text-ink-secondary'
                          }`}
                        >
                          {d.severity} · {d.category}
                        </span>
                        <span className="font-mono-code text-[11.5px] text-ink-muted tabular-nums">
                          Line {d.line}
                        </span>
                      </div>
                      <p className="text-ink leading-[1.5]">
                        <InlineText text={d.message} />
                      </p>
                      {d.suggestion && (
                        <p className="text-ink-muted leading-[1.45]">
                          <InlineText text={d.suggestion} />
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
