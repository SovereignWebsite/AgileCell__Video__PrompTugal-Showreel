// The end card (shot s20-endcard, 84.75 to 90.0 s). An azulejo tile wave in brand colours (green tiles, paper tiles, a
// little sun and red) flips across on the beats, the middle then clears to a clean paper card inside a ring of tiles,
// and the card says: "PrompTugal.news" (Newsreader, dot in green) on the beat at 1.6 s, the tagline just after, and the
// address "promptugal.news" (IBM Plex Mono) typed to land exactly on the start of the B section (86.88 s film time).
// The last second holds still (the music fades out from 87.5 s).
// Idea from the Studio's newsreel-ident-c (a wall of flipping tiles, Site__Agent__Studio, Apache-2.0); the tile pattern is
// our own, drawn procedurally (quarter rings that join into circles across the joints, a star): no real tile copied.
// Canvas 2D, deterministic in t. No flashing: every tile flips at most twice, in a travelling band, never the whole frame.
import { clamp, lerp, smooth, outCubic, outExpo, prng, el } from '../lib/kit.js';
export const meta = { id: 'endcard', title: 'End card: azulejo wave to PrompTugal.news' };

const S = 120, COLS = 16, ROWS = 9;
const GREEN = '#006600', PAPER = '#f6f3ec', INK = '#121317', SUN = '#f3b648', RED = '#c52830', RULE = '#d8d4cb';

