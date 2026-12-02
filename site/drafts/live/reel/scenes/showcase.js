// s03 showcase: the best data visualisations of promptugal.news and its sister sites, each a real capture (production/capture/viz.mjs,
// 2x PNGs in media/capture/viz-<name>.png, cropped to the figure's own box, never redrawn), cut on the beats: first on smaller cards
// left of the presenter window, then full-size on every beat, then a wall that assembles column by column while the camera pulls
// back, and the tagline on the downbeat at 8.644 s local (22.16 film). Flashes: soft, downbeats only. Deterministic in t.
import { clamp, smooth, outCubic, inOutCubic, lerp } from '../lib/kit.js';
import { portraitLayout } from '../lib/showcase-portrait.js';
export const meta = { id: 'showcase', title: 'Showcase: the data visualisations, then the wall' };
const CAP = '../media/capture/';
export async function create({ canvas, params, shot, beats, img, json, W, H, portrait, film }) {
  await document.fonts.load('500 84px Newsreader'); await document.fonts.load('400 22px "IBM Plex Mono"');
  const cv = canvas(), g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
  const quay = params.mode === 'quay', ids = params.viz || ['viz-live-london', 'viz-data-viz-d', 'viz-algarve-map', 'viz-data-viz-a', 'viz-weather-map', 'viz-cyber-day'], V = {};
  for (const id of ids) { const j = await json(`${CAP}${id}.json`), im = await img(`${CAP}${id}.png`); V[id] = { im, host: new URL(j.url).host, box: j.bbox, focus: j.focus || j.bbox, s: im.naturalWidth / 1920 }; }
  const down = (beats?.downbeats || []).map((b) => b - shot.at), bt = (beats?.beats || []).map((b) => b - shot.at);
  const TAG = 8.644, tagline = String(params.tagline || 'Portugal · town by town · Independent').split(' · ');
  const A = ids.slice(0, 3), B = ids.slice(3, 9), WALL = ids.slice(0, 12);
  // a crop of the 2x capture around the figure's box, in the card's aspect, with a push (k 0..1) and a drift
  const crop = (id, a, k, dir = 1) => {
    const v = V[id], b = v.box, fo = v.focus, pad = 1.22; let cw, ch, cx, cy;
    if (fo.w / fo.h < a * 0.8 && b.w / b.h < a * 1.2) { // a tall figure (a map): fill the card with its width and pan down it
      cw = Math.min(1920, fo.w * 1.5); ch = cw / a; cx = fo.x + fo.w / 2; const top = fo.y + ch / 2, bot = fo.y + Math.max(fo.h, ch) - ch / 2; cy = lerp(top, bot, smooth(k));
      const z = 1 + 0.04 * k, w = cw / z, h = ch / z; cx = clamp(cx, w / 2, 1920 - w / 2); cy = clamp(cy, h / 2, 1080 - h / 2);
      return [(cx - w / 2) * v.s, (cy - h / 2) * v.s, w * v.s, h * v.s];
    }
    ch = Math.max(b.h * pad, b.w * pad / a); cw = ch * a; if (cw > 1920) { cw = 1920; ch = cw / a; }
    const z = 1 + 0.07 * k, w = cw / z, h = ch / z; cx = b.x + b.w / 2 + dir * 14 * (k - 0.5); cy = b.y + b.h / 2;
    cx = clamp(cx, w / 2, 1920 - w / 2); cy = clamp(cy, h / 2, 1080 - h / 2);
    return [(cx - w / 2) * v.s, (cy - h / 2) * v.s, w * v.s, h * v.s];
  };
  const shadow = (on) => { g.shadowColor = on ? 'rgba(60,40,10,.38)' : 'transparent'; g.shadowBlur = on ? 44 : 0; g.shadowOffsetY = on ? 18 : 0; };
  const chip = (text, x, y, size = 22) => {
    g.save(); shadow(false); g.font = `400 ${size}px "IBM Plex Mono",monospace`; const w = g.measureText(text).width + size * 1.1, h = size * 1.6;
    g.fillStyle = 'rgba(255,253,248,.96)'; g.strokeStyle = '#d8d4cb'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.stroke();
    g.fillStyle = '#121317'; g.textBaseline = 'middle'; g.fillText(text, x + size * 0.55, y + h / 2 + 1); g.restore();
  };
  const card = (id, x, y, w, h, k, dir, alpha = 1, sc = 1) => {
    g.save(); g.globalAlpha = alpha; g.translate(x + w / 2, y + h / 2); g.scale(sc, sc); g.translate(-w / 2, -h / 2);
    shadow(true); g.fillStyle = '#fffdf8'; g.beginPath(); g.roundRect(0, 0, w, h, 10); g.fill(); shadow(false);
    g.save(); g.beginPath(); g.roundRect(0, 0, w, h, 10); g.clip(); const [sx, sy, sw, sh] = crop(id, w / h, k, dir); g.drawImage(V[id].im, sx, sy, sw, sh, 0, 0, w, h);
    g.strokeStyle = 'rgba(18,19,23,.14)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); g.restore();
    chip(V[id].host, 16, h - 62, w > 1000 ? 24 : 20); g.restore();
  };
  const bg = (t) => {
    g.clearRect(0, 0, W, H); // transparent: the constant backdrop shows through
  };
  // a card that arrives with a slide and a dissolve and leaves the same way, overlapping its neighbours; no pops, no flashes
  const FADE = 0.5, life = (t, a, b) => smooth((t - a) / FADE) * (1 - smooth((t - (b - FADE)) / FADE));
  const show = (c, t, dir) => {
    const al = life(t, c.a, c.b); if (al <= 0.002) return; const k = clamp((t - c.a) / (c.b - c.a));
    const dx = (1 - outCubic((t - c.a) / 0.7)) * 150 * dir - smooth((t - (c.b - FADE)) / FADE) * 60 * dir;
    card(c.id, c.x + dx, c.y, c.w, c.h, k, dir, al, 1);
  };
  if (portrait) return portraitLayout({ g, W, H, shot, params, ids, V, quay, TAG, tagline, shadow, chip, life, FADE, film });
  if (quay) { // s19: calm visuals at the side while the four walk on the quay in the presenter window; dim as the window grows
    const grow = params.window?.grow || [72.75, 73.45], g0 = grow[0] - shot.at, g1 = grow[1] - shot.at;
    const main = [[ids[0], -0.6, 2.3], [ids[1], 1.8, 3.8], [ids[2], 3.3, 5.2]].map(([id, a, b]) => ({ id, a, b, x: 96, y: 150, w: 1120, h: 630 }));
    const side = [[ids[3], -0.6, 3.0], [ids[4], 2.5, 5.2]].map(([id, a, b]) => ({ id, a, b, x: 1330, y: 130, w: 470, h: 264 }));
    return {
      render(t) {
        t = clamp(t, 0, shot.dur); g.clearRect(0, 0, W, H);
        side.forEach((c, i) => show(c, t, -1)); main.forEach((c, i) => show(c, t, 1));
        const d = smooth((t - g0) / (g1 - g0)); // attention moves to the four: the visuals soften and dim
        if (d > 0) { g.fillStyle = `rgba(30,24,16,${(0.45 * d).toFixed(3)})`; g.fillRect(0, 0, W, H); }
      },
      dispose() {},
    };
  }
  const TW = 400, TH = 225, GP = 24, X0 = (W - 4 * TW - 3 * GP) / 2, Y0 = 156, WS = 6.2;
  const A_ = { x: 96, y: 150, w: 1160, h: 652 }, B_ = { x: 285, y: 122, w: 1350, h: 759 };
  const seq = [[ids[0], -0.6, 2.3, A_], [ids[1], 1.8, 4.1, A_], [ids[2], 3.6, 5.4, B_], [ids[3], 4.9, 6.7, B_]].map(([id, a, b, r]) => ({ id, a, b, ...r }));
  const tiles = WALL.map((id, i) => ({ id, c: i % 4, r: Math.floor(i / 4), at: WS + 0.2 + (i % 4) * 0.55 + Math.floor(i / 4) * 0.08 }));
  return {
    render(t) {
      t = clamp(t, 0, shot.dur); g.clearRect(0, 0, W, H);
      seq.forEach((c, i) => show(c, t, i % 2 ? -1 : 1));
      if (t > WS) {
        const e = inOutCubic((t - WS) / (TAG - WS)), sc = lerp(2.15, 1, e), fx = lerp(X0 + TW / 2, 960, e), fy = lerp(Y0 + TH / 2 + 60, 516, e);
        const dr = 1 - 0.015 * smooth((t - TAG) / 2.1);
        g.save(); g.translate(960, 540); g.scale(sc * dr, sc * dr); g.translate(-fx, -fy);
        for (const n of tiles) {
          const k = (t - n.at) / 0.9; if (k <= 0) continue; const a = outCubic(k), x = X0 + n.c * (TW + GP), y = Y0 + n.r * (TH + GP) + (1 - a) * 70;
          card(n.id, x, y, TW, TH, 0.45, 1, smooth(k * 1.4), lerp(0.94, 1, a));
        }
        g.restore();
      }
      // the tagline settles on the downbeat
      const tk = clamp((t - TAG) / 0.8);
      if (tk > 0) {
        const e = outCubic(tk), a = smooth(tk * 1.4);
        g.save(); g.globalAlpha = a; shadow(true); g.fillStyle = 'rgba(255,253,248,.96)'; g.fillRect(0, 425, W, 190); shadow(false); g.fillStyle = '#006600'; g.fillRect(0, 425, W, 6);
        g.font = '500 84px Newsreader,Georgia,serif'; g.textBaseline = 'alphabetic'; const dot = '  ·  ', ws = tagline.map((s) => g.measureText(s).width), wd = g.measureText(dot).width, tw = ws.reduce((x, y) => x + y, 0) + wd * (tagline.length - 1);
        g.translate(960, 535 + (1 - e) * 24); let x = -tw / 2;
        tagline.forEach((s, i) => { if (i) { g.fillStyle = '#006600'; g.fillText(dot, x, 30); x += wd; } g.fillStyle = '#121317'; g.fillText(s, x, 30); x += ws[i]; });
        g.restore();
      }
    },
    dispose() {},
  };
}
