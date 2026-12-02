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

const S = 216;   // landscape: 9 large tiles across (the outer two cropped by 12 px each side) and 5 down; portrait: 5 across, 9 down
const GREEN = '#006600', PAPER = '#f6f3ec', INK = '#121317', SUN = '#f3b648', RED = '#c52830';

// a classic four-fold tile: quarter circles at the corners that join across the joints into full circles, a quatrefoil
// in the middle, a sun centre. Drawn procedurally (our own pattern, not a copy of a real tile).
function face(bg, fg, accent, plain) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  if (!plain) {
    g.fillStyle = fg; g.strokeStyle = fg;
    for (const [x, y] of [[0, 0], [S, 0], [0, S], [S, S]]) {
      g.lineWidth = 5; g.beginPath(); g.arc(x, y, S * 0.43, 0, 7); g.stroke();
      g.beginPath(); g.arc(x, y, S * 0.31, 0, 7); g.fill();
      g.fillStyle = bg; g.beginPath(); g.arc(x, y, S * 0.15, 0, 7); g.fill();
      g.fillStyle = accent; g.beginPath(); g.arc(x, y, S * 0.075, 0, 7); g.fill(); g.fillStyle = fg;
    }
    for (const [x, y] of [[S / 2, 0], [S / 2, S], [0, S / 2], [S, S / 2]]) { g.beginPath(); g.arc(x, y, S * 0.045, 0, 7); g.fill(); }
    g.save(); g.translate(S / 2, S / 2);
    g.lineWidth = 5; g.beginPath(); g.arc(0, 0, S * 0.3, 0, 7); g.stroke();
    for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); g.beginPath(); g.arc(S * 0.145, 0, S * 0.115, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = bg; g.beginPath(); g.arc(0, 0, S * 0.1, 0, 7); g.fill();
    g.fillStyle = accent; g.beginPath(); g.arc(0, 0, S * 0.06, 0, 7); g.fill();
    g.restore();
  }
  if (plain) return c;
  const gl = g.createLinearGradient(0, 0, S, S); gl.addColorStop(0, 'rgba(255,255,255,.10)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(0,0,0,.10)');
  g.fillStyle = gl; g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 3; g.strokeRect(0, 0, S, S);
  return c;
}

