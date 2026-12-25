import { Lightbulb, Repeat2 } from 'lucide-react';
import type { CbtPatternMatch } from '../nlp/cbtPatterns';
import type { ReframeResult } from '../nlp/distancer';
import type { FeelingSuggestion } from '../nlp/feelingsWheel';

interface NlpHelperBarProps {
  reflectorName: string;
  reframePreview: ReframeResult;
  cbtMatches: CbtPatternMatch[];
  feelingSuggestions: FeelingSuggestion[];
  onApplyReframe: () => void;
  onApplyPrompt: (prompt: string) => void;
  onReplaceFeeling: (matchedWord: string, sharperWord: string) => void;
}

/**
 * Calm, unobtrusive strip above the composer showing Layer 1 NLP helpers
 * only when relevant to the user's active draft.
 */
export function NlpHelperBar({
  reflectorName,
  reframePreview,
  cbtMatches,
  feelingSuggestions,
  onApplyReframe,
  onApplyPrompt,
  onReplaceFeeling,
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
      {reframePreview.changed && (
        <button
          type="button"
          onClick={onApplyReframe}
          title={`Preview: ${reframePreview.reframed}`}
          className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border border-sky-200 dark:border-sky-800/70 bg-sky-50/80 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors"
        >
          <Repeat2 className="w-3 h-3" />
          <span>Reframe I → You</span>
        </button>
      )}

      {cbtMatches.slice(0, 1).map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onApplyPrompt(m.prompt)}
          title={`Use as ${reflectorName} prompt: ${m.prompt}`}
          className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border border-violet-200 dark:border-violet-800/70 bg-violet-50/80 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/60 transition-colors"
        >
          <Lightbulb className="w-3 h-3" />
          <span>
            {m.label} (“{m.matchedTerm}”) → Ask {reflectorName}
          </span>
        </button>
      ))}

      {feelingSuggestions.slice(0, 1).map((group) => (
        <div
          key={group.vagueWord}
          className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400"
        >
          <span>Instead of “{group.matchedWord}”:</span>
          {group.options.slice(0, 3).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onReplaceFeeling(group.matchedWord, opt)}
              className="px-1.5 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
            >
              {opt}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
