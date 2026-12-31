import { Lightbulb, Repeat2 } from 'lucide-react';
import type { CbtPatternMatch } from '../nlp/cbtPatterns';
import type { ReframeResult } from '../nlp/distancer';
import type { FeelingSuggestion } from '../nlp/feelingsWheel';

interface NlpHelperBarProps {
  sourceSpeakerName: string;
  targetSpeakerName: string;
  reframePreview: ReframeResult;
  cbtMatches: CbtPatternMatch[];
  feelingSuggestions: FeelingSuggestion[];
  onApplyPrompt: (prompt: string) => void;
}

/**
 * Calm, unobtrusive strip above the composer offering follow-up questions
 * and distanced "you" reframing for the LAST sent message (never interrupting typing).
 */
export function NlpHelperBar({
  sourceSpeakerName,
  targetSpeakerName,
  reframePreview,
  cbtMatches,
  feelingSuggestions,
  onApplyPrompt,
}: NlpHelperBarProps) {
  if (
    !reframePreview.changed &&
    cbtMatches.length === 0 &&
    feelingSuggestions.length === 0
  ) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 mb-2">
      <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 mr-0.5">
        Respond as {targetSpeakerName}:
      </span>

      {reframePreview.changed && (
        <button
          type="button"
          onClick={() => onApplyPrompt(reframePreview.reframed)}
          title={`Mirror ${sourceSpeakerName}'s last message: ${reframePreview.reframed}`}
          className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border border-sky-200 dark:border-sky-800/70 bg-sky-50/80 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors"
        >
          <Repeat2 className="w-3 h-3" />
          <span>Mirror as “you”</span>
        </button>
      )}

      {cbtMatches.slice(0, 1).map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onApplyPrompt(m.prompt)}
          title={`Ask ${sourceSpeakerName}: ${m.prompt}`}
          className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border border-violet-200 dark:border-violet-800/70 bg-violet-50/80 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/60 transition-colors"
        >
          <Lightbulb className="w-3 h-3" />
          <span>
            {m.label} (“{m.matchedTerm}”) → Ask follow-up
          </span>
        </button>
      ))}

      {feelingSuggestions.slice(0, 1).map((group) => {
        const sharper = group.options.slice(0, 3);
        const prompt = `You mentioned feeling “${group.matchedWord}”—does it feel more like ${sharper[0]}, ${sharper[1]}, or ${sharper[2]}?`;
        return (
          <button
            key={group.vagueWord}
            type="button"
            onClick={() => onApplyPrompt(prompt)}
            title={prompt}
            className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
          >
            <span>
              Clarify “{group.matchedWord}” ({sharper.join(', ')})
            </span>
          </button>
        );
      })}
    </div>
  );
}
