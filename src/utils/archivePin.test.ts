import { describe, expect, it } from 'vitest';
import { hashPin } from './archivePin';

describe('hashPin', () => {
  it('produces deterministic SHA-256 hex hashes with salt', async () => {
    const h1 = await hashPin('1234', 'salt-a');
    const h2 = await hashPin('1234', 'salt-a');
    const hDiffPin = await hashPin('5678', 'salt-a');
    const hDiffSalt = await hashPin('1234', 'salt-b');

    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[0-9a-f]{64}$/);
    expect(h1).not.toBe(hDiffPin);
    expect(h1).not.toBe(hDiffSalt);
  });
});
