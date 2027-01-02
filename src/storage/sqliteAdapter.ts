import Database from '@tauri-apps/plugin-sql';
import { DEFAULT_PERSONAS, PERSONA_COLORS } from '../constants/personas';
import type {
  ChatMessage,
  ChatSession,
  MessageRole,
  PersonaColorKey,
  SessionOutcome,
} from '../types/monologue';
import { loadStore } from '../utils/sessionFactory';
import type { EmbeddingRecord, EmbeddingTargetType, StorageAdapter } from './adapter';

interface SessionRow {
  id: string;
  title: string;
  me_name: string;
  me_color: string;
  reflector_name: string;
  reflector_color: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
  tags: string | null;
  outcome: string | null;
}

interface MessageRow {
  id: string;
  session_id: string;
  role: string;
  text: string;
  created_at: string;
  updated_at: string | null;
}

interface EmbeddingRow {
  target_id: string;
  target_type: string;
  model: string;
  content_hash: string;
  vector: string;
  updated_at: string;
}

const DB_URL = 'sqlite:monologue.db';
const MIGRATION_FLAG_KEY = 'monologue_v3_migrated_to_sqlite';

function safeColor(raw: string, fallback: PersonaColorKey): PersonaColorKey {
  return raw in PERSONA_COLORS ? (raw as PersonaColorKey) : fallback;
}

function safeRole(raw: string): MessageRole {
  return raw === 'me' || raw === 'reflector' || raw === 'meta' ? raw : 'me';
}

function safeOutcome(raw: string | null): SessionOutcome | undefined {
  return raw === 'cleared' ||
    raw === 'decided' ||
    raw === 'open' ||
    raw === 'unhelpful'
    ? raw
    : undefined;
}

export class SqliteAdapter implements StorageAdapter {
  readonly kind = 'sqlite' as const;
  private db: Database | null = null;

  private getDb(): Database {
    if (!this.db) {
      throw new Error('SqliteAdapter used before init()');
    }
    return this.db;
  }

  async init(): Promise<void> {
    this.db = await Database.load(DB_URL);
    await this.db.execute('PRAGMA foreign_keys = ON;');
    await this.runMigrations();
    await this.migrateFromLocalStorageIfNeeded();
  }

