import { describe, expect, it } from 'vitest';
import { findLesson, lessons } from '../src/django/course';
import { checkLabels, fillTemplate, templateLines } from '../src/django/engine/exercise';
import { parseHash, toLesson } from '../src/django/route';
import { doDeploy, newDeploy, newRace, raceOver, schedule, stepRace, type DeployAction, type RaceMode, type Who } from '../src/django/sims/logic';
import { empty, parseSaved } from '../src/django/storage';
import { nextPlace } from '../src/django/ui/progress';
import { byId, checkWriting, manifest } from './django-lessons';

checkWriting();

describe('the course list', () => {
  it('has no lesson file that is missing from the list', () => {
    for (const id of byId.keys()) expect(findLesson(id), id).toBeTruthy();
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
  });
  it('has an up to date manifest (run `npx vitest run tests/django-course --update` after changing steps)', async () => {
    await expect(`${JSON.stringify(manifest(), null, 1)}\n`).toMatchFileSnapshot('../src/django/manifest.json');
  });
});

describe('saved progress', () => {
  it('survives missing and broken data', () => {
    for (const raw of [null, '', '{nope', '[1]', '"x"', '{"done":5,"drafts":[],"last":{"lesson":1}}']) expect(parseSaved(raw)).toEqual(empty());
  });
  it('keeps good data and drops the rest', () => {
    expect(parseSaved(JSON.stringify({ done: ['a/0', 'a/0', 4], drafts: { 'a/1': 'x', b: 2 }, last: { lesson: 'a', step: 1 } }))).toEqual({ done: ['a/0'], drafts: { 'a/1': 'x' }, last: { lesson: 'a', step: 1 } });
  });
  it('continues at the first open step after the last place', () => {
    const [one, two] = lessons;
    expect(nextPlace(empty())).toMatchObject({ lesson: { id: one.id }, step: 0 });
    const all = one.steps.map((_, i) => `${one.id}/${i}`);
    expect(nextPlace({ done: all.slice(0, 2), drafts: {}, last: { lesson: one.id, step: 1 } })).toMatchObject({ lesson: { id: one.id }, step: 2 });
    if (two.steps.length) expect(nextPlace({ done: all, drafts: {}, last: { lesson: one.id, step: one.steps.length - 1 } })).toMatchObject({ lesson: { id: two.id }, step: 0 });
  });
});

describe('small helpers', () => {
  it('reads and writes addresses', () => {
    expect(parseHash(toLesson('orm-n1', 2))).toEqual({ page: 'lesson', id: 'orm-n1', step: 2 });
    expect(parseHash('#/lesson/orm-n1')).toEqual({ page: 'lesson', id: 'orm-n1', step: 0 });
    expect(parseHash('#/what')).toEqual({ page: 'home' });
  });
  it('fills templates, and leaves Python braces alone', () => {
    expect(fillTemplate({ template: 'a = {{1}}\nb = {"x": {{2}}}' }, ['1', '2'])).toBe('a = 1\nb = {"x": 2}\n');
    expect(templateLines('x{{1}}y')).toEqual([['x', 0, 'y']]);
  });
  it('finds the check names', () => {
    expect(checkLabels('@check("one")\ndef _(): pass\n@check(\'two "2"\')\ndef _(): pass')).toEqual(['one', 'two "2"']);
  });
});

describe('the simulations', () => {
  const orders: Who[][] = [[...'ABABABABAB'], [...'AABBAABBAABB'], [...'AAAAABBBBB'], [...'BABBAABABBA']] as Who[][];
  const play = (mode: RaceMode, order: Who[]) => {
    let race = newRace(mode);
    for (const who of [...order, ...order]) race = stepRace(race, who);
    return race;
  };
  it('no lock can sell one seat twice', () => expect(play('plain', orders[0]).sold).toBe(2));
  it('a lock or one UPDATE never does, in any order', () => {
    for (const mode of ['lock', 'update'] as const)
      for (const order of orders) {
        const race = play(mode, order);
        expect(raceOver(race)).toBe(true);
        expect([race.sold, race.seats]).toEqual([1, 0]);
      }
  });
  it('only the safe order of a column change works', () => {
    const go = (...actions: DeployAction[]) => actions.reduce(doDeploy, newDeploy());
    expect(go('addNull', 'deploy', 'backfill', 'require')).toMatchObject({ column: 'required', broke: false });
    expect(go('addRequired').broke).toBe(true);
    expect(go('deploy').broke).toBe(true);
    expect(go('addNull', 'backfill', 'deploy', 'require').broke).toBe(true);
  });
  it('async is only faster when every wait is awaited', () => {
    const none = [false, false, false, false];
    expect(schedule('sync', none).total).toBe(1360);
    expect(schedule('async', none).total).toBeLessThan(450);
    expect(schedule('async', [true, false, false, false]).total).toBeGreaterThan(600);
  });
});
