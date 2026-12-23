import { existsSync } from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { lessonsOf } from '../../src/r2n/curriculum';
import { runChecks, type RunSpec } from '../../src/r2n/engine/run';
import { STEPS_PER_LESSON } from '../../src/r2n/progress';
import { diffLines, isBugLine } from '../../src/r2n/steps/Review';
import { answersOf, fillCode, gapNames, isRight } from '../../src/r2n/steps/gaps';
import { runTextChecks } from '../../src/r2n/steps/Write';
import type { CodeStep, FillStep, Lesson, LinesStep, PartId, Question, ReviewStep, TextStep, WriteStep } from '../../src/r2n/types';
import { linesOf } from '../../src/r2n/ui/CodeLines';
import { sandbox } from './harness';

/** `R2N=react/render npx vitest run tests/r2n` checks one lesson. A comma list works too. */
const only = process.env.R2N?.split(',');

const run = async (source: string, spec: RunSpec) => {
  const out = await runChecks(source, spec, await sandbox(spec.env));
  return { passed: out?.state === 'checked' && out.passed, out };
};
const why = (out: unknown) => JSON.stringify(out, null, 1);

function eachString(value: unknown, visit: (text: string, where: string) => void, where = '') {
  if (typeof value === 'string') visit(value, where);
  else if (Array.isArray(value)) value.forEach((item, i) => eachString(item, visit, `${where}[${i}]`));
  else if (value && typeof value === 'object') Object.entries(value).forEach(([key, item]) => eachString(item, visit, `${where}.${key}`));
}

function valueSets(step: CodeStep) {
  let sets: Record<string, string | boolean>[] = [{}];
  for (const [key, control] of Object.entries(step.controls)) {
    const options = control.type === 'toggle' ? [false, true] : control.options;
    sets = sets.flatMap((set) => options.map((option) => ({ ...set, [key]: option })));
  }
  return sets;
}

function checkQuestions(questions: Question[], least: number) {
  expect(questions.length).toBeGreaterThanOrEqual(least);
  for (const q of questions) {
    expect(q.options.length, q.ask).toBeGreaterThanOrEqual(3);
    expect(q.options[q.right], q.ask).toBeDefined();
    expect(new Set(q.options.map(([a]) => a)).size, `${q.ask}: two answers look the same`).toBe(q.options.length);
    for (const [answer, reason] of q.options) expect(reason.length, `${q.ask} / ${answer}: say why`).toBeGreaterThan(15);
  }
}

