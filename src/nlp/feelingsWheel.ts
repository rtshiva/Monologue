export interface FeelingSuggestion {
  vagueWord: string;
  matchedWord: string;
  options: string[];
}

const FEELING_MAP: Array<{ pattern: RegExp; vagueWord: string; options: string[] }> = [
  {
    pattern: /\b(bad|awful|terrible)\b/i,
    vagueWord: 'bad',
    options: ['drained', 'disappointed', 'uneasy', 'let down', 'stretched thin'],
  },
  {
    pattern: /\bstressed\b/i,
    vagueWord: 'stressed',
    options: ['overloaded', 'pressured', 'tense', 'scattered', 'cornered'],
  },
  {
    pattern: /\b(angry|mad)\b/i,
    vagueWord: 'angry',
    options: ['frustrated', 'resentful', 'unheard', 'irritated', 'defensive'],
  },
  {
    pattern: /\bsad\b/i,
    vagueWord: 'sad',
    options: ['lonely', 'heavy', 'grieving', 'discouraged', 'empty'],
  },
  {
    pattern: /\b(scared|afraid)\b/i,
    vagueWord: 'scared',
    options: ['anxious', 'vulnerable', 'uncertain', 'guarded', 'overwhelmed'],
  },
  {
    pattern: /\b(weird|off)\b/i,
    vagueWord: 'weird',
    options: ['disconnected', 'conflicted', 'restless', 'unsettled', 'numb'],
  },
  {
    pattern: /\bupset\b/i,
    vagueWord: 'upset',
    options: ['hurt', 'betrayed', 'embarrassed', 'shaken', 'overwhelmed'],
  },
  {
    pattern: /\bfine\b/i,
    vagueWord: 'fine',
    options: ['content', 'neutral', 'numb', 'holding it together', 'relieved'],
  },
];

/**
 * Surfaces more precise affect-labeling words when vague emotion terms appear.
 * Returns at most 2 groups to keep suggestions calm and uncluttered.
 */
export function suggestPreciseFeelings(text: string): FeelingSuggestion[] {
  if (!text || text.trim().length < 4) return [];

  const suggestions: FeelingSuggestion[] = [];
  for (const entry of FEELING_MAP) {
    const found = entry.pattern.exec(text);
    if (found) {
      suggestions.push({
        vagueWord: entry.vagueWord,
        matchedWord: found[0],
        options: entry.options,
      });
      if (suggestions.length >= 2) break;
    }
  }
  return suggestions;
}
