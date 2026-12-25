import { DEFAULT_PERSONAS } from '../constants/personas';
import type { ChatMessage, ChatSession, MonologueStore } from '../types/monologue';

const STORAGE_KEY = 'monologue_v3_store';
const UI_PREFS_KEY = 'monologue_v3_prefs';

export interface UiPrefs {
  activeSessionId: string;
  theme: 'system' | 'light' | 'dark';
}

export function loadUiPrefs(): Partial<UiPrefs> {
  try {
    const raw = localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<UiPrefs>;
  } catch {
    return {};
  }
}

export function saveUiPrefs(prefs: UiPrefs): void {
  try {
    localStorage.setItem(UI_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function createId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createSession(
  title = 'New Reflection',
  initialMessages: ChatMessage[] = []
): ChatSession {
  const now = new Date().toISOString();
  return {
    id: createId(),
    title,
    personas: {
      me: { ...DEFAULT_PERSONAS.me },
      reflector: { ...DEFAULT_PERSONAS.reflector },
    },
    messages: initialMessages,
    createdAt: now,
    updatedAt: now,
  };
}

function createWelcomeSession(): ChatSession {
  const now = Date.now();
  return {
    id: createId(),
    title: 'Welcome',
    personas: {
      me: { ...DEFAULT_PERSONAS.me },
      reflector: { ...DEFAULT_PERSONAS.reflector },
    },
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
    messages: [
      {
        id: createId(),
        role: 'reflector',
        text: 'Hey—how are you really feeling right now? Take a breath and tell me what is on your mind.',
        createdAt: new Date(now - 120000).toISOString(),
      },
      {
        id: createId(),
        role: 'me',
        text: 'A bit scattered, honestly. I have a lot on my plate and I am not sure where to start.\n\n- Too many small tasks\n- Hard to tell what actually matters today',
        createdAt: new Date(now - 90000).toISOString(),
      },
      {
        id: createId(),
        role: 'reflector',
        text: 'If a close friend sat down with that list, which **one** item would you tell them to handle first—and which could wait until tomorrow?',
        createdAt: new Date(now - 60000).toISOString(),
      },
      {
        id: createId(),
        role: 'meta',
        text: 'Both voices are you. Press **Tab** to switch, **Ctrl+Enter** to send as the other voice, **double-click** to edit, or **Ctrl+Click** a bubble to flip its side.\n\nWhen you’re ready for more: **Insights** (`Ctrl+I`) collects all Meta-Notes, **Similar** (`Ctrl+Shift+F`) finds related past reflections offline, and **Ctrl+K** / **F1** shows everything else.',
        createdAt: new Date(now - 30000).toISOString(),
      },
    ],
  };
}

export function loadStore(): MonologueStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MonologueStore;
      if (parsed && Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
        return {
          sessions: parsed.sessions,
          activeSessionId: parsed.activeSessionId || parsed.sessions[0].id,
          theme: parsed.theme || 'system',
        };
      }
    }
  } catch {
    // Fall back to fresh store if localStorage is corrupted
  }
  const welcome = createWelcomeSession();
  return {
    sessions: [welcome],
    activeSessionId: welcome.id,
    theme: 'system',
  };
}

export function saveStore(store: MonologueStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}
