// Goes through the /django course in a real browser, the way a learner does: plays every demo, taps a wrong and a right
// answer, fills every gap, writes every answer, finds every bug and reaches every simulation goal.
// Fails on console errors, sideways scrolling, and steps that don't get marked as done.
//
//   node scripts/django-qa.mjs [--lessons a,b] [--part orm] [--size phone,laptop] [--theme light,dark] [--url https://...] [--jobs 4] [--browser webkit]
//
// Screenshots go to .django-qa/<size>-<theme>/<lesson>-<step>.png
import { mkdirSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
import { createServer } from 'vite';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const SIZES = { phone: { width: 390, height: 844 }, laptop: { width: 1440, height: 900 } };
const list = (text) => text.split(',').filter(Boolean);
const sizes = list(arg('size', 'phone,laptop'));
const themes = list(arg('theme', 'light,dark'));

const vite = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error', cacheDir: `node_modules/.vite-qa-${process.pid}` });
const course = await vite.ssrLoadModule('/src/django/course.ts');
let base = arg('url');
if (!base) {
  await vite.listen();
  base = `http://127.0.0.1:${vite.httpServer.address().port}/django`;
}
const wanted = arg('lessons') ? list(arg('lessons')) : course.lessons.filter((l) => !arg('part') || list(arg('part')).includes(l.part.id)).map((l) => l.id);
const lessons = await Promise.all(wanted.map((id) => course.loadLesson(id)));

const plain = (text) => text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
const tidy = (code) => `${code.replace(/^\n+/, '').trimEnd()}\n`;
const press = (page, name) => page.locator('.sim').getByRole('button', { name, exact: true }).click();
const flip = (page, name) => page.locator('.sim .toggle', { hasText: name }).locator('input').click();
const times = async (n, fn) => { for (let i = 0; i < n; i++) await fn(i); };

const SIMS = {
  async race(p) {
    for (const w of 'ABABAB') await press(p, `Run worker ${w}`);
    await press(p, 'select_for_update');
    for (const w of 'ABAAABBB') await press(p, `Run worker ${w}`);
    await press(p, 'One UPDATE');
    for (const w of 'ABAB') await press(p, `Run worker ${w}`);
  },
  async cache(p) {
    await press(p, 'Open the page');
    await press(p, 'Open the page');
    await press(p, 'Change the price');
    await press(p, 'Open the page');
    await times(3, () => press(p, 'Wait 10 seconds'));
    await press(p, 'Open the page');
    await flip(p, 'Delete the saved copy');
    await press(p, 'Change the price');
    await press(p, 'Open the page');
  },
  async queue(p) {
    const round = async () => {
      await press(p, 'Place an order');
      await press(p, 'Worker takes a task');
    };
    await round();
    await press(p, 'Crash the worker');
    await flip(p, 'acks_late');
    await round();
    await press(p, 'Worker sends the email');
    await press(p, 'Crash the worker');
    await press(p, 'Worker takes a task');
    await press(p, 'Worker sends the email');
    await press(p, 'Worker finishes the task');
    await flip(p, 'already sent');
    await round();
    await press(p, 'Worker sends the email');
    await press(p, 'Crash the worker');
    await press(p, 'Worker takes a task');
    await press(p, 'Worker sends the email');
    await press(p, 'Worker finishes the task');
  },
  async webhook(p) {
    await press(p, 'Send evt_1');
    await press(p, 'Send evt_1 again');
    await flip(p, 'Remember event ids');
    await press(p, 'Send evt_1 again');
    await press(p, 'Next payment');
    await press(p, 'Send evt_2');
  },
  async rooms(p) {
    await press(p, 'Put Asha in');
    await press(p, 'Put Chloe in');
    await press(p, 'Server 1 sells a seat');
    await flip(p, 'through Redis');
    await press(p, 'Server 1 sells a seat');
  },
  async eventloop(p) {
    await press(p, 'Send 4 requests');
    await press(p, 'Async worker');
    await press(p, 'Send 4 requests');
    await p.locator('.gantt').getByRole('button', { name: 'awaits' }).first().click();
    await press(p, 'Send 4 requests');
  },
  async onion(p) {
    await press(p, 'Send a request');
    await flip(p, 'has a token');
    await press(p, 'Send a request');
    await press(p, 'Move Timer up');
    await press(p, 'Send a request');
  },
  async deploy(p) {
    await press(p, 'Deploy the new code');
    await press(p, 'Start again');
    for (const b of ['Add phone, allow empty', 'Deploy the new code', 'Fill in the old rows', 'Make phone required']) await press(p, b);
  },
  async pool(p) {
    const set = (name, value) => p.locator('.slider', { hasText: name }).locator('input').fill(String(value));
    await set('Processes', 8);
    await set('Threads', 4);
    await set('Servers', 6);
    await flip(p, 'A pool');
  },
  async ratelimit(p) {
    await times(6, () => press(p, 'Send a request'));
    await times(9, () => press(p, 'Wait 1 second'));
    await press(p, 'Wait 1 second');
    await press(p, 'Send a request');
    await press(p, 'Start again');
    await times(9, () => press(p, 'Wait 1 second'));
    await times(5, () => press(p, 'Send a request'));
    await press(p, 'Wait 1 second');
    await times(5, () => press(p, 'Send a request'));
  },
};

async function answer(page, questions) {
  for (const [i, q] of questions.entries()) {
    const card = page.locator('.q').nth(i);
    const texts = (await card.locator('.opts button > span:last-child').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
    const at = (o) => {
      const found = texts.indexOf(plain(o.text));
      if (found < 0) throw new Error(`Option not on the page: ${o.text}`);
      return card.locator('.opts button').nth(found);
    };
    await at(q.options.find((o) => !o.right)).click();
    await card.locator('.why.bad').waitFor({ timeout: 2000 });
    await at(q.options.find((o) => o.right)).click();
    await card.locator('.why.good').waitFor({ timeout: 2000 });
  }
}

async function solve(page, step, { check, real }) {
  switch (step.kind) {
    case 'watch':
      for (let i = 1; i < step.scenes.length; i++) {
        await page.locator('.stage-foot .play').click();
        await check(`scene ${i + 1}`);
      }
      return;
    case 'code':
      for (let i = 1; i < step.stops.length; i++) await page.getByRole('button', { name: 'Next line' }).click();
      if (step.lab && real) {
        await page.getByRole('button', { name: 'Run it for real' }).click();
        await page.locator('.run-real .output').waitFor({ timeout: 30_000 });
      }
      return;
    case 'guess': return answer(page, step.questions);
    case 'review':
      await page.locator('.dl').nth(step.bug[0] - 1).click();
      return answer(page, step.questions);
    case 'fill':
      for (const [i, g] of step.gaps.entries()) await page.locator('.gap input').nth(i).fill(g.answer);
      return;
    case 'write': {
      const box = page.locator('.cm-content');
      await box.waitFor({ timeout: 15_000 });
      await box.focus();
      await page.keyboard.press('ControlOrMeta+a');
      await box.evaluate((el, text) => {
        const data = new DataTransfer();
        data.setData('text/plain', text);
        el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
      }, tidy(step.answer));
      return;
    }
    case 'sim': return SIMS[step.sim](page);
  }
}

const problems = [];
let checked = 0;
async function walk(browser, size, theme, mine) {
  const dir = `.django-qa/${size}-${theme}`;
  mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({ viewport: SIZES[size], colorScheme: theme, isMobile: size === 'phone' && arg('browser') !== 'firefox', hasTouch: size === 'phone', reducedMotion: 'reduce' });
  const page = await context.newPage();
  /** Bars that stick to the screen would cover parts of a full-page picture. */
  const still = '.top, .lesson-bar, .bottom, .stick, .sim-goals { position: static !important } .skip { display: none }';
  const shoot = async (path) => {
    const tag = await page.addStyleTag({ content: still });
    await page.screenshot({ path, fullPage: true });
    await tag.evaluate((el) => el.remove());
  };
  let where = 'home';
  const report = (text) => problems.push(`${size}/${theme} ${where}: ${text}`);
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/preload|allow-scripts|sandbox/i.test(m.text()) && report(`console: ${m.text().slice(0, 240)}`));
  page.on('pageerror', (e) => report(`page error: ${String(e).slice(0, 240)}`));
  const check = async (what) => {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const hidden = await page.evaluate(() => [...document.querySelectorAll('.code, .diff, .cm-scroller, .term pre, .printed, .err pre, pre.now')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.slice(0, 40)));
    if (hidden.length) report(`${what}: code runs off the side: ${hidden.join(' | ')}`);
    if (wide <= 0) return;
    const who = await page.evaluate(() => {
      const edge = document.documentElement.clientWidth;
      const clipped = (el) => { for (let p = el.parentElement; p; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return true; return false; };
      const el = [...document.querySelectorAll('body *')].find((e) => e.getBoundingClientRect().right > edge + 0.5 && !clipped(e));
      return el ? `${el.tagName.toLowerCase()}.${el.className} "${(el.textContent ?? '').slice(0, 40)}"` : 'unknown';
    });
    report(`${what}: ${wide}px of sideways scrolling (${who})`);
  };
  await page.goto(`${base}#/`);
  await page.locator('.hero h1').waitFor();
  await check('home');
  await page.screenshot({ path: `${dir}/home.png` });
  for (const lesson of mine) {
    for (const [i, step] of lesson.steps.entries()) {
      where = `${lesson.id}/${i + 1} (${step.kind})`;
      try {
        await page.evaluate((hash) => { location.hash = hash; }, `#/lesson/${lesson.id}/${i + 1}`);
        await page.locator('.step h1', { hasText: plain(step.title) }).waitFor({ timeout: 20_000 });
        await check('start');
        await solve(page, step, { check, real: size === 'laptop' && theme === 'light' });
        const key = `${lesson.id}/${i}`;
        await page.waitForFunction((k) => JSON.parse(localStorage.getItem('django-from-zero-v1') ?? '{}').done?.includes(k), key, { timeout: 40_000, polling: 100 });
        await check('end');
        await page.locator(`.bottom .btn.main`).waitFor({ timeout: 3000 });
        if (step.kind === 'write' && step.lab.site) await page.locator('.site iframe').waitFor({ timeout: 15_000 });
      } catch (e) {
        report(String(e.message ?? e).split('\n')[0]);
      }
      checked += 1;
      await shoot(`${dir}/${lesson.id}-${i + 1}.png`);
    }
  }
  where = 'reload';
  const before = await page.evaluate(() => localStorage.getItem('django-from-zero-v1'));
  await page.goto(`${base}#/`);
  await page.reload();
  if (mine.length && (await page.locator('.hero-go .btn').count()) && !(await page.locator('.hero-go').innerText()).includes('Continue')) report('home does not offer to continue');
  if ((await page.evaluate(() => localStorage.getItem('django-from-zero-v1'))) !== before) report('progress changed on reload');
  await context.close();
}

const browser = await (arg('browser') === 'webkit' ? webkit : chromium).launch();
const jobs = [];
const size = Math.max(3, Math.ceil(lessons.length / Math.max(1, Math.ceil(Number(arg('jobs', '4')) / (sizes.length * themes.length)) * 2)));
for (const s of sizes) for (const t of themes) for (let i = 0; i < lessons.length; i += size) jobs.push([s, t, lessons.slice(i, i + size)]);
await Promise.all(Array.from({ length: Number(arg('jobs', '4')) }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) await walk(browser, ...job);
}));
await browser.close();
await vite.close();
(await import('node:fs')).rmSync(`node_modules/.vite-qa-${process.pid}`, { recursive: true, force: true });
console.log(problems.join('\n'));
console.log(`${checked} steps, ${problems.length} problems`);
process.exit(problems.length ? 1 : 0);
