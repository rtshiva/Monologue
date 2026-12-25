export interface ReframeResult {
  reframed: string;
  changed: boolean;
}

/**
 * Matches straight double quotes ("...") and curly double quotes (“...”)
 * so quoted speech is left completely untouched during reframing.
 */
const QUOTE_SEGMENT_RE = /("[^"]*"|“[^”]*”)/g;

/**
 * Preserves sentence-initial capitalization when replacing a phrase.
 * Since "I" is always uppercase in English, we only capitalize "You"/"Your"
 * at the start of text or after sentence-ending punctuation / newlines.
 */
function matchSentenceCase(
  replacement: string,
  source: string,
  offset: number,
  originalMatch: string
): string {
  // Check if preceded only by whitespace since start or sentence boundary
  const before = source.slice(0, offset);
  const atSentenceStart =
    before.trim().length === 0 || /[.!?]\s+$/.test(before) || /\n\s*$/.test(before);

  if (atSentenceStart) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  // Preserve explicit uppercase start on words other than standalone "I"
  if (
    originalMatch.charAt(0) === originalMatch.charAt(0).toUpperCase() &&
    originalMatch.charAt(0) !== originalMatch.charAt(0).toLowerCase() &&
    !/^I\b/.test(originalMatch)
  ) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

const REPLACEMENT_RULES: Array<[RegExp, string]> = [
  // Contractions first (support straight ' and curly ’)
  [/\bI['’]m\b/g, "you're"],
  [/\bI['’]ve\b/g, "you've"],
  [/\bI['’]ll\b/g, "you'll"],
  [/\bI['’]d\b/g, "you'd"],
  // Common inverted & verb phrases
  [/\bam\s+I\b/gi, 'are you'],
  [/\bwas\s+I\b/gi, 'were you'],
  [/\bI\s+am\b/g, 'you are'],
  [/\bI\s+was\b/g, 'you were'],
  // Reflexive, possessive, object, subject
  [/\bmyself\b/gi, 'yourself'],
  [/\bmine\b/gi, 'yours'],
  [/\bmy\b/gi, 'your'],
  [/\bme\b/gi, 'you'],
  [/\bI\b/g, 'you'],
];

function transformSegment(segment: string): string {
  let out = segment;
  for (const [pattern, replacement] of REPLACEMENT_RULES) {
    out = out.replace(pattern, (match, offset: number, full: string) => {
      // Handle apostrophe style preservation for contractions
      const adjusted =
        match.includes('’') && replacement.includes("'")
          ? replacement.replace("'", '’')
          : replacement;
      return matchSentenceCase(adjusted, full, offset, match);
    });
  }
  return out;
}

/**
 * Converts first-person self-immersed statements into second-person
 * distanced self-talk ("I" -> "you"), leaving quoted speech untouched.
 */
export function reframeToSecondPerson(text: string): ReframeResult {
  if (!text) return { reframed: text, changed: false };

  const parts = text.split(QUOTE_SEGMENT_RE);
  const transformed = parts
    .map((part, idx) => (idx % 2 === 1 ? part : transformSegment(part)))
    .join('');

  return {
    reframed: transformed,
    changed: transformed !== text,
  };
}

export function hasFirstPersonPronouns(text: string): boolean {
  const parts = text.split(QUOTE_SEGMENT_RE);
  return parts.some(
    (part, idx) =>
      idx % 2 === 0 && /\b(I|me|my|mine|myself|I['’](?:m|ve|ll|d))\b/.test(part)
  );
}
