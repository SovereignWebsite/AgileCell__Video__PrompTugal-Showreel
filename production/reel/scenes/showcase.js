// s03 showcase: the best data visualisations of promptugal.news and its sister sites, each a real capture (production/capture/viz.mjs,
// 2x PNGs in media/capture/viz-<name>.png, cropped to the figure's own box, never redrawn), cut on the beats: first on smaller cards
// left of the presenter window, then full-size on every beat, then a wall that assembles column by column while the camera pulls
// back, and the tagline on the downbeat at 8.644 s local (22.16 film). Flashes: soft, downbeats only. Deterministic in t.
import { clamp, smooth, outExpo, outCubic, lerp } from '../lib/kit.js';
export const meta = { id: 'showcase', title: 'Showcase: the data visualisations, then the wall' };
const CAP = '../media/capture/';
export async function create({ canvas, params, shot, beats, img, json, W, H }) {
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
    g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, W, H); const r = g.createRadialGradient(W * .72, H * .15, 0, W * .5, H * .5, 1300);
    r.addColorStop(0, '#fbe6bb'); r.addColorStop(.5, '#f6f3ec'); r.addColorStop(1, '#ece7da'); g.fillStyle = r; g.fillRect(0, 0, W, H);
  };
  if (quay) { // s19: calm visuals at the side while the four walk on the quay in the presenter window; dim as the window grows
    const grow = params.window?.grow || [72.75, 73.45], g0 = grow[0] - shot.at, g1 = grow[1] - shot.at, STEP = 1.079;
    const main = ids.slice(0, 4), side = ids.slice(2, 6);
    return {
      render(t) {
        t = clamp(t, 0, shot.dur); bg(t);
        const i = Math.min(main.length - 1, Math.floor(t / STEP)), k = (t - i * STEP) / STEP, sl = i ? outExpo((t - i * STEP) / 0.35) : 1, dir = i % 2 ? -1 : 1;
        // upper right: a small card that changes half a step after the main one (the presenter window's corner stays clear)
        const j = Math.min(side.length - 1, Math.floor((t + STEP / 2) / STEP)), kj = ((t + STEP / 2) - j * STEP) / STEP;
        card(side[j], 1330, 130, 470, 264, clamp(kj), -dir, 0.95, 1);
        if (i) card(main[i - 1], 96, 150, 1120, 630, 1, -dir, 1 - 0.5 * sl, 1 - 0.03 * sl);
        card(main[i], 96 + dir * (1 - sl) * 400, 150, 1120, 630, clamp(k), dir, clamp(sl * 3 + 0.0001, 0, 1), 1 + 0.01 * Math.max(0, 1 - (t % 0.5395) / 0.2));
        const d = smooth((t - g0) / (g1 - g0)); // attention moves to the four
        if (d > 0) { g.fillStyle = `rgba(30,24,16,${(0.6 * d).toFixed(3)})`; g.fillRect(0, 0, W, H); }
      },
      dispose() {},
    };
  }
  // the sequence of cards: [id, from, to, x, y, w, h]
  const seq = [];
  A.forEach((id, i) => seq.push({ id, a: i * 1.079, b: (i + 1) * 1.079, x: 96, y: 150, w: 1160, h: 652 }));
  B.forEach((id, i) => seq.push({ id, a: 3.238 + i * 0.539, b: 3.238 + (i + 1) * 0.539, x: 285, y: 122, w: 1350, h: 759 }));
  const TW = 400, TH = 225, GP = 24, X0 = (W - 4 * TW - 3 * GP) / 2, Y0 = 156;
  const tiles = WALL.map((id, i) => ({ id, c: i % 4, r: Math.floor(i / 4), at: 6.484 + (i % 4) * 0.539 + Math.floor(i / 4) * 0.06 }));
  return {
    render(t) {
      t = clamp(t, 0, shot.dur); bg(t);
      if (t < 6.484) {
        // the card playing, with the previous card still under it while the new one slides in
        let ci = seq.findIndex((s) => t >= s.a && t < s.b); if (ci < 0) ci = t < 0 ? 0 : seq.length - 1;
        const s = seq[ci], p = ci > 0 ? seq[ci - 1] : null, dir = ci % 2 ? -1 : 1, sl = ci > 0 ? outExpo((t - s.a) / 0.3) : 1;
        if (p && sl < 1) card(p.id, p.x, p.y, p.w, p.h, 1, -dir, 1 - 0.4 * sl, 1 - 0.03 * sl);
        const bs = bt.filter((b) => b <= t).pop() ?? 0, punch = 1 + 0.012 * Math.max(0, 1 - (t - bs) / 0.2);
        card(s.id, s.x + dir * (1 - sl) * 420, s.y, s.w, s.h, clamp((t - s.a) / (s.b - s.a)), dir, clamp(sl * 3 + 0.0001, 0, 1), punch);
      } else {
        const cam = clamp((t - 6.484) / (TAG - 6.484)), e = outCubic(cam), sc = lerp(2.15, 1, e), fx = lerp(X0 + TW / 2, 960, e), fy = lerp(Y0 + TH / 2 + 60, 516, e);
        const dr = 1 - 0.015 * smooth((t - TAG) / 2.1);
        g.save(); g.translate(960, 540); g.scale(sc * dr, sc * dr); g.translate(-fx, -fy);
        for (const n of tiles) {
          const k = (t - n.at) / 0.5; if (k <= 0) continue; const a = outExpo(k), x = X0 + n.c * (TW + GP), y = Y0 + n.r * (TH + GP) + (1 - a) * 140, s = lerp(0.82, 1, a);
          card(n.id, x, y, TW, TH, 0.45, 1, clamp(k * 4), s);
        }
        g.restore();
      }
      // soft sun flash on downbeats only (at most one every 2.16 s)
      let f = 0; for (const d of down) { const a = t - d; if (d > 0.05 && a >= 0 && a < 0.16) f = Math.max(f, 1 - a / 0.16); }
      if (f > 0) { g.fillStyle = `rgba(251,227,168,${(f * 0.2).toFixed(3)})`; g.fillRect(0, 0, W, H); }
      // the tagline on the downbeat
      const tk = (t - TAG) / 0.5;
      if (tk > 0) {
        g.fillStyle = `rgba(246,243,236,${(smooth(tk) * 0.32).toFixed(3)})`; g.fillRect(0, 0, W, H);
        const a = clamp(tk * 5), ea = outExpo(tk * 1.4), half = 960 * ea;
        g.save(); g.beginPath(); g.rect(960 - half, 425, half * 2, 190); g.clip(); g.globalAlpha = a;
        shadow(true); g.fillStyle = 'rgba(255,253,248,.96)'; g.fillRect(0, 425, W, 190); shadow(false); g.fillStyle = '#006600'; g.fillRect(0, 425, W, 6);
        g.font = '500 84px Newsreader,Georgia,serif'; g.textBaseline = 'alphabetic'; const dot = '  ·  ', ws = tagline.map((s) => g.measureText(s).width), wd = g.measureText(dot).width, tw = ws.reduce((x, y) => x + y, 0) + wd * (tagline.length - 1);
        g.translate(960, 535 + (1 - outExpo(tk)) * 40); const sc = lerp(1.15, 1, outExpo(tk)); g.scale(sc, sc); let x = -tw / 2;
        tagline.forEach((s, i) => { if (i) { g.fillStyle = '#006600'; g.fillText(dot, x, 30); x += wd; } g.fillStyle = '#121317'; g.fillText(s, x, 30); x += ws[i]; });
        g.restore();
      }
    },
    dispose() {},
  };
}
