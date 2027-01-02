import { Keyboard, Sparkles, X } from 'lucide-react';
import { SHORTCUT_LIST } from '../constants/shortcuts';

interface ShortcutsModalProps {
  onClose: () => void;
}

const TIPS: { title: string; detail: string }[] = [
  {
    title: 'Flip a message’s voice',
    detail: 'Ctrl+Click any bubble (or hover and click ↔) if you realize it belonged to the other voice.',
  },
  {
    title: 'Edit in place',
    detail: 'Double-click any bubble or Meta-Note to refine your wording. Markdown (**bold**, - lists, > quotes) is supported.',
  },
  {
    title: 'Use "you" for distance',
    detail: 'When speaking as Reflector, addressing yourself as "you" helps lower emotional reactivity and clarify next steps.',
  },
  {
    title: 'Capture takeaways with Meta-Notes',
    detail: 'Switch the composer to Meta-Note to drop a centered insight card, then review them all in Insights.',
  },
];

export function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[82vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-sky-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Shortcuts &amp; Self-Analysis Guide
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <section>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Keyboard Shortcuts
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SHORTCUT_LIST.map((s) => (
                <div
                  key={s.keys}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60"
                >
                  <span className="text-xs text-slate-700 dark:text-slate-200">
                    {s.desc}
                  </span>
                  <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Tips &amp; Interactions</span>
            </h3>
            <div className="space-y-2">
              {TIPS.map((t) => (
                <div
                  key={t.title}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800"
                >
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-100">
                    {t.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {t.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
          <p className="text-[10px] text-center text-slate-400 dark:text-slate-500 pt-1">
            Monologue v{__APP_VERSION__} · Built{' '}
            {new Date(__BUILD_TIME__).toLocaleString([], {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
      </div>
    </div>
  );
}
