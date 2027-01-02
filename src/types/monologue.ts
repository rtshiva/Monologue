export type MessageRole = 'me' | 'reflector' | 'meta';

export type SessionOutcome = 'cleared' | 'decided' | 'open' | 'unhelpful';

export type PersonaColorKey =
  | 'emerald'
  | 'sky'
  | 'violet'
  | 'amber'
  | 'rose'
  | 'slate';

export interface PersonaConfig {
  name: string;
  color: PersonaColorKey;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  personas: {
    me: PersonaConfig;
    reflector: PersonaConfig;
  };
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  /** Optional broad life categories (e.g. Work, Personal, Family, Kids) */
  tags?: string[];
  /** Optional SRS-inspired post-session outcome feedback */
  outcome?: SessionOutcome;
  /** Memory-only "Off the Record" session: never persisted to disk or embedded */
  isEphemeral?: boolean;
}

export interface MonologueStore {
  sessions: ChatSession[];
  activeSessionId: string;
  theme: 'system' | 'light' | 'dark';
}
