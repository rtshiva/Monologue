import type { ChatMessage, ChatSession } from '../types/monologue';

export type EmbeddingTargetType = 'session' | 'message';

export interface EmbeddingRecord {
  targetId: string;
  targetType: EmbeddingTargetType;
  model: string;
  contentHash: string;
  vector: number[];
  updatedAt: string;
}

export interface StorageAdapter {
  readonly kind: 'sqlite' | 'localStorage';
  init(): Promise<void>;
  loadSessions(): Promise<ChatSession[]>;
  upsertSession(session: ChatSession): Promise<void>;
  upsertSessionMeta(session: ChatSession): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
  upsertMessage(sessionId: string, message: ChatMessage): Promise<void>;
  deleteMessage(messageId: string): Promise<void>;
  loadEmbeddings(model: string): Promise<EmbeddingRecord[]>;
  upsertEmbedding(record: EmbeddingRecord): Promise<void>;
  deleteEmbedding(targetId: string): Promise<void>;
  clearAllData(): Promise<void>;
}

/**
 * Fast, deterministic FNV-1a 32-bit hash (hex string) for cache invalidation
 * of embeddings when message/session text changes.
 */
export function hashText(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
