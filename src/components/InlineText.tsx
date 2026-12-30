/**
 * Safely renders inline backtick code spans (e.g. `&[f32]`) as styled monospace text
 * without dangerouslySetInnerHTML or literal markdown punctuation.
 */
export function InlineText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="font-mono-code text-[0.9em] px-1 py-0.5 rounded-[4px] bg-subtle text-ink border border-line/70"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}
