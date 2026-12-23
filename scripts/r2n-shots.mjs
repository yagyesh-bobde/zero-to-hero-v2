/** Quick look at one or more pages: node scripts/r2n-shots.mjs out-dir hash[,hash] [phone|laptop] [light|dark] */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const [out, hashes, size = 'laptop', theme = 'light'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const viewport = size === 'phone' ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const queue = hashes.split(',');
async function worker() {
  for (let hash = queue.shift(); hash; hash = queue.shift()) {
    const page = await browser.newPage({ viewport, colorScheme: theme });
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('CONSOLE', hash, m.text().slice(0, 300)));
    page.on('pageerror', (e) => console.log('PAGEERROR', hash, e.message.slice(0, 300)));
    await page.goto(`${process.env.BASE ?? 'http://localhost:5199'}/react-to-native${hash}`);
    await page.locator('h1').first().waitFor();
    await page.waitForTimeout(150);
    await page.waitForFunction(() => !document.querySelector('[data-busy]') && !document.querySelector('[role=status]'));
    await page.waitForTimeout(150);
    const file = `${out}/${hash.replace(/[^a-z0-9]+/gi, '-') || 'home'}-${size}-${theme}.png`;
    await page.screenshot({ path: file, fullPage: process.env.FULL !== '0' });
    console.log(file, 'sideways', await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth)));
    await page.close();
  }
}
await Promise.all([1, 2, 3, 4].map(worker));
await browser.close();
