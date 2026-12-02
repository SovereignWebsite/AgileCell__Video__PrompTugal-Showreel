// One command, from the timeline to the film:  node production/render.mjs [out.mp4] [--from s] [--to s] [--fps 30] [--scale 1] [--draft]
// Serves production/ on a local port, steps reel/index.html frame by frame in headless Chromium (window.render(t)),
// pipes each frame to ffmpeg, and mixes the sound from timeline.json: the music bed with its level automation (the
// "duck" under each voice line) and every voice clip at its place. Adapted from Site__Agent__Studio
// site/productions/_build/render.js and AgileCell__Video__SSC-Folk-Heritage tools/render.js (Apache-2.0), changed to
// screenshot the whole page (HTML and WebGL layers) at 1920x1080 and to mix a music bed. Media never go in git: write
// the film outside the repository (default /home/user/media/renders/) and release it (RELEASES.md).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // the container's global Playwright (CommonJS)
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, statSync, createReadStream } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return Number(v); };
const flag = (k) => { const i = args.indexOf(k); if (i < 0) return false; args.splice(i, 1); return true; };
const stillsArg = (() => { const i = args.indexOf('--stills'); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v.split(',').map(Number); })();
const fps = opt('--fps', 30), from = opt('--from', 0), to = opt('--to', Infinity), scale = opt('--scale', 1), draft = flag('--draft'), silent = flag('--silent'), audioOnly = flag('--audio-only');
const tlArg = (() => { const i = args.indexOf('--timeline'); if (i < 0) return 'timeline.json'; const v = args[i + 1]; args.splice(i, 2); return v; })();
const TL = JSON.parse(readFileSync(join(here, tlArg), 'utf8'));
const [SW, SH] = TL.size || [1920, 1080], TLQ = tlArg === 'timeline.json' ? '' : `&tl=${tlArg}`;
mkdirSync('/home/user/media/renders', { recursive: true });
const out = resolve(args[0] || `/home/user/media/renders/${TL.id}-${TL.version}${draft ? '-draft' : ''}.mp4`);
let total = 0; for (const s of TL.shots) total = Math.max(total, (s.at ?? total) + s.dur);
total = TL.duration || total;
const t0 = Math.max(0, from), t1 = Math.min(total, to), n0 = Math.round(t0 * fps), n1 = Math.round(t1 * fps), dur = (n1 - n0) / fps;
const W = Math.round(SW * scale / 2) * 2, H = Math.round(SH * scale / 2) * 2;

