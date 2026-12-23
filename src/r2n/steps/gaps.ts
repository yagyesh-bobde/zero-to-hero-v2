import type { FillStep, Gap, Lang } from '../types';

/** In these languages 'a' and "a" are different things. */
const STRICT_QUOTES: readonly Lang[] = ['kotlin', 'swift'];

export const GAP = /\[\[(\w+)\]\]/g;

/** Same meaning, different spacing or quotes. */
export const loose = (value: string, lang?: Lang) => (lang && STRICT_QUOTES.includes(lang) ? value : value.replace(/["'`]/g, '"')).trim().replace(/\s+/g, ' ').replace(/ ?([()[\]{}<>=,:;.+\-*/&|!?]) ?/g, '$1');

export const isRight = (gap: Gap, value: string, lang?: Lang) => [gap.answer, ...(gap.alts ?? [])].some((ok) => loose(ok, lang) === loose(value, lang));

export const fillCode = (step: Pick<FillStep, 'code'>, values: Record<string, string>) => step.code.replace(GAP, (_, name: string) => values[name] ?? '');

export const gapNames = (step: Pick<FillStep, 'code'>) => [...step.code.matchAll(GAP)].map((m) => m[1]);
export const answersOf = (step: FillStep) => Object.fromEntries(Object.entries(step.gaps).map(([name, gap]) => [name, gap.answer]));

/** The most useful thing to say about the gaps as they are now. */
export function gapHelp(step: FillStep, values: Record<string, string>): string | null {
  const names = gapNames(step);
  const label = (name: string) => (names.length > 1 ? `**Gap ${names.indexOf(name) + 1}.** ` : '');
  const bad = names.find((name) => values[name]?.trim() && !isRight(step.gaps[name], values[name], step.lang));
  if (bad) {
    const said = step.gaps[bad].say?.(values[bad].trim());
    if (said) return label(bad) + said;
  }
  const empty = names.find((name) => !values[name]?.trim());
  const target = bad ?? empty;
  return target ? label(target) + step.gaps[target].hint : null;
}
