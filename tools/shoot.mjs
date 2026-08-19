// QA harness: drives the site headless in Edge, jumps to beats, screenshots.
// usage: node shoot.mjs [outPrefix] [p1 p2 p3 ...]
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'c:/Users/Fahad/Desktop/Work/Slate And Code Work/Websites/Passion Projects/Going in a house to the agency';
const OUT = path.join(ROOT, 'shots');
const prefix = process.argv[2] || 'v5';
const ps = process.argv.slice(3).map(Number).filter((n) => !Number.isNaN(n));
const beats = ps.length
  ? ps
  : [0.0, 0.05, 0.10, 0.17, 0.22, 0.26, 0.31, 0.38, 0.43, 0.48, 0.53, 0.58, 0.63, 0.685, 0.72, 0.78, 0.83, 0.88, 0.93, 0.99];

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: 'new',
  args: ['--headless=new', '--use-angle=default', '--window-size=1456,900'],
});
const page = await browser.newPage();
const portrait = process.env.PORTRAIT === '1';
await page.setViewport(portrait ? { width: 420, height: 860 } : { width: 1440, height: 810 });

const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.type() === 'warning') errors.push(`[${msg.type()}] ${msg.text()}`);
});
page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));

await page.goto('http://localhost:5199/', { waitUntil: 'networkidle0', timeout: 30000 });
await page.waitForFunction(() => typeof window.__jump === 'function', { timeout: 15000 }).catch(() => {
  errors.push('[fatal] __jump never appeared — main.js probably crashed');
});

// let the loader settle
await new Promise((r) => setTimeout(r, 1200));

for (const p of beats) {
  await page.evaluate((pp) => window.__jump && window.__jump(pp), p);
  // let damping / textures / shadows settle a few frames
  await page.evaluate(() => new Promise((r) => {
    let n = 0;
    const tick = () => (++n > 8 ? r() : requestAnimationFrame(tick));
    requestAnimationFrame(tick);
  }));
  const name = `${prefix}-p${String(Math.round(p * 100)).padStart(2, '0')}.jpg`;
  await page.screenshot({ path: path.join(OUT, name), type: 'jpeg', quality: 72 });
  console.log('shot', name);
}

const dbg = await page.evaluate(() => (window.__debug ? window.__debug() : null));
console.log('debug@last:', JSON.stringify(dbg));
if (errors.length) {
  console.log('--- console/page errors ---');
  for (const e of [...new Set(errors)].slice(0, 40)) console.log(e);
} else {
  console.log('no console errors');
}
await browser.close();
