import { useCallback, useState } from 'react';
import {
  clearArchivePin,
  getRequirePinOnLaunch,
  hasArchivePin,
  saveArchivePin,
  setRequirePinOnLaunch,
  verifyArchivePin,
} from '../utils/archivePin';

export function useArchiveLock() {
  const [hasPin, setHasPin] = useState<boolean>(() => hasArchivePin());
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => !hasArchivePin());
  const [requireOnLaunch, setRequireOnLaunchState] = useState<boolean>(() =>
    getRequirePinOnLaunch()
  );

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

  const toggleRequireOnLaunch = useCallback(() => {
    setRequireOnLaunchState((prev) => {
      const next = !prev;
      setRequirePinOnLaunch(next);
      return next;
    });
  }, []);

  return {
    hasPin,
    isArchiveLocked,
    requireOnLaunch,
    unlock,
    lock,
    setPin,
    removePin,
    toggleRequireOnLaunch,
  };
}
