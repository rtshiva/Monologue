import { describe, expect, it } from 'vitest';
import { parseImportedJson } from './importers';

describe('parseImportedJson', () => {
  it('parses legacy WinUI v2 array JSON', () => {
    const raw = JSON.stringify([
      { Username: 'User', Text: 'Hello from me' },
      { Username: 'Other', Text: 'Hello from reflector' },
    ]);
    const result = parseImportedJson(raw, 'Legacy');
    expect(result.kind).toBe('single');
    if (result.kind !== 'single') return;
    expect(result.session.title).toBe('Legacy');
    expect(result.session.messages.map((m) => m.role)).toEqual(['me', 'reflector']);
  });

  it('parses single v3 session JSON and normalizes invalid persona colors', () => {
    const raw = JSON.stringify({
      title: 'Evening check-in',
      personas: {
        me: { name: 'Present', color: 'not-a-color' },
        reflector: { name: 'Calm', color: 'violet' },
      },
      messages: [{ role: 'meta', text: 'Takeaway' }],
    });
    const result = parseImportedJson(raw, 'Fallback');
    expect(result.kind).toBe('single');
    if (result.kind !== 'single') return;
    expect(result.session.title).toBe('Evening check-in');
    expect(result.session.personas.me.color).toBe('emerald');
    expect(result.session.personas.reflector.color).toBe('violet');
    expect(result.session.messages[0].role).toBe('meta');
  });

  it('parses full v3 backup JSON with fresh session IDs', () => {
    const raw = JSON.stringify({
      version: 3,
      exportedAt: '2026-12-25T00:00:00.000Z',
      sessions: [
        { id: 'old-1', title: 'One', messages: [{ role: 'me', text: 'A' }] },
        { id: 'old-2', title: 'Two', messages: [{ role: 'reflector', text: 'B' }] },
      ],
    });
    const result = parseImportedJson(raw, 'Backup');
    expect(result.kind).toBe('backup');
    if (result.kind !== 'backup') return;
    expect(result.sessions).toHaveLength(2);
    expect(result.sessions[0].id).not.toBe('old-1');
    expect(result.sessions[1].title).toBe('Two');
  });

  it('throws on unrecognized or empty backup JSON', () => {
    expect(() => parseImportedJson('{"foo":"bar"}', 'Bad')).toThrow();
    expect(() => parseImportedJson('{"version":3,"sessions":[]}', 'Empty')).toThrow();
  });

  it('preserves valid archivedAt and normalizes invalid values to undefined', () => {
    const raw = JSON.stringify({
      version: 3,
      sessions: [
        { title: 'Archived', archivedAt: '2026-12-20T10:00:00.000Z', messages: [] },
        { title: 'Active', archivedAt: '   ', messages: [] },
      ],
    });
    const result = parseImportedJson(raw, 'Backup');
    expect(result.kind).toBe('backup');
    if (result.kind !== 'backup') return;
    expect(result.sessions[0].archivedAt).toBe('2026-12-20T10:00:00.000Z');
    expect(result.sessions[1].archivedAt).toBeUndefined();
  });

  it('normalizes and deduplicates topic tags on import', () => {
    const raw = JSON.stringify({
      title: 'Tagged',
      tags: [' Work ', 'Work', '', 42, 'Family'],
      outcome: 'cleared',
      messages: [],
    });
    const result = parseImportedJson(raw, 'Fallback');
    expect(result.kind).toBe('single');
    if (result.kind !== 'single') return;
    expect(result.session.tags).toEqual(['Work', 'Family']);
    expect(result.session.outcome).toBe('cleared');
  });

  it('drops unrecognized outcome values on import', () => {
    const raw = JSON.stringify({
      title: 'BadOutcome',
      outcome: 'amazing',
      messages: [],
    });
    const result = parseImportedJson(raw, 'Fallback');
    expect(result.kind).toBe('single');
    if (result.kind !== 'single') return;
    expect(result.session.outcome).toBeUndefined();
  });
});