export function lessonSuite(part: PartId) {
  for (const meta of lessonsOf(part).filter((lesson) => !only || only.includes(lesson.key))) {
    const file = path.resolve(__dirname, `../../src/r2n/lessons/${meta.key}.tsx`);
    describe(meta.key, async () => {
      it('has a file', () => expect(existsSync(file)).toBe(true));
      if (!existsSync(file)) return;
      const { lesson } = (await import(file)) as { lesson: Lesson };
      const get = <T,>(...kinds: string[]) => lesson.steps.find((step) => kinds.includes(step.kind)) as T;

      it('has the six steps in order, and a full recap', () => {
        expect(lesson.id).toBe(meta.id);
        expect(lesson.steps.length + 1).toBe(STEPS_PER_LESSON);
        expect(lesson.steps.map((s) => (['text', 'lines'].includes(s.kind) ? 'write' : s.kind))).toEqual(['watch', 'code', 'guess', 'fill', 'write', 'review']);
        expect(lesson.words.length).toBeGreaterThanOrEqual(2);
        expect(lesson.recap.points.length).toBeGreaterThanOrEqual(3);
        expect(lesson.recap.sources.length).toBeGreaterThanOrEqual(2);
        for (const { url } of lesson.recap.sources) expect(url).toMatch(/^https:\/\//);
      });

      it('has readable text', () => {
        const { steps, ...rest } = lesson;
        eachString([rest, steps], (text, where) => {
          expect(text, `${where}: no long dashes`).not.toMatch(/—/);
          if (/\.(code|answer|starter|diff|support|preview)$|\.(alts|wrong)/.test(where)) return;
          expect((text.match(/`/g) ?? []).length % 2, `${where}: a backtick is not closed`).toBe(0);
          expect((text.replace(/`[^`]*`/g, '').match(/\*\*/g) ?? []).length % 2, `${where}: ** is not closed`).toBe(0);
        });
      });

      it('Watch draws', () => {
        const step = lesson.steps[0];
        if (step.kind !== 'watch') throw new Error('first step must be watch');
        expect(renderToStaticMarkup(createElement(step.View, { done: () => undefined })).length).toBeGreaterThan(200);
      });

      it('See the code points at real lines for every switch setting', () => {
        const step = get<CodeStep>('code');
        const lines = linesOf(step.code);
        for (const line of lines) expect(line.length, `too long: ${line}`).toBeLessThanOrEqual(84);
        for (const values of valueSets(step)) {
          const frames = step.frames(values);
          expect(frames.length, JSON.stringify(values)).toBeGreaterThanOrEqual(2);
          frames.forEach((frame, index) => {
            for (const at of [frame.at].flat()) expect(lines.some((line) => line.includes(at)), `no line has: ${at}`).toBe(true);
            expect(frame.say.length, frame.say).toBeLessThanOrEqual(280);
            if (step.View) renderToStaticMarkup(createElement(step.View, { values, index, frame, isLast: index === frames.length - 1 }));
          });
        }
      });

      it('Guess and Review questions are complete', () => {
        const guess = get<{ questions: Question[] }>('guess').questions;
        const review = get<ReviewStep>('review').questions;
        checkQuestions(guess, 3);
        checkQuestions(review, 2);
        expect(new Set([...guess, ...review].map((q) => q.right)).size, 'the right answer is always in the same place').toBeGreaterThan(1);
      });

      it('Fill the gap: the answer passes, empty and wrong fail', async () => {
        const step = get<FillStep>('fill');
        const names = gapNames(step);
        expect([...names].sort()).toEqual(Object.keys(step.gaps).sort());
        expect(new Set(names).size).toBe(names.length);
        expect(Object.keys(step.wrong).sort()).toEqual([...names].sort());
        const good = answersOf(step);
        const matches = (values: Record<string, string>) => names.every((name) => isRight(step.gaps[name], values[name] ?? '', step.lang));
        if (step.run) {
          const right = await run(fillCode(step, good), step.run);
          expect(right.passed, why(right.out)).toBe(true);
          expect((await run(fillCode(step, step.wrong), step.run)).passed, 'the wrong answer passes').toBe(false);
          expect((await run(fillCode(step, {}), step.run)).passed, 'empty gaps pass').toBe(false);
          for (const name of names) {
            for (const alt of step.gaps[name].alts ?? []) {
              const other = await run(fillCode(step, { ...good, [name]: alt }), step.run);
              expect(other.passed, `${name}: ${alt} ${why(other.out)}`).toBe(true);
            }
          }
        } else {
          expect(matches(good)).toBe(true);
          expect(matches(step.wrong)).toBe(false);
          expect(matches({})).toBe(false);
          if (step.View) for (const values of [good, step.wrong, {}]) renderToStaticMarkup(createElement(step.View, { values, right: Object.fromEntries(names.map((n) => [n, isRight(step.gaps[n], values[n] ?? '', step.lang)])), passed: matches(values) }));
        }
      });

      const write = lesson.steps[4] as WriteStep | TextStep | LinesStep;
      if (write.kind === 'lines') {
        it('Write it: each answer passes, each wrong line fails', () => {
          expect(write.lines.length).toBeGreaterThanOrEqual(3);
          for (const line of write.lines) {
            for (const good of [line.answer, ...(line.alts ?? [])]) expect(line.check(good), good).toBe(true);
            expect(line.check(line.wrong), line.wrong).not.toBe(true);
          }
        });
      } else {
        const tryIt = async (source: string) => {
          if (write.kind === 'write') return run(source, write.run);
          const out = runTextChecks(write, source);
          return { passed: out.every((r) => r.ok), out };
        };
        it('Write it: the answer passes', async () => {
          const { passed, out } = await tryIt(write.answer);
          expect(passed, why(out)).toBe(true);
        });
        it('Write it: other right answers pass', async () => {
          expect(write.alts.length).toBeGreaterThanOrEqual(1);
          for (const alt of write.alts) {
            const { passed, out } = await tryIt(alt);
            expect(passed, `${alt}\n${why(out)}`).toBe(true);
          }
        });
        it('Write it: the starter fails', async () => expect((await tryIt(write.starter)).passed).toBe(false));
        it('Write it: typical wrong answers fail', async () => {
          expect(write.wrong.length).toBeGreaterThanOrEqual(1);
          for (const wrong of write.wrong) {
            const { passed, out } = await tryIt(wrong);
            expect(passed, wrong).toBe(false);
            if (write.kind === 'write') expect((out as { state: string }).state, `wrong code should run, then fail a check: ${why(out)}`).toBe('checked');
          }
        });
        if (write.kind === 'text' && write.View) {
          it('Write it: the picture draws for good, empty and broken text', () => {
            for (const text of [write.answer, write.starter, '', '<<<', write.answer.slice(0, 40)]) {
              const passed = runTextChecks(write, text).filter((r) => r.ok).map((r) => r.name);
              renderToStaticMarkup(createElement(write.View!, { text, passed, done: passed.length === write.checks.length }));
            }
          });
        }
      }

      it('Review: the bug is on a line you can tap', () => {
        const step = get<ReviewStep>('review');
        const lines = diffLines(step.diff);
        for (const line of linesOf(step.diff)) expect(line, `start with "+ ", "- " or two spaces: ${line}`).toMatch(/^([+\- ] .*|[+\- ]?)$/);
        expect(lines.some((l) => l.sign === '+')).toBe(true);
        const guilty = lines.filter((l) => isBugLine(step, l.text));
        expect(guilty.length).toBeGreaterThanOrEqual(1);
        expect(guilty.length).toBeLessThanOrEqual(Math.max(1, [step.bug.line].flat().length));
        for (const at of Object.keys(step.bug.missAt ?? {})) {
          expect(lines.some((l) => l.text.includes(at) && !isBugLine(step, l.text)), `missAt "${at}" matches no innocent line`).toBe(true);
        }
      });
    });
  }
}
