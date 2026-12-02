// The reel compositor. Reads ../timeline.json and draws the shot (or the two shots of a transition) for any time t.
// Scene contract, adapted from the Studio's lab harness (Site__Agent__Studio site/productions/lab/harness.js, Apache-2.0):
//   scenes/<scene>.js:  export const meta = { id, title }
//                       export async function create(ctx) -> { render(t, d), dispose() }
//   ctx = { root (the shot's own div, 1920x1080), canvas() (a new full-frame canvas in root), THREE, params, shot, film,
//           beats (music/branco-beats.json: downbeats and beats in film seconds; local beat = film beat - shot.at),
//           img(path) -> Promise<HTMLImageElement>, json(path), W: 1920, H: 1080, seed }
// render(t, d) draws the frame at t seconds from the shot's start (d = the shot's length). The same t must give the
// same frame: no Math.random, Date or performance.now inside render (use ctx.seed and the helpers in lib/kit.js).
// render may return a promise (for an image it has to load first); the frame waits for it.
import * as THREE from './vendor/three-0.187.0/three.module.min.js';
const q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s);
const TL = await (await fetch(new URL('../timeline.json', import.meta.url))).json();
const shots = TL.shots; let acc = 0; for (const s of shots) { if (s.at == null) s.at = acc; acc = s.at + s.dur; }
const total = TL.duration || acc;
const BEATS = TL.music_beats ? await (await fetch(new URL('../' + TL.music_beats, import.meta.url))).json() : null;
const host = $('#shots'), live = new Map(), imgs = new Map(), mods = new Map();
const rawImg = (p) => { if (!imgs.has(p)) imgs.set(p, new Promise((ok, no) => { const i = new Image(); i.decoding = 'sync'; i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => no(new Error('image ' + p)); i.src = new URL(p, location.href).href; })); return imgs.get(p); };
// Live mode (the page published on the site, data-live="1"): the scenes are the same, but their media come from web
// copies: a clip's frames from a small video of that clip, kept in step with the film; a capture's PNG from its JPEG.
// The clock is the soundtrack (the render's own mix), so picture and sound stay together on the viewer's machine.
const LIVE = document.documentElement.dataset.live === '1', vids = new Map(), grab = document.createElement('canvas');
let PLAYING = false;
async function vframe(url, t) {
  let v = vids.get(url);
  if (!v) { v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = new URL(url, location.href).href; vids.set(url, v);
    await new Promise((r) => (v.readyState >= 2 ? r() : v.addEventListener('loadeddata', r, { once: true }))); }
  v.lastUsed = performance.now(); t = Math.min(Math.max(0, t), (v.duration || 1e9) - 0.05);
  const off = Math.abs(v.currentTime - t);
  if (off > (PLAYING && !v.paused ? 0.25 : 0.04)) { v.currentTime = t; await new Promise((r) => v.addEventListener('seeked', r, { once: true })); }
  if (PLAYING && v.paused) v.play().catch(() => {}); if (!PLAYING && !v.paused) v.pause();
  grab.width = v.videoWidth; grab.height = v.videoHeight; grab.getContext('2d').drawImage(v, 0, 0);
  const i = new Image(); i.src = grab.toDataURL('image/jpeg', 0.88); await i.decode().catch(() => {}); return i;
}
const img = (p) => {
  if (!LIVE) return rawImg(p);
  let m = p.match(/^(.*media\/clips\/[^/]+)\/(\d{5})\.jpg$/); if (m) return vframe(m[1] + '.mp4', (+m[2] - 1) / 24);
  m = p.match(/^(.*media\/capture\/ask)\/frames\/(\d{5})\.png$/); if (m) return vframe(m[1] + '.mp4', (+m[2] - 1) / 30);
  if (/media\/capture\/[^/]+\.png$/.test(p)) return rawImg(p.replace(/\.png$/, '.jpg'));
  return rawImg(p);
};
const json = async (p) => (await fetch(new URL(p, location.href))).json();
const scene = async (id) => { if (!mods.has(id)) mods.set(id, import(`./scenes/${id}.js`).catch(() => import('./scenes/_todo.js'))); return mods.get(id); };
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

async function wake(s, z) {
  if (live.has(s.id)) return live.get(s.id);
  const root = document.createElement('div'); root.className = 'shot'; root.dataset.shot = s.id; root.style.zIndex = z; host.append(root);
  const canvas = () => { const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; root.append(c); return c; };
  const mod = await scene(s.scene);
  const inst = await mod.create({ root, canvas, THREE, params: s.params || {}, shot: s, img, json, beats: BEATS, film: TL, W: 1920, H: 1080, seed: hash(s.id) });
  if (s.stamp === true && s.params?.record) { // the capture stamp from the capture's own record: host, path and UTC time
    try { const r = await json('../' + s.params.record), u = new URL(r.final_url || r.url), d = new Date(r.captured_at);
      s.stamp = { url: (u.host + u.pathname).replace(/\/index\.html$|\/$/, ''), when: `${d.getUTCDate()} ${d.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })} ${d.getUTCFullYear()}, ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC` };
    } catch { s.stamp = null; } }
  const o = { root, inst }; live.set(s.id, o); return o;
}
function sleep(id) { const o = live.get(id); if (!o) return; try { o.inst.dispose?.(); } catch { /* gone */ } o.root.remove(); live.delete(id); }

