import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={key++} className="font-semibold text-[var(--text-primary)]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={key++}
          className="px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-subtle)] font-mono text-[0.85em] text-[var(--accent-cyan)]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export const MarkdownText: React.FC<{ content: string }> = React.memo(({ content }) => {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3 text-[15px] leading-relaxed break-words">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
          return (
            <pre
              key={segIdx}
              className="overflow-x-auto rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3.5 text-xs font-mono text-[var(--text-primary)]"
            >
              <code>{inner.trim()}</code>
            </pre>
          );
        }

        const blocks = segment.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
        return blocks.map((block, blockIdx) => {
          const lines = block.split('\n');
          const key = `${segIdx}-${blockIdx}`;

          if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
            return (
              <ul key={key} className="list-disc pl-5 space-y-1.5 text-[var(--text-secondary)]">
                {lines.map((line, i) => (
                  <li key={i}>{renderInline(line.trim().replace(/^[-*]\s+/, ''))}</li>
                ))}
              </ul>
            );
          }

          if (lines.every((l) => /^\d+\.\s+/.test(l.trim()))) {
            return (
              <ol key={key} className="list-decimal pl-5 space-y-1.5 text-[var(--text-secondary)]">
                {lines.map((line, i) => (
                  <li key={i}>{renderInline(line.trim().replace(/^\d+\.\s+/, ''))}</li>
                ))}
              </ol>
            );
          }

          if (block.startsWith('### ')) {
            return (
              <h4 key={key} className="font-display text-base font-semibold text-[var(--text-primary)] pt-1">
                {renderInline(block.slice(4))}
              </h4>
            );
          }
          if (block.startsWith('## ')) {
            return (
              <h3 key={key} className="font-display text-lg font-semibold text-[var(--text-primary)] pt-1">
                {renderInline(block.slice(3))}
              </h3>
            );
          }
          if (block.startsWith('# ')) {
            return (
              <h3 key={key} className="font-display text-lg font-semibold text-[var(--text-primary)] pt-1">
                {renderInline(block.slice(2))}
              </h3>
            );
          }
          if (block.startsWith('> ')) {
            return (
              <blockquote
                key={key}
                className="rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm italic text-[var(--text-secondary)]"
              >
                {renderInline(lines.map((l) => l.replace(/^>\s?/, '')).join(' '))}
              </blockquote>
            );
          }

          return (
            <p key={key} className="text-[var(--text-primary)]/95 whitespace-pre-wrap">
              {renderInline(block)}
            </p>
          );
        });
      })}
    </div>
  );
});

MarkdownText.displayName = 'MarkdownText';
