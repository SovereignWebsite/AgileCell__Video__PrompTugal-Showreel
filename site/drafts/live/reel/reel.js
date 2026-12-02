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
// ?tl=<file> picks another timeline in production/ (timeline-vertical.json: the same edit at 1080x1920)
const TLF = /^[a-z0-9-]+\.json$/.test(q.get('tl') || '') ? q.get('tl') : (window.REEL_TIMELINE || 'timeline.json');
const TL = await (await fetch(new URL('../' + TLF, import.meta.url))).json();
const [W, H] = TL.size || [1920, 1080], PORTRAIT = H > W;
document.documentElement.dataset.format = PORTRAIT ? 'portrait' : 'landscape';
if (TL.safe) document.documentElement.dataset.safe = '1'; // Instagram v2: the picture drawn inside the Reels safe zone (reel.css)
$('#stage').style.width = W + 'px'; $('#stage').style.height = H + 'px';
const shots = TL.shots; let acc = 0; for (const s of shots) { if (s.at == null) s.at = acc; acc = s.at + s.dur; }
const total = TL.duration || acc;
const BEATS = TL.music_beats ? await (await fetch(new URL('../' + TL.music_beats, import.meta.url))).json() : null;
const host = $('#shots'), live = new Map(), imgs = new Map(), mods = new Map();
import { backdrop } from './lib/backdrop.js';
const bdCanvas = document.createElement('canvas'); bdCanvas.width = W; bdCanvas.height = H; bdCanvas.className = 'backdrop'; $('#stage').prepend(bdCanvas);
const drawBackdrop = backdrop(bdCanvas), BD_OFF = new Set(TL.backdrop?.off || []);
const rawImg = (p) => { if (!imgs.has(p)) imgs.set(p, new Promise((ok, no) => { const i = new Image(); i.decoding = 'sync'; i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => { imgs.delete(p); no(new Error('image ' + p)); }; /* a failed load is tried again next time */ i.src = new URL(p, location.href).href; })); return imgs.get(p); };
// Live mode (the page published on the site, data-live="1"): the scenes are the same, but their media come from web
// copies: a clip's frames from a small video of that clip, kept in step with the film; a capture's PNG from its JPEG.
// The clock is the soundtrack (the render's own mix), so picture and sound stay together on the viewer's machine.
const LIVE = document.documentElement.dataset.live === '1', vids = new Map(), grab = document.createElement('canvas');
let PLAYING = false;
// every wait has a time limit: a video that does not answer never stops the film (the last good frame stays)
const within = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
const shelf = document.createElement('div'); shelf.setAttribute('aria-hidden', 'true');
Object.assign(shelf.style, { position: 'fixed', left: '0', top: '0', width: '2px', height: '2px', overflow: 'hidden', opacity: '0', pointerEvents: 'none' });
document.body.append(shelf);
function video(url) {
  let v = vids.get(url);
  if (!v) { v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
    v.src = new URL(url, location.href).href; v.width = 2; v.height = 2; shelf.append(v); vids.set(url, v); v.load(); }
  return v;
}
const last = new Map(), snaps = new Map();
async function vframe(url, t, raw) {
  const v = video(url);
  if (v.readyState < 2) await within(new Promise((r) => v.addEventListener('loadeddata', r, { once: true })), 1500);
  v.lastUsed = performance.now(); t = Math.min(Math.max(0, t), (v.duration || 1e9) - 0.05);
  const off = Math.abs(v.currentTime - t);
  if (off > (PLAYING && !v.paused ? 0.25 : 0.04)) { v.currentTime = t; await within(new Promise((r) => v.addEventListener('seeked', r, { once: true })), 400); }
  if (PLAYING && v.paused) v.play().catch(() => {}); if (!PLAYING && !v.paused) v.pause();
  if (raw) { // a canvas draws the video itself; while it seeks (no frame to give) it draws the last good frame instead
    let c = snaps.get(url); if (!c) { c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.ok = false; snaps.set(url, c); }
    if (v.readyState >= 2 && v.videoWidth && !v.seeking) { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.ok = true; return c; }
    return c.ok ? c : null;
  }
  if (v.readyState < 2 || !v.videoWidth) return last.get(url) || new Image();
  grab.width = v.videoWidth; grab.height = v.videoHeight; grab.getContext('2d').drawImage(v, 0, 0);
  const i = new Image(); i.src = grab.toDataURL('image/jpeg', 0.88); await within(i.decode().catch(() => {}), 300); last.set(url, i); return i;
}
const img = (p) => {
  if (!LIVE) return rawImg(p);
  let m = p.match(/^(.*media\/clips\/[^/]+)\/(\d{5})\.jpg$/); if (m) return vframe(m[1] + '.mp4', (+m[2] - 1) / 24, true);
  m = p.match(/^(.*media\/capture\/ask)\/frames\/(\d{5})\.png$/); if (m) return vframe(m[1] + '.mp4', (+m[2] - 1) / 30);
  if (/media\/capture\/[^/]+\.png$/.test(p)) return rawImg(p.replace(/\.png$/, '.jpg'));
  return rawImg(p);
};
const json = async (p) => (await fetch(new URL(p, location.href))).json();
const scene = async (id) => { if (!mods.has(id)) mods.set(id, import(`./scenes/${id}.js`).catch(() => import('./scenes/_todo.js'))); return mods.get(id); };
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

