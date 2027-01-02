import { useState } from 'react';
import { ArrowLeftRight, Check, Copy, Pencil, Repeat2, Sparkles, Trash2, X } from 'lucide-react';
import { PERSONA_COLORS } from '../constants/personas';
import { hasFirstPersonPronouns, reframeToSecondPerson } from '../nlp/distancer';
import type { ChatMessage, PersonaConfig } from '../types/monologue';
import { MarkdownText } from './MarkdownText';

interface MessageBubbleProps {
  message: ChatMessage;
  showSpeakerLabel: boolean;
  personas: {
    me: PersonaConfig;
    reflector: PersonaConfig;
  };
  onFlipRole: (id: string) => void;
  onEdit: (id: string, newText: string) => void;
  onDelete: (id: string) => void;
}

export function MessageBubble({
  message,
  showSpeakerLabel,
  personas,
  onFlipRole,
  onEdit,
  onDelete,
}: MessageBubbleProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(message.text);
  const [copied, setCopied] = useState(false);
  const [showActions, setShowActions] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    void navigator.clipboard?.writeText(message.text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  const time = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const commitEdit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== message.text) {
      onEdit(message.id, trimmed);
    }
    setIsEditing(false);
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isEditing) return;
    // Preserve v2 power shortcuts: Ctrl+Click to flip voice
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      if (message.role !== 'meta') {
        onFlipRole(message.id);
      }
      return;
    }
    // On touch devices (no hover), tap toggles the action pill cleanly
    setShowActions((v) => !v);
  };

  // Centered Meta-Note
  if (message.role === 'meta') {
    return (
      <div className="group animate-message-in flex flex-col items-center my-4 px-4">
        <div
          onClick={() => !isEditing && setShowActions((v) => !v)}
          className="relative max-w-lg w-full rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-2.5 text-center shadow-2xs"
        >
          <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1">
            <Sparkles className="w-3 h-3" />
            <span>Meta-Note</span>
          </div>

          {isEditing ? (
            <div className="space-y-2 text-left">
              <textarea
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    commitEdit();
                  }
                  if (e.key === 'Escape') {
                    setDraft(message.text);
                    setIsEditing(false);
                  }
                }}
                rows={2}
                className="w-full text-base sm:text-xs rounded-lg p-2 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-slate-800 dark:text-slate-100 focus:outline-none"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  onClick={() => {
                    setDraft(message.text);
                    setIsEditing(false);
                  }}
                  className="p-2 sm:p-1 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-amber-100/70 dark:hover:bg-amber-900/40"
                >
                  <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
                <button
                  onClick={commitEdit}
                  className="p-2 sm:p-1 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                >
                  <Check className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div
              onDoubleClick={() => {
                setDraft(message.text);
                setIsEditing(true);
              }}
              className="text-amber-950/90 dark:text-amber-100/90"
            >
              <MarkdownText text={message.text} compact />
            </div>
          )}

          {!isEditing && (
            <div
              className={`${
                showActions ? 'flex' : 'hidden group-hover:flex'
              } items-center gap-0.5 sm:gap-1 absolute -top-11 sm:-top-2.5 right-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full px-1.5 py-1 sm:py-0.5 shadow-md sm:shadow-xs z-10`}
            >
              <button
                onClick={handleCopy}
                title="Copy Meta-Note"
                className="p-2 sm:p-0.5 rounded-full text-slate-500 sm:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 active:bg-slate-200 dark:active:bg-slate-700 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 sm:w-3 sm:h-3 text-emerald-500" /> : <Copy className="w-4 h-4 sm:w-3 sm:h-3" />}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setDraft(message.text);
                  setIsEditing(true);
                }}
                title="Edit Meta-Note"
                className="p-2 sm:p-0.5 rounded-full text-slate-500 sm:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 active:bg-slate-200 dark:active:bg-slate-700 transition-colors"
              >
                <Pencil className="w-4 h-4 sm:w-3 sm:h-3" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(message.id);
                }}
                title="Delete"
                className="p-2 sm:p-0.5 rounded-full text-slate-500 sm:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 active:bg-rose-100 transition-colors"
              >
                <Trash2 className="w-4 h-4 sm:w-3 sm:h-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const isMe = message.role === 'me';
  const persona = isMe ? personas.me : personas.reflector;
  const color = PERSONA_COLORS[persona.color] ?? PERSONA_COLORS.slate;

  return (
    <div
      className={`group animate-message-in flex flex-col ${isMe ? 'items-end' : 'items-start'} ${
        showSpeakerLabel ? 'mt-4' : 'mt-1.5'
      }`}
    >
      {showSpeakerLabel && (
        <div
          className={`flex items-center gap-1.5 mb-1 px-1 text-[11px] font-medium ${color.badgeLight} ${color.badgeDark}`}
        >
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: color.swatch }}
          />
          <span>{persona.name || (isMe ? 'Me' : 'Reflector')}</span>
        </div>
      )}

      <div
        onClick={handleClick}
        onDoubleClick={() => {
          setDraft(message.text);
          setIsEditing(true);
        }}
        title="Double-click to edit · Ctrl+Click to switch voice"
        className={`relative max-w-[75%] sm:max-w-[65%] rounded-2xl border px-3.5 py-2.5 shadow-2xs transition-colors ${
          color.bubbleLight
        } ${color.bubbleDark} ${isMe ? 'rounded-br-sm' : 'rounded-bl-sm'}`}
      >
        {isEditing ? (
          <div className="space-y-2 min-w-[220px]">
            <textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  commitEdit();
                }
                if (e.key === 'Escape') {
                  setDraft(message.text);
                  setIsEditing(false);
                }
              }}
              rows={2}
              className="w-full text-base sm:text-sm rounded-lg p-2 bg-white/90 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            <div className="flex justify-end gap-1.5">
              <button
                onClick={() => {
                  setDraft(message.text);
                  setIsEditing(false);
                }}
                className="p-2 sm:p-1 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                onClick={commitEdit}
                className="p-2 sm:p-1 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
              >
                <Check className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <MarkdownText text={message.text} />
        )}

        {/* Hover timestamp outside bubble + clean icon action pill */}
        {!isEditing && (
          <>
            <span
              className={`${
                showActions ? 'inline-block' : 'hidden group-hover:inline-block'
              } absolute bottom-1.5 text-[10px] text-slate-400/90 whitespace-nowrap select-none pointer-events-none ${
                isMe ? 'right-full mr-2' : 'left-full ml-2'
              }`}
            >
              {time}
            </span>
            <div
              className={`${
                showActions ? 'flex' : 'hidden group-hover:flex'
              } items-center gap-0.5 sm:gap-1 absolute -top-11 sm:-top-3 ${
                isMe ? 'right-0 sm:left-2 sm:right-auto' : 'left-0 sm:right-2 sm:left-auto'
              } bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full px-1.5 py-1 sm:py-0.5 shadow-md sm:shadow-sm z-10`}
            >
              <button
                onClick={handleCopy}
                title="Copy message"
                className="p-2 sm:p-0.5 rounded-full text-slate-500 sm:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 active:bg-slate-200 dark:active:bg-slate-700 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 sm:w-3 sm:h-3 text-emerald-500" /> : <Copy className="w-4 h-4 sm:w-3 sm:h-3" />}
              </button>
            {hasFirstPersonPronouns(message.text) && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const { reframed } = reframeToSecondPerson(message.text);
                  setDraft(reframed);
                  setIsEditing(true);
                }}
                title="Preview I → You reframe"
                className="p-2 sm:p-0.5 rounded-full text-slate-500 sm:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 active:bg-sky-100 transition-colors"
              >
                <Repeat2 className="w-4 h-4 sm:w-3 sm:h-3" />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onFlipRole(message.id);
              }}
              title="Switch voice (Ctrl+Click)"
              className="p-2 sm:p-0.5 rounded-full text-slate-500 sm:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 active:bg-sky-100 transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4 sm:w-3 sm:h-3" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setDraft(message.text);
                setIsEditing(true);
              }}
              title="Edit (Double-click)"
              className="p-2 sm:p-0.5 rounded-full text-slate-500 sm:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 active:bg-slate-200 dark:active:bg-slate-700 transition-colors"
            >
              <Pencil className="w-4 h-4 sm:w-3 sm:h-3" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(message.id);
              }}
              title="Delete"
              className="p-2 sm:p-0.5 rounded-full text-slate-500 sm:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 active:bg-rose-100 transition-colors"
            >
              <Trash2 className="w-4 h-4 sm:w-3 sm:h-3" />
            </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
