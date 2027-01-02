import { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Command,
  EyeOff,
  FileUp,
  HelpCircle,
  Lock,
  MessageSquarePlus,
  Moon,
  Pencil,
  Search,
  ShieldCheck,
  Sun,
  Monitor,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import { PERSONA_COLORS } from '../constants/personas';
import type { ChatSession } from '../types/monologue';

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  theme: 'system' | 'light' | 'dark';
  onSelectSession: (id: string) => void;
  onCreateSession: () => void;
  onCreateEphemeralSession: () => void;
  onRenameSession: (id: string, title: string) => void;
  onArchiveSession: (id: string) => void;
  onUnarchiveSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onImportJson: () => void;
  onCycleTheme: () => void;
  isArchiveLocked: boolean;
  hasArchivePin: boolean;
  onRequestUnlockArchive: () => void;
  onLockArchive: () => void;
  onConfigureArchivePin: () => void;
  onOpenCommands: () => void;
  onOpenShortcuts: () => void;
}

export function Sidebar({
  sessions,
  activeSessionId,
  theme,
  onSelectSession,
  onCreateSession,
  onCreateEphemeralSession,
  onRenameSession,
  onArchiveSession,
  onUnarchiveSession,
  onDeleteSession,
  onImportJson,
  onCycleTheme,
  isArchiveLocked,
  hasArchivePin,
  onRequestUnlockArchive,
  onLockArchive,
  onConfigureArchivePin,
  onOpenCommands,
  onOpenShortcuts,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const { activeSessions, archivedSessions } = useMemo(() => {
    const active: ChatSession[] = [];
    const archived: ChatSession[] = [];
    for (const s of sessions) {
      if (s.archivedAt) archived.push(s);
      else active.push(s);
    }
    return { activeSessions: active, archivedSessions: archived };
  }, [sessions]);

  const matchesQuery = (s: ChatSession, q: string) =>
    !q ||
    s.title.toLowerCase().includes(q) ||
    s.messages.some((m) => m.text.toLowerCase().includes(q));

  const trimmedQuery = query.trim().toLowerCase();
  const baseList = view === 'active' ? activeSessions : archivedSessions;
  const filtered =
    view === 'archived' && isArchiveLocked
      ? []
      : baseList.filter((s) => matchesQuery(s, trimmedQuery));
  const otherMatchCount =
    trimmedQuery && !(view === 'active' && isArchiveLocked)
      ? (view === 'active' ? archivedSessions : activeSessions).filter((s) =>
          matchesQuery(s, trimmedQuery)
        ).length
      : 0;

  const startRename = (s: ChatSession) => {
    setEditingId(s.id);
    setDraftTitle(s.title);
  };

  const commitRename = (id: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed) onRenameSession(id, trimmed);
    setEditingId(null);
  };

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;
  const themeLabel =
    theme === 'dark' ? 'Dark mode' : theme === 'light' ? 'Light mode' : 'System theme';

  return (
    <aside className="w-64 shrink-0 flex flex-col border-r border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 select-none">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src="./pwa-192.png"
            alt="Monologue"
            className="h-7 w-7 rounded-lg object-contain shrink-0"
          />
          <span className="font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Monologue
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onCreateEphemeralSession}
            title="New Off-the-Record tab (memory only)"
            className="p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:text-amber-300 dark:hover:bg-amber-950/40 transition-colors"
          >
            <EyeOff className="w-4 h-4" />
          </button>
          <button
            onClick={onCreateSession}
            title="New reflection"
            className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <MessageSquarePlus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-3 pb-2 space-y-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              view === 'active'
                ? 'Search active reflections...'
                : 'Search archived...'
            }
            className="w-full pl-8 pr-3 py-1.5 text-base sm:text-xs rounded-lg bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          />
        </div>

        {/* Active / Archived segmented switch */}
        <div className="grid grid-cols-2 gap-0.5 p-0.5 rounded-lg bg-slate-200/60 dark:bg-slate-800/80 text-xs">
          <button
            type="button"
            onClick={() => setView('active')}
            className={`py-2 rounded-md font-medium transition-colors ${
              view === 'active'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Active ({activeSessions.length})
          </button>
          <button
            type="button"
            onClick={() => setView('archived')}
            className={`py-2 rounded-md font-medium transition-colors inline-flex items-center justify-center gap-1 ${
              view === 'archived'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {isArchiveLocked && <Lock className="w-3 h-3" />}
            <span>Archived ({archivedSessions.length})</span>
          </button>
        </div>
      </div>

      {/* Sessions list */}
      <div className="flex-1 overflow-y-auto px-2 py-1 space-y-0.5">
        {view === 'archived' && !isArchiveLocked && (
          <div className="flex items-center gap-1 mb-1">
            {hasArchivePin && (
              <button
                type="button"
                onClick={onLockArchive}
                className="flex-1 flex items-center justify-center gap-1.5 text-xs py-2 rounded-lg bg-slate-200/60 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock Archive</span>
              </button>
            )}
            <button
              type="button"
              onClick={onConfigureArchivePin}
              title={hasArchivePin ? 'Change Archive PIN' : 'Set Archive PIN'}
              className={`flex items-center justify-center gap-1.5 text-xs py-2 px-3 rounded-lg bg-slate-200/60 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors ${
                hasArchivePin ? '' : 'flex-1'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{hasArchivePin ? 'PIN' : 'Set Archive PIN'}</span>
            </button>
          </div>
        )}

        {view === 'archived' && isArchiveLocked ? (
          <div className="py-10 px-4 text-center space-y-2.5">
            <div className="w-9 h-9 mx-auto rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 flex items-center justify-center">
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Archive is locked
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                Enter your PIN to view archived reflections.
              </p>
            </div>
            <button
              type="button"
              onClick={onRequestUnlockArchive}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-slate-200 dark:text-slate-900 transition-colors"
            >
              Unlock Archive
            </button>
          </div>
        ) : (
          filtered.map((session) => {
          const isActive = session.id === activeSessionId;
          const isEditing = editingId === session.id;
          const lastMsg = session.messages[session.messages.length - 1];

          return (
            <div
              key={session.id}
              onClick={() => !isEditing && onSelectSession(session.id)}
              className={`group relative flex flex-col gap-0.5 px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
                isActive
                  ? 'bg-white dark:bg-slate-800 shadow-xs border border-slate-200/80 dark:border-slate-700/70'
                  : 'hover:bg-slate-200/50 dark:hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              {isEditing ? (
                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    autoFocus
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(session.id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    className="flex-1 min-w-0 text-base sm:text-xs px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-sky-400 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                  <button
                    onClick={() => commitRename(session.id)}
                    className="p-2 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-medium truncate text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 min-w-0">
                      {session.isEphemeral ? (
                        <EyeOff className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      ) : (
                        <span className="inline-flex items-center -space-x-1 shrink-0">
                          <span
                            className="w-2 h-2 rounded-full ring-1 ring-white dark:ring-slate-900"
                            style={{
                              backgroundColor:
                                (PERSONA_COLORS[session.personas.reflector.color] ?? PERSONA_COLORS.sky).swatch,
                            }}
                          />
                          <span
                            className="w-2 h-2 rounded-full ring-1 ring-white dark:ring-slate-900"
                            style={{
                              backgroundColor:
                                (PERSONA_COLORS[session.personas.me.color] ?? PERSONA_COLORS.emerald).swatch,
                            }}
                          />
                        </span>
                      )}
                      <span className="truncate">{session.title}</span>
                    </span>
                  </div>
                  <p className="text-[11px] truncate text-slate-400 dark:text-slate-500">
                    {lastMsg
                      ? lastMsg.text.replace(/\*\*|`|#>?\s?/g, '')
                      : 'Empty reflection'}
                  </p>
                  <div
                    className={`${
                      isActive ? 'flex' : 'hidden group-hover:flex'
                    } items-center justify-end gap-1 pt-1 mt-0.5 border-t border-slate-200/60 dark:border-slate-700/50`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => startRename(session)}
                      title="Rename"
                      className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 active:bg-slate-200 transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {!session.isEphemeral && (session.archivedAt ? (
                      <button
                        onClick={() => onUnarchiveSession(session.id)}
                        title="Restore to Active"
                        className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 active:bg-emerald-100 transition-colors"
                      >
                        <ArchiveRestore className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        onClick={() => onArchiveSession(session.id)}
                        title="Archive reflection"
                        className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 active:bg-amber-100 transition-colors"
                      >
                        <Archive className="w-4 h-4" />
                      </button>
                    ))}
                    {sessions.length > 1 && (
                      <button
                        onClick={() => onDeleteSession(session.id)}
                        title="Delete reflection"
                        className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 active:bg-rose-100 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        }))}

        {!(view === 'archived' && isArchiveLocked) && filtered.length === 0 && (
          <p className="text-xs text-slate-400 text-center py-6 px-2">
            {view === 'archived' && !trimmedQuery
              ? 'No archived reflections yet'
              : 'No matching reflections'}
          </p>
        )}

        {otherMatchCount > 0 && (
          <button
            type="button"
            onClick={() => setView(view === 'active' ? 'archived' : 'active')}
            className="w-full text-center text-[11px] py-1.5 px-2 rounded-lg text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors"
          >
            {otherMatchCount} match{otherMatchCount === 1 ? '' : 'es'} in{' '}
            {view === 'active' ? 'Archived' : 'Active'} →
          </button>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-slate-200/80 dark:border-slate-800">
        <div className="p-2.5 pb-1.5 flex items-center justify-between gap-1">
          <button
            onClick={onImportJson}
            title="Import JSON chat"
            className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <FileUp className="w-4 h-4" />
            <span>Import</span>
          </button>

          <div className="flex items-center gap-0.5">
            <button
              onClick={onOpenCommands}
              title="Command Palette (Ctrl+K)"
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Command className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenShortcuts}
              title="Shortcuts & Guide (F1)"
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              onClick={onCycleTheme}
              title={themeLabel}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ThemeIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="px-3 pb-2 text-[10px] text-slate-400/80 dark:text-slate-500/80 truncate">
          v{__APP_VERSION__} · Built{' '}
          {new Date(__BUILD_TIME__).toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>
    </aside>
  );
}
