import { DEFAULT_PERSONAS, PERSONA_COLORS } from '../constants/personas';
import type {
  ChatMessage,
  ChatSession,
  PersonaColorKey,
  PersonaConfig,
  SessionOutcome,
} from '../types/monologue';
import { createId, createSession } from '../utils/sessionFactory';

export type ImportResult =
  | { kind: 'single'; session: ChatSession }
  | { kind: 'backup'; sessions: ChatSession[] };

function normalizePersona(raw: unknown, fallback: PersonaConfig): PersonaConfig {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const candidate = raw as Partial<PersonaConfig>;
  const name =
    typeof candidate.name === 'string' && candidate.name.trim()
      ? candidate.name.trim().slice(0, 24)
      : fallback.name;
  const color: PersonaColorKey =
    candidate.color && candidate.color in PERSONA_COLORS
      ? candidate.color
      : fallback.color;
  return { name, color };
}

function normalizeV3Session(
  raw: Record<string, unknown>,
  fallbackTitle: string
): ChatSession {
  const now = new Date().toISOString();
  const rawMessages = Array.isArray(raw.messages) ? raw.messages : [];
  const rawPersonas = (raw.personas ?? {}) as Record<string, unknown>;

  return {
    id: createId(),
    title:
      typeof raw.title === 'string' && raw.title.trim()
        ? raw.title.trim()
        : fallbackTitle,
    personas: {
      me: normalizePersona(rawPersonas.me, DEFAULT_PERSONAS.me),
      reflector: normalizePersona(
        rawPersonas.reflector,
        DEFAULT_PERSONAS.reflector
      ),
    },
    messages: rawMessages.map((m) => {
      const msg = (m ?? {}) as Partial<ChatMessage>;
      return {
        id: createId(),
        role:
          msg.role === 'me' || msg.role === 'reflector' || msg.role === 'meta'
            ? msg.role
            : 'me',
        text: String(msg.text ?? ''),
        createdAt: typeof msg.createdAt === 'string' ? msg.createdAt : now,
        updatedAt: typeof msg.updatedAt === 'string' ? msg.updatedAt : undefined,
      };
    }),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: now,
    archivedAt:
      typeof raw.archivedAt === 'string' && raw.archivedAt.trim()
        ? raw.archivedAt
        : undefined,
    tags: Array.isArray(raw.tags)
      ? Array.from(
          new Set(
            raw.tags
              .filter((t): t is string => typeof t === 'string')
              .map((t) => t.trim())
              .filter(Boolean)
          )
        )
      : undefined,
    outcome:
      raw.outcome === 'cleared' ||
      raw.outcome === 'decided' ||
      raw.outcome === 'open' ||
      raw.outcome === 'unhelpful'
        ? (raw.outcome as SessionOutcome)
        : undefined,
  };
}

/**
 * Parses:
 * - v3 full backup JSON: `{ version: 3, sessions: [...] }`
 * - v3 single session JSON: `{ title, personas, messages: [...] }`
 * - Legacy WinUI v2 JSON: `[{ Username: "User" | "Other", Text: "..." }]`
 */
export function parseImportedJson(
  rawJson: string,
  fallbackTitle: string
): ImportResult {
  const parsed: unknown = JSON.parse(rawJson);

  // Legacy WinUI v2 format
  if (Array.isArray(parsed)) {
    const now = new Date().toISOString();
    const messages: ChatMessage[] = parsed
      .filter(
        (item): item is { Username?: string; Text: string } =>
          Boolean(item && typeof item === 'object' && typeof (item as { Text?: unknown }).Text === 'string')
      )
      .map((item) => ({
        id: createId(),
        role: item.Username === 'User' ? 'me' : 'reflector',
        text: item.Text,
        createdAt: now,
      }));
    return { kind: 'single', session: createSession(fallbackTitle, messages) };
  }

  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;

    // Full v3 backup format
    if (Array.isArray(obj.sessions)) {
      const sessions = obj.sessions
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .map((s, idx) => normalizeV3Session(s, `${fallbackTitle} ${idx + 1}`));
      if (sessions.length === 0) {
        throw new Error('Backup file contains no sessions');
      }
      return { kind: 'backup', sessions };
    }

    // Single v3 session format
    if (Array.isArray(obj.messages)) {
      return {
        kind: 'single',
        session: normalizeV3Session(obj, fallbackTitle),
      };
    }
  }

  throw new Error('Unrecognized Monologue JSON format');
}
