export interface CbtPatternMatch {
  id: string;
  label: string;
  matchedTerm: string;
  prompt: string;
}

interface CbtRule {
  id: string;
  label: string;
  pattern: RegExp;
  prompt: string;
}

const CBT_RULES: CbtRule[] = [
  {
    id: 'all-or-nothing',
    label: 'All-or-nothing',
    pattern: /\b(always|never|every single time|every time|completely ruined|nothing works)\b/i,
    prompt: 'Is that literally true every time, or can you think of even one small exception?',
  },
  {
    id: 'should-pressure',
    label: '“Should” pressure',
    pattern: /\b(should|shouldn't|shouldn’t|must|supposed to|have to be)\b/i,
    prompt: 'Where is that expectation coming from—and what happens if you soften it to "I would prefer"?',
  },
  {
    id: 'catastrophizing',
    label: 'Catastrophizing',
    pattern: /\b(disaster|ruined|worst case|worst thing|can't handle|can’t handle|hopeless)\b/i,
    prompt: 'If this really did go poorly, how would you get through the day after?',
  },
  {
    id: 'mind-reading',
    label: 'Mind reading',
    pattern: /\b(they think|everyone thinks|he thinks|she thinks|probably thinks|must think|probably hates)\b/i,
    prompt: 'What direct evidence do you have for what they think, versus what you are filling in?',
  },
];

/**
 * Returns unique cognitive-distortion nudges found in a message,
 * paired with gentle Socratic questions suited for the Reflector voice.
 */
export function detectCbtPatterns(text: string): CbtPatternMatch[] {
  if (!text || text.trim().length < 8) return [];

  const matches: CbtPatternMatch[] = [];
  for (const rule of CBT_RULES) {
    const found = rule.pattern.exec(text);
    if (found) {
      matches.push({
        id: rule.id,
        label: rule.label,
        matchedTerm: found[0],
        prompt: rule.prompt,
      });
    }
  }
  return matches;
}
