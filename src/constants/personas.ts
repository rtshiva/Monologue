import type { PersonaColorKey, PersonaConfig, SessionOutcome } from '../types/monologue';

export interface ColorThemeTokens {
  label: string;
  swatch: string;
  bubbleLight: string;
  bubbleDark: string;
  badgeLight: string;
  badgeDark: string;
  ring: string;
  buttonBg: string;
}

export const PERSONA_COLORS: Record<PersonaColorKey, ColorThemeTokens> = {
  emerald: {
    label: 'Sage',
    swatch: '#10b981',
    bubbleLight: 'bg-emerald-50 border-emerald-200/80 text-emerald-950',
    bubbleDark: 'dark:bg-emerald-950/60 dark:border-emerald-800/70 dark:text-emerald-50',
    badgeLight: 'text-emerald-700',
    badgeDark: 'dark:text-emerald-300',
    ring: 'ring-emerald-500/40',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
  sky: {
    label: 'Calm Sky',
    swatch: '#0ea5e9',
    bubbleLight: 'bg-sky-50 border-sky-200/80 text-sky-950',
    bubbleDark: 'dark:bg-sky-950/60 dark:border-sky-800/70 dark:text-sky-50',
    badgeLight: 'text-sky-700',
    badgeDark: 'dark:text-sky-300',
    ring: 'ring-sky-500/40',
    buttonBg: 'bg-sky-600 hover:bg-sky-700 text-white',
  },
  violet: {
    label: 'Iris',
    swatch: '#8b5cf6',
    bubbleLight: 'bg-violet-50 border-violet-200/80 text-violet-950',
    bubbleDark: 'dark:bg-violet-950/60 dark:border-violet-800/70 dark:text-violet-50',
    badgeLight: 'text-violet-700',
    badgeDark: 'dark:text-violet-300',
    ring: 'ring-violet-500/40',
    buttonBg: 'bg-violet-600 hover:bg-violet-700 text-white',
  },
  amber: {
    label: 'Warm Amber',
    swatch: '#f59e0b',
    bubbleLight: 'bg-amber-50 border-amber-200/80 text-amber-950',
    bubbleDark: 'dark:bg-amber-950/50 dark:border-amber-800/70 dark:text-amber-50',
    badgeLight: 'text-amber-700',
    badgeDark: 'dark:text-amber-300',
    ring: 'ring-amber-500/40',
    buttonBg: 'bg-amber-600 hover:bg-amber-700 text-white',
  },
  rose: {
    label: 'Rose',
    swatch: '#f43f5e',
    bubbleLight: 'bg-rose-50 border-rose-200/80 text-rose-950',
    bubbleDark: 'dark:bg-rose-950/50 dark:border-rose-800/70 dark:text-rose-50',
    badgeLight: 'text-rose-700',
    badgeDark: 'dark:text-rose-300',
    ring: 'ring-rose-500/40',
    buttonBg: 'bg-rose-600 hover:bg-rose-700 text-white',
  },
  slate: {
    label: 'Stone',
    swatch: '#64748b',
    bubbleLight: 'bg-slate-100 border-slate-200 text-slate-900',
    bubbleDark: 'dark:bg-slate-800/80 dark:border-slate-700 dark:text-slate-100',
    badgeLight: 'text-slate-600',
    badgeDark: 'dark:text-slate-300',
    ring: 'ring-slate-500/40',
    buttonBg: 'bg-slate-700 hover:bg-slate-800 text-white',
  },
};

export const DEFAULT_PERSONAS: { me: PersonaConfig; reflector: PersonaConfig } = {
  me: { name: 'Me', color: 'emerald' },
  reflector: { name: 'Reflector', color: 'sky' },
};

export const SOCRATIC_PROMPTS: { category: string; prompts: string[] }[] = [
  {
    category: 'Distanced Self-Talk',
    prompts: [
      'If a close friend came to you with this exact feeling, what would you ask them?',
      'What would you say to yourself about this a year from now?',
      'What part of this situation is actually within your control right now?',
    ],
  },
  {
    category: 'Exploring the Feeling',
    prompts: [
      'What is this emotion trying to protect you from right now?',
      'Where do you feel this most strongly, and what triggered it?',
      'What do you need most in this moment—clarity, rest, or to be heard?',
    ],
  },
  {
    category: 'Clarity & Next Step',
    prompts: [
      'What part of this is an objective fact, and what part is a story you are telling yourself?',
      'If you stopped fighting this feeling for five minutes, what would it tell you?',
      'What is the smallest, kindest next step you can take today?',
    ],
  },
  {
    category: 'Deciding',
    prompts: [
      'How will you feel about this choice in 10 days, 10 months, and 10 years?',
      'Is this a one-way door, or a reversible experiment you can adjust later?',
      'Which option aligns more with the person you want to be a year from now?',
    ],
  },
  {
    category: 'Calming & Grounding',
    prompts: [
      'What is one simple fact that is steady or safe right now?',
      'What is the worst realistic outcome—and how would you get through the week after?',
      'What can you set down until tomorrow morning without anything breaking?',
    ],
  },
];

export const DECISION_CARD_TEMPLATE = `**Decision:** \n**Because:** \n**Next step:** `;

export const TOPIC_TAGS = [
  'Work',
  'Personal',
  'Family',
  'Kids',
  'Health',
  'Money',
  'Self',
] as const;

export const SESSION_OUTCOMES: ReadonlyArray<{
  id: SessionOutcome;
  label: string;
  activeClass: string;
}> = [
  {
    id: 'cleared',
    label: 'Cleared my head',
    activeClass:
      'bg-emerald-100 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200',
  },
  {
    id: 'decided',
    label: 'Reached a decision',
    activeClass:
      'bg-sky-100 dark:bg-sky-950/70 border-sky-300 dark:border-sky-700 text-sky-900 dark:text-sky-200',
  },
  {
    id: 'open',
    label: 'Still open',
    activeClass:
      'bg-slate-200 dark:bg-slate-700 border-slate-400 dark:border-slate-500 text-slate-900 dark:text-slate-100',
  },
  {
    id: 'unhelpful',
    label: "Didn't help",
    activeClass:
      'bg-stone-200 dark:bg-stone-700 border-stone-400 dark:border-stone-500 text-stone-900 dark:text-stone-100',
  },
];
