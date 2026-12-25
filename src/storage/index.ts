import { isTauriRuntime } from '../utils/sessionFactory';
import type { StorageAdapter } from './adapter';
import { LocalStorageAdapter } from './localStorageAdapter';
import { SqliteAdapter } from './sqliteAdapter';

let cachedAdapter: StorageAdapter | null = null;

export async function getStorageAdapter(): Promise<StorageAdapter> {
  if (cachedAdapter) return cachedAdapter;

  if (isTauriRuntime()) {
    try {
      const sqlite = new SqliteAdapter();
      await sqlite.init();
      cachedAdapter = sqlite;
      return sqlite;
    } catch (err) {
      console.warn('SQLite unavailable, falling back to localStorage:', err);
    }
  }

  const fallback = new LocalStorageAdapter();
  await fallback.init();
  cachedAdapter = fallback;
  return fallback;
}
