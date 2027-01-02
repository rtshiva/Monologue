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
  const [isCtrlHeld, setIsCtrlHeld] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);

  // Live preview of the opposite voice while holding Ctrl (or Cmd on macOS)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Control' || e.key === 'Meta') setIsCtrlHeld(true);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control' || e.key === 'Meta') setIsCtrlHeld(false);
    };
    const onBlur = () => setIsCtrlHeld(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const effectiveRole: MessageRole =
    isCtrlHeld && activeRole !== 'meta'
      ? activeRole === 'me'
        ? 'reflector'
        : 'me'
      : activeRole;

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
    // Shift+Tab cycles all 3 modes (Reflector -> Me -> Meta-Note) without leaving the box
    if (e.key === 'Tab' && e.shiftKey) {
      e.preventDefault();
      const order: MessageRole[] = ['reflector', 'me', 'meta'];
      const next = order[(order.indexOf(activeRole) + 1) % order.length];
      onChangeRole(next);
      return;
    }

    // Tab flips between Me and Reflector for fast back-and-forth (never leaves textarea)
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      onChangeRole(activeRole === 'me' ? 'reflector' : 'me');
      return;
    }

    // Ctrl+Enter sends as the opposite voice (stays Meta-Note when in Meta-Note mode, matching preview)
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      const target: MessageRole =
        activeRole === 'meta'
          ? 'meta'
          : activeRole === 'me'
          ? 'reflector'
          : 'me';
      submit(target);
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

  const autoResizeTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  };

  const insertDecisionCard = () => {
    onChangeRole('meta');
    setText(DECISION_CARD_TEMPLATE);
    requestAnimationFrame(() => {
      autoResizeTextarea();
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const pos = '**Decision:** '.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const applyPrompt = (prompt: string, targetRole: 'me' | 'reflector' = 'reflector') => {
    onChangeRole(targetRole);
    setText(prompt);
    setShowPrompts(false);
    requestAnimationFrame(() => {
      autoResizeTextarea();
      textareaRef.current?.focus();
    });
  };

  const activeRing =
    effectiveRole === 'me'
      ? meColor.ring
      : effectiveRole === 'reflector'
      ? refColor.ring
      : 'ring-amber-500/40';

  const activeTint =
    effectiveRole === 'me'
      ? 'bg-emerald-50/45 dark:bg-emerald-950/20 border-emerald-300/80 dark:border-emerald-800/70'
      : effectiveRole === 'reflector'
      ? 'bg-sky-50/45 dark:bg-sky-950/20 border-sky-300/80 dark:border-sky-800/70'
      : 'bg-amber-50/45 dark:bg-amber-950/20 border-amber-300/80 dark:border-amber-800/70';

  const placeholder =
    effectiveRole === 'meta'
      ? 'Write a centered Meta-Note or takeaway...'
      : effectiveRole === 'reflector'
      ? `Speak as ${personas.reflector.name || 'Reflector'} (try "you" for distance)...`
      : `Speak as ${personas.me.name || 'Me'}...`;

  return (
    <div
      ref={composerRef}
      className="relative border-t border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-3 sm:px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      {/* Popovers */}
      {showPrompts && (
        <div className="absolute bottom-full left-3 right-3 sm:left-4 sm:right-auto mb-2 sm:w-96 max-h-72 overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-3 z-30">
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
      <div className="flex items-center justify-between gap-2 mb-2 pr-1">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              onChangeRole('reflector');
              textareaRef.current?.focus();
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              effectiveRole === 'reflector'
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
            tabIndex={-1}
            onClick={() => {
              onChangeRole('me');
              textareaRef.current?.focus();
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              effectiveRole === 'me'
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
            tabIndex={-1}
            onClick={() => {
              onChangeRole('meta');
              textareaRef.current?.focus();
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              effectiveRole === 'meta'
                ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Meta-Note</span>
          </button>
        </div>

        <span className="hidden sm:inline text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
          {effectiveRole === 'meta' && !text.trim() ? (
            <button
              type="button"
              tabIndex={-1}
              onClick={insertDecisionCard}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              <span>Insert Decision Card</span>
            </button>
          ) : (
            'Tab switch · Enter send · Ctrl+Enter other'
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
        className={`flex items-end gap-2 rounded-2xl border ${activeTint} px-3 py-2 focus-within:ring-2 ${activeRing} transition-all duration-150`}
      >
        <button
          type="button"
          tabIndex={-1}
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
            const val = e.target.value;
            // Instant Notion/Slack-style slash shortcuts at the start of an empty message
            if (/^\/meta\s$/i.test(val)) {
              onChangeRole('meta');
              setText('');
              e.target.style.height = 'auto';
              return;
            }
            if (/^\/(d|decision)\s$/i.test(val)) {
              insertDecisionCard();
              return;
            }
            setText(val);
            autoResizeTextarea();
          }}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={placeholder}
          className="flex-1 resize-none bg-transparent text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none py-1 max-h-36"
        />

        <button
          type="button"
          tabIndex={-1}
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
          title={isCtrlHeld ? `Send as ${effectiveRole === 'me' ? personas.me.name || 'Me' : personas.reflector.name || 'Reflector'} (Ctrl+Enter)` : 'Send (Enter)'}
          className={`p-2 rounded-xl transition-all duration-150 shrink-0 disabled:opacity-35 disabled:cursor-not-allowed ${
            effectiveRole === 'me'
              ? meColor.buttonBg
              : effectiveRole === 'reflector'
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
