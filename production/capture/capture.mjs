// PrompTugal showreel: Capture role. One command: node production/capture/capture.mjs
// Writes working media to /home/user/media/capture/ (never into git).
// Sequential, read-only: no form is submitted, no cookie is set by us, no login.
// Optional: ONLY=now,algarve node production/capture/capture.mjs  (run a subset)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const OUT = '/home/user/media/capture';
const VIEWPORT = { width: 1920, height: 1080 };
const FPS = 30;
const MAX_FULL = 6000;
const PHRASE = 'No warning is not the same as no risk';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pad = (n) => String(n).padStart(5, '0');

const SISTERS = ['data', 'videos', 'civic', 'startups', 'travel', 'events', 'signals', 'library', 'live', 'cyber', 'bulletins']
  .map((s) => ({ id: `sister-${s}`, url: `https://${s}.promptugal.news/` }));

// scroll: { frames, ppf } fixed pixels per frame (ppf null = computed from endY)
const TARGETS = [
  { id: 'now', url: 'https://promptugal.news/', scroll: { frames: 8 * FPS, ppf: 4 } },
  { id: 'algarve', url: 'https://promptugal.news/algarve/index.html', scroll: { frames: 6 * FPS, ppf: 8 } },
  { id: 'weather-home', url: 'https://weather.promptugal.news/', scroll: { frames: 6 * FPS, ppf: 8 }, extra: 'weatherHome' },
  { id: 'weather-map', url: 'https://weather.promptugal.news/map/', mapWait: true, hold: 5 * FPS },
  { id: 'weather-place', url: 'https://weather.promptugal.news/places/faro/', scroll: { frames: 6 * FPS, ppf: 8 }, extra: 'weatherPlace' },
  { id: 'article', url: 'https://promptugal.news/articles/cost-holds-back-portuguese-firms-from-ai.html', scroll: { frames: 9 * FPS, endAt: '#where-this-comes-from' }, extra: 'article' },
  { id: 'ask', url: 'https://promptugal.news/ask/', extra: 'ask' },
  { id: 'brief', url: 'https://promptugal.news/brief/', scroll: { frames: 8 * FPS, ppf: 8 }, extra: 'headings',
    notes: "No page shows 'Today's brief'; /brief/ is the brief pack and articles/daily-newsletter.html is about the newsletter. See 'newsletter' id for the latest edition." },
  { id: 'newsletter', url: 'https://promptugal.news/newsletter/index.html', extra: 'headings' },
  { id: 'newsroom', url: 'https://promptugal.news/newsroom/index.html', scroll: { frames: 6 * FPS, ppf: 8 }, extra: 'headings' },
  ...SISTERS.map((s) => ({ ...s, sister: true })),
];

async function openPage(page, url) {
  const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
  const status = resp ? resp.status() : 0;
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; }); // CSSOM, allowed under strict CSP
  await sleep(500);
  return status;
}

const raf = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

async function shots(page, id, files, viewportOnly = false) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await raf(page);
  const v = `${id}.viewport.png`;
  await page.screenshot({ path: path.join(OUT, v) });
  files.push(v);
  if (viewportOnly) return {};
  // trigger lazy content before the full-page shot, then return to top
  const h0 = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < Math.min(h0, MAX_FULL); y += 900) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await sleep(60); }
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(300);
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const f = `${id}.full.png`;
  await page.screenshot({ path: path.join(OUT, f), fullPage: true, clip: { x: 0, y: 0, width: VIEWPORT.width, height: Math.min(h, MAX_FULL) } });
  files.push(f);
  return { page_height: h, full_capped: h > MAX_FULL };
}

