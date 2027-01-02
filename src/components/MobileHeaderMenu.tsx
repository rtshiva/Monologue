import { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Compass,
  FileCode,
  FileText,
  Flame,
  MoreHorizontal,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';

interface MobileHeaderMenuProps {
  canDistill: boolean;
  onOpenSimilar: () => void;
  onOpenInsights: () => void;
  onOpenPersonas: () => void;
  onExportMarkdown: () => void;
  onExportJson: () => void;
  onExportAllBackup: () => void;
  onOpenDistill: () => void;
}

/**
 * Compact mobile-only overflow menu (⋯) so the iPhone header stays uncluttered:
 * [Sidebar]  Title                    [Tag] [Privacy] [⋯]
 */
export function MobileHeaderMenu({
  canDistill,
  onOpenSimilar,
  onOpenInsights,
  onOpenPersonas,
  onExportMarkdown,
  onExportJson,
  onExportAllBackup,
  onOpenDistill,
}: MobileHeaderMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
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

  const run = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <div ref={menuRef} className="sm:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="More options"
        aria-label="More options"
        aria-expanded={open}
        className={`p-1.5 rounded-lg transition-colors ${
          open
            ? 'text-slate-900 bg-stone-200/70 dark:text-white dark:bg-slate-800'
            : 'text-slate-500 hover:text-slate-900 hover:bg-stone-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
        }`}
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      {open && (
        <div className="absolute right-3 top-full mt-1.5 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 z-50">
          <button
            type="button"
            onClick={() => run(onOpenSimilar)}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <Compass className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>Similar Reflections</span>
          </button>

          <button
            type="button"
            onClick={() => run(onOpenInsights)}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Insights &amp; Meta-Notes</span>
          </button>

          <button
            type="button"
            onClick={() => run(onOpenPersonas)}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <SlidersHorizontal className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
            <span>Voices &amp; Colors</span>
          </button>

          <div className="my-1 border-t border-slate-200/80 dark:border-slate-800" />

          <button
            type="button"
            onClick={() => run(onExportMarkdown)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Export Markdown (.md)</span>
          </button>

          <button
            type="button"
            onClick={() => run(onExportJson)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <FileCode className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Export JSON (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => run(onExportAllBackup)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <Archive className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Backup All (.json)</span>
          </button>

          {canDistill && (
            <>
              <div className="my-1 border-t border-slate-200/80 dark:border-slate-800" />
              <button
                type="button"
                onClick={() => run(onOpenDistill)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors text-left"
              >
                <Flame className="w-4 h-4 shrink-0" />
                <span>Distill &amp; Burn</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