let wanted = new Set(); const waking = new Map(); // one build per shot, however many frames ask for it while it is still being made
function wake(s, z) {
  if (live.has(s.id)) return Promise.resolve(live.get(s.id));
  if (!waking.has(s.id)) waking.set(s.id, build(s, z).finally(() => waking.delete(s.id)));
  return waking.get(s.id);
}
async function build(s, z) {
  const root = document.createElement('div'); root.className = 'shot'; root.dataset.shot = s.id; root.style.zIndex = z; host.append(root);
  const canvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; root.append(c); return c; };
  const mod = await scene(s.scene);
  const inst = await mod.create({ root, canvas, THREE, params: s.params || {}, shot: s, img, json, beats: BEATS, film: TL, W, H, portrait: PORTRAIT, seed: hash(s.id) });
  if (s.stamp === true && s.params?.record) { // the capture stamp from the capture's own record: host, path and UTC time
    try { const r = await json('../' + s.params.record), u = new URL(r.final_url || r.url), d = new Date(r.captured_at);
      s.stamp = { url: (u.host + u.pathname).replace(/\/index\.html$|\/$/, ''), when: `${d.getUTCDate()} ${d.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })} ${d.getUTCFullYear()}, ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC` };
    } catch { s.stamp = null; } }
  const o = { root, inst }; live.set(s.id, o); return o;
}
function sleep(id) { const o = live.get(id); if (!o) { if (waking.has(id)) waking.get(id).then(() => { if (!wanted.has(id)) sleep(id); }); return; } try { o.inst.dispose?.(); } catch { /* gone */ } o.root.remove(); live.delete(id); }

// Transitions: the incoming shot's `in` = { kind: cut | fade | wipe | iris | push, d }. Wipes are on the brand's green.
function enter(s, root, t) {
  const tr = s.in || { kind: 'cut', d: 0 }, d = tr.d || 0, k = d ? Math.min(1, Math.max(0, (t - s.at) / d)) : 1, e = k * k * (3 - 2 * k);
  root.style.opacity = ''; root.style.clipPath = ''; root.style.transform = '';
  if (k >= 1) return;
  if (tr.kind === 'fade') root.style.opacity = e;
  else if (tr.kind === 'wipe') root.style.clipPath = `inset(0 ${(1 - e) * 100}% 0 0)`;
  else if (tr.kind === 'iris') root.style.clipPath = `circle(${e * 120}% at ${tr.x ?? 50}% ${tr.y ?? 50}%)`;
  else if (tr.kind === 'push') root.style.transform = `translateX(${(1 - e) * 100}%)`;
  else if (tr.kind === 'glide') { root.style.opacity = e; root.style.transform = `translateY(${(1 - e) * 36}px) scale(${0.985 + 0.015 * e})`; }
}

const label = $('[data-role=label]'), stamp = $('[data-role=stamp]'), subs = $('[data-role=subs]'), subEn = $('[data-role=sub-en]');
function overlays(t, top) {
  label.classList.toggle('light', !!top?.labelLight);
  const full = (TL.label_full || []).some(([a, b]) => t >= a && t < b); label.classList.toggle('compact', !full);
  const st = top?.stamp; stamp.hidden = !st; if (st) stamp.innerHTML = '';
  if (st) { const b = document.createElement('b'); b.textContent = st.url.length > 40 ? st.url.slice(0, 38) + '…' : st.url; stamp.append(b, ` · captured ${st.when}`); }
  const line = (TL.subtitles || []).find((x) => t >= x.t0 && t < x.t1); subs.hidden = !line; if (line) subEn.textContent = line.en;
}