function encode(id, files) {
  const mp4 = `${id}.mp4`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(OUT, id, 'frames', '%05d.png'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-r', String(FPS), path.join(OUT, mp4)]);
  files.push(mp4);
}

async function freshFrames(id) {
  const d = path.join(OUT, id, 'frames');
  fs.rmSync(d, { recursive: true, force: true });
  fs.mkdirSync(d, { recursive: true });
  return d;
}

async function scrollRecord(page, id, files, cfg) {
  const dir = await freshFrames(id);
  const maxScroll = await page.evaluate(() => Math.max(0, document.documentElement.scrollHeight - innerHeight));
  let ppf = cfg.ppf;
  let endY = null;
  if (cfg.endAt) {
    endY = await page.evaluate((sel) => Math.round(document.querySelector(sel).getBoundingClientRect().top + scrollY - 120), cfg.endAt);
    endY = Math.min(endY, maxScroll);
    ppf = endY / cfg.frames;
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await raf(page);
  for (let i = 0; i < cfg.frames; i++) {
    const y = Math.min(Math.round(i * ppf), maxScroll);
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await raf(page);
    await page.screenshot({ path: path.join(dir, `${pad(i + 1)}.png`) });
  }
  encode(id, files);
  await page.evaluate(() => window.scrollTo(0, 0));
  return { frames: cfg.frames, px_per_frame: +ppf.toFixed(3), max_scroll: maxScroll, end_scroll_y: endY ?? Math.min(Math.round((cfg.frames - 1) * ppf), maxScroll) };
}

async function holdRecord(page, id, files, n) {
  const dir = await freshFrames(id);
  for (let i = 0; i < n; i++) { await page.screenshot({ path: path.join(dir, `${pad(i + 1)}.png`) }); }
  encode(id, files);
  return { frames: n, held_still: true };
}

// ---- extras ----
const leafMatches = (page, reSrc, reFlags) => page.evaluate(([src, flags]) => {
  const re = new RegExp(src, flags);
  const out = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH'].includes(el.tagName.toUpperCase())) continue;
    const t = (el.textContent || '').trim();
    if (!t || !re.test(t)) continue;
    if ([...el.children].some((c) => re.test(c.textContent || ''))) continue; // keep leaves only
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    out.push({ tag: el.tagName.toLowerCase(), cls: el.className && el.className.baseVal === undefined ? String(el.className) : '', text: t.replace(/\s+/g, ' ').slice(0, 200),
      x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) });
  }
  return out;
}, [reSrc, reFlags]);

