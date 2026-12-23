import { useMemo, type CSSProperties, type ReactNode } from 'react';
import type { Lang, Lines } from '../types';
import { paint } from './highlight';

export const inLines = (line: number, on?: Lines) => on !== undefined && (typeof on === 'number' ? line === on : line >= on[0] && line <= on[1]);
/** Long lines wrap. What wraps starts further in than the line itself, so the Python indentation stays clear. */
export const hang = (line: string): CSSProperties => ({ '--in': `${Math.min(line.length - line.trimStart().length, 20) + 2}ch` } as CSSProperties);
export const cleanCode = (code: string) => code.replace(/^\n+/, '').trimEnd();

const NAMES: Record<Lang, string> = { python: 'Python', js: 'JavaScript', sql: 'SQL', json: 'JSON', text: '' };

export function CodeCard({ title, lang = 'python', aside, tone, children }: { title?: string; lang?: Lang; aside?: ReactNode; tone?: 'js'; children: ReactNode }) {
  return (
    <div className={`code-card ${tone === 'js' || lang === 'js' ? 'is-js' : ''}`}>
      {(title || aside) && (
        <div className="code-head">
          <span className="code-title">{title ?? NAMES[lang]}</span>
          {aside}
        </div>
      )}
      {children}
    </div>
  );
}

export function Code({ code, lang = 'python', on, stops, onPick, plain }: {
  code: string;
  lang?: Lang;
  on?: Lines;
  /** Lines that can be tapped. */
  stops?: Lines[];
  onPick?: (stop: number) => void;
  /** No line numbers. */
  plain?: boolean;
}) {
  const text = cleanCode(code);
  const lines = useMemo(() => paint(text, lang), [text, lang]);
  const raw = text.split('\n');
  const label = lang === 'text' ? 'Text' : `${NAMES[lang]} code`;
  return (
    <div className={`code ${plain ? 'plain' : ''} ${on !== undefined ? 'has-on' : ''}`} tabIndex={0} role="group" aria-label={label}>
      {lines.map((parts, i) => {
        const line = i + 1;
        const stop = stops?.findIndex((s) => inLines(line, s)) ?? -1;
        const active = inLines(line, on);
        const className = `ln ${active ? 'on' : ''} ${stop >= 0 ? 'can' : ''}`;
        return (
          <div key={i} className={className} aria-current={active || undefined} onClick={stop >= 0 ? () => onPick?.(stop) : undefined}>
            {!plain && <span className="no" aria-hidden="true">{line}</span>}
            <span className="tx" style={hang(raw[i] ?? '')}>{parts.length ? parts : ' '}{'\n'}</span>
          </div>
        );
      })}
    </div>
  );
}
