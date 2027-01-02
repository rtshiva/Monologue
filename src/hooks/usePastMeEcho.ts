import { useEffect, useState } from 'react';
import { buildSessionEmbeddingText, embeddingQueue } from '../ai/embeddingQueue';
import type { ChatSession } from '../types/monologue';

export interface PastMeEcho {
  sessionId: string;
  title: string;
  dateLabel: string;
  tags: string[];
  takeaway: string;
  score: number;
}

const MIN_SCORE = 0.52;

/**
 * Quietly finds the single strongest matching past Meta-Note / distilled takeaway
 * using the bundled offline embedding model.
 * Never runs on Off-the-Record tabs or reads locked Archived sessions.
 */
export function usePastMeEcho(
  activeSession: ChatSession,
  allSessions: ChatSession[],
  isArchiveLocked: boolean
) {
  const [echoState, setEchoState] = useState<{
    forSessionId: string;
    echo: PastMeEcho;
  } | null>(null);
  const [dismissedFor, setDismissedFor] = useState<Set<string>>(() => new Set());

  const activeText = buildSessionEmbeddingText(activeSession).trim();
  const canCheck =
    !activeSession.isEphemeral &&
    !dismissedFor.has(activeSession.id) &&
    activeText.length >= 20;

  const candidates = allSessions.filter(
    (s) =>
      s.id !== activeSession.id &&
      !s.isEphemeral &&
      !(isArchiveLocked && s.archivedAt) &&
      s.messages.some((m) => m.role === 'meta')
  );

  useEffect(() => {
    if (!canCheck || candidates.length === 0) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const matches = await embeddingQueue.findSimilar(activeSession, candidates, 3);
        if (cancelled) return;
        const best = matches.find((m) => m.score >= MIN_SCORE && m.metaNotes.length > 0);
        if (!best) {
          setEchoState(null);
          return;
        }
        const dateLabel = new Date(best.session.updatedAt).toLocaleDateString([], {
          month: 'short',
          year: 'numeric',
        });
        setEchoState({
          forSessionId: activeSession.id,
          echo: {
            sessionId: best.session.id,
            title: best.session.title,
            dateLabel,
            tags: best.session.tags ?? [],
            takeaway: best.metaNotes[best.metaNotes.length - 1],
            score: best.score,
          },
        });
      } catch {
        if (!cancelled) setEchoState(null);
      }
    }, 1500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSession.id, activeText, isArchiveLocked, candidates.length, canCheck]);

  const dismiss = () => {
    setDismissedFor((prev) => {
      const next = new Set(prev);
      next.add(activeSession.id);
      return next;
    });
    setEchoState(null);
  };

  const echo =
    canCheck && candidates.length > 0 && echoState?.forSessionId === activeSession.id
      ? echoState.echo
      : null;

  return { echo, dismiss };
}
