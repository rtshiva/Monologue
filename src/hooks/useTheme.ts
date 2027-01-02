import { useCallback, useEffect, useState } from 'react';
import { loadUiPrefs, saveUiPrefs } from '../utils/sessionFactory';

export type ThemeMode = 'system' | 'light' | 'dark';

export function useTheme(activeSessionId: string) {
  const [theme, setTheme] = useState<ThemeMode>(
    () => loadUiPrefs().theme ?? 'system'
  );

  // Sync light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
      root.classList.toggle('dark', isDark);

      // Keep mobile browser / iOS PWA status bar matched to the active theme
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', isDark ? '#020617' : '#faf9f6');
      }
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  // Persist lightweight UI prefs independently of SQLite/localStorage sessions
  useEffect(() => {
    saveUiPrefs({ activeSessionId, theme });
  }, [activeSessionId, theme]);

  const cycleTheme = useCallback(() => {
    setTheme((prev) =>
      prev === 'system' ? 'light' : prev === 'light' ? 'dark' : 'system'
    );
  }, []);

  return { theme, cycleTheme };
}