// The presenter window (Dinis: "never lose the presenter when he's speaking"): over any shot that is not the
// speaker's own picture, the speaking presenter stays on screen in a framed window, lips in sync with the voice.
const VOICES = (TL.audio?.voices || []).filter((v) => v.speech && v.frames);
// the same presenter's next line within 4 s: the window holds them (their last frame) across the gap instead of vanishing
VOICES.forEach((v, i) => { const n = VOICES[i + 1]; v.until = n && n.who?.[0] === v.who?.[0] && n.speech[0] - v.speech[1] < 4 ? n.speech[0] - 0.3 : v.speech[1] + 0.4; });
const pip = document.createElement('div'); pip.className = 'pip'; pip.hidden = true;
const pipImg = document.createElement('img'); pipImg.alt = ''; const pipTag = document.createElement('div'); pipTag.className = 'pip-tag';
const pipWho = document.createElement('b'), pipRole = document.createElement('span'); pipTag.append(pipWho, pipRole);
pip.append(pipImg, pipTag); const pipBox = document.createElement('div'); pipBox.className = 'pip-box'; pipBox.append(pip); $('#overlay').prepend(pipBox); // the box scales with the picture in the safe layout
let pipN = ''; const pipVids = new Map();
const PIP = TL.pip || {}, BIG = PIP.big || [256, 88, 1408, 792], SMALL = PIP.small || [1318, 549, 500, 281], MOVE = PIP.move || 0.6;
const NAMES = Object.fromEntries(VOICES.map((v) => [v.frames.split('/').pop().replace(/^line-[a-z0-9]+-/, ''), v.who]));
// what the window shows during a shot: a presenter's own (framed) shot is big; a website shot shows the speaking voice small
function source(s, t) {
  if (!s) return null;
  if (s.scene === 'clip' && s.params?.framed) { const k = s.params.clip.split('/').pop().replace(/^line-[a-z0-9]+-/, ''), n = Math.round(((s.params.nframes) || 1e9));
    return { big: 1, frames: s.params.clip, at: s.params.clipAt, who: s.params.who ? [s.params.who, `${s.params.role} · ${s.params.place}`] : NAMES[k], nf: n }; }
  if (s.params?.window) { const w = s.params.window, g = Math.min(1, Math.max(0, (t - w.grow[0]) / (w.grow[1] - w.grow[0])));
    // a slow-motion stretch (the wave): from w.slow.from the clip runs at w.slow.rate; expressed as a shifted start for this t
    const at = w.slow && t > w.slow.from ? t - ((t - w.slow.from) * w.slow.rate + (w.slow.from - w.clipAt)) : w.clipAt;
    return { big: g * g * (3 - 2 * g), frames: w.clip, at, who: w.who || null, nf: w.nframes, own: true, rate: w.slow && t > w.slow.from ? w.slow.rate : 1 }; }
  if (LIVE && s.scene === 'finale' && s.params?.speakers && t < s.at + (s.params.speakerUntil || 0)) { const S1 = s.params.speakers[0]; return { big: 1, frames: S1.clip, at: S1.at, who: null, own: true }; }
  if (s.scene === 'clip' || s.scene === 'finale' || s.pip === false) return null;
  const v = VOICES.find((x) => t >= x.speech[0] - 0.3 && t < x.until);
  return v ? { big: 0, frames: v.frames, at: v.at, who: v.who, nf: v.nframes } : null;
}
async function presenter(t, top) {
  const src = source(top, t);
  if (!src) { pip.hidden = true; return; }
  // size: big (1) on a presenter shot, small (0) over a website shot; it moves over MOVE seconds after a cut
  const i = shots.indexOf(top), prev = i > 0 ? source(shots[i - 1], top.at - 0.001) : null, x = Math.min(1, Math.max(0, (t - top.at) / MOVE)), e = x * x * (3 - 2 * x);
  let k = src.big, op = 1;
  // where the window sits: a shot may place it (windowRect); otherwise big on a presenter's shot, small over a website shot
  const rectOf = (sh, sr) => sh?.windowRect || (sr.big >= 1 ? BIG : SMALL);
  const cr = src.own ? null : rectOf(top, src), pr = prev && !src.own ? rectOf(shots[i - 1], prev) : null;
  if (!prev && i > 0) op = e; // appears: fade in
  if (!src.big) { const v = VOICES.find((y) => y.frames === src.frames && t >= y.speech[0] - 0.3); if (v) { const f = Math.min((t - (v.speech[0] - 0.3)) / 0.3, (v.until - t) / 0.3, 1); const cont = prev && (prev.frames === src.frames || (prev.who?.[0] && prev.who[0] === src.who?.[0])); if (!cont) op = Math.min(op, f * f * (3 - 2 * f)); else op = Math.min(op, Math.min(1, (v.until - t) / 0.3)); } }
  const r = src.own ? SMALL.map((a, j) => a + (BIG[j] - a) * k) : pr && pr.join() !== cr.join() ? pr.map((a, j) => a + (cr[j] - a) * e) : cr;
  k = (r[2] - SMALL[2]) / (BIG[2] - SMALL[2]); // the tag scales with the window
  pip.hidden = false; pip.style.opacity = op; pip.style.transform = `translate(${r[0]}px, ${r[1]}px)`; pip.style.width = `${r[2]}px`; pip.style.height = `${r[3]}px`;
  const fs = 28 + 20 * k; pipWho.style.fontSize = `${fs}px`; pipRole.style.fontSize = `${19 + 9 * k}px`; pipTag.style.padding = `${8 + 8 * k}px ${14 + 14 * k}px ${9 + 9 * k}px`;
  pipWho.textContent = src.who?.[0] || ''; pipRole.textContent = src.who?.[1] || ''; pipTag.hidden = !src.who;
  if (LIVE) { // live: the window plays the clip's own video, kept in step with the soundtrack (no frame grabs, no waiting)
    const url = '../' + src.frames + '.mp4'; let v = pipVids.get(url);
    if (!v) { v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.src = url; v.className = 'pip-video'; pip.insertBefore(v, pipTag); pipVids.set(url, v); v.load(); }
    for (const [u, o] of pipVids) if (o !== v) { o.hidden = true; if (!o.paused) o.pause(); }
    v.hidden = false; pipImg.hidden = true;
    const want = Math.min(Math.max(0, t - src.at), (v.duration || 1e9) - 0.04); if (v.playbackRate !== (src.rate || 1)) v.playbackRate = src.rate || 1;
    if (v.readyState >= 1 && Math.abs(v.currentTime - want) > (PLAYING ? 0.2 : 0.03)) v.currentTime = want;
    if (PLAYING && v.paused && t - src.at < (v.duration || 1e9)) v.play().catch(() => {}); if (!PLAYING && !v.paused) v.pause();
    return;
  }
  const n = Math.max(1, Math.min(src.nf || 1e9, Math.floor((t - src.at) * 24) + 1)), key = src.frames + n;
  if (key !== pipN) { const im = await img(`../${src.frames}/${String(n).padStart(5, '0')}.jpg`).catch(() => null); if (im) pipImg.src = im.src; pipN = key; }
}

