import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, Send, Smile, Sparkles } from 'lucide-react';
import {
  DECISION_CARD_TEMPLATE,
  PERSONA_COLORS,
  SOCRATIC_PROMPTS,
} from '../constants/personas';
import { detectCbtPatterns } from '../nlp/cbtPatterns';
import { reframeToSecondPerson } from '../nlp/distancer';
import { suggestPreciseFeelings } from '../nlp/feelingsWheel';
import type { ChatMessage, MessageRole, PersonaConfig } from '../types/monologue';
import { EmojiPicker } from './EmojiPicker';
import { NlpHelperBar } from './NlpHelperBar';

interface ComposerProps {
  activeRole: MessageRole;
  lastMessage?: ChatMessage;
  personas: {
    me: PersonaConfig;
    reflector: PersonaConfig;
  };
  onChangeRole: (role: MessageRole) => void;
  onSend: (text: string, role: MessageRole) => void;
}

export function Composer({
  activeRole,
  lastMessage,
  personas,
  onChangeRole,
  onSend,
}: ComposerProps) {
  const [text, setText] = useState('');
  const [showEmojis, setShowEmojis] = useState(false);
  const [showPrompts, setShowPrompts] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);

  // Instant, zero-model Layer 1 NLP helpers analyzing the LAST sent message
  // (never distracting you while typing your own draft)
  const sourceText =
    activeRole !== 'meta' && text.trim().length === 0 && lastMessage && lastMessage.role !== 'meta'
      ? lastMessage.text
      : '';
  const reframePreview = useMemo(
    () => (sourceText ? reframeToSecondPerson(sourceText) : { reframed: '', changed: false }),
    [sourceText]
  );
  const cbtMatches = useMemo(() => detectCbtPatterns(sourceText), [sourceText]);
  const feelingSuggestions = useMemo(() => suggestPreciseFeelings(sourceText), [sourceText]);

  const sourceSpeakerRole: 'me' | 'reflector' =
    lastMessage && lastMessage.role !== 'meta' ? lastMessage.role : 'me';
  const targetSpeakerRole: 'me' | 'reflector' =
    sourceSpeakerRole === 'me' ? 'reflector' : 'me';
  const sourceSpeakerName =
    sourceSpeakerRole === 'me'
      ? personas.me.name || 'Me'
      : personas.reflector.name || 'Reflector';
  const targetSpeakerName =
    targetSpeakerRole === 'me'
      ? personas.me.name || 'Me'
      : personas.reflector.name || 'Reflector';

  // Close Emoji / Prompt popovers on outside click or Escape
  useEffect(() => {
    if (!showEmojis && !showPrompts) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (composerRef.current && !composerRef.current.contains(e.target as Node)) {
        setShowEmojis(false);
        setShowPrompts(false);
      }
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setShowEmojis(false);
        setShowPrompts(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showEmojis, showPrompts]);

  const meColor = PERSONA_COLORS[personas.me.color] ?? PERSONA_COLORS.emerald;
  const refColor =
    PERSONA_COLORS[personas.reflector.color] ?? PERSONA_COLORS.sky;

  const submit = (overrideRole?: MessageRole) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed, overrideRole ?? activeRole);
    setText('');
    setShowEmojis(false);
    setShowPrompts(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Tab flips between Me and Reflector for effortless back-and-forth
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      onChangeRole(activeRole === 'me' ? 'reflector' : 'me');
      return;
    }

    // Ctrl+Enter sends as the opposite voice
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      const opposite: MessageRole = activeRole === 'me' ? 'reflector' : 'me';
      submit(opposite);
      return;
    }

    // Enter sends as active voice (Shift+Enter inserts newline)
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const insertAtCaret = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setText((prev) => prev + snippet);
      return;
    }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const next = text.slice(0, start) + snippet + text.slice(end);
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const applyPrompt = (prompt: string, targetRole: 'me' | 'reflector' = 'reflector') => {
    onChangeRole(targetRole);
    setText(prompt);
    setShowPrompts(false);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
      el.focus();
    });
  };

  const activeRing =
    activeRole === 'me'
      ? meColor.ring
      : activeRole === 'reflector'
      ? refColor.ring
      : 'ring-amber-500/40';

  const activeTint =
    activeRole === 'me'
      ? 'bg-emerald-50/35 dark:bg-emerald-950/15'
      : activeRole === 'reflector'
      ? 'bg-sky-50/35 dark:bg-sky-950/15'
      : 'bg-amber-50/45 dark:bg-amber-950/20';

  const placeholder =
    activeRole === 'meta'
      ? 'Write a centered Meta-Note or takeaway...'
      : activeRole === 'reflector'
      ? `Speak as ${personas.reflector.name || 'Reflector'} (try "you" for distance)...`
      : `Speak as ${personas.me.name || 'Me'}...`;

  return (
    <div
      ref={composerRef}
      className="relative border-t border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-4 pt-2.5 pb-3"
    >
      {/* Popovers */}
      {showPrompts && (
        <div className="absolute bottom-full left-4 mb-2 w-80 sm:w-96 max-h-72 overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-3 z-30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Reflection Prompts (for {personas.reflector.name || 'Reflector'})
            </span>
            <button
              onClick={() => setShowPrompts(false)}
              className="text-[11px] text-slate-400 hover:text-slate-600"
            >
              Close
            </button>
          </div>
          <div className="space-y-3">
            {SOCRATIC_PROMPTS.map((group) => (
              <div key={group.category}>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  {group.category}
                </p>
                <div className="space-y-1">
                  {group.prompts.map((p) => (
                    <button
                      key={p}
                      onClick={() => applyPrompt(p)}
                      className="w-full text-left text-xs px-2.5 py-1.5 rounded-lg bg-slate-50 hover:bg-sky-50 dark:bg-slate-800/70 dark:hover:bg-sky-950/50 text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showEmojis && (
        <div className="absolute bottom-full right-4 mb-2 z-30">
          <EmojiPicker
            onSelect={(emoji) => {
              insertAtCaret(emoji);
              setShowEmojis(false);
            }}
          />
        </div>
      )}

      {/* Voice selector bar */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70">
          <button
            type="button"
            onClick={() => onChangeRole('reflector')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              activeRole === 'reflector'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: refColor.swatch }}
            />
            <span>{personas.reflector.name || 'Reflector'}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeRole('me')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              activeRole === 'me'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: meColor.swatch }}
            />
            <span>{personas.me.name || 'Me'}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeRole('meta')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              activeRole === 'meta'
                ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Meta-Note</span>
          </button>
        </div>

        <span className="hidden sm:inline text-[11px] text-slate-400 dark:text-slate-500">
          {activeRole === 'meta' && !text.trim() ? (
            <button
              type="button"
              onClick={() => {
                setText(DECISION_CARD_TEMPLATE);
                requestAnimationFrame(() => {
                  const el = textareaRef.current;
                  if (!el) return;
                  el.style.height = 'auto';
                  el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
                  el.focus();
                  const pos = '**Decision:** '.length;
                  el.setSelectionRange(pos, pos);
                });
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              <span>Insert Decision Card</span>
            </button>
          ) : (
            'Tab to switch · Enter to send · Ctrl+Enter other voice'
          )}
        </span>
      </div>

      <NlpHelperBar
        sourceSpeakerName={sourceSpeakerName}
        targetSpeakerName={targetSpeakerName}
        reframePreview={reframePreview}
        cbtMatches={cbtMatches}
        feelingSuggestions={feelingSuggestions}
        onApplyPrompt={(prompt) => applyPrompt(prompt, targetSpeakerRole)}
      />

      {/* Input box */}
      <div
        className={`flex items-end gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 ${activeTint} px-3 py-2 focus-within:ring-2 ${activeRing} transition-all`}
      >
        <button
          type="button"
          onClick={() => {
            setShowPrompts((v) => !v);
            setShowEmojis(false);
          }}
          title="Reflection prompt ideas"
          className={`p-1.5 rounded-lg transition-colors shrink-0 ${
            showPrompts
              ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300'
              : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Lightbulb className="w-4 h-4" />
        </button>

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
          }}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={placeholder}
          className="flex-1 resize-none bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none py-1 max-h-36"
        />

        <button
          type="button"
          onClick={() => {
            setShowEmojis((v) => !v);
            setShowPrompts(false);
          }}
          title="Insert emoji"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0"
        >
          <Smile className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => submit()}
          disabled={!text.trim()}
          title="Send (Enter)"
          className={`p-2 rounded-xl transition-all shrink-0 disabled:opacity-35 disabled:cursor-not-allowed ${
            activeRole === 'me'
              ? meColor.buttonBg
              : activeRole === 'reflector'
              ? refColor.buttonBg
              : 'bg-amber-600 hover:bg-amber-700 text-white'
          }`}
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
