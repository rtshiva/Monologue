import { useCallback, useEffect, useRef, useState } from 'react';
import type { UndoPayload } from '../components/ToastStack';

export function useNotifications() {
  const [toast, setToast] = useState<string | null>(null);
  const [undoPayload, setUndoPayload] = useState<UndoPayload | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  const showNotice = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const showUndo = useCallback((payload: UndoPayload) => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoPayload(payload);
    undoTimerRef.current = window.setTimeout(() => setUndoPayload(null), 5000);
  }, []);

  const triggerUndo = useCallback(() => {
    if (!undoPayload) return;
    undoPayload.restore();
    setUndoPayload(null);
  }, [undoPayload]);

  return { toast, undoPayload, showNotice, showUndo, triggerUndo };
}
