import { Fragment, type ReactNode } from 'react';
import { javascriptLanguage } from '@codemirror/lang-javascript';
import { pythonLanguage } from '@codemirror/lang-python';
import { highlightCode, tagHighlighter, tags as t } from '@lezer/highlight';
import type { Lang } from '../types';

/** The same class names colour both still code and the editor. */
export const codeClasses = tagHighlighter([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword], class: 'tk-key' },
  { tag: [t.string, t.special(t.string)], class: 'tk-str' },
  { tag: [t.number, t.bool, t.null], class: 'tk-num' },
  { tag: [t.comment, t.lineComment, t.blockComment], class: 'tk-com' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.function(t.definition(t.variableName))], class: 'tk-fn' },
  { tag: [t.className, t.definition(t.className)], class: 'tk-cls' },
  { tag: [t.meta], class: 'tk-dec' },
]);

const SQL = /('(?:[^']|'')*')|(\/\*.*?\*\/|--.*)|\b(SELECT|DISTINCT|FROM|WHERE|AND|OR|NOT|IN|IS|NULL|LIKE|ESCAPE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|RETURNING|JOIN|INNER|LEFT|OUTER|ON|GROUP|ORDER|BY|ASC|DESC|HAVING|LIMIT|OFFSET|AS|EXISTS|CASE|WHEN|THEN|ELSE|END|BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE|TO|CREATE|TABLE|INDEX|UNIQUE|ALTER|ADD|COLUMN|CONSTRAINT|PRIMARY|KEY|FOREIGN|REFERENCES|DEFAULT|CHECK|COUNT|SUM|AVG|MIN|MAX|COALESCE|EXPLAIN|BETWEEN|DROP|FOR|CONCURRENTLY)\b|\b(\d+)\b/gi;
const JSON_TOKENS = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(true|false|null|-?\d+(?:\.\d+)?)\b/g;

/** One array of nodes per line. The spaces at the start get their own box, so a long line never breaks right after them. */
export function paint(code: string, lang: Lang = 'python'): ReactNode[][] {
  const starts = code.split('\n').map((l) => /^ */.exec(l)![0]);
  const lines: ReactNode[][] = starts.map((s) => (s ? [<span key="indent" className="indent">{s}</span>] : []));
  if (lang === 'python' || lang === 'js') {
    let n = 0;
    let line = 0;
    let skip = starts[0].length;
    const parser = (lang === 'python' ? pythonLanguage : javascriptLanguage).parser;
    highlightCode(code, parser.parse(code), codeClasses,
      (text, classes) => {
        const rest = text.slice(skip);
        skip = Math.max(0, skip - text.length);
        if (rest) lines[line].push(classes ? <span key={n++} className={classes}>{rest}</span> : <Fragment key={n++}>{rest}</Fragment>);
      },
      () => { skip = starts[++line].length; });
    return lines;
  }
  code.split('\n').forEach((full, i) => {
    const text = full.slice(starts[i].length);
    if (text) lines[i].push(...(lang === 'text' ? [text] : lang === 'sql' ? sqlLine(text) : jsonLine(text)));
  });
  return lines;
}

function sqlLine(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let from = 0;
  for (const m of line.matchAll(SQL)) {
    out.push(line.slice(from, m.index));
    out.push(<span key={m.index} className={m[1] ? 'tk-str' : m[2] ? 'tk-com' : m[3] ? 'tk-key' : 'tk-num'}>{m[0]}</span>);
    from = m.index + m[0].length;
  }
  out.push(line.slice(from));
  return out;
}

function jsonLine(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let from = 0;
  for (const m of line.matchAll(JSON_TOKENS)) {
    out.push(line.slice(from, m.index));
    if (m[1]) out.push(<span key={m.index} className={m[2] ? 'tk-fn' : 'tk-str'}>{m[1]}</span>, m[2] ?? '');
    else out.push(<span key={m.index} className="tk-num">{m[0]}</span>);
    from = m.index + m[0].length;
  }
  out.push(line.slice(from));
  return out;
}
