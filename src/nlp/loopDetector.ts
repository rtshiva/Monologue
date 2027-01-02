import type { ChatMessage } from '../types/monologue';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'have', 'from', 'not', 'but',
  'are', 'was', 'were', 'been', 'will', 'would', 'could', 'should', 'about',
  'into', 'just', 'like', 'very', 'more', 'some', 'what', 'when', 'your',
  'you', 'its', 'them', 'they', 'their', 'there', 'here', 'still', 'also',
  'feel', 'feeling', 'think', 'know', 'really', 'don', 'can', 'too',
]);

function contentTokens(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
  return new Set(words);
}

export interface LoopDetectionResult {
  isLooping: boolean;
  repeatedTerms: string[];
}

/**
 * Lightweight, zero-latency rumination / "chatter loop" detector.
 * Flags when the last 4+ non-meta messages keep revisiting the same content
 * words without a Meta-Note reset (works even in Off-the-Record tabs).
 */
export function detectRuminationLoop(messages: ChatMessage[]): LoopDetectionResult {
  // Only inspect messages after the most recent Meta-Note (Meta-Notes reset a loop)
  const lastMetaIdx = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'meta') return i;
    }
    return -1;
  })();

  const sinceMeta = messages
    .slice(lastMetaIdx + 1)
    .filter((m) => m.role !== 'meta')
    .slice(-5);

  if (sinceMeta.length < 4) {
    return { isLooping: false, repeatedTerms: [] };
  }

  const counts = new Map<string, number>();
  for (const msg of sinceMeta) {
    for (const token of contentTokens(msg.text)) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }

  const repeatedTerms = Array.from(counts.entries())
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([word]) => word);

  return {
    isLooping: repeatedTerms.length >= 2,
    repeatedTerms,
  };
}
