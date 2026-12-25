import ReactMarkdown from 'react-markdown';

interface MarkdownTextProps {
  text: string;
  compact?: boolean;
}

/**
 * Shared safe Markdown renderer for chat bubbles and Meta-Notes.
 * Always opens external links safely in a new tab.
 */
export function MarkdownText({ text, compact = false }: MarkdownTextProps) {
  const sizeClass = compact ? 'text-xs' : 'text-sm';

  return (
    <div
      className={`${sizeClass} leading-relaxed break-words space-y-1.5 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_blockquote]:border-l-2 [&_blockquote]:border-current/40 [&_blockquote]:pl-2.5 [&_blockquote]:italic [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-black/5 dark:[&_code]:bg-white/10 [&_code]:text-xs [&_strong]:font-semibold [&_a]:underline`}
    >
      <ReactMarkdown
        components={{
          a: ({ node: _node, ...props }) => (
            <a {...props} target="_blank" rel="noreferrer" />
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
