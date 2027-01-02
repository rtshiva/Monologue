/**
 * Returns a human-friendly divider label when there is a meaningful
 * time gap (>= 2 hours) or day boundary between two consecutive messages.
 */
export function getTimeGapLabel(prevIso: string, currIso: string): string | null {
  const prev = new Date(prevIso);
  const curr = new Date(currIso);
  if (Number.isNaN(prev.getTime()) || Number.isNaN(curr.getTime())) {
    return null;
  }

  const sameDay =
    prev.getFullYear() === curr.getFullYear() &&
    prev.getMonth() === curr.getMonth() &&
    prev.getDate() === curr.getDate();

  if (!sameDay) {
    const today = new Date();
    const isToday =
      curr.getFullYear() === today.getFullYear() &&
      curr.getMonth() === today.getMonth() &&
      curr.getDate() === today.getDate();
    if (isToday) return 'Today';

    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const isYesterday =
      curr.getFullYear() === yesterday.getFullYear() &&
      curr.getMonth() === yesterday.getMonth() &&
      curr.getDate() === yesterday.getDate();
    if (isYesterday) return 'Yesterday';

    return curr.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: curr.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
    });
  }

  const diffHours = Math.floor((curr.getTime() - prev.getTime()) / (1000 * 60 * 60));
  if (diffHours >= 2) {
    return `${diffHours} hours later`;
  }

  return null;
}

/**
 * Compact relative label for the active session header (e.g. "Today", "Yesterday", "3d ago").
 */
export function formatRelativeUpdated(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) return 'Today';

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();
  if (isYesterday) return 'Yesterday';

  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays > 1 && diffDays < 14) return `${diffDays}d ago`;

  return date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}