window.render = async (t) => {
  t = Math.max(0, Math.min(total - 1e-6, t));
  // the shot playing; during its incoming transition the previous shot stays alive under it
  const cur = shots.filter((s) => t >= s.at && t < s.at + s.dur);
  const keep = new Set(cur.map((s) => s.id));
  for (const s of cur) { const i = shots.indexOf(s); if (s.in?.d && t < s.at + s.in.d && i > 0) keep.add(shots[i - 1].id); }
  // live: the next shot is made ahead of its cut (hidden), so a cut never waits for a scene to start
  const nxt = shots.find((s) => s.at > t && s.at - t < 1.2), warm = LIVE && nxt ? nxt.id : null;
  wanted = new Set([...keep, ...(warm ? [warm] : [])]);
  for (const id of [...live.keys()]) if (!keep.has(id) && id !== warm) sleep(id);
  if (warm && !live.has(warm)) wake(nxt, shots.indexOf(nxt) + 1).then((o) => { if (!keep.has(nxt.id)) o.root.style.visibility = 'hidden'; });
  const draw = [];
  for (const id of keep) {
    const s = shots.find((x) => x.id === id); let o; try { o = await wake(s, shots.indexOf(s) + 1); } catch (e) { console.warn('scene', s.id, e); continue; }
    o.root.style.visibility = ''; enter(s, o.root, t);
    // the outgoing shot of a glide fades out as the next one comes in
    const nx = shots[shots.indexOf(s) + 1]; if (nx && keep.has(nx.id) && nx.in?.kind === 'glide' && t >= nx.at) { const k = Math.min(1, (t - nx.at) / nx.in.d); o.root.style.opacity = 1 - k * k * (3 - 2 * k); }
    draw.push(Promise.resolve().then(() => o.inst.render(t - s.at, s.dur)).catch((e) => console.warn('scene', s.id, e))); // scenes clamp t
  }
  await Promise.all(draw);
  const top = cur[cur.length - 1]; bdCanvas.style.visibility = top && BD_OFF.has(top.id) && !(top.in?.d && t < top.at + top.in.d) ? 'hidden' : ''; drawBackdrop(t);
  overlays(t, cur[cur.length - 1]); await presenter(t, cur[cur.length - 1]).catch((e) => console.warn('presenter', e));
  await document.fonts.ready;
  return true;
};
window.__reel = { total, shots, fps: TL.fps || 30, W, H };
if (LIVE) { const J = JSON.stringify(TL);
  for (const u of new Set(J.match(/media\/clips\/[a-z0-9-]+/g) || [])) video('../' + u + '.mp4');
  /* captures are not loaded up front: a phone has no room for them all at once; each shot loads its own just ahead of its cut */ }
