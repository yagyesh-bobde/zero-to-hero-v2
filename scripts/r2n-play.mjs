/**
 * Plays lessons in a real browser: solves every step, and looks for console errors, sideways scrolling and steps
 * that never turn green. Needs `npx vite --port 5199` running.
 *
 *   node scripts/r2n-play.mjs --only react/render,rn/touch      some lessons
 *   node scripts/r2n-play.mjs --part ios                        one part
 *   --size phone|laptop   --theme light|dark   --shots dir      default: phone dark, no pictures
 *
 * Pictures: <lesson>-<step>-a.png when opened, -b.png when solved.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? fallback : process.argv[i + 1];
};
const base = arg('base', 'http://localhost:5199');
const size = arg('size', 'phone');
const theme = arg('theme', size === 'phone' ? 'dark' : 'light');
const shots = arg('shots');
const viewport = size === 'phone' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
if (shots) mkdirSync(shots, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ viewport, colorScheme: theme, reducedMotion: 'reduce', hasTouch: size === 'phone' });
const setup = await context.newPage();
await setup.goto(`${base}/react-to-native`);
const all = await setup.evaluate(async () => (await import('/src/r2n/curriculum.ts')).lessons.map((l) => ({ key: l.key, part: l.part })));
const only = arg('only')?.split(',');
const part = arg('part');
const queue = all.filter((l) => (!only || only.includes(l.key)) && (!part || l.part === part)).map((l) => l.key);
await setup.close();

const problems = [];
const say = (where, text) => {
  problems.push(`${where}: ${text}`);
  console.log(`✗ ${where}: ${text}`);
};

async function play(key) {
  // A context per lesson keeps saved progress apart.
  const own = await browser.newContext({ viewport, colorScheme: theme, reducedMotion: 'reduce', hasTouch: size === 'phone' });
  const page = await own.newPage();
  let at = key;
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && say(at, `console: ${m.text().slice(0, 240)}`));
  page.on('pageerror', (e) => say(at, `error: ${e.message.slice(0, 240)}`));
  await page.clock.install();
  await page.goto(`${base}/react-to-native#/${key}/1`);
  const lesson = await page.evaluate(async (k) => {
    const { lesson } = await import(`/src/r2n/lessons/${k}.tsx`);
    return JSON.parse(JSON.stringify(lesson));
  }, key);
  const main = page.locator('main');
  const settle = async () => {
    await main.locator('h1').waitFor();
    await page.waitForFunction(() => !document.querySelector('[data-busy]'), null, { timeout: 20000 });
  };
  const isDone = (n) => page.evaluate(([k, s]) => (JSON.parse(localStorage.getItem('react-to-native:v1:done') ?? '{}')[k] ?? []).includes(s), [key, n]);
  const check = async (n, tag) => {
    const wide = await page.evaluate(() => {
      const over = document.documentElement.scrollWidth - innerWidth;
      if (over > 0) return `page scrolls sideways by ${over}px`;
      // Something cut off inside a box that can't scroll.
      for (const el of document.querySelectorAll('main *')) {
        const r = el.getBoundingClientRect();
        if (r.width && r.right > innerWidth + 1 && !el.closest('.overflow-auto,.overflow-x-auto,.sr-only,[inert],pre,svg,.r2n-editor')) return `<${el.tagName.toLowerCase()}> "${(el.textContent ?? '').slice(0, 40)}" sticks out ${Math.round(r.right - innerWidth)}px`;
      }
      return null;
    });
    if (wide) say(at, wide);
    if (shots) await page.screenshot({ path: `${shots}/${key.replace('/', '-')}-${n}-${tag}.png`, fullPage: true });
  };
  const text = (rich) => rich.replace(/[`]|\*\*/g, '');
  const answer = async (questions) => {
    for (const q of questions) {
      await main.getByRole('button', { name: text(q.options[q.right][0]), exact: true }).last().click();
      const next = main.getByRole('button', { name: 'Next question' });
      if (q !== questions.at(-1)) await next.click();
    }
  };
  const solve = {
    async watch(_step, n) {
      // Use everything in the picture until the takeaway shows up. The clock is fake, so waiting costs nothing.
      const pressed = new Map();
      const card = main.locator('.p-4.sm\\:p-6').first();
      for (let i = 0; i < 60 && !(await isDone(n)); i += 1) {
        const buttons = card.locator('button:enabled, [role=switch]:enabled');
        const count = await buttons.count();
        if (count) {
          // Press whatever has been pressed the least, so every path gets a turn.
          const names = await buttons.evaluateAll((all) => all.map((b) => b.getAttribute('aria-label') ?? b.textContent ?? ''));
          const pick = names.reduce((best, name, j) => ((pressed.get(name) ?? 0) < (pressed.get(names[best]) ?? 0) ? j : best), 0);
          pressed.set(names[pick], (pressed.get(names[pick]) ?? 0) + 1);
          await buttons.nth(pick).click({ timeout: 1000 }).catch(() => undefined);
        }
        const slider = card.locator('input[type=range]');
        if (i % 5 === 4) for (let s = 0; s < (await slider.count()); s += 1) await slider.nth(s).fill(await slider.nth(s).getAttribute(i % 10 === 4 ? 'max' : 'min'));
        await page.clock.runFor(1500);
      }
      await page.clock.resume();
    },
    async code(_step, n) {
      for (let i = 0; i < 40 && !(await isDone(n)); i += 1) await main.getByRole('button', { name: 'Run next line' }).click();
    },
    guess: (step) => answer(step.questions),
    async fill() {
      await main.getByRole('button', { name: 'Show the answer' }).click();
      await page.waitForTimeout(60);
      await settle();
    },
    async write(step) {
      const pad = main.locator('.cm-content');
      await pad.click();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.insertText(step.answer);
      await page.waitForTimeout(60);
      await settle();
    },
    text: (step) => solve.write(step),
    async lines(step) {
      const inputs = main.locator('ol input');
      for (const [i, line] of step.lines.entries()) await inputs.nth(i).fill(line.answer);
    },
    async review(step) {
      const rows = main.locator('[aria-label="Changed lines"] button');
      const parts = [step.bug.line].flat();
      for (let i = 0; i < (await rows.count()); i += 1) {
        const line = await rows.nth(i).textContent();
        if (parts.some((p) => line.includes(p))) {
          await rows.nth(i).click();
          break;
        }
      }
      await answer(step.questions);
    },
  };
  for (const [i, step] of [...lesson.steps, { kind: 'recap' }].entries()) {
    const n = i + 1;
    at = `${key}/${n} ${step.kind}`;
    try {
      await page.goto(`${base}/react-to-native#/${key}/${n}`);
      await settle();
      await check(n, 'a');
      await solve[step.kind]?.(step, n);
      await page.waitForTimeout(80);
      if (!(await isDone(n))) say(at, 'was not marked as done');
      await check(n, 'b');
    } catch (error) {
      say(at, `could not play: ${error.message.split('\n')[0]}`);
      if (shots) await page.screenshot({ path: `${shots}/${key.replace('/', '-')}-${n}-x.png`, fullPage: true }).catch(() => undefined);
    }
  }
  await own.close();
}

const started = Date.now();
const total = queue.length;
const workers = Number(arg('workers', '4'));
await Promise.all(
  Array.from({ length: workers }, async () => {
    for (let key = queue.shift(); key; key = queue.shift()) await play(key);
  }),
);
await browser.close();
console.log(`${total} lessons, ${size} ${theme}, ${problems.length} problems, ${Math.round((Date.now() - started) / 1000)}s`);
process.exit(problems.length ? 1 : 0);
