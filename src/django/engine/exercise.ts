import type { FillStep, LabSetup, WriteStep } from '../types';
import type { RunSpec } from './protocol';

/** Text used inside template strings often starts with an empty line. Drop it, and keep one line break at the end. */
export const tidy = (code: string) => `${code.replace(/^\n+/, '').trimEnd()}\n`;

export function specFor(lab: LabSetup, code: string, checks?: string): RunSpec {
  const main = lab.file ?? 'main.py';
  const files: Record<string, string> = {};
  for (const [path, text] of Object.entries({ ...lab.hidden, ...lab.given })) files[path] = tidy(text);
  files[main] = code;
  return {
    main,
    files,
    django: lab.django,
    demo: lab.demo && tidy(lab.demo),
    checks: checks && tidy(checks),
    settings: lab.settings,
    before: lab.before && tidy(lab.before),
    rows: lab.rows && tidy(lab.rows),
  };
}

const GAP = /\{\{(\d+)\}\}/g;

export function fillTemplate(step: Pick<FillStep, 'template'>, values: string[]): string {
  return tidy(step.template).replace(GAP, (_, n: string) => values[Number(n) - 1] ?? '');
}

/** The template as lines of plain text and gap numbers (starting at 0). */
export function templateLines(template: string): (string | number)[][] {
  return tidy(template)
    .trimEnd()
    .split('\n')
    .map((line) => line.split(/(\{\{\d+\}\})/).filter(Boolean).map((part) => {
      const gap = /^\{\{(\d+)\}\}$/.exec(part);
      return gap ? Number(gap[1]) - 1 : part;
    }));
}

/** The check names, so the page can list the goals before anything runs. */
export function checkLabels(checks: string): string[] {
  return [...checks.matchAll(/@check\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')\s*\)/g)].map((m) => (m[1] ?? m[2]).replace(/\\(.)/g, '$1'));
}

export const answerOf = (step: FillStep | WriteStep) =>
  step.kind === 'fill' ? fillTemplate(step, step.gaps.map((g) => g.answer)) : tidy(step.answer);
