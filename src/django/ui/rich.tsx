import { Fragment, type ReactNode } from 'react';

/** Text with `code`, **bold** and [links](https://...). */
export function Rich({ text }: { text: string }) {
  return <>{parse(text)}</>;
}

function parse(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g;
  let from = 0;
  for (const m of text.matchAll(pattern)) {
    if (m.index > from) out.push(<Fragment key={from}>{text.slice(from, m.index)}</Fragment>);
    const key = `m${m.index}`;
    if (m[1] !== undefined) out.push(<code key={key}>{m[1]}</code>);
    else if (m[2] !== undefined) out.push(<strong key={key}>{parse(m[2])}</strong>);
    else out.push(<a key={key} href={m[4]} target="_blank" rel="noreferrer">{m[3]}</a>);
    from = m.index + m[0].length;
  }
  if (from < text.length) out.push(<Fragment key={from}>{text.slice(from)}</Fragment>);
  return out;
}
