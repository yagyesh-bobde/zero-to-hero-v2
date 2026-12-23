import { beforeAll, describe, expect, it } from 'vitest';
import { lessons, parts } from '../src/django/course';
import { answerOf, checkLabels, fillTemplate, specFor, templateLines, tidy } from '../src/django/engine/exercise';
import type { RunResult } from '../src/django/engine/protocol';
import type { FillStep, Lesson, Lines, WriteStep } from '../src/django/types';
import { startLab, type Lab } from './django-pyodide';

const files = import.meta.glob<Lesson>('../src/django/lessons/*/*.ts', { import: 'default', eager: true });
export const byId = new Map(Object.entries(files).map(([path, lesson]) => [/([^/]+)\.ts$/.exec(path)![1], { lesson, folder: path.split('/').at(-2)! }]));
/** `DJANGO_LESSON=orm-n1,tx-locks npx vitest run tests/django-lessons` checks just those lessons. */
const only = process.env.DJANGO_LESSON?.split(',');
const picked = (id: string) => !only || only.includes(id);

const lineCount = (code: string) => tidy(code).trimEnd().split('\n').length;
const inRange = (lines: Lines | undefined, code: string) => {
  if (lines === undefined) return;
  const [a, b] = typeof lines === 'number' ? [lines, lines] : lines;
  expect(a).toBeGreaterThan(0);
  expect(b).toBeGreaterThanOrEqual(a);
  expect(b).toBeLessThanOrEqual(lineCount(code));
};

