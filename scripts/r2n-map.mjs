/**
 * Checks the map in a real browser: opens every thing, plays its picture, and looks for errors and things that stick out.
 * Needs `npx vite --port 5199` running, or --base with another copy.
 *
 *   node scripts/r2n-map.mjs --area sensors --shots /tmp/x --size phone --theme dark
 *
 * With --shots it saves the page, `pics-N.png` (every beat of every picture, one row each) and `open-<id>.png`.
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? fallback : process.argv[i + 1];
};
const source = arg('source', 'http://localhost:5199');
const base = arg('base', source);
const size = arg('size', 'phone');
const theme = arg('theme', size === 'phone' ? 'dark' : 'light');
const area = arg('area');
const only = arg('only')?.split(',');
const shots = arg('shots');
const viewport = size === 'phone' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
if (shots) mkdirSync(shots, { recursive: true });
const problems = [];
const say = (where, text) => {
  problems.push(where);
  console.log(`✗ ${where}: ${text}`);
};
const browser = await chromium.launch();
const open = async () => {
  const page = await browser.newPage({ viewport, colorScheme: theme, reducedMotion: 'reduce' });
  page.at = 'map';
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && say(page.at, `console: ${m.text().slice(0, 240)}`));
  page.on('pageerror', (e) => say(page.at, `error: ${e.message.slice(0, 240)}`));
  return page;
};

const first = await open();
await first.goto(`${source}/react-to-native#/map`);
const list = (await first.evaluate(async () => (await import('/src/r2n/map/index.ts')).entries.map(({ id, area, name, picture }) => ({ id, area, name, beats: picture.beats })))).filter(
  (entry) => (!area || entry.area === area) && (!only || only.includes(entry.id)),
);

/** Runs in the page. Finds words that leave the drawing, or that are too small to read. */
const badWords = (svg) => {
  const box = svg.getBoundingClientRect();
  const out = [];
  for (const el of svg.querySelectorAll('text')) {
    if (!el.textContent.trim()) continue;
    let shown = 1;
    for (let up = el; up && up !== svg; up = up.parentElement) shown *= Number(getComputedStyle(up).opacity);
    const r = el.getBoundingClientRect();
    if (shown > 0.05 && (r.right > box.right + 1 || r.left < box.left - 1)) out.push(`"${el.textContent}" leaves the picture`);
  }
  return out;
};

if (shots) {
  // Every beat of every picture, drawn from the same data the page uses.
  const rows = 9;
  for (let from = 0; from < list.length; from += rows) {
    const ids = list.slice(from, from + rows).map((entry) => entry.id);
    await first.setViewportSize({ width: 1500, height: 900 });
    await first.evaluate(async (wanted) => {
      const url = performance.getEntriesByType('resource').map((r) => r.name).find((name) => /react-dom_client/.test(name));
      const { createRoot } = (await import(/* @vite-ignore */ url)).default;
      const { entries } = await import('/src/r2n/map/index.ts');
      const jsx = performance.getEntriesByType('resource').map((r) => r.name).find((name) => /\/react\.js/.test(name));
      const React = (await import(/* @vite-ignore */ jsx)).default;
      const h = React.createElement;
      document.getElementById('pics')?.remove();
      const box = document.createElement('div');
      box.id = 'pics';
      box.style.cssText = 'position:absolute;inset:0 auto auto 0;z-index:99;background:var(--surface);width:1500px';
      document.body.append(box);
      createRoot(box).render(
        wanted.map((id) => {
          const { picture, name } = entries.find((entry) => entry.id === id);
          return h('div', { key: id, style: { display: 'flex', gap: 8, padding: 6, borderBottom: '1px solid var(--border)' } }, [
            h('div', { key: 'n', style: { width: 120, fontSize: 13, flexShrink: 0 } }, `${name} (still: ${picture.still})`),
            ...Array.from({ length: picture.beats }, (_, beat) =>
              h('svg', { key: beat, viewBox: '0 0 280 180', width: Math.min(262, 1340 / picture.beats - 8), style: { border: `2px solid var(--${beat === picture.still ? 'ring' : 'border'})`, flexShrink: 0 } }, picture.draw(beat)),
            ),
          ]);
        }),
      );
    }, ids);
    await first.waitForTimeout(700);
    await first.locator('#pics').screenshot({ path: `${shots}/pics-${from / rows + 1}.png` });
  }
}
await first.close();

const page = await open();
await page.goto(`${base}/react-to-native#/map`);
await page.locator('main h1').waitFor();
await page.waitForTimeout(400);
const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
if (wide > 0) say('map', `scrolls sideways by ${wide}px`);
if (shots) {
  await page.addStyleTag({ content: '[id^=idea-]{content-visibility:visible!important}' });
  await page.screenshot({ path: `${shots}/map.png`, fullPage: true });
}
await page.close();

const queue = [...list];
await Promise.all(
  Array.from({ length: Number(arg('workers', '3')) }, async () => {
    const page = await open();
    for (let entry = queue.shift(); entry; entry = queue.shift()) {
      page.at = entry.id;
      try {
        await page.goto(`${base}/react-to-native#/map/${entry.id}`);
        const dialog = page.getByRole('dialog');
        await dialog.getByRole('heading', { name: entry.name, exact: true }).waitFor({ timeout: 10000 });
        const wrong = await dialog.evaluate((el) => {
          for (const node of el.querySelectorAll('*')) {
            const r = node.getBoundingClientRect();
            if (r.width && !node.closest('svg') && (r.right > innerWidth + 1 || r.left < -1)) return `"${node.textContent.slice(0, 40)}" sticks out`;
          }
          const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          for (let n = words.nextNode(); n; n = words.nextNode()) if (/`|\*\*/.test(n.data) && !n.parentElement.closest('code')) return `raw marks: ${n.data.slice(0, 50)}`;
          return null;
        });
        if (wrong) say(entry.id, wrong);
        if (shots) await page.screenshot({ path: `${shots}/open-${entry.id}.png` });
        const words = await dialog.locator('svg[role=img]').first().evaluate(badWords);
        for (const text of words) say(entry.id, text);
        // Play it: with reduced motion it only starts when asked.
        await page.clock.install();
        await dialog.getByRole('button', { name: 'Play the picture' }).click();
        const seen = new Set();
        for (let i = 0; i < entry.beats + 2; i += 1) {
          seen.add(await dialog.locator('[data-beat]').getAttribute('data-beat'));
          for (const text of await dialog.locator('svg[role=img]').first().evaluate(badWords)) if (!words.includes(text)) say(entry.id, `beat ${[...seen].at(-1)}: ${text}`);
          await page.clock.runFor(2500 / 2);
        }
        if (seen.size < 2) say(entry.id, 'the picture does not play');
      } catch (error) {
        say(entry.id, `could not open: ${error.message.split('\n')[0]}`);
      }
    }
    await page.close();
  }),
);
await browser.close();
console.log(`${list.length} things, ${size} ${theme}, ${problems.length} problems`);
process.exit(problems.length ? 1 : 0);
