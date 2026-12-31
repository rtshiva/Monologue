import { useState } from 'react';
import { ArrowUpRight, Sparkles, X } from 'lucide-react';
import type { ChatSession } from '../types/monologue';
import { MarkdownText } from './MarkdownText';

interface InsightsModalProps {
  sessions: ChatSession[];
  activeSessionId: string;
  isArchiveLocked: boolean;
  onJumpToSession: (sessionId: string) => void;
  onClose: () => void;
}

export function InsightsModal({
  sessions,
  activeSessionId,
  isArchiveLocked,
  onJumpToSession,
  onClose,
}: InsightsModalProps) {
  const [scope, setScope] = useState<'current' | 'all'>('all');

  const items = sessions
    .filter((s) => !s.isEphemeral)
    .filter((s) => !(isArchiveLocked && s.archivedAt))
    .filter((s) => scope === 'all' || s.id === activeSessionId)
    .flatMap((s) =>
      s.messages
        .filter((m) => m.role === 'meta')
        .map((m) => ({
          sessionId: s.id,
          sessionTitle: s.title,
          message: m,
        }))
    )
    .sort(
      (a, b) =>
        new Date(b.message.createdAt).getTime() -
        new Date(a.message.createdAt).getTime()
    );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[80vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Meta-Notes &amp; Insights
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
              <button
                onClick={() => setScope('current')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  scope === 'current'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                This Tab
              </button>
              <button
                onClick={() => setScope('all')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  scope === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                All Reflections
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {isArchiveLocked && scope === 'all' && (
            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center pb-1">
              Archived Meta-Notes are hidden while Archive is locked.
            </p>
          )}
          {items.length === 0 ? (
            <div className="text-center py-12 px-4">
              <Sparkles className="w-6 h-6 text-amber-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No Meta-Notes yet
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm mx-auto">
                Switch the composer to <strong>Meta-Note</strong> anytime to capture a
                realization or takeaway—your insights will collect here.
              </p>
            </div>
          ) : (
            items.map(({ sessionId, sessionTitle, message }) => (
              <div
                key={message.id}
                className="rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-950/20 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-medium text-amber-800 dark:text-amber-300 truncate">
                    {sessionTitle} ·{' '}
                    {new Date(message.createdAt).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  {sessionId !== activeSessionId && (
                    <button
                      onClick={() => {
                        onJumpToSession(sessionId);
                        onClose();
                      }}
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 shrink-0"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="text-slate-800 dark:text-slate-100">
                  <MarkdownText text={message.text} compact />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
