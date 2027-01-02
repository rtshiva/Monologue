import { useMemo, useState } from 'react';
import { Clock, Search } from 'lucide-react';
import { ALL_EMOJIS, EMOJI_CATEGORIES } from '../constants/emojis';

const RECENT_KEY = 'monologue_v3_recent_emojis';
const MAX_RECENT = 12;

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function saveRecent(list: string[]): void {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
}

export function EmojiPicker({ onSelect }: EmojiPickerProps) {
  const [recent, setRecent] = useState<string[]>(() => loadRecent());
  const [activeTab, setActiveTab] = useState<string>(() =>
    loadRecent().length > 0 ? 'recent' : EMOJI_CATEGORIES[0].id
  );
  const [query, setQuery] = useState('');

  const handlePick = (char: string) => {
    const next = [char, ...recent.filter((e) => e !== char)].slice(0, MAX_RECENT);
    setRecent(next);
    saveRecent(next);
    onSelect(char);
  };

  const displayed = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return ALL_EMOJIS.filter((item) => item.keywords.includes(q)).map(
        (item) => item.char
      );
    }
    if (activeTab === 'recent') return recent;
    return (
      EMOJI_CATEGORIES.find((c) => c.id === activeTab)?.emojis.map(
        (item) => item.char
      ) ?? []
    );
  }, [query, activeTab, recent]);

  return (
    <div className="w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden">
      {/* Search */}
      <div className="p-2 border-b border-slate-200/80 dark:border-slate-800">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search emojis (calm, heart, think…)"
            className="w-full pl-8 pr-2.5 py-1 text-xs rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          />
        </div>
      </div>

      {/* Category tabs */}
      {!query.trim() && (
        <div className="px-1.5 pt-1.5 pb-1 flex items-center gap-0.5 border-b border-slate-200/60 dark:border-slate-800">
          {recent.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('recent')}
              title="Recent"
              className={`flex-1 h-7 rounded-lg flex items-center justify-center transition-colors ${
                activeTab === 'recent'
                  ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300'
                  : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
            </button>
          )}
          {EMOJI_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveTab(cat.id)}
              title={cat.label}
              className={`flex-1 h-7 rounded-lg text-sm flex items-center justify-center transition-colors ${
                activeTab === cat.id
                  ? 'bg-sky-50 dark:bg-sky-950/60'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 opacity-75 hover:opacity-100'
              }`}
            >
              {cat.icon}
            </button>
          ))}
        </div>
      )}

      {/* Emoji grid */}
      <div className="p-2 max-h-48 overflow-y-auto">
        {displayed.length === 0 ? (
          <p className="text-[11px] text-slate-400 text-center py-6">
            No matching emojis
          </p>
        ) : (
          <div className="grid grid-cols-6 gap-1">
            {displayed.map((char) => (
              <button
                key={char}
                type="button"
                onClick={() => handlePick(char)}
                className="h-9 rounded-lg text-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center"
              >
                {char}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* OS picker hint */}
      <div className="px-2.5 py-1.5 border-t border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-[10px] text-slate-400 flex items-center justify-between">
        <span>Offline curated set</span>
        <span className="hidden sm:inline">
          More: <kbd className="font-mono font-medium">Win + .</kbd>
        </span>
      </div>
    </div>
  );
}
