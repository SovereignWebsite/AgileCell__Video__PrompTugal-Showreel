// The portrait (1080x1920) layouts of the showcase scene (s03 montage and s19 quay), for the vertical cut. The same
// captures, the same beats and the same timings as the 16:9 film; only the geometry changes: tall phone-width cards that
// cycle down the content zone (x 60-960), a 3x4 wall, the tagline set on three lines, and on the quay a tall card under
// the presenter window that steps down and dims when the window grows. Captures are cropped, panned and zoomed, never
// redrawn. Deterministic in t.
import { clamp, smooth, outCubic, inOutCubic, lerp } from './kit.js';

export function portraitLayout({ g, W, H, shot, params, ids, V, quay, TAG, tagline, shadow, chip, life, FADE, film }) {
  const CX = 510; // the centre of the content zone (x 60-960; Instagram's buttons sit over the right 120 px)
  // a crop of the 2x capture in the card's aspect: the figure (its focus box) fitted, and when it is wider (or taller)
  // than the card can hold at a legible scale, a slow pan across it (k 0..1) with a small push
  const crop = (id, a, k, dir = 1) => {
    const v = V[id], fo = v.focus, pad = 1.08;
    let cw = Math.max(fo.w * pad, fo.h * pad * a), ch = cw / a;
    if (ch > 1080) { ch = 1080; cw = ch * a; }
    if (cw > 1920) { cw = 1920; ch = cw / a; }
    const z = 1 + 0.05 * k, w = cw / z, h = ch / z, e = smooth(k);
    const px = fo.w > w ? [fo.x + w / 2, fo.x + fo.w - w / 2] : [fo.x + fo.w / 2, fo.x + fo.w / 2];
    const py = fo.h > h ? [fo.y + h / 2, fo.y + fo.h - h / 2] : [fo.y + fo.h / 2, fo.y + fo.h / 2];
    let cx = dir > 0 ? lerp(px[0], px[1], e) : lerp(px[1], px[0], e), cy = lerp(py[0], py[1], e);
    cx = clamp(cx, w / 2, 1920 - w / 2); cy = clamp(cy, h / 2, 1080 - h / 2);
    return [(cx - w / 2) * v.s, (cy - h / 2) * v.s, w * v.s, h * v.s];
  };
  const card = (id, x, y, w, h, k, dir, alpha = 1, sc = 1, cs = 30) => {
    g.save(); g.globalAlpha = alpha; g.translate(x + w / 2, y + h / 2); g.scale(sc, sc); g.translate(-w / 2, -h / 2);
    shadow(true); g.fillStyle = '#fffdf8'; g.beginPath(); g.roundRect(0, 0, w, h, 12); g.fill(); shadow(false);
    g.save(); g.beginPath(); g.roundRect(0, 0, w, h, 12); g.clip(); const [sx, sy, sw, sh] = crop(id, w / h, k, dir); g.drawImage(V[id].im, sx, sy, sw, sh, 0, 0, w, h);
    g.strokeStyle = 'rgba(18,19,23,.14)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); g.restore();
    // the source chip: top left on the big cards (the subtitles sit over their lower edge), bottom left on the wall's tiles
    if (cs) chip(V[id].host, 18, cs >= 22 ? 18 : h - cs * 1.6 - 18, cs); g.restore();
  };
  // a card that arrives from above and leaves downwards (the feed cycles down), with a dissolve; no pops, no flashes
  const show = (c, t, dir, cs) => {
    const al = life(t, c.a, c.b); if (al <= 0.002) return; const k = clamp((t - c.a) / (c.b - c.a));
    const dy = -(1 - outCubic((t - c.a) / 0.7)) * 130 + smooth((t - (c.b - FADE)) / FADE) * 70;
    card(c.id, c.x, c.y + dy, c.w, c.h, k, dir, al, 1, cs);
  };

  if (quay) { // s19: calm visuals while the four walk on the quay in the small window (top right); when it grows they step down and dim
    const grow = params.window?.grow || [72.75, 73.45], g0 = grow[0] - shot.at, g1 = grow[1] - shot.at;
    const M0 = [60, 560, 900, 860], M1 = [60, 880, 900, 540];
    const main = [[ids[0], -0.6, 2.3], [ids[1], 1.8, 3.8], [ids[2], 3.3, 5.2]].map(([id, a, b]) => ({ id, a, b }));
    const side = [[ids[3], -0.6, 3.0], [ids[4], 2.5, 5.2]].map(([id, a, b]) => ({ id, a, b, x: 60, y: 262, w: 450, h: 253 }));
    return {
      render(t) {
        t = clamp(t, 0, shot.dur); g.clearRect(0, 0, W, H);
        const d = smooth((t - g0) / (g1 - g0)), r = M0.map((v, i) => lerp(v, M1[i], d));
        side.forEach((c) => show(c, t, -1, 22)); main.forEach((c) => show({ ...c, x: r[0], y: r[1], w: r[2], h: r[3] }, t, 1, 30));
        if (d > 0) { g.fillStyle = `rgba(30,24,16,${(0.45 * d).toFixed(3)})`; g.fillRect(0, 0, W, H); }
      },
      dispose() {},
    };
  }

  // s03: while the farmer still speaks his window sits small at the top right (y 250-520), so the first cards stand below it
  const v = (film?.audio?.voices || []).find((x) => x.speech && x.speech[0] < shot.at && x.speech[1] > shot.at - 0.5);
  const free = v ? v.speech[1] + 0.4 - shot.at : 0;
  const A_ = { x: 60, y: 560, w: 900, h: 860 }, B_ = { x: 60, y: 290, w: 900, h: 1130 };
  const seq = [[ids[0], -0.6, 2.3], [ids[1], 1.8, 4.1], [ids[2], 3.6, 5.4], [ids[3], 4.9, 6.7]].map(([id, a, b]) => ({ id, a, b, ...(a < free ? A_ : B_) }));
  // the wall: 3 columns x 4 rows filling the content zone, assembling column by column while the camera pulls back
  const WS = 6.2, C = 3, TW = 286, TH = 272, GP = 21, X0 = 60, Y0 = 270, WALL = ids.slice(0, 12);
  const tiles = WALL.map((id, i) => ({ id, c: i % C, r: Math.floor(i / C), at: WS + 0.2 + (i % C) * 0.55 + Math.floor(i / C) * 0.08 }));
  const WCY = Y0 + (4 * TH + 3 * GP) / 2;
  return {
    render(t) {
      t = clamp(t, 0, shot.dur); g.clearRect(0, 0, W, H);
      seq.forEach((c, i) => show(c, t, i % 2 ? -1 : 1, 30));
      if (t > WS) {
        const e = inOutCubic((t - WS) / (TAG - WS)), sc = lerp(3.0, 1, e), fx = lerp(X0 + TW / 2, CX, e), fy = lerp(Y0 + TH / 2 + 40, WCY, e);
        const dr = 1 - 0.015 * smooth((t - TAG) / 2.1);
        g.save(); g.translate(CX, WCY); g.scale(sc * dr, sc * dr); g.translate(-fx, -fy);
        for (const n of tiles) {
          const k = (t - n.at) / 0.9; if (k <= 0) continue; const a = outCubic(k), x = X0 + n.c * (TW + GP), y = Y0 + n.r * (TH + GP) + (1 - a) * 60;
          card(n.id, x, y, TW, TH, 0.5, 1, smooth(k * 1.4), lerp(0.94, 1, a), 15);
        }
        g.restore();
      }
      // the tagline settles on the downbeat, one phrase per line
      const tk = clamp((t - TAG) / 0.8);
      if (tk > 0) {
        const e = outCubic(tk), a = smooth(tk * 1.4), LH = 128, bh = LH * tagline.length + 90, by = WCY - bh / 2;
        g.save(); g.globalAlpha = a; shadow(true); g.fillStyle = 'rgba(255,253,248,.96)'; g.fillRect(0, by, W, bh); shadow(false); g.fillStyle = '#006600'; g.fillRect(0, by, W, 7);
        g.translate(0, (1 - e) * 24); g.font = '500 104px Newsreader,Georgia,serif'; g.textBaseline = 'alphabetic'; g.textAlign = 'center';
        tagline.forEach((s, i) => {
          const y = by + 45 + LH * i + LH * 0.72; g.fillStyle = '#121317'; g.fillText(s, CX, y);
          if (i) { g.fillStyle = '#006600'; g.beginPath(); g.arc(CX, by + 45 + LH * i - 4, 6, 0, Math.PI * 2); g.fill(); }
        });
        g.restore();
      }
    },
    dispose() {},
  };
}
