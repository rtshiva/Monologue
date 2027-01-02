import { Sparkles } from 'lucide-react';
import { PERSONA_COLORS } from '../constants/personas';
import type { ChatMessage, PersonaConfig } from '../types/monologue';
import { MarkdownText } from './MarkdownText';

interface SplitReplayViewProps {
  messages: ChatMessage[];
  personas: {
    me: PersonaConfig;
    reflector: PersonaConfig;
  };
}

/**
 * Two-column "Therapist Replay" transcript view for psychological self-distancing.
 * Places Reflector on the left and Me on the right, with Meta-Notes spanning centered.
 */
export function SplitReplayView({ messages, personas }: SplitReplayViewProps) {
  const refColor = PERSONA_COLORS[personas.reflector.color] ?? PERSONA_COLORS.sky;
  const meColor = PERSONA_COLORS[personas.me.color] ?? PERSONA_COLORS.emerald;

  return (
    <div className="max-w-4xl mx-auto space-y-3">
      {/* Column headers */}
      <div className="grid grid-cols-2 gap-4 pb-2 border-b border-stone-200/80 dark:border-slate-800 sticky top-0 bg-[#faf9f6]/90 dark:bg-slate-950/90 backdrop-blur-sm z-10">
        <div
          className={`flex items-center gap-1.5 text-xs font-semibold ${refColor.badgeLight} ${refColor.badgeDark}`}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: refColor.swatch }}
          />
          <span>{personas.reflector.name || 'Reflector'}</span>
        </div>
        <div
          className={`flex items-center gap-1.5 text-xs font-semibold ${meColor.badgeLight} ${meColor.badgeDark}`}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: meColor.swatch }}
          />
          <span>{personas.me.name || 'Me'}</span>
        </div>
      </div>

      {/* Rows */}
      <div className="space-y-2.5">
        {messages.map((msg) => {
          const time = new Date(msg.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });

          if (msg.role === 'meta') {
            return (
              <div
                key={msg.id}
                className="rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-2.5"
              >
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1">
                  <Sparkles className="w-3 h-3" />
                  <span>Meta-Note · {time}</span>
                </div>
                <div className="text-amber-950/90 dark:text-amber-100/90">
                  <MarkdownText text={msg.text} compact />
                </div>
              </div>
            );
          }

          const isReflector = msg.role === 'reflector';
          const color = isReflector ? refColor : meColor;

          return (
            <div key={msg.id} className="grid grid-cols-2 gap-4 items-start">
              {isReflector ? (
                <>
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 ${color.bubbleLight} ${color.bubbleDark}`}
                  >
                    <MarkdownText text={msg.text} compact />
                    <span className="block text-[10px] opacity-55 mt-1">{time}</span>
                  </div>
                  <div />
                </>
              ) : (
                <>
                  <div />
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 ${color.bubbleLight} ${color.bubbleDark}`}
                  >
                    <MarkdownText text={msg.text} compact />
                    <span className="block text-[10px] opacity-55 mt-1">{time}</span>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