  private async runMigrations(): Promise<void> {
    const db = this.getDb();

    await db.execute(`
      CREATE TABLE IF NOT EXISTS schema_version (
        version INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL
      );
    `);

    const applied = await db.select<Array<{ version: number }>>(
      'SELECT version FROM schema_version;'
    );
    const hasV1 = applied.some((r) => r.version === 1);

    if (!hasV1) {
      await db.execute(`
        CREATE TABLE IF NOT EXISTS sessions (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          me_name TEXT NOT NULL,
          me_color TEXT NOT NULL,
          reflector_name TEXT NOT NULL,
          reflector_color TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);

      await db.execute(`
        CREATE TABLE IF NOT EXISTS messages (
          id TEXT PRIMARY KEY,
          session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
          role TEXT NOT NULL,
          text TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT
        );
      `);

      await db.execute(`
        CREATE INDEX IF NOT EXISTS idx_messages_session
        ON messages(session_id, created_at);
      `);

      await db.execute(`
        CREATE TABLE IF NOT EXISTS embeddings (
          target_id TEXT PRIMARY KEY,
          target_type TEXT NOT NULL,
          model TEXT NOT NULL,
          content_hash TEXT NOT NULL,
          vector TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);

      await db.execute(
        'INSERT OR IGNORE INTO schema_version (version, applied_at) VALUES (1, $1);',
        [new Date().toISOString()]
      );
    }

    const hasV2 = applied.some((r) => r.version === 2);
    if (!hasV2) {
      // Idempotency guard: inspect columns in case a previous run exited mid-migration
      const columns = await db.select<Array<{ name: string }>>(
        'PRAGMA table_info(sessions);'
      );
      const hasArchivedCol = columns.some((c) => c.name === 'archived_at');
      if (!hasArchivedCol) {
        await db.execute('ALTER TABLE sessions ADD COLUMN archived_at TEXT;');
      }
      await db.execute(`
        CREATE INDEX IF NOT EXISTS idx_sessions_archived
        ON sessions(archived_at, updated_at);
      `);
      await db.execute(
        'INSERT OR IGNORE INTO schema_version (version, applied_at) VALUES (2, $1);',
        [new Date().toISOString()]
      );
    }

    const hasV3 = applied.some((r) => r.version === 3);
    if (!hasV3) {
      const columns = await db.select<Array<{ name: string }>>(
        'PRAGMA table_info(sessions);'
      );
      if (!columns.some((c) => c.name === 'tags')) {
        await db.execute('ALTER TABLE sessions ADD COLUMN tags TEXT;');
      }
      await db.execute(
        'INSERT OR IGNORE INTO schema_version (version, applied_at) VALUES (3, $1);',
        [new Date().toISOString()]
      );
    }

    const hasV4 = applied.some((r) => r.version === 4);
    if (!hasV4) {
      const columns = await db.select<Array<{ name: string }>>(
        'PRAGMA table_info(sessions);'
      );
      if (!columns.some((c) => c.name === 'outcome')) {
        await db.execute('ALTER TABLE sessions ADD COLUMN outcome TEXT;');
      }
      await db.execute(
        'INSERT OR IGNORE INTO schema_version (version, applied_at) VALUES (4, $1);',
        [new Date().toISOString()]
      );
    }
  }

  private async migrateFromLocalStorageIfNeeded(): Promise<void> {
    if (localStorage.getItem(MIGRATION_FLAG_KEY) === '1') return;

    const db = this.getDb();
    const countRows = await db.select<Array<{ cnt: number }>>(
      'SELECT COUNT(*) as cnt FROM sessions;'
    );
    const existingCount = countRows[0]?.cnt ?? 0;

    if (existingCount === 0) {
      const legacy = loadStore();
      for (const session of legacy.sessions) {
        await this.upsertSession(session);
      }
    }

    localStorage.setItem(MIGRATION_FLAG_KEY, '1');
  }

  async loadSessions(): Promise<ChatSession[]> {
    const db = this.getDb();
    const sessionRows = await db.select<SessionRow[]>(
      'SELECT * FROM sessions ORDER BY updated_at DESC;'
    );
    const messageRows = await db.select<MessageRow[]>(
      'SELECT * FROM messages ORDER BY created_at ASC;'
    );

    const bySession = new Map<string, ChatMessage[]>();
    for (const row of messageRows) {
      const list = bySession.get(row.session_id) ?? [];
      list.push({
        id: row.id,
        role: safeRole(row.role),
        text: row.text,
        createdAt: row.created_at,
        updatedAt: row.updated_at ?? undefined,
      });
      bySession.set(row.session_id, list);
    }

    return sessionRows.map((s) => {
      let tags: string[] | undefined;
      if (s.tags) {
        try {
          const parsed = JSON.parse(s.tags);
          if (Array.isArray(parsed)) {
            const clean = parsed.filter((t): t is string => typeof t === 'string' && t.trim().length > 0);
            tags = clean.length > 0 ? clean : undefined;
          }
        } catch {
          tags = undefined;
        }
      }
      return {
        id: s.id,
        title: s.title,
        personas: {
          me: {
            name: s.me_name || DEFAULT_PERSONAS.me.name,
            color: safeColor(s.me_color, DEFAULT_PERSONAS.me.color),
          },
          reflector: {
            name: s.reflector_name || DEFAULT_PERSONAS.reflector.name,
            color: safeColor(s.reflector_color, DEFAULT_PERSONAS.reflector.color),
          },
        },
        messages: bySession.get(s.id) ?? [],
        createdAt: s.created_at,
        updatedAt: s.updated_at,
        archivedAt: s.archived_at ?? undefined,
        tags,
        outcome: safeOutcome(s.outcome),
      };
    });
  }

  async upsertSessionMeta(session: ChatSession): Promise<void> {
    const db = this.getDb();
    await db.execute(
      `INSERT INTO sessions (
        id, title, me_name, me_color, reflector_name, reflector_color, created_at, updated_at, archived_at, tags, outcome
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        me_name = excluded.me_name,
        me_color = excluded.me_color,
        reflector_name = excluded.reflector_name,
        reflector_color = excluded.reflector_color,
        updated_at = excluded.updated_at,
        archived_at = excluded.archived_at,
        tags = excluded.tags,
        outcome = excluded.outcome;`,
      [
        session.id,
        session.title,
        session.personas.me.name,
        session.personas.me.color,
        session.personas.reflector.name,
        session.personas.reflector.color,
        session.createdAt,
        session.updatedAt,
        session.archivedAt ?? null,
        session.tags && session.tags.length > 0 ? JSON.stringify(session.tags) : null,
        session.outcome ?? null,
      ]
    );
  }

  async upsertSession(session: ChatSession): Promise<void> {
    await this.upsertSessionMeta(session);
    for (const msg of session.messages) {
      await this.upsertMessage(session.id, msg);
    }
  }

  async deleteSession(sessionId: string): Promise<void> {
    const db = this.getDb();
    await db.execute(
      `DELETE FROM embeddings
       WHERE target_id = $1
          OR target_id IN (SELECT id FROM messages WHERE session_id = $1);`,
      [sessionId]
    );
    await db.execute('DELETE FROM sessions WHERE id = $1;', [sessionId]);
  }

  async upsertMessage(sessionId: string, message: ChatMessage): Promise<void> {
    const db = this.getDb();
    await db.execute(
      `INSERT INTO messages (id, session_id, role, text, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT(id) DO UPDATE SET
         role = excluded.role,
         text = excluded.text,
         updated_at = excluded.updated_at;`,
      [
        message.id,
        sessionId,
        message.role,
        message.text,
        message.createdAt,
        message.updatedAt ?? null,
      ]
    );
  }

  async deleteMessage(messageId: string): Promise<void> {
    const db = this.getDb();
    await db.execute('DELETE FROM messages WHERE id = $1;', [messageId]);
    await db.execute('DELETE FROM embeddings WHERE target_id = $1;', [messageId]);
  }

  async loadEmbeddings(model: string): Promise<EmbeddingRecord[]> {
    const db = this.getDb();
    const rows = await db.select<EmbeddingRow[]>(
      'SELECT * FROM embeddings WHERE model = $1;',
      [model]
    );

    const results: EmbeddingRecord[] = [];
    for (const row of rows) {
      try {
        const vector = JSON.parse(row.vector) as number[];
        if (Array.isArray(vector) && vector.length > 0) {
          results.push({
            targetId: row.target_id,
            targetType: row.target_type as EmbeddingTargetType,
            model: row.model,
            contentHash: row.content_hash,
            vector,
            updatedAt: row.updated_at,
          });
        }
      } catch {
        // Skip corrupted embedding rows
      }
    }
    return results;
  }

  async upsertEmbedding(record: EmbeddingRecord): Promise<void> {
    const db = this.getDb();
    await db.execute(
      `INSERT INTO embeddings (target_id, target_type, model, content_hash, vector, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT(target_id) DO UPDATE SET
         target_type = excluded.target_type,
         model = excluded.model,
         content_hash = excluded.content_hash,
         vector = excluded.vector,
         updated_at = excluded.updated_at;`,
      [
        record.targetId,
        record.targetType,
        record.model,
        record.contentHash,
        JSON.stringify(record.vector),
        record.updatedAt,
      ]
    );
  }

  async deleteEmbedding(targetId: string): Promise<void> {
    const db = this.getDb();
    await db.execute('DELETE FROM embeddings WHERE target_id = $1;', [targetId]);
  }

  async clearAllData(): Promise<void> {
    const db = this.getDb();
    await db.execute('DELETE FROM embeddings;');
    await db.execute('DELETE FROM messages;');
    await db.execute('DELETE FROM sessions;');
  }
}
