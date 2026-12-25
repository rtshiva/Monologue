import { describe, expect, it } from 'vitest';
import { cosineSimilarity } from '../ai/embeddingClient';
import { hashText } from '../storage/adapter';
import { getTimeGapLabel } from './time';

describe('hashText', () => {
  it('returns deterministic 8-char hex hashes that change with input', () => {
    const a1 = hashText('hello reflection');
    const a2 = hashText('hello reflection');
    const b = hashText('hello reflection!');
    expect(a1).toBe(a2);
    expect(a1).toMatch(/^[0-9a-f]{8}$/);
    expect(a1).not.toBe(b);
  });
});

describe('cosineSimilarity', () => {
  it('computes expected similarity for identical, orthogonal, and opposite vectors', () => {
    expect(cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1, 5);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0, 5);
    expect(cosineSimilarity([1, 0], [-1, 0])).toBeCloseTo(-1, 5);
    expect(cosineSimilarity([], [])).toBe(0);
    expect(cosineSimilarity([0, 0], [1, 2])).toBe(0);
  });
});

describe('getTimeGapLabel', () => {
  it('returns null for short gaps on the same day', () => {
    const prev = new Date(2026, 5, 10, 10, 0).toISOString();
    const curr = new Date(2026, 5, 10, 10, 45).toISOString();
    expect(getTimeGapLabel(prev, curr)).toBeNull();
  });

  it('returns hours later when gap >= 2 hours on same day', () => {
    const prev = new Date(2026, 5, 10, 9, 0).toISOString();
    const curr = new Date(2026, 5, 10, 12, 30).toISOString();
    expect(getTimeGapLabel(prev, curr)).toBe('3 hours later');
  });

  it('handles invalid dates safely', () => {
    expect(getTimeGapLabel('not-a-date', new Date().toISOString())).toBeNull();
  });
});
