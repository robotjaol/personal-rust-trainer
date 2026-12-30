import { X } from 'lucide-react';
import { useApp } from '../state/AppContext';

interface ShortcutGroup {
  title: string;
  items: { keys: string[]; label: string }[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'General',
    items: [
      { keys: ['/'], label: 'Quick search' },
      { keys: ['⌘', 'K'], label: 'Command search' },
      { keys: ['?'], label: 'Keyboard shortcuts' },
      { keys: ['T'], label: 'Toggle light / dark theme' },
      { keys: ['Esc'], label: 'Close modal or drawer' },
    ],
  },
  {
    title: 'Navigation',
    items: [
      { keys: ['G', 'H'], label: 'Go to Overview' },
      { keys: ['G', 'P'], label: 'Go to Learning Paths' },
      { keys: ['G', 'Q'], label: 'Go to Practice Drills' },
      { keys: ['G', 'W'], label: 'Go to Mini Projects' },
      { keys: ['G', 'R'], label: 'Go to Adaptive Review' },
      { keys: ['G', 'C'], label: 'Go to Code Laboratory' },
      { keys: ['G', 'L'], label: 'Go to ROS 2 Laboratory' },
      { keys: ['G', 'D'], label: 'Go to Reference' },
      { keys: ['G', 'S'], label: 'Go to Settings' },
    ],
  },
  {
    title: 'Lessons',
    items: [
      { keys: ['1–3'], label: 'Select answer option' },
      { keys: ['Enter'], label: 'Check answer or continue' },
    ],
  },
];

export function ShortcutsModal() {
  const { shortcutsOpen, setShortcutsOpen } = useApp();
  if (!shortcutsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px] animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      onClick={() => setShortcutsOpen(false)}
    >
      <div
        className="w-full max-w-lg bg-elevated border border-line rounded-[var(--radius-panel)] overflow-hidden popover-shadow animate-dialog max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 h-11 border-b border-line shrink-0">
          <h2 id="shortcuts-modal-title" className="text-[14.5px] font-semibold text-ink">
            Keyboard shortcuts
          </h2>
          <button
            type="button"
            onClick={() => setShortcutsOpen(false)}
            aria-label="Close shortcuts"
            className="p-1.5 -mr-1.5 text-ink-muted hover:text-ink hover:bg-hover rounded-[6px] cursor-pointer apple-press"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="p-4 space-y-3.5 overflow-y-auto">
          {SHORTCUT_GROUPS.map((group) => (
            <section key={group.title} className="space-y-1.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted px-0.5">
                {group.title}
              </h3>
              <div className="divide-y divide-line border border-line rounded-[var(--radius-card)] bg-subtle/35">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-4 px-3.5 py-2 text-[13px]"
                  >
                    <span className="text-ink-secondary">{item.label}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.keys.map((k, idx) => (
                        <span key={`${k}-${idx}`} className="inline-flex items-center gap-1">
                          {idx > 0 && item.keys[0] === 'G' && (
                            <span className="text-[10.5px] text-ink-muted">then</span>
                          )}
                          <kbd className="min-w-[22px] h-[22px] px-1.5 inline-flex items-center justify-center rounded-[5px] border border-line-strong bg-elevated font-mono-code text-[11px] font-medium text-ink shadow-[0_1px_0_var(--border-line)]">
                            {k}
                          </kbd>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
