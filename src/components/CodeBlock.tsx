import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { tokenizeLine } from '../utils/highlight';

export function CodeBlock({
  code,
  language = 'rust',
  title,
  fontSize = 13,
}: {
  code: string;
  language?: 'rust' | 'python' | 'yaml' | 'xml' | 'bash' | 'cpp';
  title?: string;
  fontSize?: number;
}) {
  const [copied, setCopied] = useState(false);
  const lines = code.replace(/\n$/, '').split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="border border-line rounded-[var(--radius-card)] bg-subtle overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-4 h-9 border-b border-line bg-elevated/70">
        <span className="text-[12px] font-medium text-ink-secondary truncate">
          {title || language.toUpperCase()}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-secondary hover:text-ink cursor-pointer shrink-0 apple-press"
          aria-label="Copy code snippet"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-success animate-icon-pop" strokeWidth={2} />
              <span className="text-success">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto py-3">
        <pre
          className="font-mono-code leading-[1.6] m-0 min-w-max pr-4"
          style={{ fontSize: `${fontSize}px` }}
        >
          {lines.map((line, i) => {
            const tokens = tokenizeLine(line, language);
            return (
              <div key={i} className="flex hover:bg-hover/60 transition-colors duration-100">
                <span
                  aria-hidden="true"
                  className="select-none w-10 pr-3 text-right text-ink-muted/70 tabular-nums shrink-0"
                >
                  {i + 1}
                </span>
                <code className="whitespace-pre text-ink">
                  {tokens.map((tok, ti) => (
                    <span key={ti} className={tok.className}>
                      {tok.text}
                    </span>
                  ))}
                </code>
              </div>
            );
          })}
        </pre>
      </div>
    </div>
  );
}
