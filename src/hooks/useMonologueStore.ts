import { useCallback, useEffect, useRef, useState } from 'react';
import { embeddingClient } from '../ai/embeddingClient';
import { embeddingQueue } from '../ai/embeddingQueue';
import type { UndoPayload } from '../components/ToastStack';
import { getStorageAdapter } from '../storage';
import type { StorageAdapter } from '../storage/adapter';
import type {
  ChatMessage,
  ChatSession,
  MessageRole,
  PersonaConfig,
  SessionOutcome,
} from '../types/monologue';
import {
  exportAllBackupJson,
  exportSessionJson,
  exportSessionMarkdown,
  importSessionJson,
} from '../utils/fileIo';
import {
  createId,
  createSession,
  loadStore,
  loadUiPrefs,
  saveStore,
} from '../utils/sessionFactory';

interface UseMonologueStoreOptions {
  showNotice: (msg: string) => void;
  showUndo: (payload: UndoPayload) => void;
}

/**
 * Picks the next session matching the removed session's active/archived state
 * so deleting or burning a tab never drops the user into an unexpected view.
 */
function pickFallbackSession(
  remaining: ChatSession[],
  removed: ChatSession
): ChatSession | null {
  if (remaining.length === 0) return null;
  return removed.archivedAt
    ? remaining.find((s) => s.archivedAt) ?? remaining[0]
    : remaining.find((s) => !s.archivedAt) ?? remaining[0];
}

