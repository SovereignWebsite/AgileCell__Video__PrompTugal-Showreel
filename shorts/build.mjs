// PrompTugal.news Shorts: one news-reading clip over the real story it reads, in 9:16 (1080x1920).
//   node shorts/build.mjs <media-dir> [id ...]
// <media-dir> holds clips/<id>.mp4 (the presenter clip, 16:9) and capture/<article>.png (a 540-wide, 2x full-page
// capture of the promptugal.news story) plus capture/articles.json (title, URL, time read). Output: <media-dir>/out/.
// Layers are drawn as HTML in headless Chromium (the site's own fonts and colours), then composed by ffmpeg.
// Media never go in git: finished Shorts go out as GitHub Releases, web copies under 2 MB on /shorts/.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)(join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright'));
const here = dirname(fileURLToPath(import.meta.url));
const [mediaDir, ...only] = process.argv.slice(2);
if (!mediaDir) { console.error('usage: node shorts/build.mjs <media-dir> [id ...]'); process.exit(1); }
const S = JSON.parse(readFileSync(join(here, 'shorts.json'), 'utf8'));
const A = JSON.parse(readFileSync(join(mediaDir, 'capture/articles.json'), 'utf8'));
const out = join(mediaDir, 'out'); mkdirSync(out, { recursive: true });

// layout (px, 1080x1920); everything that matters sits clear of the Reels/Shorts buttons (right edge, bottom 330 px)
// subs: the vertical showreel's treatment (Dinis, 2 Dec, reel.css [data-format=portrait] .subs): 40 px margins, the box's
// bottom 150 px above the frame's foot, in the empty band under the story card
// Instagram-safe (Dinis, 2 Dec, after the first Reels went live: sides cropped, top under the status bar, captions under
// Instagram's own text). The commonly cited Meta Reels safe zone on 1080x1920 is about 14% top, 35% bottom, 6% sides,
// so everything that matters (brand, title, presenter, AI label, captions) sits in x 65 to 955 (the right 120 px kept
// clear for the action icons) and y 270 to 1250. The story card sits below, inside the grid's centre 3:4 crop (y 240 to 1680).
const SAFE = { x0: 65, x1: 955, y0: 270, y1: 1250 };
const L = { clip: [65, 476, 890, 501], subs: { x: 65, y: 1016, w: 890, h: 232 }, win: [65, 1318, 890, 290], end: 3.0, pre: 0.6, cover: 0.3 };
// pre: a held first frame (the full layout, the presenter, no caption lit) so the platforms' cover offset (cover, in s)
// lands on a clean frame: Buffer takes only a frame offset, not a cover image (b.social, 2 Dec).
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const font = (f) => `url(data:font/woff2;base64,${readFileSync(join(here, 'fonts', f)).toString('base64')}) format('woff2')`; // the site's own fonts (OFL), inlined
const css = `
@font-face{font-family:'Newsreader';src:${font('newsreader-variable.woff2')};font-weight:200 800}
@font-face{font-family:'Newsreader';src:${font('newsreader-400-italic.woff2')};font-style:italic;font-weight:400}
@font-face{font-family:'Plex';src:${font('plex-sans-variable.woff2')};font-weight:100 700}
@font-face{font-family:'Mono';src:${font('plex-mono-400.woff2')}}
:root{--paper:#f6f3ec;--panel:#fffdf8;--ink:#121317;--muted:#666860;--rule:#d8d4cb;--green:#006600;--red:#c52830}
*{margin:0;box-sizing:border-box}html,body{width:1080px;height:1920px;background:transparent;overflow:hidden}
.mark{font-family:Newsreader;font-weight:700;letter-spacing:-1px;color:var(--ink)}.mark .t{color:var(--red)}.mark .u{color:var(--green)}.mark i{font-weight:400}
.pill{font-family:Plex;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#fff;background:var(--red);border-radius:8px;padding:6px 16px}
`;
// the two flags, drawn (no emoji font needed): spoken in European Portuguese, subtitled in English
const PT = (h) => `<svg width="${h*1.5}" height="${h}" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#da291c"/><rect width="12" height="20" fill="#046a38"/><circle cx="12" cy="10" r="4.2" fill="#ffe900" stroke="#000" stroke-width=".3"/><path d="M9.6 7.6h4.8v3.6a2.4 2.4 0 0 1-4.8 0z" fill="#da291c" stroke="#fff" stroke-width=".5"/></svg>`;
const UK = (h) => `<svg width="${h*2}" height="${h}" viewBox="0 0 60 30" aria-hidden="true"><clipPath id="u"><path d="M0 0v30h60V0z"/></clipPath><clipPath id="v"><path d="M30 15h30v15zv15H0zH0V0zV0h30z"/></clipPath><g clip-path="url(#u)"><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30m0-30L0 30" clip-path="url(#v)" stroke="#C8102E" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/></g></svg>`;
const langs = (h, size) => `<span style="display:inline-flex;align-items:center;gap:10px;font-family:Plex;font-weight:600;font-size:${size}px;color:var(--ink)">${PT(h)}<span>Em português</span><span style="color:var(--muted)">·</span>${UK(h)}<span>English subtitles</span></span>`;
const mark = (size) => `<span class="mark" style="font-size:${size}px">Promp<span class="t">T</span><span class="u">ugal</span><i>.news</i></span>`;

