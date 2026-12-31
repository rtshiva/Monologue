import { useEffect } from 'react';

export type ActiveModal =
  | 'none'
  | 'personas'
  | 'insights'
  | 'commands'
  | 'shortcuts'
  | 'similar'
  | 'reset'
  | 'archivePin'
  | 'distill';

interface UseGlobalShortcutsOptions {
  isLocked: boolean;
  activeModal: ActiveModal;
  onUnlock: () => void;
  onLock: () => void;
  onSetModal: (updater: ActiveModal | ((prev: ActiveModal) => ActiveModal)) => void;
  onNewSession: () => void;
  onToggleSidebar: () => void;
}

/**
 * Registers global keyboard shortcuts in the capture phase so Privacy Lock
 * intercepts and blocks all keystrokes before they reach inputs underneath.
 */
export function useGlobalShortcuts({
  isLocked,
  activeModal,
  onUnlock,
  onLock,
  onSetModal,
  onNewSession,
  onToggleSidebar,
}: UseGlobalShortcutsOptions) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isLocked) {
        e.preventDefault();
        e.stopPropagation();
        if (
          e.key === 'Escape' ||
          ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l')
        ) {
          onUnlock();
        }
        return;
      }

      if (e.key === 'Escape' && activeModal !== 'none') {
        e.preventDefault();
        onSetModal('none');
        return;
      }

      if (e.key === 'F1') {
        e.preventDefault();
        onSetModal((m) => (m === 'shortcuts' ? 'none' : 'shortcuts'));
        return;
      }

      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();

      if (key === 'k') {
        e.preventDefault();
        onSetModal((m) => (m === 'commands' ? 'none' : 'commands'));
      } else if (key === 'n') {
        e.preventDefault();
        onSetModal('none');
        onNewSession();
      } else if (key === 'b') {
        e.preventDefault();
        onToggleSidebar();
      } else if (key === 'i') {
        e.preventDefault();
        onSetModal((m) => (m === 'insights' ? 'none' : 'insights'));
      } else if (e.shiftKey && key === 'f') {
        e.preventDefault();
        onSetModal((m) => (m === 'similar' ? 'none' : 'similar'));
      } else if (key === 'l') {
        e.preventDefault();
        onLock();
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isLocked, activeModal, onUnlock, onLock, onSetModal, onNewSession, onToggleSidebar]);
}