if (LIVE) { // the review player: plays against the soundtrack's clock, and steps scene by scene from the keyboard
  const au = document.querySelector('audio[data-mix]'), btn = document.querySelector('[data-act=play]'), bar = document.querySelector('[data-role=progress]');
  const clock = document.querySelector('[data-role=clock]'), list = document.querySelector('[data-role=shots]'), loopBtn = document.querySelector('[data-act=loop]');
  let busy = false, loop = false, want = null, pos = 0;
  const shotAt = (t) => shots.find((s) => t >= s.at && t < s.at + s.dur) || shots[shots.length - 1];
  const show = async (t) => { if (busy) { want = t; return; } busy = true; try { await window.render(t); } finally { busy = false; } ui(t); if (want != null) { const w = want; want = null; show(w); } };
  const ui = (t) => {
    const s = shotAt(t), i = shots.indexOf(s);
    if (bar) bar.style.transform = `scaleX(${t / total})`;
    const txt = `${t.toFixed(1)} s / ${total.toFixed(1)} s · scene ${i + 1} of ${shots.length}: ${s.id}${loop ? ' · looping' : ''}`;
    if (clock && clock.textContent !== txt) clock.textContent = txt; // only when it changes: no needless repaints of the controls
    if (list && list.dataset.cur !== s.id) { list.dataset.cur = s.id; for (const b of list.querySelectorAll('button')) b.setAttribute('aria-current', b.dataset.shot === s.id ? 'true' : 'false'); }
  };
  const tick = async () => {
    if (!PLAYING) return;
    const s = shotAt(au.currentTime);
    if (loop && au.currentTime >= s.at + s.dur - 0.04) au.currentTime = s.at + 0.001;
    pos = au.currentTime; if (!busy) { busy = true; try { await window.render(pos); } catch (e) { console.warn('frame', pos.toFixed(2), e); } finally { busy = false; } ui(pos); } // one bad frame never stops the film
    for (const v of vids.values()) if (!v.paused && performance.now() - v.lastUsed > 400) v.pause();
    requestAnimationFrame(tick);
  };
  const set = (on) => { PLAYING = on; btn.textContent = on ? 'Pause' : 'Play'; btn.setAttribute('aria-pressed', String(on));
    if (on) { if (au.ended || pos >= total - 0.05) pos = 0; const go = () => { au.currentTime = pos; requestAnimationFrame(tick); };
      if (au.readyState >= 1) go(); else au.addEventListener('loadedmetadata', go, { once: true }); // iOS loads the sound only on the tap
      au.play().catch(() => set(false)); } else { au.pause(); for (const v of vids.values()) v.pause(); pos = au.currentTime; show(pos); } };
  const seek = (t) => { t = Math.max(0, Math.min(total - 0.001, t)); pos = t; au.currentTime = t; if (!PLAYING) show(t); history.replaceState(null, '', `#t=${t.toFixed(2)}`); };
  const scene = (d) => { const i = shots.indexOf(shotAt(pos + 0.001)), j = Math.max(0, Math.min(shots.length - 1, i + d)); seek(shots[j].at + 0.001); };
  btn.addEventListener('click', () => set(!PLAYING));
  for (const b of document.querySelectorAll('.bar button')) b.addEventListener('pointerup', () => b.blur()); // after a mouse click, Space is the film's again
  au.addEventListener('ended', () => set(false));
  // the mouse: click or drag along the bar to scrub; the wheel over the picture steps (one frame, or one second with Shift)
  const track = document.querySelector('[data-role=track]');
  if (track) { let drag = false; const at = (e) => { const r = track.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * total); };
    track.addEventListener('pointerdown', (e) => { drag = true; track.setPointerCapture(e.pointerId); if (PLAYING) set(false); at(e); });
    track.addEventListener('pointermove', (e) => { if (drag) at(e); }); track.addEventListener('pointerup', () => { drag = false; }); }
  document.querySelector('[data-wrap]')?.addEventListener('wheel', (e) => { e.preventDefault(); if (PLAYING) set(false);
    seek(pos + Math.sign(e.deltaY || e.deltaX) * (e.shiftKey ? 1 : 1 / (TL.fps || 30)) * Math.max(1, Math.round(Math.abs(e.deltaY || e.deltaX) / 40))); }, { passive: false });
  loopBtn?.addEventListener('click', () => { loop = !loop; loopBtn.setAttribute('aria-pressed', String(loop)); ui(pos); });
  if (list) for (const [i, s] of shots.entries()) { const b = document.createElement('button'); b.type = 'button'; b.dataset.shot = s.id; b.textContent = `${i + 1}. ${s.id.replace(/^s\d+[ab]?-/, '')} · ${s.at.toFixed(1)} s`; b.addEventListener('click', () => seek(s.at + 0.001)); list.append(b); }
  addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea')) return;
    if (e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return; // the focused button handles its own press (no double toggle)
    const f = 1 / (TL.fps || 30), k = e.key;
    if (k === ' ' || k === 'k') set(!PLAYING);
    else if (k === 'ArrowRight') seek(pos + (e.shiftKey ? f : 1));
    else if (k === 'ArrowLeft') seek(pos - (e.shiftKey ? f : 1));
    else if (k === '.') seek(pos + f); else if (k === ',') seek(pos - f);
    else if (k === 'ArrowDown' || k === 'PageDown' || k === ']') scene(1);
    else if (k === 'ArrowUp' || k === 'PageUp' || k === '[') scene(-1);
    else if (k === 'Home') seek(0); else if (k === 'End') seek(total - 0.04);
    else if (k === 'l' || k === 'L') loopBtn?.click();
    else if (k === 'r' || k === 'R') { const s = shotAt(pos); seek(s.at + 0.001); }
    else return;
    e.preventDefault();
  });
  // a #t= link: the page's first frame (drawn below) is that time; only the clock and the bar move here, so two first
  // frames are never drawn at once (the opening's shot could outlive the race and stay under the linked scene)
  const h = new URLSearchParams(location.hash.slice(1)); if (h.get('t')) { pos = Math.max(0, Math.min(total - 0.001, parseFloat(h.get('t')) || 0)); au.currentTime = pos; ui(pos); } else ui(0);
  window.__live = { set, seek };
}

const hashT = LIVE ? parseFloat(new URLSearchParams(location.hash.slice(1)).get('t') || '') : NaN;
const start = Number.isFinite(hashT) ? Math.max(0, Math.min(total - 0.001, hashT)) : parseFloat(q.get('t') || '0') || (q.get('shot') ? shots.find((s) => s.id === q.get('shot'))?.at || 0 : 0);
await window.render(start);
document.querySelector('[data-reel]').dataset.ready = '1';
if (q.get('play') === '1') { const t0 = performance.now() - start * 1000; let busy = false; const tick = async () => { if (!busy) { busy = true; await window.render((performance.now() - t0) / 1000); busy = false; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
