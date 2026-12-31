import { hashText, type EmbeddingRecord, type StorageAdapter } from '../storage/adapter';
import type { ChatSession } from '../types/monologue';
import { cosineSimilarity, EMBEDDING_MODEL_ID, embeddingClient } from './embeddingClient';

export function buildSessionEmbeddingText(session: ChatSession): string {
  const metaNotes = session.messages
    .filter((m) => m.role === 'meta')
    .map((m) => m.text);
  const recent = session.messages
    .filter((m) => m.role !== 'meta')
    .slice(-10)
    .map((m) => m.text);

  return [session.title, ...metaNotes, ...recent].filter(Boolean).join('\n');
}

export interface SimilarMatch {
  session: ChatSession;
  score: number;
  metaNotes: string[];
}

class EmbeddingQueue {
  private timers = new Map<string, number>();
  private generation = new Map<string, number>();
  private cache = new Map<string, EmbeddingRecord>();
  private adapter: StorageAdapter | null = null;

  async attachAdapter(adapter: StorageAdapter): Promise<void> {
    this.adapter = adapter;
    const rows = await adapter.loadEmbeddings(EMBEDDING_MODEL_ID);
    this.cache.clear();
    for (const row of rows) {
      if (row.targetType === 'session') {
        this.cache.set(row.targetId, row);
      }
    }
  }

  enqueueSession(session: ChatSession, delayMs = 1200): void {
    if (session.isEphemeral) return;
    const existingTimer = this.timers.get(session.id);
    if (existingTimer) window.clearTimeout(existingTimer);

    const text = buildSessionEmbeddingText(session).trim();
    if (text.length < 12) return;

    const contentHash = hashText(text);
    const cached = this.cache.get(session.id);
    if (cached && cached.contentHash === contentHash && cached.model === EMBEDDING_MODEL_ID) {
      return;
    }

    const gen = (this.generation.get(session.id) ?? 0) + 1;
    this.generation.set(session.id, gen);

    const timer = window.setTimeout(async () => {
      this.timers.delete(session.id);
      if (embeddingClient.getStatus().status === 'unavailable') return;
      try {
        const vector = await embeddingClient.embed(text);
        // Drop result if a newer edit or deletion occurred while embedding
        if (this.generation.get(session.id) !== gen) return;

        const record: EmbeddingRecord = {
          targetId: session.id,
          targetType: 'session',
          model: EMBEDDING_MODEL_ID,
          contentHash,
          vector,
          updatedAt: new Date().toISOString(),
        };
        this.cache.set(session.id, record);
        if (this.adapter) {
          await this.adapter.upsertEmbedding(record);
        }
      } catch {
        // Gracefully ignore when offline AI pack is unavailable
      }
    }, delayMs);

    this.timers.set(session.id, timer);
  }

  cancelSession(sessionId: string): void {
    const existingTimer = this.timers.get(sessionId);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
      this.timers.delete(sessionId);
    }
    this.generation.set(sessionId, (this.generation.get(sessionId) ?? 0) + 1);
    this.cache.delete(sessionId);
  }

  clearAll(): void {
    for (const timer of this.timers.values()) {
      window.clearTimeout(timer);
    }
    this.timers.clear();
    for (const id of this.cache.keys()) {
      this.generation.set(id, (this.generation.get(id) ?? 0) + 1);
    }
    this.cache.clear();
  }

  private async ensureVector(sessionId: string, text: string): Promise<number[]> {
    const contentHash = hashText(text);
    const cached = this.cache.get(sessionId);
    if (cached && cached.contentHash === contentHash && cached.model === EMBEDDING_MODEL_ID) {
      return cached.vector;
    }

    const gen = this.generation.get(sessionId) ?? 0;
    const vector = await embeddingClient.embed(text);

    // Prevent resurrecting embeddings for sessions cancelled/deleted mid-flight
    if ((this.generation.get(sessionId) ?? 0) === gen) {
      const record: EmbeddingRecord = {
        targetId: sessionId,
        targetType: 'session',
        model: EMBEDDING_MODEL_ID,
        contentHash,
        vector,
        updatedAt: new Date().toISOString(),
      };
      this.cache.set(sessionId, record);
      if (this.adapter) {
        await this.adapter.upsertEmbedding(record);
      }
    }

    return vector;
  }

  async findSimilar(
    activeSession: ChatSession,
    allSessions: ChatSession[],
    topK = 5
  ): Promise<SimilarMatch[]> {
    const queryText = buildSessionEmbeddingText(activeSession).trim();
    if (queryText.length < 12) return [];

    const queryVec = await this.ensureVector(activeSession.id, queryText);

    const matches: SimilarMatch[] = [];
    for (const candidate of allSessions) {
      if (candidate.id === activeSession.id || candidate.isEphemeral) continue;
      const candText = buildSessionEmbeddingText(candidate).trim();
      if (candText.length < 12) continue;

      const candVec = await this.ensureVector(candidate.id, candText);
      const score = cosineSimilarity(queryVec, candVec);
      if (score >= 0.25) {
        matches.push({
          session: candidate,
          score,
          metaNotes: candidate.messages
            .filter((m) => m.role === 'meta')
            .map((m) => m.text),
        });
      }
    }

    return matches.sort((a, b) => b.score - a.score).slice(0, topK);
  }
}

export const embeddingQueue = new EmbeddingQueue();
