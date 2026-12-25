import { describe, expect, it } from 'vitest';
import { detectCbtPatterns } from './cbtPatterns';
import { hasFirstPersonPronouns, reframeToSecondPerson } from './distancer';
import { suggestPreciseFeelings } from './feelingsWheel';

describe('reframeToSecondPerson', () => {
  it('converts common first-person phrases while preserving sentence casing', () => {
    const res = reframeToSecondPerson("I'm scared I messed up my project. I think I failed.");
    expect(res.changed).toBe(true);
    expect(res.reframed).toBe(
      "You're scared you messed up your project. You think you failed."
    );
  });

  it('handles inverted questions, reflexives, and possessives', () => {
    const res = reframeToSecondPerson('Why am I so hard on myself? That fault is mine, not theirs.');
    expect(res.reframed).toBe(
      'Why are you so hard on yourself? That fault is yours, not theirs.'
    );
  });

  it('leaves straight and curly quoted speech completely untouched', () => {
    const straight = reframeToSecondPerson('I kept thinking about when he said "I am fine".');
    expect(straight.reframed).toBe('You kept thinking about when he said "I am fine".');

    const curly = reframeToSecondPerson('I remembered her note “my mistake, call me”.');
    expect(curly.reframed).toBe('You remembered her note “my mistake, call me”.');
  });

  it('preserves curly apostrophes in contractions', () => {
    const res = reframeToSecondPerson('I’m tired of pretending I’ve got it together.');
    expect(res.reframed).toBe('You’re tired of pretending you’ve got it together.');
  });

  it('returns changed=false when there are no first-person pronouns', () => {
    const res = reframeToSecondPerson('What would a calm friend tell you right now?');
    expect(res.changed).toBe(false);
    expect(res.reframed).toBe('What would a calm friend tell you right now?');
  });
});

describe('hasFirstPersonPronouns', () => {
  it('ignores pronouns inside quotes', () => {
    expect(hasFirstPersonPronouns('She told you "I will be late".')).toBe(false);
    expect(hasFirstPersonPronouns('I feel exhausted today.')).toBe(true);
  });
});

describe('detectCbtPatterns', () => {
  it('detects unique distortions and returns Reflector prompts', () => {
    const matches = detectCbtPatterns('I always mess up and I should be better than this.');
    expect(matches.map((m) => m.id)).toEqual(['all-or-nothing', 'should-pressure']);
  });

  it('returns empty array for short or neutral text', () => {
    expect(detectCbtPatterns('ok')).toEqual([]);
    expect(detectCbtPatterns('Today was a quiet afternoon in the park.')).toEqual([]);
  });
});

describe('suggestPreciseFeelings', () => {
  it('suggests sharper emotion labels and caps at 2 groups', () => {
    const res = suggestPreciseFeelings('I feel bad, stressed, and kind of weird.');
    expect(res).toHaveLength(2);
    expect(res[0].vagueWord).toBe('bad');
    expect(res[1].vagueWord).toBe('stressed');
  });
});
