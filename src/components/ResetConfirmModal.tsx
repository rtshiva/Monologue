import { useState } from 'react';
import { AlertTriangle, Download, X } from 'lucide-react';

interface ResetConfirmModalProps {
  sessionCount: number;
  messageCount: number;
  onBackupFirst: () => Promise<void>;
  onConfirmReset: () => Promise<void>;
  onClose: () => void;
}

const CONFIRM_PHRASE = 'DELETE';

export function ResetConfirmModal({
  sessionCount,
  messageCount,
  onBackupFirst,
  onConfirmReset,
  onClose,
}: ResetConfirmModalProps) {
  const [confirmText, setConfirmText] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const isConfirmed = confirmText.trim().toUpperCase() === CONFIRM_PHRASE;

  const handleReset = async () => {
    if (!isConfirmed || isResetting) return;
    setIsResetting(true);
    try {
      await onConfirmReset();
      onClose();
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/70 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-rose-100 dark:border-rose-950 bg-rose-50/60 dark:bg-rose-950/30 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <h2 className="text-sm font-semibold">Delete All Reflections?</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            This will <strong>permanently delete</strong> all{' '}
            <strong>{sessionCount}</strong> reflection
            {sessionCount === 1 ? '' : 's'} ({messageCount} total entr
            {messageCount === 1 ? 'y' : 'ies'}), all Meta-Notes, and all offline
            search embeddings. <strong>This action cannot be undone.</strong>
          </p>

          <button
            type="button"
            onClick={() => void onBackupFirst()}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Backup All Reflections to JSON First</span>
          </button>

          <div className="space-y-1.5">
            <label
              htmlFor="reset-confirm-input"
              className="block text-xs text-slate-600 dark:text-slate-400"
            >
              Type <code className="font-mono font-semibold text-rose-600 dark:text-rose-400">{CONFIRM_PHRASE}</code> to confirm:
            </label>
            <input
              id="reset-confirm-input"
              autoFocus
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && isConfirmed) {
                  void handleReset();
                }
              }}
              placeholder={CONFIRM_PHRASE}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!isConfirmed || isResetting}
              onClick={() => void handleReset()}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            >
              {isResetting ? 'Deleting…' : 'Permanently Delete All'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
