import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import type { Lang } from '../types';
import { cn } from './cn';
import { highlight } from './highlight';

export function Tokens({ text, lang }: { text: string; lang: Lang }) {
  return (
    <>
      {highlight(text, lang).map((token, i) => (
        <span key={i} className={token.kind ? `tk-${token.kind}` : undefined}>
          {token.text}
        </span>
      ))}
    </>
  );
}

export const linesOf = (code: string) => code.replace(/^\n/, '').replace(/\n\s*$/, '').split('\n');

/** Finds line numbers (from 0) by the text inside them. */
export function findLines(lines: string[], at: string | string[]): number[] {
  return [at].flat().map((text) => lines.findIndex((line) => line.includes(text))).filter((i) => i >= 0);
}

export function FileBar({ file, right }: { file?: string; right?: ReactNode }) {
  if (!file && !right) return null;
  return (
    <div className="flex min-h-10 items-center justify-between gap-3 border-b px-4 py-1.5">
      <span className="truncate font-mono text-[13px] text-soft">{file}</span>
      {right}
    </div>
  );
}

type Props = {
  code: string;
  lang: Lang;
  file?: string;
  active?: number[];
  numbers?: boolean;
  bare?: boolean;
  /** On a phone, long lines go on below instead of off the edge. */
  wrap?: boolean;
  className?: string;
  /** Draw a line yourself. Return undefined to use the normal highlighting. */
  renderLine?: (line: string, index: number) => ReactNode | undefined;
};

/** Fades the right edge while there is more code to scroll to. */
export function useMoreToSee(box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const look = () => el.toggleAttribute('data-more', el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    look();
    el.addEventListener('scroll', look, { passive: true });
    const watcher = new ResizeObserver(look);
    watcher.observe(el);
    if (el.firstElementChild) watcher.observe(el.firstElementChild);
    return () => {
      el.removeEventListener('scroll', look);
      watcher.disconnect();
    };
  }, [box]);
}

/** The rest of a wrapped line starts a little further in than the line itself. */
function hang(line: string) {
  const by = `${line.length - line.trimStart().length + 2}ch`;
  return { paddingLeft: by, textIndent: `-${by}` };
}

/** Read-only code. The running line lights up and stays in view. */
export function CodeLines({ code, lang, file, active = [], numbers = true, bare, wrap, className, renderLine }: Props) {
  const lines = linesOf(code);
  const box = useRef<HTMLDivElement>(null);
  useMoreToSee(box);
  const first = active[0];
  useEffect(() => {
    const el = box.current;
    const line = el?.querySelector<HTMLElement>(`[data-line="${first}"]`);
    if (!el || !line || first === undefined) return;
    const top = line.offsetTop - el.offsetTop;
    if (top < el.scrollTop || top + line.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = top - el.clientHeight / 2;
  }, [first, code]);
  return (
    <div className={cn('min-w-0 overflow-hidden bg-code', !bare && 'rounded-2xl border', className)}>
      <FileBar file={file} />
      <div ref={box} tabIndex={0} role="region" aria-label={file ? `Code, ${file}` : 'Code'} className="max-h-[70vh] overflow-auto py-3 font-mono text-[12.5px] leading-[1.75] sm:text-[13.5px]">
        <div className={wrap ? 'w-full sm:w-max sm:min-w-full' : 'w-max min-w-full'}>
          {lines.map((line, i) => (
            <div
              key={i}
              data-line={i}
              aria-current={active.includes(i) ? 'step' : undefined}
              className={cn('flex border-l-[3px] border-transparent pr-4 whitespace-pre transition-colors', active.includes(i) && 'border-run-edge bg-run')}
            >
              {numbers && <span aria-hidden className="w-8 shrink-0 pr-2.5 text-right sm:w-10 sm:pr-3 text-soft/70 select-none">{i + 1}</span>}
              <span className={cn(!numbers && 'pl-3.5', wrap && 'min-w-0 [overflow-wrap:anywhere] max-sm:whitespace-pre-wrap')} style={wrap ? hang(line) : undefined}>{renderLine?.(line, i) ?? (line ? <Tokens text={line} lang={lang} /> : ' ')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
