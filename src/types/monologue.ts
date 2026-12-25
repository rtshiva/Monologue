export type MessageRole = 'me' | 'reflector' | 'meta';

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
}

export interface MonologueStore {
  sessions: ChatSession[];
  activeSessionId: string;
  theme: 'system' | 'light' | 'dark';
}
