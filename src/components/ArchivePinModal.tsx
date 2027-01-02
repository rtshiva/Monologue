import { useEffect, useRef, useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';

export type ArchivePinMode = 'unlock' | 'set' | 'change' | 'remove';

interface ArchivePinModalProps {
  mode: ArchivePinMode;
  onUnlock: (pin: string) => Promise<boolean>;
  onSetPin: (newPin: string) => Promise<void>;
  onRemovePin: (currentPin: string) => Promise<boolean>;
  onSuccess?: () => void;
  onClose: () => void;
  hideCancel?: boolean;
}

export function ArchivePinModal({
  mode,
  onUnlock,
  onSetPin,
  onRemovePin,
  onSuccess,
  onClose,
  hideCancel = false,
}: ArchivePinModalProps) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const primaryInputRef = useRef<HTMLInputElement>(null);

  // Only auto-focus on fine-pointer (desktop) devices.
  // On iOS Safari / standalone PWA, programmatic autoFocus on a password input
  // mounted after a tap can wedge the keyboard responder with no cursor.
  useEffect(() => {
    if (window.matchMedia('(pointer: fine)').matches) {
      primaryInputRef.current?.focus();
    }
  }, [mode]);

  const title =
    mode === 'unlock'
      ? 'Unlock Archive'
      : mode === 'set'
      ? 'Set Archive PIN'
      : mode === 'change'
      ? 'Change Archive PIN'
      : 'Remove Archive PIN';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsBusy(true);

    try {
      if (mode === 'unlock') {
        const ok = await onUnlock(currentPin);
        if (!ok) {
          setError('Incorrect PIN. Please try again.');
          return;
        }
      } else if (mode === 'set') {
        if (newPin.trim().length < 4) {
          setError('PIN must be at least 4 characters.');
          return;
        }
        if (newPin !== confirmPin) {
          setError('PINs do not match.');
          return;
        }
        await onSetPin(newPin);
      } else if (mode === 'change') {
        const ok = await onUnlock(currentPin);
        if (!ok) {
          setError('Current PIN is incorrect.');
          return;
        }
        if (newPin.trim().length < 4) {
          setError('New PIN must be at least 4 characters.');
          return;
        }
        if (newPin !== confirmPin) {
          setError('New PINs do not match.');
          return;
        }
        await onSetPin(newPin);
      } else if (mode === 'remove') {
        const ok = await onRemovePin(currentPin);
        if (!ok) {
          setError('Current PIN is incorrect.');
          return;
        }
      }

      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      className={
        hideCancel
          ? 'w-full flex items-center justify-center'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4'
      }
      onClick={hideCancel ? undefined : onClose}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            {mode === 'unlock' ? (
              <Lock className="w-4 h-4 text-amber-500" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-sky-500" />
            )}
            <h2 className="text-sm font-semibold">{title}</h2>
          </div>
          {!hideCancel && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-3.5">
          {mode === 'set' && (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Protect archived reflections, Meta-Notes, and search matches with a
              local PIN. Stored as a salted SHA-256 hash—not plaintext.
            </p>
          )}
          {mode === 'unlock' && (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Enter your Archive PIN to view archived reflections for this session.
            </p>
          )}
          {mode === 'remove' && (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Enter your current PIN to remove Archive protection.
            </p>
          )}

          {(mode === 'unlock' || mode === 'change' || mode === 'remove') && (
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                {mode === 'unlock' ? 'PIN' : 'Current PIN'}
              </label>
              <input
                ref={primaryInputRef}
                type="password"
                inputMode="numeric"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint={mode === 'unlock' || mode === 'remove' ? 'done' : 'next'}
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value)}
                placeholder="Enter PIN"
                className="w-full px-3 py-2 text-base sm:text-sm rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>
          )}

          {(mode === 'set' || mode === 'change') && (
            <>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {mode === 'set' ? 'New PIN (4+ characters)' : 'New PIN'}
                </label>
                <input
                  ref={mode === 'set' ? primaryInputRef : undefined}
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="Enter new PIN"
                  className="w-full px-3 py-2 text-base sm:text-sm rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Confirm PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="done"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  placeholder="Re-enter PIN"
                  className="w-full px-3 py-2 text-base sm:text-sm rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                />
              </div>
            </>
          )}

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            {!hideCancel && (
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isBusy}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 disabled:opacity-40 transition-colors"
            >
              {mode === 'unlock'
                ? 'Unlock'
                : mode === 'remove'
                ? 'Remove PIN'
                : 'Save PIN'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