export async function create({ root, canvas, beats, shot, seed, portrait }) {
  const P = !!portrait, rnd = prng(seed), W = P ? 1080 : 1920, H = P ? 1920 : 1080;
  // portrait (1080x1920): the same wall turned upright, 5 tiles across and 9 down (the top and bottom rows cropped by 12 px).
  // The tiles keep the top band (Instagram's bar) and the bottom band (its caption) and a thin edge each side; the paper
  // card fills the tall safe zone between them, with the type stacked in its middle.
  const COLS = P ? 5 : 9, ROWS = P ? 9 : 5, OX = P ? 0 : -12, OY = P ? -12 : 0, MC = (COLS - 1) / 2, MR = (ROWS - 1) / 2;
  root.style.background = PAPER; root.style.overflow = 'hidden';
  const wrap = el(root, 'div', { position: 'absolute', inset: '0', transformOrigin: '50% 50%' });
  const cv = canvas(); wrap.append(cv); const g = cv.getContext('2d');
  const A = [face(GREEN, PAPER, SUN), face('#005a00', PAPER, SUN)];
  const B = [face(PAPER, GREEN, SUN), face(PAPER, GREEN, SUN), face('#fffdf8', GREEN, RED)], PLAIN = face(PAPER, PAPER, PAPER, true);
  // the beats, local to the shot
  const bt = (beats?.beats || []).map((x) => x - shot.at).filter((x) => x >= -0.01 && x < 3.2);
  const BS = [bt[0] ?? 0, bt[1] ?? 0.535, bt[2] ?? 1.07, bt[3] ?? 1.6];
  const T_B = 2.13, // the address lands one bar after the card starts (was the B section at 86.88 s; the music edit keeps it a downbeat)
     T_WM = BS[3] ?? 1.6;
  // per-tile timing: one wave travelling diagonally in three steps on the beats, then the middle clears, centre outwards
  const tiles = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const d = c + r, band = Math.min(2, Math.floor(d / 4.4)), f1 = BS[band] + ((d % 4.4) / 4.4) * 0.15 + rnd() * 0.04;
    const ring = P ? Math.max(Math.abs(c - MC) * 1.6, Math.abs(r - MR)) : Math.max(Math.abs(c - 4), Math.abs(r - 2) * 1.6);
    const f2 = Math.max(1.1 + ring * 0.09, f1 + 0.44);
    const pick = rnd(), bi = pick < 0.14 ? 2 : pick < 0.45 ? 1 : 0;
    tiles.push({ c, r, f1, f2, a: A[rnd() < 0.5 ? 0 : 1], b: B[bi] });
  }
  const DUR = 0.42, INSET = P ? [96, 330, 888, 1240] : [120, 120, 1680, 840];
  // text
  const card = el(wrap, 'div', P ? { position: 'absolute', left: '60px', top: '330px', width: '900px', height: '1240px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--ink)', paddingBottom: '40px' }
    : { position: 'absolute', left: '0', top: '0', width: '1920px', height: '1080px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--ink)', paddingBottom: '6px' });
  const wm = el(card, 'div', { position: 'relative', overflow: 'hidden', padding: '0 14px 34px', margin: '0 0 -30px', whiteSpace: 'nowrap', font: P ? '700 92px/1.12 var(--serif)' : '600 164px/1.12 var(--serif)', letterSpacing: '-0.025em' });
  // portrait: the wordmark in the site's own colours, as on the Shorts: Promp in ink, T in red, ugal in green, .news in italic
  const WM = 'PrompTugal.news', ls = [...WM].map((ch, i) => el(wm, 'span', P ? { display: 'inline-block', color: i === 5 ? 'var(--red)' : i > 5 && i < 10 ? 'var(--green)' : 'var(--ink)', ...(i >= 10 ? { fontStyle: 'italic', fontWeight: '400' } : {}) }
    : { display: 'inline-block', color: i === 10 ? 'var(--green)' : 'var(--ink)' }, ch));
  const tag = el(card, 'div', { font: P ? '400 44px/1.25 var(--sans)' : '400 46px/1.25 var(--sans)', color: 'var(--ink)', marginTop: P ? '64px' : '26px', opacity: '0', whiteSpace: 'nowrap' }, 'Portugal · town by town · Independent');
  const addr = el(card, 'div', { position: 'relative', marginTop: P ? '130px' : '58px', font: P ? '400 70px/1.2 var(--mono)' : '400 54px/1.2 var(--mono)', color: 'var(--ink)', letterSpacing: '0.01em', whiteSpace: 'nowrap', minHeight: '66px' });
  const AD = 'promptugal.news', adL = [...AD].map((ch) => el(addr, 'span', { opacity: '0' }, ch));
  const rule = el(addr, 'div', { position: 'absolute', left: '0', right: '0', bottom: '-8px', height: '6px', background: 'var(--green)', transformOrigin: '0 50%', transform: 'scaleX(0)' });
  const grain = el(root, 'canvas', { position: 'absolute', inset: '0', width: '100%', height: '100%', opacity: '.06', mixBlendMode: 'multiply', pointerEvents: 'none' });
  grain.width = P ? 270 : 480; grain.height = P ? 480 : 270; const gg = grain.getContext('2d'), gi = gg.createImageData(grain.width, grain.height);

  // a card turning: the old face squeezes about its middle, darkening as it goes, and the new face is revealed under it
  const turn = (x, y, from, to, k) => {
    const e = smooth(k), w = Math.max(0.001, 1 - e), sh = Math.sin(Math.PI * e);
    g.drawImage(to, x - S / 2, y - S / 2); g.fillStyle = `rgba(40,30,10,${0.1 * sh})`; g.fillRect(x - S / 2, y - S / 2, S, S);
    if (e > 0.95) return;
    g.save(); g.translate(x, y); g.scale(w, 1 + 0.05 * sh); g.drawImage(from, -S / 2, -S / 2); g.fillStyle = `rgba(40,30,10,${0.3 * e})`; g.fillRect(-S / 2, -S / 2, S, S); g.restore();
  };
  return {
    render(t) {
      t = clamp(t, 0, 5.2529);
      g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
      for (const T of tiles) {
        const p1 = clamp((t - T.f1) / DUR), p2 = clamp((t - T.f2) / DUR), x = OX + T.c * S + S / 2, y = OY + T.r * S + S / 2;
        if (p1 < 1) { if (p1 <= 0) g.drawImage(T.a, x - S / 2, y - S / 2); else turn(x, y, T.a, T.b, p1); continue; }
        g.drawImage(T.b, x - S / 2, y - S / 2);   // the patterned tile stays in the border
        if (p2 > 0) { g.save(); g.beginPath(); g.rect(...INSET); g.clip(); if (p2 < 1) turn(x, y, T.b, PLAIN, p2); else g.drawImage(PLAIN, x - S / 2, y - S / 2); g.restore(); }
      }
      g.fillStyle = PAPER;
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
