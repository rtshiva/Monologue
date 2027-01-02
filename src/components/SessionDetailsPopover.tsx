import { useEffect, useRef, useState } from 'react';
import { Tag } from 'lucide-react';
import { SESSION_OUTCOMES, TOPIC_TAGS } from '../constants/personas';
import type { SessionOutcome } from '../types/monologue';

interface SessionDetailsPopoverProps {
  tags?: string[];
  outcome?: SessionOutcome;
  onChange: (patch: { tags?: string[]; outcome?: SessionOutcome }) => void;
}

/**
 * Compact header popover allowing direct topic tagging and optional
 * SRS-inspired 4-state outcome check-in on any active or archived reflection.
 */
export function SessionDetailsPopover({
  tags = [],
  outcome,
  onChange,
}: SessionDetailsPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const toggleTag = (tag: string) => {
    const next = tags.includes(tag)
      ? tags.filter((t) => t !== tag)
      : [...tags, tag];
    onChange({ tags: next.length > 0 ? next : undefined, outcome });
  };

  const toggleOutcome = (id: SessionOutcome) => {
    onChange({
      tags: tags.length > 0 ? tags : undefined,
      outcome: outcome === id ? undefined : id,
    });
  };

  const activeCount = tags.length + (outcome ? 1 : 0);

  return (
    <div ref={containerRef} className="sm:relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Topics & session outcome"
        className={`flex items-center gap-1 px-1.5 sm:px-2 py-1.5 rounded-lg text-xs font-medium transition-colors ${
          activeCount > 0
            ? 'text-slate-800 bg-stone-200/70 hover:bg-stone-200 dark:text-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700'
            : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
        }`}
      >
        <Tag className="w-3.5 h-3.5" />
        {activeCount > 0 && <span className="text-[11px]">{activeCount}</span>}
      </button>

      {open && (
        <div className="absolute left-3 right-3 top-full mt-1.5 sm:left-auto sm:right-0 sm:w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-3.5 space-y-3.5 z-50">
          {/* Topics */}
          <div className="space-y-1.5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Topic (what is this about?)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TOPIC_TAGS.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4-state SRS outcome */}
          <div className="space-y-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              How did this session land?
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SESSION_OUTCOMES.map((item) => {
                const active = outcome === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleOutcome(item.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                      active
                        ? item.activeClass
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 pt-0.5">
              Was I kind to myself here?
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
