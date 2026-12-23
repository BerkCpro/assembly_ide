import type { ReactNode } from 'react';

interface RichTextProps {
  text: string;
  className?: string;
}

/**
 * Lightweight inline formatter converting:
 *  - `code`   -> styled inline <code> pill
 *  - **bold** -> styled <strong>
 * Zero raw backticks ever leak to the screen.
 */
export function RichText({ text, className }: RichTextProps) {
  const nodes: ReactNode[] = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key++}
          className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[0.88em] text-cyan-200"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <span className={className}>{nodes}</span>;
}
