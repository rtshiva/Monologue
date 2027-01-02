import { useEffect, useRef, useState } from 'react';
import { Archive, ChevronDown, Download, FileCode, FileText } from 'lucide-react';

interface ExportMenuProps {
  onExportMarkdown: () => void;
  onExportJson: () => void;
  onExportAllBackup: () => void;
}

export function ExportMenu({
  onExportMarkdown,
  onExportJson,
  onExportAllBackup,
}: ExportMenuProps) {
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
    <div ref={menuRef} className="sm:relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Export or back up reflections"
        className="flex items-center gap-1 px-1.5 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Export</span>
        <ChevronDown className="hidden sm:inline w-3 h-3 opacity-60" />
      </button>

      {open && (
        <div className="absolute right-3 top-full mt-1.5 w-52 sm:right-0 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 z-50">
          <button
            type="button"
            onClick={() => run(onExportMarkdown)}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Markdown (.md)</span>
          </button>

          <button
            type="button"
            onClick={() => run(onExportJson)}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <FileCode className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>JSON (.json)</span>
          </button>

          <div className="my-1 border-t border-slate-200/80 dark:border-slate-800" />

          <button
            type="button"
            onClick={() => run(onExportAllBackup)}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <Archive className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Backup All (.json)</span>
          </button>
        </div>
      )}
    </div>
  );
}
