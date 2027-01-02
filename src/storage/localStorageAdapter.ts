import type { ChatMessage, ChatSession } from '../types/monologue';
import { loadStore, saveStore } from '../utils/sessionFactory';
import type { EmbeddingRecord, StorageAdapter } from './adapter';

const EMBEDDINGS_KEY = 'monologue_v3_embeddings';

export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = 'localStorage' as const;

  async init(): Promise<void> {
    // Nothing to initialize for browser localStorage
  }

  async loadSessions(): Promise<ChatSession[]> {
    return loadStore().sessions;
  }

  async upsertSession(session: ChatSession): Promise<void> {
    const store = loadStore();
    const idx = store.sessions.findIndex((s) => s.id === session.id);
    const sessions = [...store.sessions];
    if (idx >= 0) {
      sessions[idx] = session;
    } else {
      sessions.unshift(session);
    }
    saveStore({ ...store, sessions });
  }

  async upsertSessionMeta(session: ChatSession): Promise<void> {
    const store = loadStore();
    const sessions = store.sessions.map((s) =>
      s.id === session.id
        ? {
            ...s,
            title: session.title,
            personas: session.personas,
            updatedAt: session.updatedAt,
            archivedAt: session.archivedAt,
            tags: session.tags,
            outcome: session.outcome,
          }
        : s
    );
    saveStore({ ...store, sessions });
  }

  async deleteSession(sessionId: string): Promise<void> {
    const store = loadStore();
    const sessions = store.sessions.filter((s) => s.id !== sessionId);
    saveStore({
      ...store,
      sessions,
      activeSessionId:
        store.activeSessionId === sessionId
          ? sessions[0]?.id ?? ''
          : store.activeSessionId,
    });
  }

  async upsertMessage(sessionId: string, message: ChatMessage): Promise<void> {
    const store = loadStore();
    const sessions = store.sessions.map((s) => {
      if (s.id !== sessionId) return s;
      const idx = s.messages.findIndex((m) => m.id === message.id);
      const messages = [...s.messages];
      if (idx >= 0) {
        messages[idx] = message;
      } else {
        messages.push(message);
      }
      return { ...s, messages, updatedAt: message.updatedAt ?? message.createdAt };
    });
    saveStore({ ...store, sessions });
  }

  async deleteMessage(messageId: string): Promise<void> {
    const store = loadStore();
    const sessions = store.sessions.map((s) => ({
      ...s,
      messages: s.messages.filter((m) => m.id !== messageId),
    }));
    saveStore({ ...store, sessions });
    await this.deleteEmbedding(messageId);
  }

  private readAllEmbeddings(): EmbeddingRecord[] {
    try {
      const raw = localStorage.getItem(EMBEDDINGS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private writeAllEmbeddings(records: EmbeddingRecord[]): void {
    try {
      localStorage.setItem(EMBEDDINGS_KEY, JSON.stringify(records));
    } catch {
      // Ignore quota errors in browser dev fallback
    }
  }

  async loadEmbeddings(model: string): Promise<EmbeddingRecord[]> {
    return this.readAllEmbeddings().filter((r) => r.model === model);
  }

  async upsertEmbedding(record: EmbeddingRecord): Promise<void> {
    const all = this.readAllEmbeddings();
    const idx = all.findIndex((r) => r.targetId === record.targetId);
    if (idx >= 0) {
      all[idx] = record;
    } else {
      all.push(record);
    }
    this.writeAllEmbeddings(all);
  }

  async deleteEmbedding(targetId: string): Promise<void> {
    const all = this.readAllEmbeddings().filter((r) => r.targetId !== targetId);
    this.writeAllEmbeddings(all);
  }

  async clearAllData(): Promise<void> {
    try {
      localStorage.removeItem(EMBEDDINGS_KEY);
      localStorage.removeItem('monologue_v3_store');
    } catch {
      // Ignore storage access errors
    }
  }
}
