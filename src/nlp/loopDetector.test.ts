import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '../types/monologue';
import { detectRuminationLoop } from './loopDetector';

function msg(role: ChatMessage['role'], text: string, idx: number): ChatMessage {
  return {
    id: `m-${idx}`,
    role,
    text,
    createdAt: new Date(2027, 0, 1, 10, idx).toISOString(),
  };
}

describe('detectRuminationLoop', () => {
  it('detects circling thoughts across the last 4+ messages', () => {
    const messages = [
      msg('me', 'I am stuck worrying about the project deadline tomorrow.', 1),
      msg('reflector', 'What about that project deadline worries you most?', 2),
      msg('me', 'This project deadline feels impossible and I am stuck.', 3),
      msg('reflector', 'If the project deadline slips, what actually happens?', 4),
    ];
    const res = detectRuminationLoop(messages);
    expect(res.isLooping).toBe(true);
    expect(res.repeatedTerms).toContain('project');
    expect(res.repeatedTerms).toContain('deadline');
  });

  it('resets detection after a Meta-Note', () => {
    const messages = [
      msg('me', 'Project deadline stress forever.', 1),
      msg('reflector', 'Project deadline worries.', 2),
      msg('me', 'Project deadline stuck.', 3),
      msg('meta', 'Decision: ask for one extra day.', 4),
      msg('me', 'Now I can sleep better tonight.', 5),
    ];
    expect(detectRuminationLoop(messages).isLooping).toBe(false);
  });

  it('returns false for fewer than 4 messages', () => {
    const messages = [
      msg('me', 'Same words here.', 1),
      msg('reflector', 'Same words here.', 2),
      msg('me', 'Same words here.', 3),
    ];
    expect(detectRuminationLoop(messages).isLooping).toBe(false);
  });
});