// a tiny static server for production/ (media is a symlink to the working-media folder)
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const server = createServer((req, res) => {
  const p = join(here, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(here) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); createReadStream(p).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;

// sound: the music bed (with its level keyframes, in dB) and the voice clips
const A = TL.audio || {}, ain = [], filt = [], tags = []; let nin = 0; // ffmpeg input 0 is the frames
const media = (f) => (f.startsWith('/') ? f : join(here, f));
const input = (...a) => { ain.push(...a); return ++nin; };
if (!silent && A.music && existsSync(media(A.music.file))) {
  // the music edit: segments of the track placed on the film's time line ({from, to, at} in seconds; default the whole
  // track from 0), each with short fades so a splice on a downbeat is clean; then the level keyframes (dB) on film time.
  const segs = A.music.segments || [{ from: 0, to: 1e6, at: 0 }], parts = [];
  segs.forEach((g, j) => {
    const at = g.at - t0, end = g.at + (g.to - g.from); if (end <= t0) return;
    const k = input('-i', media(A.music.file)), start = g.from + Math.max(0, -at);
    filt.push(`[${k}:a]aresample=48000,atrim=start=${start}:end=${g.to},asetpts=PTS-STARTPTS,afade=t=in:d=${g.fade_in ?? 0.03},areverse,afade=t=in:d=${g.fade_out ?? 0.03},areverse${at > 0 ? `,adelay=${Math.round(at * 1000)}:all=1` : ''}[ms${j}]`); parts.push(`[ms${j}]`);
  });
  const k = A.music.level || [[0, 0]], seg = [];
  for (let i = 0; i < k.length; i++) { const [ta, da] = k[i], [tb, db] = k[i + 1] || [1e9, da]; seg.push(`between(T,${ta},${tb})*(${da}+(${db}-${da})*min(1,(T-${ta})/${Math.max(0.001, tb - ta)}))`); }
  const dbx = seg.join('+').replace(/\bT\b/g, `(t+${t0})`);
  filt.push(`${parts.join('')}amix=inputs=${parts.length}:duration=longest:normalize=0,volume='pow(10,(${dbx})/20)':eval=frame[m]`); tags.push('[m]');
}
if (!silent) for (const v of A.voices || []) {
  if (!existsSync(media(v.file))) { console.warn('missing voice', v.file); continue; }
  const at = v.at - t0, k = input('-i', media(v.file));
  const [ca, cb] = v.clip || [0, 1e6], g = Math.pow(10, (v.gain || 0) / 20);
  const trim = `atrim=start=${ca + Math.max(0, -at)}:end=${cb},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse`;
  filt.push(`[${k}:a]aresample=48000,${trim},volume=${g}${at > 0 ? `,adelay=${Math.round(at * 1000)}:all=1` : ''}[v${k}]`); tags.push(`[v${k}]`);
}
const na = tags.length;
const mix = na ? `${filt.join(';')};${tags.join('')}amix=inputs=${na}:duration=longest:normalize=0,apad,atrim=end=${dur},alimiter=level_in=1.26:limit=0.708:attack=2:release=60:level=disabled[a]` : '';
const vq = draft ? ['-preset', 'veryfast', '-crf', '26'] : ['-preset', 'medium', '-crf', '17'];
if (audioOnly) { // the soundtrack alone (the live page plays it and keeps the picture to its clock): node render.mjs out.m4a --audio-only
  const a = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-t', String(dur), '-i', 'anullsrc=r=48000:cl=stereo', ...ain, '-filter_complex', mix, '-map', '[a]', '-c:a', 'aac', '-b:a', '112k', '-ar', '48000', '-movflags', '+faststart', '-map_metadata', '-1', out], { stdio: 'inherit' });
  a.on('close', (c) => { server.close(); console.log(`${out}: soundtrack ${dur.toFixed(2)} s, exit ${c}`); process.exit(c); });
  await new Promise(() => {});
}
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', ...ain,
  ...(na ? ['-filter_complex', mix, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2'] : ['-map', '0:v']),
  '-c:v', 'libx264', ...vq, '-pix_fmt', 'yuv420p', '-vf', `scale=${W}:${H}:flags=lanczos,format=yuv420p`, '-r', String(fps),
  '-t', String(dur), '-movflags', '+faststart', '-map_metadata', '-1', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((ok, no) => ff.on('close', (c) => (c ? no(new Error('ffmpeg exit ' + c)) : ok())));
const put = (buf) => new Promise((ok) => (ff.stdin.write(buf) ? ok() : ff.stdin.once('drain', ok)));

const clock = Date.now();
if (stillsArg) { // review stills: node production/render.mjs <dir> --stills 1,7.5,30  (PNG per time, no film)
  const dir = resolve(args[0] || '/home/user/media/stills'); mkdirSync(dir, { recursive: true }); ff.kill();
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb'] });
  const p = await b.newPage({ viewport: { width: SW, height: SH } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`); });
  await p.goto(`http://127.0.0.1:${port}/reel/index.html?t=${stillsArg[0]}${TLQ}`); await p.waitForSelector('[data-reel][data-ready]', { timeout: 180000 });
  for (const t of stillsArg) { await p.evaluate((x) => window.render(x), t); await p.screenshot({ path: join(dir, `t${t.toFixed(2).padStart(6, '0')}.png`), clip: { x: 0, y: 0, width: SW, height: SH } }); }
  await b.close(); server.close(); console.log(`stills in ${dir}; page errors: ${JSON.stringify(errs.slice(0, 5))}`); process.exit(errs.length ? 1 : 0);
}
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb', '--font-render-hinting=none'] });
const p = await b.newPage({ viewport: { width: SW, height: SH }, deviceScaleFactor: 1 }); const errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('response', (r) => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`); });
await p.goto(`http://127.0.0.1:${port}/reel/index.html?t=${t0}${TLQ}`); await p.waitForSelector('[data-reel][data-ready]', { timeout: 180000 });
try {
  for (let n = n0; n < n1; n++) {
    await p.evaluate((t) => window.render(t), n / fps);
    await put(await p.screenshot({ type: 'jpeg', quality: draft ? 85 : 95, clip: { x: 0, y: 0, width: SW, height: SH } }));
    if ((n - n0) % (fps * 5) === 0) process.stdout.write(`${(n / fps).toFixed(0)}s `);
  }
} finally { ff.stdin.end(); await b.close(); server.close(); }
await done;
console.log(`\n${out}: ${n1 - n0} frames at ${fps} fps, ${W}x${H}, ${dur.toFixed(2)} s, ${na} audio inputs, rendered in ${((Date.now() - clock) / 60000).toFixed(1)} min, page errors: ${JSON.stringify(errs.slice(0, 5))}`);
if (errs.length) process.exitCode = 1;
