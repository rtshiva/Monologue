export interface ShortcutDef {
  id: string;
  keys: string;
  desc: string;
}

export const SHORTCUT_REGISTRY = {
  switchVoice: { id: 'switchVoice', keys: 'Tab', desc: 'Switch active voice (Me ↔ Reflector)' },
  sendActive: { id: 'sendActive', keys: 'Enter', desc: 'Send as active voice' },
  sendOther: { id: 'sendOther', keys: 'Ctrl + Enter', desc: 'Send as the opposite voice' },
  newLine: { id: 'newLine', keys: 'Shift + Enter', desc: 'Insert a new line' },
  commandPalette: { id: 'commandPalette', keys: 'Ctrl + K', desc: 'Open Command Palette (all actions)' },
  newReflection: { id: 'newReflection', keys: 'Ctrl + N', desc: 'Start a new reflection tab' },
  toggleSidebar: { id: 'toggleSidebar', keys: 'Ctrl + B', desc: 'Toggle sidebar (focus mode)' },
  insights: { id: 'insights', keys: 'Ctrl + I', desc: 'Open Meta-Notes & Insights' },
  similar: { id: 'similar', keys: 'Ctrl + Shift + F', desc: 'Similar Past Reflections (Offline AI)' },
  privacyLock: { id: 'privacyLock', keys: 'Ctrl + L', desc: 'Privacy blur / lock screen' },
  help: { id: 'help', keys: 'F1', desc: 'Open this shortcuts guide' },
} as const satisfies Record<string, ShortcutDef>;

export const SHORTCUT_LIST: ShortcutDef[] = Object.values(SHORTCUT_REGISTRY);
