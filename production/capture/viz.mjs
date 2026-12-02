// PrompTugal showreel: data-visualisation captures for the showcase shot. Read-only, sequential, no clicks, no forms.
// Writes /home/user/media/capture/viz-<name>.png (1920x1080 at 2x) and viz-<name>.json. Run: node production/capture/viz.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT = '/home/user/media/capture';
const PICKS = [
  ['graph', 'https://promptugal.news/graph/', 'canvas', 0, 'the knowledge graph of PrompTugal.news'],
  ['data-map', 'https://data.promptugal.news/', 'figure.ptmap-fig', 0, 'the data site map of Portugal'],
  ['data-viz-a', 'https://data.promptugal.news/', 'figure.viz', 0, 'a chart on the data site'],
  ['data-viz-c', 'https://data.promptugal.news/', 'figure.viz', 2, 'a map chart on the data site'],
  ['data-viz-d', 'https://data.promptugal.news/', 'figure.viz', 4, 'a chart on the data site'],
  ['data-wind', 'https://data.promptugal.news/', 'figure.viz:has(.viz-windmap)', 0, 'the wind map on the data site'],
  ['cyber-kev', 'https://cyber.promptugal.news/', 'figure.chart', 0, 'a bar chart on the cyber site'],
  ['cyber-day', 'https://cyber.promptugal.news/', 'figure.chart', 1, 'a daily chart on the cyber site'],
  ['live-map', 'https://live.promptugal.news/', 'figure.map', 0, 'the live map of Portugal'],
  ['live-london', 'https://live.promptugal.news/', '#map-london', 0, 'the live map of London'],
  ['weather-map', 'https://weather.promptugal.news/map/', 'section.map-split', 0, 'the weather map of Portugal'],
  ['weather-timeline', 'https://weather.promptugal.news/map/', 'figure.chart.timeline', 0, 'the weather timeline chart'],
  ['algarve-map', 'https://promptugal.news/algarve/index.html', 'figure.bp-svgmap', 0, 'the map of The Algarve'],
  ['travel-map', 'https://travel.promptugal.news/', 'section.map-sec', 0, 'the travel map'],
];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
let cur = '';
for (const [name, url, sel, nth, what] of PICKS) {
  if (only && !only.includes(name)) continue;
  try {
    if (cur !== url) { await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }); await page.evaluate(() => document.fonts.ready); cur = url; }
    const loc = page.locator(sel).nth(nth);
    const bb = await loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; });
    const y = bb.h >= 980 ? bb.y - 50 : bb.y - (1080 - bb.h) / 2;
    await page.evaluate((yy) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, yy); }, Math.max(0, y));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/viz-${name}.png` });
    const box = await loc.boundingBox(); // css px in the viewport: the scene crops to this
    const bbox = { x: Math.max(0, Math.round(box.x)), y: Math.max(0, Math.round(box.y)), w: Math.min(1920, Math.round(box.width)), h: Math.min(1080, Math.round(box.height)) };
    let focus = bbox; // the drawing itself (first svg or canvas inside), so the scene can zoom on it
    try { const inner = loc.locator('svg,canvas').first(); if (await inner.count()) { const f = await inner.boundingBox(); if (f) focus = { x: Math.max(0, Math.round(f.x)), y: Math.max(0, Math.round(f.y)), w: Math.min(1920, Math.round(f.width)), h: Math.min(1080, Math.round(f.height)) }; } } catch { /* keep the figure box */ }
    fs.writeFileSync(`${OUT}/viz-${name}.json`, JSON.stringify({ id: `viz-${name}`, url, final_url: page.url(), captured_at: new Date().toISOString(), viewport: { width: 1920, height: 1080, deviceScaleFactor: 2 }, bbox, focus, what }, null, 1));
    console.log('ok', name);
  } catch (e) { console.log('FAIL', name, e.message.slice(0, 100)); }
}
await b.close();