export function useMonologueStore({
  showNotice,
  showUndo,
}: UseMonologueStoreOptions) {
  const [state, setState] = useState<{
    sessions: ChatSession[];
    activeSessionId: string;
  }>(() => {
    const initial = loadStore();
    return {
      sessions: initial.sessions,
      activeSessionId: loadUiPrefs().activeSessionId || initial.activeSessionId,
    };
  });
  const { sessions, activeSessionId } = state;

  const setSessions = useCallback(
    (updater: ChatSession[] | ((prev: ChatSession[]) => ChatSession[])) => {
      setState((prev) => ({
        ...prev,
        sessions: typeof updater === 'function' ? updater(prev.sessions) : updater,
      }));
    },
    []
  );

  const setActiveSessionId = useCallback(
    (updater: string | ((prev: string) => string)) => {
      setState((prev) => ({
        ...prev,
        activeSessionId:
          typeof updater === 'function' ? updater(prev.activeSessionId) : updater,
      }));
    },
    []
  );
  const [storageKind, setStorageKind] = useState<
    'loading' | 'sqlite' | 'localStorage'
  >('loading');

  const adapterRef = useRef<StorageAdapter | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  const persistSafe = useCallback(
    (promise: Promise<unknown>, actionLabel: string) => {
      void promise.catch((err) => {
        console.error(`Persistence failed (${actionLabel}):`, err);
        showNotice(`Could not save (${actionLabel})`);
      });
    },
    [showNotice]
  );

  // Initialize StorageAdapter (SQLite on Tauri, localStorage in browser) and warm local AI worker
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const adapter = await getStorageAdapter();
      if (cancelled) return;
      adapterRef.current = adapter;
      await embeddingQueue.attachAdapter(adapter);

      if (adapter.kind === 'sqlite') {
        const persisted = await adapter.loadSessions();
        if (cancelled) return;
        if (persisted.length > 0) {
          setSessions(persisted);
          setActiveSessionId((prev) =>
            persisted.some((s) => s.id === prev) ? prev : persisted[0].id
          );
        } else {
          persistSafe(adapter.upsertSession(sessions[0]), 'init');
        }
      }

      setStorageKind(adapter.kind);
      embeddingClient.init();
    })();

    return () => {
      cancelled = true;
    };
    // Run once on mount; initial Welcome session is captured at first render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Only mirror NON-ephemeral sessions to localStorage in browser fallback mode
  useEffect(() => {
    if (storageKind === 'localStorage') {
      const persistable = sessions.filter((s) => !s.isEphemeral);
      const nextActive = persistable.some((s) => s.id === activeSessionId)
        ? activeSessionId
        : persistable[0]?.id ?? '';
      saveStore({
        sessions: persistable,
        activeSessionId: nextActive,
        theme: loadUiPrefs().theme ?? 'system',
      });
    }
  }, [sessions, activeSessionId, storageKind]);

  const selectSession = useCallback((id: string) => {
    setActiveSessionId(id);
  }, [setActiveSessionId]);

  const createNewSession = useCallback(() => {
    const next = createSession(`Reflection ${sessions.length + 1}`);
    if (adapterRef.current?.kind === 'sqlite') {
      persistSafe(adapterRef.current.upsertSessionMeta(next), 'new reflection');
    }
    setSessions((prev) => [next, ...prev]);
    setActiveSessionId(next.id);
  }, [sessions.length, persistSafe, setSessions, setActiveSessionId]);

  const createEphemeralSession = useCallback(() => {
    const next: ChatSession = {
      ...createSession('Off the Record'),
      isEphemeral: true,
    };
    setSessions((prev) => [next, ...prev]);
    setActiveSessionId(next.id);
    showNotice('Off-the-record tab opened (memory only)');
  }, [setSessions, setActiveSessionId, showNotice]);

  const renameSession = useCallback(
    (id: string, title: string) => {
      const cleanTitle = title.trim();
      if (!cleanTitle) return;
      const target = sessions.find((s) => s.id === id);
      if (!target || target.title === cleanTitle) return;
      const updated: ChatSession = {
        ...target,
        title: cleanTitle,
        updatedAt: new Date().toISOString(),
      };
      if (!updated.isEphemeral && adapterRef.current?.kind === 'sqlite') {
        persistSafe(adapterRef.current.upsertSessionMeta(updated), 'rename');
      }
      embeddingQueue.enqueueSession(updated);
      setSessions((prev) => prev.map((s) => (s.id === id ? updated : s)));
    },
    [sessions, persistSafe, setSessions]
  );

  const deleteSession = useCallback(
    (id: string) => {
      const deletedIndex = sessions.findIndex((s) => s.id === id);
      const deletedSession = sessions[deletedIndex];
      if (!deletedSession) return;

      embeddingQueue.cancelSession(id);
      if (!deletedSession.isEphemeral && adapterRef.current?.kind === 'sqlite') {
        persistSafe(adapterRef.current.deleteSession(id), 'delete reflection');
      }

      const remaining = sessions.filter((s) => s.id !== id);
      const fallback = pickFallbackSession(remaining, deletedSession);
      if (!fallback) {
        const fresh = createSession('New Reflection');
        if (adapterRef.current?.kind === 'sqlite') {
          persistSafe(adapterRef.current.upsertSessionMeta(fresh), 'new reflection');
        }
        setSessions([fresh]);
        setActiveSessionId(fresh.id);
      } else {
        setSessions(remaining);
        setActiveSessionId((prev) => (prev === id ? fallback.id : prev));
      }

      // Ephemeral tabs burn immediately without offering Undo
      if (deletedSession.isEphemeral) {
        showNotice('Off-the-record tab wiped');
        return;
      }

      showUndo({
        label: `Deleted "${deletedSession.title}"`,
        restore: () => {
          if (adapterRef.current?.kind === 'sqlite') {
            persistSafe(
              adapterRef.current.upsertSession(deletedSession),
              'restore reflection'
            );
          }
          embeddingQueue.enqueueSession(deletedSession);
          setSessions((prev) => {
            const next = [...prev];
            next.splice(Math.min(deletedIndex, next.length), 0, deletedSession);
            return next;
          });
          setActiveSessionId(deletedSession.id);
        },
      });
    },
    [sessions, showUndo, showNotice, persistSafe, setSessions, setActiveSessionId]
  );

  const sendMessage = useCallback(
    (text: string, role: MessageRole) => {
      const cleanText = text.trim();
      if (!cleanText) return;
      const newMsg: ChatMessage = {
        id: createId(),
        role,
        text: cleanText,
        createdAt: new Date().toISOString(),
      };
      const nextSession: ChatSession = {
        ...activeSession,
        updatedAt: newMsg.createdAt,
        messages: [...activeSession.messages, newMsg],
      };
      if (!nextSession.isEphemeral && adapterRef.current?.kind === 'sqlite') {
        persistSafe(
          adapterRef.current.upsertSessionMeta(nextSession),
          'save timestamp'
        );
        persistSafe(
          adapterRef.current.upsertMessage(activeSession.id, newMsg),
          'save entry'
        );
      }
      embeddingQueue.enqueueSession(nextSession);
      setSessions((prev) =>
        prev.map((s) => (s.id === activeSession.id ? nextSession : s))
      );
    },
    [activeSession, persistSafe, setSessions]
  );

  const flipMessageRole = useCallback(
    (msgId: string) => {
      const target = activeSession.messages.find((m) => m.id === msgId);
      if (!target || target.role === 'meta') return;

      const now = new Date().toISOString();
      const flipped: ChatMessage = {
        ...target,
        role: target.role === 'me' ? 'reflector' : 'me',
        updatedAt: now,
      };
      if (!activeSession.isEphemeral && adapterRef.current?.kind === 'sqlite') {
        persistSafe(
          adapterRef.current.upsertMessage(activeSession.id, flipped),
          'switch voice'
        );
      }
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? {
                ...s,
                updatedAt: now,
                messages: s.messages.map((m) => (m.id === msgId ? flipped : m)),
              }
            : s
        )
      );
    },
    [activeSession, persistSafe, setSessions]
  );

  const editMessage = useCallback(
    (msgId: string, newText: string) => {
      const cleanText = newText.trim();
      if (!cleanText) return;
      const target = activeSession.messages.find((m) => m.id === msgId);
      if (!target || target.text === cleanText) return;

      const now = new Date().toISOString();
      const edited: ChatMessage = { ...target, text: cleanText, updatedAt: now };
      const nextSession: ChatSession = {
        ...activeSession,
        updatedAt: now,
        messages: activeSession.messages.map((m) =>
          m.id === msgId ? edited : m
        ),
      };
      if (!nextSession.isEphemeral && adapterRef.current?.kind === 'sqlite') {
        persistSafe(
          adapterRef.current.upsertSessionMeta(nextSession),
          'save timestamp'
        );
        persistSafe(
          adapterRef.current.upsertMessage(activeSession.id, edited),
          'edit entry'
        );
      }
      embeddingQueue.enqueueSession(nextSession);
      setSessions((prev) =>
        prev.map((s) => (s.id === activeSession.id ? nextSession : s))
      );
    },
    [activeSession, persistSafe, setSessions]
  );

  const deleteMessage = useCallback(
    (msgId: string) => {
      const sessionId = activeSession.id;
      const deletedIndex = activeSession.messages.findIndex(
        (m) => m.id === msgId
      );
      const deletedMsg = activeSession.messages[deletedIndex];
      if (!deletedMsg) return;

      const nextSession: ChatSession = {
        ...activeSession,
        updatedAt: new Date().toISOString(),
        messages: activeSession.messages.filter((m) => m.id !== msgId),
      };
      if (!nextSession.isEphemeral && adapterRef.current?.kind === 'sqlite') {
        persistSafe(
          adapterRef.current.upsertSessionMeta(nextSession),
          'save timestamp'
        );
        persistSafe(adapterRef.current.deleteMessage(msgId), 'delete entry');
      }
      embeddingQueue.enqueueSession(nextSession);
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? nextSession : s))
      );

      if (activeSession.isEphemeral) return;

      showUndo({
        label: 'Entry deleted',
        restore: () => {
          if (adapterRef.current?.kind === 'sqlite') {
            persistSafe(
              adapterRef.current.upsertMessage(sessionId, deletedMsg),
              'restore entry'
            );
          }
          const restoredMsgs = [...nextSession.messages];
          restoredMsgs.splice(
            Math.min(deletedIndex, restoredMsgs.length),
            0,
            deletedMsg
          );
          const restoredSession: ChatSession = {
            ...nextSession,
            messages: restoredMsgs,
          };
          setSessions((prev) =>
            prev.map((s) => (s.id === sessionId ? restoredSession : s))
          );
          embeddingQueue.enqueueSession(restoredSession);
        },
      });
    },
    [activeSession, showUndo, persistSafe, setSessions]
  );

  const updatePersonas = useCallback(
    (personas: { me: PersonaConfig; reflector: PersonaConfig }) => {
      const nextSession: ChatSession = {
        ...activeSession,
        personas,
        updatedAt: new Date().toISOString(),
      };
      if (!nextSession.isEphemeral && adapterRef.current?.kind === 'sqlite') {
        persistSafe(
          adapterRef.current.upsertSessionMeta(nextSession),
          'update voices'
        );
      }
      setSessions((prev) =>
        prev.map((s) => (s.id === activeSession.id ? nextSession : s))
      );
    },
    [activeSession, persistSafe, setSessions]
  );

  const updateSessionDetails = useCallback(
    (patch: { tags?: string[]; outcome?: SessionOutcome }) => {
      const nextSession: ChatSession = {
        ...activeSession,
        tags: patch.tags,
        outcome: patch.outcome,
        updatedAt: new Date().toISOString(),
      };
      if (!nextSession.isEphemeral && adapterRef.current?.kind === 'sqlite') {
        persistSafe(
          adapterRef.current.upsertSessionMeta(nextSession),
          'update details'
        );
      }
      setSessions((prev) =>
        prev.map((s) => (s.id === activeSession.id ? nextSession : s))
      );
    },
    [activeSession, persistSafe, setSessions]
  );

  const distillAndBurnSession = useCallback(
    (id: string, takeaway: string, tags?: string[], outcome?: SessionOutcome) => {
      const target = sessions.find((s) => s.id === id);
      if (!target) return;

      const cleanTakeaway = takeaway.trim();
      embeddingQueue.cancelSession(id);

      // No takeaway provided -> burn the entire session immediately
      if (!cleanTakeaway) {
        if (!target.isEphemeral && adapterRef.current?.kind === 'sqlite') {
          persistSafe(adapterRef.current.deleteSession(id), 'burn chat');
        }
        const remaining = sessions.filter((s) => s.id !== id);
        const fallback = pickFallbackSession(remaining, target);
        if (!fallback) {
          const fresh = createSession('New Reflection');
          if (adapterRef.current?.kind === 'sqlite') {
            persistSafe(adapterRef.current.upsertSessionMeta(fresh), 'new reflection');
          }
          setSessions([fresh]);
          setActiveSessionId(fresh.id);
        } else {
          setSessions(remaining);
          setActiveSessionId((prev) => (prev === id ? fallback.id : prev));
        }
        showNotice('Raw chat permanently burned');
        return;
      }

      const now = new Date().toISOString();
      const distilledSession: ChatSession = {
        ...target,
        isEphemeral: false,
        title: target.isEphemeral ? 'Distilled Takeaway' : target.title,
        tags: tags && tags.length > 0 ? tags : target.tags,
        outcome: outcome ?? target.outcome,
        updatedAt: now,
        messages: [
          {
            id: createId(),
            role: 'meta',
            text: cleanTakeaway,
            createdAt: now,
          },
        ],
      };

      // Delete old session row first so ALL raw messages & old embeddings vanish from SQLite
      if (adapterRef.current?.kind === 'sqlite') {
        const adapter = adapterRef.current;
        persistSafe(
          (async () => {
            if (!target.isEphemeral) {
              await adapter.deleteSession(id);
            }
            await adapter.upsertSession(distilledSession);
          })(),
          'distill & burn'
        );
      }

      embeddingQueue.enqueueSession(distilledSession);
      setSessions((prev) =>
        prev.map((s) => (s.id === id ? distilledSession : s))
      );
      showNotice('Takeaway kept — raw chat permanently burned');
    },
    [sessions, persistSafe, showNotice, setSessions, setActiveSessionId]
  );

  const archiveSession = useCallback(
    (id: string) => {
      const target = sessions.find((s) => s.id === id);
      if (!target || target.archivedAt || target.isEphemeral) return;

      const archived: ChatSession = {
        ...target,
        archivedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (adapterRef.current?.kind === 'sqlite') {
        persistSafe(adapterRef.current.upsertSessionMeta(archived), 'archive');
      }

      const remainingActive = sessions.filter(
        (s) => s.id !== id && !s.archivedAt
      );
      if (activeSessionId === id) {
        if (remainingActive.length === 0) {
          const fresh = createSession('New Reflection');
          if (adapterRef.current?.kind === 'sqlite') {
            persistSafe(
              adapterRef.current.upsertSessionMeta(fresh),
              'new reflection'
            );
          }
          setSessions((prev) => [
            fresh,
            ...prev.map((s) => (s.id === id ? archived : s)),
          ]);
          setActiveSessionId(fresh.id);
        } else {
          setSessions((prev) =>
            prev.map((s) => (s.id === id ? archived : s))
          );
          setActiveSessionId(remainingActive[0].id);
        }
      } else {
        setSessions((prev) => prev.map((s) => (s.id === id ? archived : s)));
      }

      showUndo({
        label: `Archived "${target.title}"`,
        restore: () => {
          const restored: ChatSession = {
            ...archived,
            archivedAt: undefined,
            updatedAt: new Date().toISOString(),
          };
          if (adapterRef.current?.kind === 'sqlite') {
            persistSafe(
              adapterRef.current.upsertSessionMeta(restored),
              'unarchive'
            );
          }
          setSessions((prev) =>
            prev.map((s) => (s.id === id ? restored : s))
          );
          setActiveSessionId(id);
        },
      });
    },
    [sessions, activeSessionId, persistSafe, showUndo, setSessions, setActiveSessionId]
  );

  const unarchiveSession = useCallback(
    (id: string) => {
      const target = sessions.find((s) => s.id === id);
      if (!target || !target.archivedAt) return;

      const restored: ChatSession = {
        ...target,
        archivedAt: undefined,
        updatedAt: new Date().toISOString(),
      };
      if (adapterRef.current?.kind === 'sqlite') {
        persistSafe(adapterRef.current.upsertSessionMeta(restored), 'unarchive');
      }
      setSessions((prev) => prev.map((s) => (s.id === id ? restored : s)));
      setActiveSessionId(id);
      showNotice(`Restored "${target.title}" to Active`);
    },
    [sessions, persistSafe, showNotice, setSessions, setActiveSessionId]
  );

  const importJson = useCallback(async () => {
    try {
      const result = await importSessionJson();
      if (!result) return;

      if (result.kind === 'backup') {
        for (const s of result.sessions) {
          if (adapterRef.current?.kind === 'sqlite') {
            persistSafe(adapterRef.current.upsertSession(s), 'restore backup');
          }
          embeddingQueue.enqueueSession(s);
        }
        setSessions((prev) => [...result.sessions, ...prev]);
        setActiveSessionId(result.sessions[0].id);
        showNotice(`Restored ${result.sessions.length} reflections`);
      } else {
        if (adapterRef.current?.kind === 'sqlite') {
          persistSafe(
            adapterRef.current.upsertSession(result.session),
            'import JSON'
          );
        }
        embeddingQueue.enqueueSession(result.session);
        setSessions((prev) => [result.session, ...prev]);
        setActiveSessionId(result.session.id);
        showNotice(`Imported "${result.session.title}"`);
      }
    } catch {
      showNotice('Could not parse that JSON file');
    }
  }, [showNotice, persistSafe, setSessions, setActiveSessionId]);

  const exportJson = useCallback(async () => {
    if (activeSession.messages.length === 0) {
      showNotice('Nothing to export yet — write a message first');
      return;
    }
    try {
      const ok = await exportSessionJson(activeSession);
      if (ok) showNotice('Saved JSON');
    } catch {
      showNotice('Could not export JSON');
    }
  }, [activeSession, showNotice]);

  const exportMarkdown = useCallback(async () => {
    if (activeSession.messages.length === 0) {
      showNotice('Nothing to export yet — write a message first');
      return;
    }
    try {
      const ok = await exportSessionMarkdown(activeSession);
      if (ok) showNotice('Saved Markdown');
    } catch {
      showNotice('Could not export Markdown');
    }
  }, [activeSession, showNotice]);

  const exportAllBackup = useCallback(async () => {
    const persistable = sessions.filter((s) => !s.isEphemeral);
    if (persistable.every((s) => s.messages.length === 0)) {
      showNotice('Nothing to back up yet — all reflections are empty');
      return;
    }
    try {
      const ok = await exportAllBackupJson(persistable);
      if (ok) showNotice('Saved full backup JSON');
    } catch {
      showNotice('Could not export backup');
    }
  }, [sessions, showNotice]);

  const resetAllData = useCallback(async () => {
    try {
      embeddingQueue.clearAll();
      if (adapterRef.current) {
        await adapterRef.current.clearAllData();
      }
      const fresh = createSession('New Reflection');
      if (adapterRef.current?.kind === 'sqlite') {
        await adapterRef.current.upsertSessionMeta(fresh);
      }
      setSessions([fresh]);
      setActiveSessionId(fresh.id);
      showNotice('All reflections deleted — starting fresh');
    } catch (err) {
      console.error('Failed to reset data:', err);
      showNotice('Could not delete all reflections');
    }
  }, [setSessions, setActiveSessionId, showNotice]);

  return {
    isHydrated: storageKind !== 'loading',
    sessions,
    activeSession,
    selectSession,
    createNewSession,
    createEphemeralSession,
    renameSession,
    deleteSession,
    sendMessage,
    flipMessageRole,
    editMessage,
    deleteMessage,
    updatePersonas,
    updateSessionDetails,
    distillAndBurnSession,
    archiveSession,
    unarchiveSession,
    importJson,
    exportJson,
    exportMarkdown,
    exportAllBackup,
    resetAllData,
  };
}
