import katex from 'katex';
import 'katex/dist/katex.min.css';
import type { ReactNode } from 'react';

function renderTex(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    return expr;
  }
}

/**
 * Текст с формулами: $...$ — строчная формула, $$...$$ — выключная (отдельной строкой).
 */
export function MathText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const parts: ReactNode[] = [];
  const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) {
      parts.push(<span key={key++}>{text.slice(last, m.index)}</span>);
    }
    if (m[1] !== undefined) {
      parts.push(
        <span
          key={key++}
          className="math-block"
          dangerouslySetInnerHTML={{ __html: renderTex(m[1], true) }}
        />,
      );
    } else {
      parts.push(
        <span
          key={key++}
          className="math-inline"
          dangerouslySetInnerHTML={{ __html: renderTex(m[2], false) }}
        />,
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) {
    parts.push(<span key={key++}>{text.slice(last)}</span>);
  }

  return <span className={className}>{parts}</span>;
}
