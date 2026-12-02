// Shared pieces for the "screens in action" scenes (page, sources, ask): the paper and sun backdrop, the floating browser
// card (a thin chrome bar with the real URL, real page pixels inside, never redrawn), and the source chip.
// Deterministic: everything here is a pure function of the time handed in.
import { clamp, smooth, outExpo, outBack, inOutCubic, el, prng } from './kit.js';
export const localBeats = (beats, shot, d) => (beats?.beats || []).map((b) => b - shot.at).filter((b) => b >= -0.001 && b < d - 0.05);
export const nextBeat = (bs, t0) => bs.find((b) => b >= t0 - 0.01) ?? t0;

// Soft paper and sun: a warm low-sun glow, a long lower gradient, a little grain. Static, so drawn once.
export function backdrop(root, seed, sunX = 1500, sunY = 120) {
  const g = el(root, 'div', { position: 'absolute', inset: '0', background: `radial-gradient(900px 700px at ${sunX}px ${sunY}px, rgba(243,182,72,.34), rgba(243,182,72,0) 70%), radial-gradient(1200px 800px at 120px 1000px, rgba(217,142,58,.16), rgba(217,142,58,0) 70%), linear-gradient(180deg, #f8f4ea 0%, #f1ebdd 100%)` });
  const c = el(root, 'canvas', { position: 'absolute', inset: '0', width: '100%', height: '100%', opacity: '.07', mixBlendMode: 'multiply' });
  c.width = 480; c.height = 270; const x = c.getContext('2d'), im = x.createImageData(480, 270), r = prng(seed);
  for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0);
  return g;
}

// The browser card. Returns { stage (the perspective layer to put chips in), card, view (the clipped page viewport),
// layer (the page, transformed by cam), W, H (viewport size), set(t...) }.
// Portrait option: big: true gives a taller chrome bar with a larger URL, readable on a phone (default off: unchanged).
export function browserCard(root, { x, y, w, h, url, pageSrc, pageW = 1920, pageH, big = false }) {
  const BAR = big ? 64 : 46, stage = el(root, 'div', { position: 'absolute', inset: '0', perspective: '2600px', perspectiveOrigin: '50% 45%' });
  const card = el(stage, 'div', { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + BAR + 'px', borderRadius: '14px', background: '#fffdf8', boxShadow: '0 40px 80px -24px rgba(58,42,20,.45), 0 10px 24px rgba(58,42,20,.18), 0 0 0 1.5px rgba(18,19,23,.12)', transformStyle: 'preserve-3d', willChange: 'transform' });
  const bar = el(card, 'div', { position: 'absolute', left: '0', top: '0', right: '0', height: BAR + 'px', background: '#efe9db', borderRadius: '14px 14px 0 0', borderBottom: '1px solid #d8d4cb', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 18px' });
  for (const c of ['#d9d2c0', '#d9d2c0', '#d9d2c0']) el(bar, 'i', { width: '12px', height: '12px', borderRadius: '50%', background: c, display: 'block' });
  if (big) for (const i of bar.querySelectorAll('i')) { i.style.width = '16px'; i.style.height = '16px'; }
  const pill = el(bar, 'div', { marginLeft: '14px', flex: '1', height: big ? '40px' : '28px', borderRadius: big ? '20px' : '14px', background: '#fffdf8', border: '1px solid #d8d4cb', display: 'flex', alignItems: 'center', padding: '0 14px', font: big ? '400 22px/1 var(--mono)' : '400 15px/1 var(--mono)', color: '#3b3d3a', whiteSpace: 'nowrap', overflow: 'hidden' });
  el(pill, 'span', { color: '#006600', marginRight: '8px', font: big ? '600 19px/1 var(--sans)' : '600 14px/1 var(--sans)' }, '●');
  el(pill, 'span', {}, url);
  const view = el(card, 'div', { position: 'absolute', left: '0', top: BAR + 'px', width: w + 'px', height: h + 'px', overflow: 'hidden', borderRadius: '0 0 14px 14px', background: '#f6f3ec' });
  const layer = el(view, 'div', { position: 'absolute', left: '0', top: '0', width: pageW + 'px', height: pageH + 'px', transformOrigin: '0 0', willChange: 'transform' });
  const im = el(layer, 'img', { position: 'absolute', left: '0', top: '0', width: pageW + 'px', height: pageH + 'px', display: 'block' });
  im.src = pageSrc;
  // camera: centre (cx, cy) in page px and scale sc; clamped so the card never shows outside the page
  const cam = (cx, cy, sc) => {
    const wv = w / 2 / sc, hv = h / 2 / sc;
    cx = clamp(cx, Math.min(wv, pageW / 2), Math.max(pageW - wv, pageW / 2)); cy = clamp(cy, hv, Math.max(pageH - hv, hv));
    layer.style.transform = `translate(${(w / 2 - cx * sc).toFixed(2)}px,${(h / 2 - cy * sc).toFixed(2)}px) scale(${sc.toFixed(5)})`;
    return { cx, cy, sc, map: (px, py) => [x + w / 2 + (px - cx) * sc, y + BAR + h / 2 + (py - cy) * sc] };
  };
  const tilt = (ry, rx, tz = 0, ox = 50) => { card.style.transformOrigin = `${ox}% 50%`; card.style.transform = `rotateY(${ry.toFixed(3)}deg) rotateX(${rx.toFixed(3)}deg) translateZ(${tz}px)`; };
  return { stage, card, view, layer, BAR, W: w, H: h, cam, tilt };
}

// the source chip: a mono pill with a small link mark, the page's host and path, and (when given) a muted second part.
export function chip(parent, { host, path = '', note = '', max = 40, small = false }) {
  let txt = host + path; if (txt.length > max) txt = txt.slice(0, max - 1) + '…';
  const c = el(parent, 'div', { position: 'absolute', left: '0', top: '0', display: 'flex', alignItems: 'center', gap: '14px', whiteSpace: 'nowrap', padding: small ? '8px 20px 8px 10px' : '14px 26px 14px 16px', borderRadius: '999px', background: '#fffdf8', border: '2px solid #006600', boxShadow: '0 14px 30px -10px rgba(0,60,0,.35), 0 3px 8px rgba(18,19,23,.12)', color: '#121317', opacity: '0', transformOrigin: '100% 50%' });
  const ic = el(c, 'span', { width: small ? '26px' : '32px', height: small ? '26px' : '32px', borderRadius: '50%', background: '#006600', display: 'grid', placeItems: 'center', flex: 'none' });
  ic.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fffdf8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
  const col = el(c, 'span', { display: 'block' });
  el(col, 'span', { display: 'block', font: small ? '400 18px/1.2 var(--mono)' : '400 21px/1.2 var(--mono)' }, txt);
  if (note) el(col, 'span', { display: 'block', font: '400 17px/1.3 var(--mono)', color: '#666860', marginTop: '3px' }, note);
  return c;
}
export { clamp, smooth, outExpo, outBack, inOutCubic, el };
