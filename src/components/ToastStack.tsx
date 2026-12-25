export interface UndoPayload {
  label: string;
  restore: () => void;
}

interface ToastStackProps {
  toast: string | null;
  undoPayload: UndoPayload | null;
  onUndo: () => void;
}

export function ToastStack({ toast, undoPayload, onUndo }: ToastStackProps) {
  if (!toast && !undoPayload) return null;

  return (
    <div className="fixed bottom-24 right-6 z-40 flex flex-col items-end gap-2">
      {toast && (
        <div className="px-3.5 py-2 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}
      {undoPayload && (
        <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-medium shadow-lg">
          <span>{undoPayload.label}</span>
          <button
            onClick={onUndo}
            className="underline font-semibold text-sky-400 dark:text-sky-600 hover:opacity-80"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
