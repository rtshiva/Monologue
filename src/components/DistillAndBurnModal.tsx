import { useState } from 'react';
import { Flame, Sparkles, X } from 'lucide-react';
import { SESSION_OUTCOMES, TOPIC_TAGS } from '../constants/personas';
import type { ChatSession, SessionOutcome } from '../types/monologue';

interface DistillAndBurnModalProps {
  session: ChatSession;
  onConfirm: (takeaway: string, tags: string[], outcome?: SessionOutcome) => void;
  onDeleteAll?: () => void;
  onClose: () => void;
}

export function DistillAndBurnModal({
  session,
  onConfirm,
  onDeleteAll,
  onClose,
}: DistillAndBurnModalProps) {
  const existingMeta = session.messages
    .filter((m) => m.role === 'meta')
    .map((m) => m.text)
    .join('\n\n');

  const rawCount = session.messages.filter((m) => m.role !== 'meta').length;
  const [takeaway, setTakeaway] = useState(existingMeta);
  const [selectedTags, setSelectedTags] = useState<string[]>(
    () => session.tags ?? []
  );
  const [selectedOutcome, setSelectedOutcome] = useState<SessionOutcome | undefined>(
    () => session.outcome
  );

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(takeaway.trim(), selectedTags, selectedOutcome);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-amber-100 dark:border-amber-950 bg-amber-50/60 dark:bg-amber-950/30 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
            <Flame className="w-4 h-4 shrink-0" />
            <h2 className="text-sm font-semibold">Distill &amp; Burn Raw Chat</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {session.isEphemeral ? (
              <>
                Save <strong>only</strong> your distilled takeaway and discard all{' '}
                <strong>{rawCount}</strong> off-the-record message
                {rawCount === 1 ? '' : 's'}.
              </>
            ) : (
              <>
                Permanently delete all <strong>{rawCount}</strong> raw message
                {rawCount === 1 ? '' : 's'} from SQLite and keep{' '}
                <strong>only</strong> the short takeaway below for Insights.{' '}
                <strong>Raw text cannot be recovered.</strong>
              </>
            )}
          </p>

          <div className="space-y-1">
            <label
              htmlFor="distill-takeaway"
              className="flex items-center gap-1.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"
            >
              <Sparkles className="w-3 h-3" />
              <span>Takeaway / Meta-Note to keep (optional)</span>
            </label>
            <textarea
              id="distill-takeaway"
              autoFocus
              rows={4}
              value={takeaway}
              onChange={(e) => setTakeaway(e.target.value)}
              placeholder="e.g. Realized I wasn’t angry—just overtired and needing a clear boundary."
              className="w-full px-3 py-2 text-xs leading-relaxed rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 resize-none"
            />
          </div>

          {/* Broad life topic tags (optional) */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Topic (optional — helps spot patterns in Insights)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TOPIC_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                      active
                        ? 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional SRS-inspired 4-state outcome */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              How did this session land? (optional)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SESSION_OUTCOMES.map((item) => {
                const active = selectedOutcome === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setSelectedOutcome((prev) => (prev === item.id ? undefined : item.id))
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                      active
                        ? item.activeClass
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-slate-400 dark:text-slate-500">
              Was I kind to myself here?
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {onDeleteAll ? (
              <button
                type="button"
                onClick={() => {
                  onDeleteAll();
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 transition-colors"
              >
                Delete All
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>
                  {takeaway.trim() ? 'Keep Takeaway & Burn Raw' : 'Burn Raw Chat'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