/** Rules about the words and the shape. No Python needed. */
export function checkWriting() {
  for (const info of lessons.filter((l) => picked(l.id))) {
    describe(info.id, () => {
      const found = byId.get(info.id);
      it('exists, in the folder of its part', () => {
        expect(found?.lesson.id).toBe(info.id);
        expect(found?.folder).toBe(info.part.id);
      });
      if (!found) return;
      const { lesson } = found;
      const text = JSON.stringify(lesson, (_, v: unknown) => (v instanceof RegExp ? '' : v));
      it('has something to do, and gets checked', () => {
        expect(lesson.steps.length).toBeGreaterThanOrEqual(4);
        expect(['watch', 'sim']).toContain(lesson.steps[0].kind);
        expect(lesson.steps.some((s) => s.kind === 'fill' || s.kind === 'write')).toBe(true);
        expect(lesson.steps.some((s) => s.kind === 'guess')).toBe(true);
        expect(lesson.sources.length).toBeGreaterThan(0);
        for (const s of lesson.sources) expect(s.url).toMatch(/^https:\/\//);
      });
      it('says so when something is simulated', () => {
        const fake = lesson.steps.some((s) => s.kind === 'sim') || /from celery|import celery|import socketio|asyncio|sync_to_async/.test(text);
        if (fake) expect(lesson.simulated).toBeTruthy();
      });
      it('uses plain, finished words', () => {
        expect(text).not.toMatch(/coming soon|TODO|lorem|—|–/i);
      });
      lesson.steps.forEach((s, n) => {
        it(`step ${n + 1} (${s.kind}) is well formed`, () => {
          expect(s.title.length).toBeLessThanOrEqual(64);
          expect((s.intro ?? '').length).toBeLessThanOrEqual(300);
          if (s.kind === 'watch') {
            expect(s.scenes.length).toBeGreaterThanOrEqual(3);
            for (const scene of s.scenes) expect(scene.say.length).toBeLessThanOrEqual(230);
            for (const scene of s.scenes.slice(1)) expect(scene.button?.length ?? 99).toBeLessThanOrEqual(34);
          }
          if (s.kind === 'code') {
            for (const stop of s.stops) {
              inRange(stop.line, s.code);
              expect(stop.say.length).toBeLessThanOrEqual(330);
              if (stop.js !== undefined) inRange(stop.js, s.js!);
            }
            if (s.output !== undefined) expect(s.lab).toBeTruthy();
          }
          const questions = s.kind === 'guess' || s.kind === 'review' ? s.questions : [];
          if (s.kind === 'guess') expect(questions.length).toBeGreaterThanOrEqual(2);
          for (const q of questions) {
            expect(q.options.length).toBeGreaterThanOrEqual(3);
            expect(q.options.filter((o) => o.right)).toHaveLength(1);
            expect(new Set(q.options.map((o) => o.text)).size).toBe(q.options.length);
            for (const o of q.options) expect(o.why.length).toBeGreaterThan(8);
          }
          if (s.kind === 'review') {
            const lines = tidy(s.diff).trimEnd().split('\n');
            for (const l of lines) expect(l === '' ? ' ' : l[0]).toMatch(/[+\- ]/);
            for (const b of s.bug) expect(b >= 1 && b <= lines.length).toBe(true);
            expect(lines.some((l) => l.startsWith('+') || l.startsWith('-'))).toBe(true);
            const taken = new Set(lines.filter((l) => l.startsWith('-')).map((l) => l.slice(1)));
            expect(lines.filter((l) => l.startsWith('+') && /\w/.test(l) && taken.has(l.slice(1))), 'a line that is both removed and added').toEqual([]);
          }
          if (s.kind === 'fill') {
            const gaps = templateLines(s.template).flat().filter((p) => typeof p === 'number');
            expect([...gaps].sort()).toEqual(s.gaps.map((_, i) => i));
          }
          if (s.kind === 'write') {
            expect(s.hints.length).toBeGreaterThanOrEqual(2);
            expect(s.wrong.length).toBeGreaterThanOrEqual(1);
          }
        });
      });
    });
  }
}

const why = (r: RunResult) => JSON.stringify({ error: r.error && { ...r.error, traceback: r.error.traceback.slice(-500) }, checks: r.checks.filter((c) => !c.ok), out: r.stdout.slice(0, 300) }, null, 1);

/** Runs every exercise of some parts against real Python and Django 5.2. */
export function checkRunning(partIds: string[]) {
  const mine = lessons.filter((l) => partIds.includes(l.part.id) && picked(l.id) && byId.has(l.id));
  if (!mine.length) return it.skip('no lessons picked', () => {});
  let lab: Lab;
  beforeAll(async () => { lab = await startLab(); }, 40_000);
  const run = (step: FillStep | WriteStep, code: string) => lab.run({ ...specFor(step.lab, code, step.checks), limit: 1.5 });
  const fails = (step: FillStep | WriteStep, code: string, name: string) => {
    const r = run(step, code);
    expect(r.ok, `${name} should fail, but it passed`).toBe(false);
  };
  for (const info of mine) {
    describe(info.id, () => {
      byId.get(info.id)!.lesson.steps.forEach((s, n) => {
        if (s.kind === 'code' && s.lab)
          it(`step ${n + 1}: the shown code prints what the page says`, () => {
            const r = lab.run(specFor(s.lab!, tidy(s.code)));
            expect(r.error, why(r)).toBeNull();
            if (s.output !== undefined) expect(r.stdout.trim()).toBe(s.output.trim());
          });
        if (s.kind !== 'fill' && s.kind !== 'write') return;
        it(`step ${n + 1}: the answer passes`, () => {
          const labels = checkLabels(s.checks);
          const r = run(s, answerOf(s));
          expect(r.ok, why(r)).toBe(true);
          expect(r.checks.map((c) => c.label)).toEqual(labels);
          expect(labels.length).toBeGreaterThan(0);
        });
        if (s.kind === 'fill') {
          it(`step ${n + 1}: each typical wrong gap fails`, () => {
            const right = s.gaps.map((g) => g.answer);
            s.gaps.forEach((g, i) => fails(s, fillTemplate(s, right.with(i, g.wrong)), `gap ${i + 1} = ${g.wrong}`));
          });
          return;
        }
        it(`step ${n + 1}: the starter and typical wrong answers fail`, () => {
          fails(s, tidy(s.starter), 'the starter');
          for (const w of s.wrong) fails(s, tidy(w.code), w.why);
        });
        for (const [i, code] of (s.alsoRight ?? []).entries())
          it(`step ${n + 1}: other right answer ${i + 1} passes`, () => {
            const r = run(s, tidy(code));
            expect(r.ok, why(r)).toBe(true);
          });
        it(`step ${n + 1}: no tip complains about the answer`, () => {
          for (const code of [s.answer, ...(s.alsoRight ?? [])])
            for (const [pattern, say] of s.tips ?? []) expect(pattern.test(code.replace(/#.*$/gm, '')), say).toBe(false);
        });
      });
    });
  }
}

export const manifest = () => Object.fromEntries(lessons.filter((l) => byId.has(l.id)).map((l) => {
  const { steps } = byId.get(l.id)!.lesson;
  return [l.id, { steps: steps.map((s) => s.kind), django: steps.some((s) => (s.kind === 'fill' || s.kind === 'write' || s.kind === 'code') && s.lab?.django) }];
}));
export const partIds = parts.map((p) => p.id);
