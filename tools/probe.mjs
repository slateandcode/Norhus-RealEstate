// canvas-only probe: dumps window.__shot() (WebGL only, no DOM) at given p values
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'c:/Users/Fahad/Desktop/Work/Slate And Code Work/Websites/Passion Projects/Going in a house to the agency';
const ps = process.argv.slice(2).map(Number);

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: 'new',
  args: ['--headless=new', '--window-size=1456,900'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 810 });
page.on('pageerror', (err) => console.log('[pageerror]', err.message));
await page.goto('http://localhost:5199/', { waitUntil: 'networkidle0' });
await page.waitForFunction(() => typeof window.__shot === 'function');
await new Promise((r) => setTimeout(r, 900));

for (const p of ps) {
  await page.evaluate((pp) => window.__jump(pp), p);
  await page.evaluate(() => new Promise((r) => {
    let n = 0;
    const tick = () => (++n > 6 ? r() : requestAnimationFrame(tick));
    requestAnimationFrame(tick);
  }));
  const data = await page.evaluate(() => window.__shot(960));
  const name = `probe-p${String(Math.round(p * 1000)).padStart(3, '0')}.jpg`;
  fs.writeFileSync(path.join(ROOT, 'shots', name), Buffer.from(data.split(',')[1], 'base64'));
  const dbg = await page.evaluate(() => window.__debug());
  console.log(name, JSON.stringify(dbg));
}
await browser.close();