function frameHtml(it, art) {
  const [cx, cy, cw, ch] = L.clip, [wx, wy, ww, wh] = L.win;
  return `<style>${css}
  body{background:var(--paper)}
  .hole{position:absolute;background:#00ff00}
  </style>
  <div style="position:absolute;left:${SAFE.x0}px;width:${SAFE.x1 - SAFE.x0}px;top:${SAFE.y0}px;height:72px;display:flex;align-items:center;justify-content:center;gap:18px">${mark(60)}<span class="pill" style="font-size:22px">Shorts</span></div>
  <div style="position:absolute;left:${SAFE.x0}px;width:${SAFE.x1 - SAFE.x0}px;top:${SAFE.y0 + 72}px;height:42px;display:flex;align-items:center;justify-content:center;border-bottom:3px solid var(--ink)">${langs(26, 23)}</div>
  <div style="position:absolute;left:${SAFE.x0}px;width:${SAFE.x1 - SAFE.x0}px;top:${SAFE.y0 + 118}px;height:86px;display:flex;flex-direction:column;justify-content:center">
    <div style="font-family:Plex;font-weight:700;font-size:20px;letter-spacing:2px;text-transform:uppercase;color:var(--green)">${esc(it.kind)} · ${esc(it.who)}</div>
    <div style="font-family:Newsreader;font-weight:600;font-size:31px;line-height:1.1;color:var(--ink);margin-top:3px">${esc(art.title)}</div>
  </div>
  <div class="hole" style="left:${cx}px;top:${cy}px;width:${cw}px;height:${ch}px"></div>
  <div style="position:absolute;left:${cx}px;top:${cy + ch + 8}px;border-left:4px solid var(--red);padding:2px 0 2px 10px;font-family:Plex;font-weight:600;font-size:20px;line-height:1.2;color:var(--muted)">Apresentadores e vozes feitos por IA · Presenters and voices made by AI</div>
  <div style="position:absolute;left:${wx}px;top:${wy - 40}px;font-family:Mono;font-size:22px;letter-spacing:1px;color:var(--muted);text-transform:uppercase">A notícia · The real story</div>
  <div style="position:absolute;left:${wx - 4}px;top:${wy - 4}px;width:${ww + 8}px;height:${wh + 8}px;border:4px solid var(--ink);border-radius:10px"></div>
  <div class="hole" style="left:${wx}px;top:${wy}px;width:${ww}px;height:${wh}px"></div>
  <div style="position:absolute;left:${wx}px;top:${wy + wh + 14}px;width:${ww}px;font-family:Mono;font-size:20px;line-height:1.35;color:var(--ink)">${esc(art.url.replace('https://', ''))}<br><span style="color:var(--muted)">the story as published, read ${esc(art.readLabel)}</span></div>`;
}
// Subtitles as in the vertical showreel: 64 px Plex bold, white on near-black, one box per line, soft shadow.
const subBox = `font-family:Plex;font-weight:700;color:#fff;background:rgba(10,10,12,.92);box-shadow:0 4px 18px rgba(0,0,0,.35);-webkit-box-decoration-break:clone;box-decoration-break:clone`;
const subWrap = (inner) => `<style>${css}</style><div style="position:absolute;left:${L.subs.x}px;width:${L.subs.w}px;top:${L.subs.y}px;height:${L.subs.h}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center">${inner}</div>`;
function subHtml(text) {
  return subWrap(`<div><span style="${subBox};font-size:56px;line-height:1.36;padding:6px 20px">${esc(text)}</span></div>`);
}
// The English line lights up word by word with the speech (Dinis, 2 Dec: "we only need the english ones (following
// the words)"). The speech is Portuguese, so each English line is paced across its Portuguese phrase's own time
// (from shorts/words.py), word by word in proportion to length: it starts and ends with the speaker.
function karaokeHtml(words, k) {
  const en = words.map((wd, j) => `<span style="color:${j < k ? '#ffffff' : j === k ? '#ffcf33' : '#9a9ca2'}">${esc(wd)}</span>`).join(' ');
  return subWrap(`<div><span style="${subBox};font-size:56px;line-height:1.36;padding:6px 20px">${en}</span></div>`);
}
function endHtml(it, art) {
  // Dinis: more air, on a clear rhythm over y 300 to 1500, the title as the centre; clear of the platforms' controls
  return `<style>${css}body{background:var(--paper)}</style>
  <div style="position:absolute;left:${SAFE.x0}px;width:${SAFE.x1 - SAFE.x0}px;top:${SAFE.y0}px;height:${SAFE.y1 - SAFE.y0}px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center">
    <div style="display:flex;flex-direction:column;align-items:center;gap:34px">${mark(96)}<span class="pill" style="font-size:28px">Shorts</span>${langs(34, 28)}</div>
    <div style="width:120px;height:4px;background:var(--red)"></div>
    <div style="font-family:Newsreader;font-weight:600;font-size:58px;line-height:1.14;color:var(--ink)">${esc(art.title)}</div>
    <div style="width:120px;height:4px;background:var(--red)"></div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:18px"><div style="font-family:Plex;font-size:36px;color:var(--muted)">The real story, with its sources:</div><div style="font-family:Mono;font-size:40px;color:var(--green)">promptugal.news</div></div>
    <div style="font-family:Plex;font-weight:600;font-size:28px;line-height:1.35;color:#fff;background:var(--ink);padding:12px 22px;border-radius:8px">Apresentadores e vozes feitos por IA<br>Presenters and voices made by AI</div>
  </div>`;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
const shot = async (html, file, transparent = true) => { await page.setContent(`<!doctype html><meta charset=utf-8>${html}`); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: file, omitBackground: transparent }); };
const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const probe = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

