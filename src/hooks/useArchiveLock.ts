import { useCallback, useState } from 'react';
import {
  clearArchivePin,
  hasArchivePin,
  saveArchivePin,
  verifyArchivePin,
} from '../utils/archivePin';

export function useArchiveLock() {
  const [hasPin, setHasPin] = useState<boolean>(() => hasArchivePin());
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => !hasArchivePin());

  const isArchiveLocked = hasPin && !isUnlocked;

  const unlock = useCallback(async (pin: string): Promise<boolean> => {
    const ok = await verifyArchivePin(pin);
    if (ok) {
      setIsUnlocked(true);
    }
    return ok;
  }, []);

  const lock = useCallback(() => {
    if (hasArchivePin()) {
      setIsUnlocked(false);
    }
  }, []);

  const setPin = useCallback(async (newPin: string): Promise<void> => {
    await saveArchivePin(newPin);
    setHasPin(true);
    setIsUnlocked(true);
  }, []);

  const removePin = useCallback(async (currentPin: string): Promise<boolean> => {
    const ok = await verifyArchivePin(currentPin);
    if (!ok) return false;
    clearArchivePin();
    setHasPin(false);
    setIsUnlocked(true);
    return true;
  }, []);

  return {
    hasPin,
    isArchiveLocked,
    unlock,
    lock,
    setPin,
    removePin,
  };
}
