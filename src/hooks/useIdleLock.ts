import { useEffect, useRef } from 'react';

const DEFAULT_IDLE_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Invokes `onIdle` after `timeoutMs` without user input.
 * Disabled while `enabled` is false (e.g. already locked).
 */
export function useIdleLock(
  enabled: boolean,
  onIdle: () => void,
  timeoutMs = DEFAULT_IDLE_MS
) {
  const onIdleRef = useRef(onIdle);

  useEffect(() => {
    onIdleRef.current = onIdle;
  }, [onIdle]);

  useEffect(() => {
    if (!enabled) return;

    let timer = window.setTimeout(() => {
      onIdleRef.current();
    }, timeoutMs);

    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        onIdleRef.current();
      }, timeoutMs);
    };

    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'wheel',
      'touchstart',
    ];

    for (const ev of events) {
      window.addEventListener(ev, reset, { passive: true });
    }

    return () => {
      window.clearTimeout(timer);
      for (const ev of events) {
        window.removeEventListener(ev, reset);
      }
    };
  }, [enabled, timeoutMs]);
}