function face(bg, fg, accent, kind) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  g.strokeStyle = fg; g.fillStyle = fg; g.lineWidth = 3.5;
  for (const [x, y] of [[0, 0], [S, 0], [0, S], [S, S]]) { // quarter rings at the corners join into circles across the joints
    for (const [r, w] of [[S * 0.5, 3.5], [S * 0.36, 2.2]]) { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
    g.beginPath(); g.arc(x, y, S * 0.17, 0, 7); g.fill();
  }
  g.lineWidth = 3; g.save(); g.translate(S / 2, S / 2);
  g.beginPath(); g.moveTo(0, -S * 0.3); g.lineTo(S * 0.3, 0); g.lineTo(0, S * 0.3); g.lineTo(-S * 0.3, 0); g.closePath(); g.stroke();
  g.fillStyle = accent; for (let k = 0; k < 2; k++) { g.rotate(Math.PI / 4 * k); g.fillRect(-S * 0.13, -S * 0.13, S * 0.26, S * 0.26); }
  g.restore(); g.fillStyle = kind === 'plain' ? fg : bg; g.beginPath(); g.arc(S / 2, S / 2, S * 0.05, 0, 7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2; g.strokeRect(0, 0, S, S); // the grout
  return c;
}

export async function create({ root, canvas, beats, shot, seed }) {
  const rnd = prng(seed), W = 1920, H = 1080;
  root.style.background = PAPER; root.style.overflow = 'hidden';
  const wrap = el(root, 'div', { position: 'absolute', inset: '0', transformOrigin: '50% 50%' });
  const cv = canvas(); wrap.append(cv); const g = cv.getContext('2d');
  const A = [face(GREEN, PAPER, SUN, 'a'), face('#005200', PAPER, SUN, 'a')];
  const B = [face(PAPER, GREEN, GREEN, 'b'), face(PAPER, GREEN, SUN, 'b'), face('#fffdf8', GREEN, RED, 'b')];
  // the beats, local to the shot
  const bt = (beats?.beats || []).map((x) => x - shot.at).filter((x) => x >= -0.01 && x < 3.2);
  const BS = [bt[0] ?? 0, bt[1] ?? 0.535, bt[2] ?? 1.07, bt[3] ?? 1.6];
  const T_B = 86.88 - shot.at, T_WM = BS[3] ?? 1.6;
  // per-tile timing
  const tiles = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const d = c + r, band = Math.min(2, Math.floor(d / 8)), f1 = BS[band] + ((d % 8) / 8) * 0.22 + rnd() * 0.06;
    const ring = Math.max(Math.abs(c - 7.5), Math.abs(r - 4)) , edge = c === 0 || r === 0 || c === COLS - 1 || r === ROWS - 1;
    const f2 = edge ? 1e9 : Math.max(1.12 + (ring - 0.5) * 0.065, f1 + 0.4 + 0.03);
    const pick = rnd(), bi = pick < 0.14 ? 2 : pick < 0.36 ? 1 : 0;
    tiles.push({ c, r, f1, f2, a: A[rnd() < 0.5 ? 0 : 1], b: B[bi], edge });
  }
  const DUR = 0.4;
  // text
  const card = el(wrap, 'div', { position: 'absolute', left: '0', top: '0', width: '1920px', height: '1080px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--ink)', paddingBottom: '6px' });
  const wm = el(card, 'div', { position: 'relative', overflow: 'hidden', padding: '0 14px 34px', margin: '0 0 -30px', whiteSpace: 'nowrap', font: '600 164px/1.12 var(--serif)', letterSpacing: '-0.025em' });
  const WM = 'PrompTugal.news', ls = [...WM].map((ch, i) => el(wm, 'span', { display: 'inline-block', color: i === 10 ? 'var(--green)' : 'var(--ink)' }, ch));
  const tag = el(card, 'div', { font: '400 46px/1.25 var(--sans)', color: 'var(--ink)', marginTop: '26px', opacity: '0', whiteSpace: 'nowrap' }, 'Portugal · town by town · Independent');
  const addr = el(card, 'div', { position: 'relative', marginTop: '58px', font: '400 54px/1.2 var(--mono)', color: 'var(--ink)', letterSpacing: '0.01em', whiteSpace: 'nowrap', minHeight: '66px' });
  const AD = 'promptugal.news', adL = [...AD].map((ch) => el(addr, 'span', { opacity: '0' }, ch));
  const rule = el(addr, 'div', { position: 'absolute', left: '0', right: '0', bottom: '-8px', height: '6px', background: 'var(--green)', transformOrigin: '0 50%', transform: 'scaleX(0)' });
  const grain = el(root, 'canvas', { position: 'absolute', inset: '0', width: '100%', height: '100%', opacity: '.06', mixBlendMode: 'multiply', pointerEvents: 'none' });
  grain.width = 480; grain.height = 270; const gg = grain.getContext('2d'), gi = gg.createImageData(480, 270);

  const flip = (g, img, back, cx, cy, p, from, to) => { // one flip: a tile turning about its vertical axis
    const k = clamp(p); if (k <= 0) return img === from; return false; };
  void flip;
  return {
    render(t) {
      t = clamp(t, 0, 5.2529);
      g.fillStyle = '#d8d4cb'; g.fillRect(0, 0, W, H);
      for (const T of tiles) {
        const p1 = clamp((t - T.f1) / DUR), p2 = clamp((t - T.f2) / DUR);
        const x = T.c * S + S / 2, y = T.r * S + S / 2;
        let img, w = 1, h = 1, back = null;
        // before the first flip: green; the first flip: green to paper pattern; the second flip: pattern to plain paper
        if (p1 <= 0) img = T.a;
        else if (p1 < 1) { const a = Math.PI * p1; w = Math.abs(Math.cos(a)); h = 1 + 0.07 * Math.sin(a); img = p1 < 0.5 ? T.a : T.b; back = 'old'; }
        else if (p2 <= 0) img = T.b;
        else if (p2 < 1) { const a = Math.PI * p2; w = Math.abs(Math.cos(a)); h = 1 + 0.07 * Math.sin(a); img = p2 < 0.5 ? T.b : null; back = '#ece8dc'; }
        else img = null;
        if (back && w < 0.999) { if (back === 'old') { g.save(); g.translate(x, y); g.drawImage(p1 > 0 && p1 < 1 ? T.a : T.b, -S / 2, -S / 2); g.fillStyle = 'rgba(0,25,5,.66)'; g.fillRect(-S / 2, -S / 2, S, S); g.restore(); } else { g.fillStyle = back; g.fillRect(x - S / 2, y - S / 2, S, S); } }
        if (img) { g.save(); g.translate(x, y); g.scale(Math.max(0.001, w), h); g.drawImage(img, -S / 2, -S / 2); g.restore(); }
        else { g.save(); g.translate(x, y); g.scale(Math.max(0.001, w), h); g.fillStyle = PAPER; g.fillRect(-S / 2, -S / 2, S, S); g.restore(); }
      }
      // the clean card: a soft paper plate under the type once the middle has cleared (so the grout lines do not read through)
      const n = ls.length;
      ls.forEach((l, i) => { const a0 = T_WM - 0.28 + i * 0.012, k = outCubic((t - a0) / 0.42); l.style.transform = `translateY(${(1 - k) * 112}%)`; l.style.opacity = k > 0 ? '1' : '0'; });
      void n;
      const tk = outExpo((t - (T_WM + 0.3)) / 0.7); tag.style.opacity = String(clamp((t - (T_WM + 0.3)) / 0.25)); tag.style.transform = `translateY(${(1 - tk) * 40}px)`;
      // the address types on and finishes exactly on the B section
      adL.forEach((l, i) => { l.style.opacity = t >= T_B - 0.34 + (i / adL.length) * 0.34 ? '1' : '0'; });
      rule.style.transform = `scaleX(${outExpo((t - T_B) / 0.6)})`;
      wrap.style.transform = `scale(${1 + 0.012 * smooth((t - 1.6) / 2.65)})`;
      const r = prng(seed + Math.floor(t * 24)); for (let i = 0; i < gi.data.length; i += 4) { const v = 200 + r() * 55; gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v; gi.data[i + 3] = 255; } gg.putImageData(gi, 0, 0);
      void lerp;
    },
    dispose() {},
  };
}
