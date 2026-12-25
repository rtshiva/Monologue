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
