import { useEffect, useState } from 'react';
import { ArrowUpRight, Compass, Loader2, Sparkles, X } from 'lucide-react';
import { embeddingClient, type AiStatus } from '../ai/embeddingClient';
import {
  buildSessionEmbeddingText,
  embeddingQueue,
  type SimilarMatch,
} from '../ai/embeddingQueue';
import type { ChatSession } from '../types/monologue';

interface SimilarReflectionsModalProps {
  activeSession: ChatSession;
  sessions: ChatSession[];
  isArchiveLocked: boolean;
  onJumpToSession: (sessionId: string) => void;
  onClose: () => void;
}

export function SimilarReflectionsModal({
  activeSession,
  sessions,
  isArchiveLocked,
  onJumpToSession,
  onClose,
}: SimilarReflectionsModalProps) {
  const [aiStatus, setAiStatus] = useState<AiStatus>(
    () => embeddingClient.getStatus().status
  );
  const [aiMessage, setAiMessage] = useState<string | undefined>(
    () => embeddingClient.getStatus().message
  );
  const visibleSessions = (
    isArchiveLocked ? sessions.filter((s) => !s.archivedAt) : sessions
  ).filter((s) => !s.isEphemeral);
  const activeHasContent = buildSessionEmbeddingText(activeSession).trim().length >= 12;
  const comparableSessions = visibleSessions.filter(
    (s) => s.id !== activeSession.id && buildSessionEmbeddingText(s).trim().length >= 12
  );
  const canSearch = activeHasContent && comparableSessions.length > 0;

  const [matches, setMatches] = useState<SimilarMatch[]>([]);
  const [isSearching, setIsSearching] = useState(canSearch);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = embeddingClient.subscribe((status, msg) => {
      setAiStatus(status);
      setAiMessage(msg);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    // Sanity check: skip booting the offline AI worker when there is nothing to compare
    if (!canSearch) return;

    let cancelled = false;
    (async () => {
      setIsSearching(true);
      setError(null);
      try {
        const results = await embeddingQueue.findSimilar(activeSession, visibleSessions);
        if (!cancelled) setMatches(results);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Local embedding model is not available.'
          );
        }
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeSession, visibleSessions, canSearch]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[80vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-sky-500 shrink-0" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              Similar Past Reflections
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              title={aiMessage || '100% local offline model'}
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                aiStatus === 'ready'
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : aiStatus === 'loading'
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                  : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {aiStatus === 'ready'
                ? 'Offline AI Ready'
                : aiStatus === 'loading'
                ? 'Loading Model…'
                : aiStatus === 'unavailable'
                ? 'Unavailable'
                : 'Offline'}
            </span>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {!activeHasContent ? (
            <div className="py-12 px-4 text-center space-y-1.5">
              <Compass className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Add a few words to this reflection first
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
                Once there is enough content here, Monologue can find related past
                reflections offline.
              </p>
            </div>
          ) : comparableSessions.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-1.5">
              <Compass className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No past reflections to compare yet
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
                Create at least one more reflection and write a few lines—this panel
                will surface similar themes and past Meta-Notes automatically.
              </p>
            </div>
          ) : isSearching ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin text-sky-500" />
              <p className="text-xs">
                Comparing offline embeddings for “{activeSession.title}”…
              </p>
            </div>
          ) : error ? (
            <div className="py-10 px-4 text-center space-y-1.5">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Offline semantic search is unavailable
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
                {error}
              </p>
            </div>
          ) : matches.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-1.5">
              <Compass className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No similar past reflections yet
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm mx-auto">
                As you write more reflections, this panel surfaces past conversations
                that share similar feelings or themes—completely offline.
              </p>
            </div>
          ) : (
            matches.map(({ session, score, metaNotes }) => (
              <div
                key={session.id}
                className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {session.title}
                    </span>
                    {session.archivedAt && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                        Archived
                      </span>
                    )}
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 shrink-0">
                      {Math.round(score * 100)}% match
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      onJumpToSession(session.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 shrink-0"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>

                {metaNotes.length > 0 ? (
                  <div className="flex items-start gap-1.5 text-xs text-amber-900/90 dark:text-amber-200/90 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40 rounded-lg px-2.5 py-1.5">
                    <Sparkles className="w-3 h-3 text-amber-500 mt-0.5 shrink-0" />
                    <span className="line-clamp-2">{metaNotes[metaNotes.length - 1]}</span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {session.messages[session.messages.length - 1]?.text ?? 'Empty reflection'}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