// Transitions: the incoming shot's `in` = { kind: cut | fade | wipe | iris | push, d }. Wipes are on the brand's green.
function enter(s, root, t) {
  const tr = s.in || { kind: 'cut', d: 0 }, d = tr.d || 0, k = d ? Math.min(1, Math.max(0, (t - s.at) / d)) : 1, e = k * k * (3 - 2 * k);
  root.style.opacity = ''; root.style.clipPath = ''; root.style.transform = '';
  if (k >= 1) return;
  if (tr.kind === 'fade') root.style.opacity = e;
  else if (tr.kind === 'wipe') root.style.clipPath = `inset(0 ${(1 - e) * 100}% 0 0)`;
  else if (tr.kind === 'iris') root.style.clipPath = `circle(${e * 120}% at ${tr.x ?? 50}% ${tr.y ?? 50}%)`;
  else if (tr.kind === 'push') root.style.transform = `translateX(${(1 - e) * 100}%)`;
}

const label = $('[data-role=label]'), stamp = $('[data-role=stamp]'), subs = $('[data-role=subs]'), subEn = $('[data-role=sub-en]');
function overlays(t, top) {
  label.classList.toggle('light', !!top?.labelLight);
  const st = top?.stamp; stamp.hidden = !st; if (st) stamp.innerHTML = '';
  if (st) { const b = document.createElement('b'); b.textContent = st.url; stamp.append(b, ` · captured ${st.when}`); }
  const line = (TL.subtitles || []).find((x) => t >= x.t0 && t < x.t1); subs.hidden = !line; if (line) subEn.textContent = line.en;
}

window.render = async (t) => {
  t = Math.max(0, Math.min(total - 1e-6, t));
  // the shot playing; during its incoming transition the previous shot stays alive under it
  const cur = shots.filter((s) => t >= s.at && t < s.at + s.dur);
  const keep = new Set(cur.map((s) => s.id));
  for (const s of cur) { const i = shots.indexOf(s); if (s.in?.d && t < s.at + s.in.d && i > 0) keep.add(shots[i - 1].id); }
  // live: the next shot is made ahead of its cut (hidden), so a cut never waits for a scene to start
  const nxt = shots.find((s) => s.at > t && s.at - t < 1.2), warm = LIVE && nxt ? nxt.id : null;
  for (const id of [...live.keys()]) if (!keep.has(id) && id !== warm) sleep(id);
  if (warm && !live.has(warm)) wake(nxt, shots.indexOf(nxt) + 1).then((o) => { if (!keep.has(nxt.id)) o.root.style.visibility = 'hidden'; });
  const draw = [];
  for (const id of keep) {
    const s = shots.find((x) => x.id === id), o = await wake(s, shots.indexOf(s) + 1);
    o.root.style.visibility = ''; enter(s, o.root, t);
    draw.push(o.inst.render(t - s.at, s.dur)); // negative or past d for the outgoing shot of a transition: scenes clamp
  }
  await Promise.all(draw);
  overlays(t, cur[cur.length - 1]);
  await document.fonts.ready;
  return true;
};
window.__reel = { total, shots, fps: TL.fps || 30 };
if (LIVE) { // play against the soundtrack's clock; space or the button plays and pauses (WCAG 2.2.2)
  const au = document.querySelector('audio[data-mix]'), btn = document.querySelector('[data-act=play]'), bar = document.querySelector('[data-role=progress]');
  let busy = false;
  const tick = async () => { if (PLAYING && !busy) { busy = true; await window.render(au.currentTime); busy = false; if (bar) bar.style.width = `${(au.currentTime / total) * 100}%`; }
    for (const v of vids.values()) if (!v.paused && performance.now() - v.lastUsed > 400) v.pause();
    if (PLAYING) requestAnimationFrame(tick); };
  const set = (on) => { PLAYING = on; btn.textContent = on ? 'Pause' : (au.ended ? 'Play again' : 'Play'); btn.setAttribute('aria-pressed', String(on));
    if (on) { if (au.ended) au.currentTime = 0; au.play(); requestAnimationFrame(tick); } else { au.pause(); for (const v of vids.values()) v.pause(); } };
  btn.addEventListener('click', () => set(!PLAYING)); au.addEventListener('ended', () => set(false));
  addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); set(!PLAYING); } });
  window.__live = { set };
}

const start = parseFloat(q.get('t') || '0') || (q.get('shot') ? shots.find((s) => s.id === q.get('shot'))?.at || 0 : 0);
await window.render(start);
document.querySelector('[data-reel]').dataset.ready = '1';
if (q.get('play') === '1') { const t0 = performance.now() - start * 1000; let busy = false; const tick = async () => { if (!busy) { busy = true; await window.render((performance.now() - t0) / 1000); busy = false; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