const rectOf = (page, sel, label, to) => page.evaluate(([s, l, t]) => {
  const a = document.querySelector(s); if (!a) return null;
  const r = a.getBoundingClientRect();
  let top = r.top + scrollY, bottom = r.bottom + scrollY;
  if (t) { const b = document.querySelector(t); if (b) bottom = b.getBoundingClientRect().top + scrollY; }
  else { const sec = a.closest('section') || a.parentElement; const rr = sec.getBoundingClientRect(); bottom = rr.bottom + scrollY; top = Math.min(top, rr.top + scrollY); }
  return { label: l, text: (a.textContent || '').trim().slice(0, 120), x: Math.round(r.left + scrollX), y: Math.round(top), w: Math.round(r.width), h: Math.round(bottom - top) };
}, [sel, label, to]);

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, colorScheme: 'light' });
  const records = [];
  const phraseHits = {};

  for (const t of TARGETS) {
    if (ONLY && !ONLY.includes(t.id)) continue;
    const rec = { id: t.id, url: t.url, final_url: null, status: null, captured_at: null, viewport: { ...VIEWPORT, deviceScaleFactor: 1, colorScheme: 'light' }, files: [], title: null, notes: t.notes || '' };
    const page = await ctx.newPage();
    try {
      console.log('->', t.id, t.url);
      rec.status = await openPage(page, t.url);
      rec.final_url = page.url();
      rec.captured_at = new Date().toISOString();
      rec.title = await page.title();
      if (rec.status >= 400) { rec.error = `HTTP ${rec.status}`; rec.notes += ` Skipped: HTTP ${rec.status}.`; records.push(rec); fs.writeFileSync(path.join(OUT, `${t.id}.json`), JSON.stringify(rec, null, 2)); await page.close(); continue; }
      if (t.mapWait) {
        // wait up to 8 s for tiles/markers; this map is inline SVG so we expect nothing to load
        const t0 = Date.now();
        while (Date.now() - t0 < 8000) {
          const n = await page.evaluate(() => document.querySelectorAll('.leaflet-tile-loaded, canvas, img[src*="tile"]').length);
          if (n > 0) break; await sleep(500);
        }
        const hasTiles = await page.evaluate(() => document.querySelectorAll('.leaflet-tile-loaded, canvas, img[src*="tile"]').length);
        rec.notes += hasTiles ? ' Tiles present.' : ' No tile layer or canvas: the map is an inline SVG (static); extra 8 s wait found nothing to load.';
        rec.map_is_static_svg = !hasTiles;
      }
      Object.assign(rec, await shots(page, t.id, rec.files, !!t.sister));
      if (t.hold && rec.map_is_static_svg === false) Object.assign(rec, { recording: await holdRecord(page, t.id, rec.files, t.hold) });
      if (t.scroll) rec.recording = await scrollRecord(page, t.id, rec.files, t.scroll);

      // phrase search on every page
      const hasPhrase = await page.evaluate((p) => document.body.innerText.includes(p), PHRASE);
      if (hasPhrase) (phraseHits[PHRASE] ||= []).push(page.url());
      const hasMark = await page.evaluate(() => document.body.innerText.includes('agent-written · signed'));
      if (hasMark) (phraseHits['agent-written · signed'] ||= []).push(page.url());
      await page.evaluate(() => window.scrollTo(0, 0)); await raf(page);

      if (t.extra === 'headings') rec.headings = await page.evaluate(() => [...document.querySelectorAll('h1,h2')].map((h) => `${h.tagName} ${h.textContent.trim()}`));
      if (t.extra === 'weatherHome') {
        rec.algarve_places_text = await page.evaluate(() => (document.body.innerText.match(/Algarve's (\d+) places/) || [])[0] || null);
        rec.algarve_place_links = await page.evaluate(() => {
          const all = [...new Set([...document.querySelectorAll('a[href*="/places/"]')].map((a) => a.getAttribute('href')))];
          return all.length;
        });
        rec.phrase_wording = await page.evaluate((p) => (document.body.innerText.match(new RegExp('[^.]*' + p + '[^.]*\\.?')) || [])[0], PHRASE);
        rec.highlights = await leafMatches(page, PHRASE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').then((a) => a.map((h) => ({ label: 'no-warning-line', ...h })));
      }
      if (t.extra === 'weatherPlace') {
        const hs = [];
        for (const [label, src] of [['ipma', 'IPMA'], ['source', 'source'], ['fonte', 'fonte'], ['time', '\\b\\d{1,2}:\\d{2}\\b']]) {
          for (const h of await leafMatches(page, src, 'i')) hs.push({ label, ...h });
        }
        for (const h of await leafMatches(page, 'No warning is not the same as no risk', 'i')) hs.push({ label: 'no-warning-line', ...h });
        rec.highlights = hs.slice(0, 120);
        rec.highlights_total = hs.length;
        rec.phrase_wording = await page.evaluate((p) => (document.body.innerText.match(new RegExp('[^.]*' + p + '[^.]*\\.?')) || [])[0], PHRASE);
        rec.notes += ' Highlight rects are at scrollY=0 (page coordinates equal viewport coordinates there).';
      }
      if (t.extra === 'article') {
        const marks = await leafMatches(page, 'signed|agent-written', 'i');
        rec.highlights = marks.map((h) => ({ label: 'signed-mark', ...h }));
        const box = await rectOf(page, '.pv-box', 'provenance-box');
        if (box) rec.highlights.push(box);
        const src = await rectOf(page, '#where-this-comes-from', 'sources-section', 'h2#where-this-comes-from ~ h2, #where-this-comes-from ~ * h2');
        const srcFallback = await page.evaluate(() => {
          const hs = [...document.querySelectorAll('h2')]; const i = hs.findIndex((h) => h.id === 'where-this-comes-from');
          const a = hs[i], b = hs[i + 1]; const ra = a.getBoundingClientRect(); const bb = (b ? b.getBoundingClientRect().top : document.documentElement.scrollHeight - scrollY) + scrollY;
          const items = [...(a.nextElementSibling ? a.nextElementSibling.querySelectorAll('a') : [])].map((x) => ({ text: x.textContent.trim().slice(0, 100), href: x.href }));
          return { label: 'sources-section', text: a.textContent.trim(), x: Math.round(ra.left + scrollX), y: Math.round(ra.top + scrollY), w: 852 - 384 + 600, h: Math.round(bb - (ra.top + scrollY)), links: items };
        });
        rec.highlights.push(srcFallback);
        rec.mark_wording = marks.map((m) => m.text);
        rec.mark_note = "Article page shows 'Signed' (strong) in the 'How this story was made' box and 'Signed. The plain text of this article is signed by its agent...'; the literal '✦ agent-written · signed' appears on Now and listing cards.";
      }
      if (t.extra === 'ask') {
        rec.suggestions = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /\?$/.test(b.textContent.trim())).map((b) => b.textContent.trim()));
        rec.input_placeholder = await page.evaluate(() => document.querySelector('#nr-chat-q')?.placeholder || null);
        const sel = '#nr-chat-q';
        await page.waitForSelector(sel, { state: 'visible', timeout: 10000 });
        const dir = await freshFrames(t.id);
        const text = 'Portuguese startups raising money';
        let n = 0;
        const snap = async () => { n++; await page.screenshot({ path: path.join(dir, `${pad(n)}.png`) }); };
        await page.focus(sel); // focus only, never Enter or click Send
        rec.input_box = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; }, sel);
        for (let i = 0; i < 15; i++) await snap(); // 0.5 s lead-in, empty and focused
        for (const ch of text) { await page.keyboard.type(ch); for (let k = 0; k < 3; k++) await snap(); }
        for (let i = 0; i < FPS; i++) await snap(); // hold 1 s
        rec.typed_text = text;
        rec.input_value_after = await page.evaluate((s) => document.querySelector(s).value, sel);
        rec.recording = { frames: n, frames_per_char: 3, lead_in_frames: 15, hold_frames: FPS, submitted: false };
        encode(t.id, rec.files);
        await page.evaluate((s) => { const e = document.querySelector(s); e.value = ''; }, sel); // clear locally, nothing was sent
      }
      console.log('   ok', rec.files.join(' '));
    } catch (e) {
      rec.error = String(e.message || e).split('\n')[0];
      console.log('   FAILED', rec.error);
    }
    fs.writeFileSync(path.join(OUT, `${t.id}.json`), JSON.stringify(rec, null, 2));
    records.push(rec);
    await page.close();
    await sleep(1000); // politeness gap between pages
  }
  await browser.close();
  const index = { generated_at: new Date().toISOString(), phrase_hits: phraseHits,
    skipped: records.filter((r) => r.error).map((r) => ({ id: r.id, url: r.url, error: r.error })), records };
  const ip = path.join(OUT, 'index.json');
  if (ONLY && fs.existsSync(ip)) { // merge subset runs into existing index
    const old = JSON.parse(fs.readFileSync(ip, 'utf8'));
    const keep = old.records.filter((r) => !records.some((n) => n.id === r.id));
    index.records = [...keep, ...records]; index.skipped = index.records.filter((r) => r.error).map((r) => ({ id: r.id, url: r.url, error: r.error }));
    index.phrase_hits = { ...old.phrase_hits, ...phraseHits };
  }
  fs.writeFileSync(ip, JSON.stringify(index, null, 2));
  console.log('done', records.length, 'records');
}
main().catch((e) => { console.error(e); process.exit(1); });