for (const it of S.items) {
  if (only.length && !only.includes(it.id)) continue;
  const news = join(mediaDir, 'clips', it.id + '.mp4');
  if (!existsSync(news)) { console.warn('skip (no clip yet):', it.id); continue; }
  // the end gag (higgsfield-portfolio.b, silent, 4 s): joined after the news clip, with a 'Meanwhile' caption over it
  const gag = join(mediaDir, 'gags', it.id + '.mp4'); let clip = news; const subs = [...it.subs];
  if (existsSync(gag)) {
    // the picture's length, not the container's: a voice may run on a little into the gag (the ATM's 'local')
    const nd = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', news]).toString()); clip = join(out, it.id + '.joined.mp4');
    ff(['-i', news, '-i', gag, '-filter_complex', `[0:v]scale=854:480,setsar=1,fps=30,tpad=start_mode=clone:start_duration=${L.pre}[a];[1:v]scale=854:480,setsar=1,fps=30[b];[a][b]concat=n=2:v=1:a=0[v];[0:a]aresample=48000,adelay=${Math.round(L.pre * 1000)}:all=1,apad=pad_dur=${probe(gag) + 0.1}[s]`,
      '-map', '[v]', '-map', '[s]', '-t', String(L.pre + nd + probe(gag)), '-c:v', 'libx264', '-crf', '14', '-c:a', 'pcm_s16le', clip.replace('.mp4', '.mov')]);
    clip = clip.replace('.mp4', '.mov'); subs.push([nd + 0.15, nd + probe(gag), 'Entretanto... · Meanwhile...']);
  }
  const art = { ...A[it.article] }; art.title = art.title || it.title;
  art.readLabel = new Date(art.read).toUTCString().slice(5, 16);
  const d = join(out, it.id); mkdirSync(d, { recursive: true });
  // a frame with the two windows keyed out in pure green, so ffmpeg can put the clip and the story beneath it
  await shot(frameHtml(it, art), join(d, 'frame.png'), false);
  const wf = join(here, 'words', it.id + '.json'), layers = [];
  if (existsSync(wf)) {
    // each Portuguese word joins the English chunk whose time it falls in; one layer per spoken word
    const W = JSON.parse(readFileSync(wf, 'utf8')).words, chunks = it.subs.map(() => []);
    if (it.chunks) it.chunks.forEach(([i0], c) => chunks[c].push(...W.slice(i0, c + 1 < it.chunks.length ? it.chunks[c + 1][0] : W.length))); // split by the Portuguese phrases
    else for (const wd of W) { let best = 0; it.subs.forEach(([a], c) => { if (wd[1] >= a - 0.3) best = c; }); chunks[best].push(wd); }
    it.subs.forEach(([a, b, en], c) => {
      const ws = chunks[c]; if (!ws.length) { layers.push([a, b, subHtml(en)]); return; }
      const t0 = ws[0][1], t1 = ws[ws.length - 1][2], E = en.split(' '), len = E.map((e) => e.length + 1), tot = len.reduce((x, y) => x + y, 0);
      let acc = 0; const at = E.map((_, j) => { const t = t0 + (t1 - t0) * acc / tot; acc += len[j]; return t; });
      E.forEach((_, j) => layers.push([j ? at[j] : Math.min(a, t0), j + 1 < E.length ? at[j + 1] : t1, karaokeHtml(E, j)]));
      layers.push([t1, Math.max(b, t1), karaokeHtml(E, E.length)]);
    });
    // hold the fully lit line until the chunk's end (or the next chunk)
    for (let q = 0; q < layers.length - 1; q++) if (layers[q][1] < layers[q][0]) layers[q][1] = layers[q][0];
  } else for (const [a, b, en] of it.subs) layers.push([a, b, subHtml(en)]);
  for (const g of subs.slice(it.subs.length)) layers.push([g[0], g[1], subHtml(g[2])]);
  subs.length = 0; layers.filter(([a, b]) => b > a).forEach(([a, b, h]) => subs.push([a + (existsSync(gag) ? L.pre : 0), b + (existsSync(gag) ? L.pre : 0), h])); // after the held first frame
  for (let i = 0; i < subs.length; i++) await shot(subs[i][2], join(d, `sub${i}.png`));
  await shot(endHtml(it, art), join(d, 'end.png'), false);
  const dur = probe(clip), total = dur + L.end, [cx, cy, cw, ch] = L.clip, [wx, wy, ww, wh] = L.win;
  // the story window: the capture scaled to the window's width, scrolling from the masthead down through the headline
  // and standfirst to "How this story was made" while the presenter speaks
  const k = ww / 1080, y0 = Math.round(340 * k), scroll = Math.round(1250 * k), hold = 3.5; // hold on the masthead and headline, then scroll
  const inputs = ['-loop', '1', '-t', String(total), '-i', join(d, 'frame.png'), '-i', clip,
    '-loop', '1', '-t', String(total), '-i', join(mediaDir, 'capture', it.article + '.png')];
  subs.forEach((_, i) => inputs.push('-loop', '1', '-t', String(total), '-i', join(d, `sub${i}.png`)));
  const endIdx = 3 + subs.length; inputs.push('-loop', '1', '-t', String(total), '-i', join(d, 'end.png'));
  const f = [
    `color=c=0xf6f3ec:s=1080x1920:r=30:d=${total}[bg]`,
    `[1:v]scale=${cw}:${ch}:flags=lanczos,setsar=1,fps=30,tpad=stop_mode=clone:stop_duration=${L.end}[cl]`,
    `[2:v]scale=${ww}:-1:flags=lanczos,crop=${ww}:${wh}:0:'${y0}+min(${scroll - y0},max(0,(t-${hold})/${Math.max(1, dur - hold - 0.5)}*${scroll - y0}))',fps=30[ar]`,
    `[bg][cl]overlay=${cx}:${cy}[a1]`, `[a1][ar]overlay=${wx}:${wy}[a2]`,
    `[0:v]colorkey=0x00ff00:0.1:0.0[fr]`, `[a2][fr]overlay=0:0,split[a3][cv]`,
    // the cover: the same frame with no caption on it (no half-lit line in the grid), at L.cover seconds
    `[cv]trim=start=${L.cover}:duration=0.04,setpts=PTS-STARTPTS[cvo]`, // a check of the cover frame (not sent: Buffer takes the offset)
  ];
  let last = 'a3';
  subs.forEach(([t0, t1], i) => { f.push(`[${last}][${3 + i}:v]overlay=0:0:enable='between(t,${t0},${t1})'[s${i}]`); last = `s${i}`; });
  f.push(`[${endIdx}:v]format=rgba,fade=t=in:st=${dur}:d=0.35:alpha=1[en]`, `[${last}][en]overlay=0:0:enable='gte(t,${dur})',format=yuv420p[v]`);
  f.push(`[1:a]aresample=48000,apad=pad_dur=${L.end},loudnorm=I=-14:TP=-1.5:LRA=11[a]`);
  const master = join(out, it.id + '.mp4');
  ff([...inputs, '-filter_complex', f.join(';'), '-map', '[v]', '-map', '[a]', '-t', String(total), '-r', '30',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart',
    '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:v', '+bitexact', '-flags:a', '+bitexact', master, // no metadata (b.social checks the moov box)
    '-map', '[cvo]', '-frames:v', '1', '-q:v', '2', join(out, it.id + '.cover.jpg')]);
  // the web copy for /shorts/ (under 2 MB) and its poster
  ff(['-i', master, '-vf', 'scale=540:960:flags=lanczos', '-c:v', 'libx264', '-crf', '30', '-preset', 'slow', '-af', 'alimiter=limit=0.75:level=false', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', join(out, it.id + '.web.mp4')]);
  ff(['-ss', '2.5', '-i', master, '-frames:v', '1', '-vf', 'scale=540:960', '-q:v', '4', join(out, it.id + '.poster.jpg')]);
  console.log('built', it.id, total.toFixed(1) + ' s');
}
await browser.close();
