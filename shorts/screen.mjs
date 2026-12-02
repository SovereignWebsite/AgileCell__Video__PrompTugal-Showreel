// The studio monitor's picture for the news-desk Shorts: our own animation, no paid generation (Dinis, 2 Dec 2026:
// "add something to that blank blue screen ... even if it a logo or a slow moving animation").
//   node shorts/screen.mjs <out-dir> <seconds> <kicker-pt> <kicker-en>
// Writes <out-dir>/f%05d.png at 30 fps, 960x540: the PrompTugal.news wordmark drifting slowly on a navy screen with
// a dotted grid, the story's topic in Portuguese and English, the site's own line, and a light sweep every 4 s.
// shorts/screen.py then puts the frames on the monitor in the clip.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)(join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright'));
const here = dirname(fileURLToPath(import.meta.url));
const [out, secs, kpt, ken] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const font = (f) => `url(data:font/woff2;base64,${readFileSync(join(here, 'fonts', f)).toString('base64')}) format('woff2')`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const html = `<!doctype html><meta charset=utf-8><style>
@font-face{font-family:'Newsreader';src:${font('newsreader-variable.woff2')};font-weight:200 800}
@font-face{font-family:'Newsreader';src:${font('newsreader-400-italic.woff2')};font-style:italic;font-weight:400}
@font-face{font-family:'Plex';src:${font('plex-sans-variable.woff2')};font-weight:100 700}
@font-face{font-family:'Mono';src:${font('plex-mono-400.woff2')}}
*{margin:0;box-sizing:border-box}html,body{width:960px;height:540px;overflow:hidden;background:#071d4a}
#bg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,#12408f 0%,#0a2a68 45%,#061637 100%)}
#dots{position:absolute;inset:-40px;background-image:radial-gradient(rgba(150,190,255,.28) 1.6px,transparent 1.8px);background-size:28px 28px}
#mark{position:absolute;left:0;right:0;top:160px;text-align:center;font-family:Newsreader;font-weight:700;font-size:100px;letter-spacing:-2px;color:#fff;text-shadow:0 0 24px rgba(120,170,255,.45)}
#mark .t{color:#ff5a5f}#mark .u{color:#5fd37a}#mark i{font-weight:400}
#rule{position:absolute;left:50%;top:300px;height:4px;width:0;background:#ff5a5f;transform:translateX(-50%)}
#k1{position:absolute;left:0;right:0;top:322px;text-align:center;font-family:Plex;font-weight:700;font-size:34px;letter-spacing:5px;text-transform:uppercase;color:#fff}
#k2{position:absolute;left:0;right:0;top:370px;text-align:center;font-family:Plex;font-weight:500;font-size:28px;color:#bcd3ff}
#tag{position:absolute;left:0;right:0;bottom:34px;text-align:center;font-family:Mono;font-size:22px;letter-spacing:3px;color:#8fb0ea}
#sweep{position:absolute;top:-100px;bottom:-100px;width:180px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.16),transparent);transform:rotate(18deg)}
</style><div id=bg></div><div id=dots></div>
<div id=mark>Promp<span class=t>T</span><span class=u>ugal</span><i>.news</i></div><div id=rule></div>
<div id=k1>${esc(kpt)}</div><div id=k2>${esc(ken)}</div><div id=tag>PORTUGAL · VILA A VILA · TOWN BY TOWN</div><div id=sweep></div>
<script>
const e = (i) => document.getElementById(i), ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
window.render = (t) => {
  e('dots').style.transform = 'translate(' + (-t * 6 % 28) + 'px,' + (-t * 3 % 28) + 'px)';
  const s = 1 + 0.03 * Math.sin(t * 0.45), dx = 8 * Math.sin(t * 0.3);
  e('mark').style.transform = 'translateX(' + dx + 'px) scale(' + s + ')';
  e('rule').style.width = (ease(t / 1.2) * 300) + 'px';
  for (const [id, d] of [['k1', 0.5], ['k2', 0.9]]) { const a = ease((t - d) / 0.6); e(id).style.opacity = a; e(id).style.transform = 'translateY(' + (12 * (1 - a)) + 'px)'; }
  e('sweep').style.left = (-300 + ((t % 4) / 4) * 1600) + 'px';
};
</script>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.setContent(html); await page.evaluate(() => document.fonts.ready);
const n = Math.ceil(Number(secs) * 30);
for (let i = 0; i < n; i++) { await page.evaluate((t) => window.render(t), i / 30); await page.screenshot({ path: join(out, `f${String(i).padStart(5, '0')}.png`) }); }
await browser.close();
console.log('screen frames', n);
