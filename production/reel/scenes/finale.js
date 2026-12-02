// s18 finale (v0.4): the farmer speaks on a large framed card over the constant backdrop (lips on the voice: frame =
// (film - clip start) x 24 + 1 of the H1 line), then the card glides into the first slot of a 2x2 while the farmwoman, the
// fisherman and the harvester arrive as cards one after another (slide up and dissolve), and the wordmark settles over the
// four on the downbeat (params.wordmarkAt). Transparent canvas, no flashes, only slow eased moves. Deterministic in t.
import { clamp, smooth, outCubic, inOutCubic, lerp } from '../lib/kit.js';
export const meta = { id: 'finale', title: 'Finale: the farmer, the four, the wordmark' };
export async function create({ canvas, params, shot, img, W, H, portrait, film }) {
  await document.fonts.load('600 150px Newsreader');
  const cv = canvas(), vis = cv.getContext('2d'), off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height; // draw off screen, show only finished frames (no half-drawn flicker)
  const g = off.getContext('2d'), fps = 24, CUT = 32;
  const S1 = params.speakers[0], FOUR = params.four, WM = params.wordmarkAt;
  const count = { [S1.clip]: 121, [FOUR.farmer]: 217, [FOUR.farmwoman]: 176, [FOUR.fisherman]: 217, [FOUR.harvester]: 169 };
  const get = (clip, ct) => img(`../${clip}/${String(Math.max(1, Math.min(count[clip] ?? 95, Math.floor(ct * fps) + 1))).padStart(5, '0')}.jpg`).catch(() => null);
  // portrait (1080x1920): the farmer speaks in exactly the presenter window's big rect (the live page plays him there), and
  // the 2x2 fills the tall content zone (x 60-960, y 262-1432) with tall cells, each framed on its presenter's face
  const P = portrait, BIG = P ? (film?.pip?.big || [60, 300, 960, 540]) : [288, 52, 1344, 756];
  const cw = P ? 442 : 624, ch = P ? 577 : 351, gp = 16, x0 = P ? 60 : (W - 2 * cw - gp) / 2, y0 = P ? 262 : 156;
  let WZ = 1; if (P) { const m = document.createElement('canvas').getContext('2d'); m.font = '600 150px Newsreader, Georgia, serif'; WZ = Math.min(1, 800 / m.measureText('PrompTugal.news').width); }
  const OX = P ? { [FOUR.farmer]: 0.37, [FOUR.farmwoman]: 0.85, [FOUR.fisherman]: 0.27, [FOUR.harvester]: 0.78 } : {};
  const WMX = P ? x0 + cw + gp / 2 : W / 2, WMY = P ? y0 + ch + gp / 2 : 515;
  const slot = (i) => [x0 + (i % 2) * (cw + gp), y0 + Math.floor(i / 2) * (ch + gp), cw, ch];
  const T1 = 65.33 - 61.018, ARR = [0, 65.87 - 61.018, 66.41 - 61.018, 66.95 - 61.018]; // timed from the shot start (it began at 61.018 s when this was set)
  const GRID = [[FOUR.farmer, 1.0], [FOUR.farmwoman, 5.0], [FOUR.fisherman, 5.8], [FOUR.harvester, 1.0]];
  const draw = (im, w, h, zoom, oy = 0.4, ox = 0.5) => {
    if (!im) return; const sw = 1280, sh = 720 - CUT, ar = w / h; let cw2 = sw / zoom, ch2 = cw2 / ar; if (ch2 > sh / zoom) { ch2 = sh / zoom; cw2 = ch2 * ar; }
    g.drawImage(im, (sw - cw2) * ox, CUT + (sh - ch2) * oy, cw2, ch2, 0, 0, w, h);
  };
  // one framed clip card: rect [x, y, w, h], alpha, scale, and the two images to dissolve between
  const card = (r, a, sc, imA, zA, imB, mix, zB, oxA = 0.5, oxB = 0.5) => {
    const [x, y, w, h] = r; if (a <= 0) return;
    g.save(); g.globalAlpha = a; g.translate(x + w / 2, y + h / 2); g.scale(sc, sc); g.translate(-w / 2, -h / 2);
    g.shadowColor = 'rgba(60,40,10,.38)'; g.shadowBlur = 46; g.shadowOffsetY = 18; g.fillStyle = '#fffdf8'; g.beginPath(); g.roundRect(-6, -6, w + 12, h + 12, 14); g.fill(); g.shadowColor = 'transparent';
    g.save(); g.beginPath(); g.roundRect(0, 0, w, h, 9); g.clip();
    draw(imA, w, h, zA, 0.4, oxA); if (imB && mix > 0) { g.globalAlpha = a * mix; draw(imB, w, h, zB, 0.4, oxB); g.globalAlpha = a; }
    const r2 = g.createRadialGradient(w * .6, h * .3, 0, w * .5, h * .5, Math.max(w, h) * .75); r2.addColorStop(0, 'rgba(243,182,72,.08)'); r2.addColorStop(.55, 'rgba(18,19,23,0)'); r2.addColorStop(1, 'rgba(18,19,23,.3)');
    g.globalCompositeOperation = 'multiply'; g.fillStyle = r2; g.fillRect(0, 0, w, h); g.restore(); g.restore();
  };
  return {
    async render(t) {
      t = clamp(t, 0, shot.dur); const f = shot.at + t; g.clearRect(0, 0, W, H);
      const push = (k) => 1 + 0.035 * smooth(k);
      // farmer: big, then gliding into slot 0 and dissolving to his portrait clip
      const m = inOutCubic((t - T1) / 0.9), r = BIG.map((v, i) => lerp(v, slot(0)[i], m));
      // live page: while he speaks the film's presenter window plays his clip in exactly this place (smooth video, no
      // frame grabs); this card takes over when he glides into the collage
      const LIVE = document.documentElement.dataset.live === '1';
      if (!(LIVE && t < T1)) {
        const fa = LIVE ? null : await get(S1.clip, f - S1.at), fb = await get(FOUR.farmer, GRID[0][1] + Math.max(0, t - T1));
        const ox = OX[FOUR.farmer] ?? 0.5;
        if (LIVE) card(r, 1, 1, fb, 1.1, null, 0, 1, ox); else card(r, 1, 1, fa, push(t / T1), fb, smooth((t - T1) / 0.7), 1.1, ox, ox);
      }
      for (let i = 1; i < 4; i++) {
        const k = (t - ARR[i]) / 0.8; if (k <= 0) continue; const e = outCubic(k), [id, off] = GRID[i], im = await get(id, off + (t - ARR[i]));
        const [sx, sy, sw, sh] = slot(i); card([sx, sy + (1 - e) * 70, sw, sh], smooth(k * 1.6), lerp(0.95, 1, e), im, 1.12, null, 0, 1, OX[id] ?? 0.5);
      }
      // wordmark settles on the downbeat
      const lt = f - WM;
      if (lt > -0.05) {
        const k = clamp(lt / 0.9), e = outCubic(k), a = smooth(k * 1.5), sc = lerp(1.05, 1, e);
        g.save(); g.globalAlpha = a; g.translate(WMX, WMY + (1 - e) * 24); g.scale(sc * WZ, sc * WZ);
        g.font = '600 150px Newsreader, Georgia, serif'; g.textBaseline = 'alphabetic';
        const wa = g.measureText('PrompTugal').width, wb = g.measureText('.').width, wc = g.measureText('news').width, tw = wa + wb + wc;
        g.shadowColor = 'rgba(60,40,10,.4)'; g.shadowBlur = 50; g.shadowOffsetY = 18; g.fillStyle = 'rgba(255,253,248,.97)'; g.fillRect(-tw / 2 - 60, -105, tw + 120, 210);
        g.shadowColor = 'transparent'; g.fillStyle = '#006600'; g.fillRect(-tw / 2 - 60, -105, tw + 120, 7);
        g.fillStyle = '#121317'; g.textAlign = 'left'; g.fillText('PrompTugal', -tw / 2, 42); g.fillStyle = '#006600'; g.fillText('.', -tw / 2 + wa, 42); g.fillStyle = '#121317'; g.fillText('news', -tw / 2 + wa + wb, 42);
        g.restore();
      }
      vis.clearRect(0, 0, W, H); vis.drawImage(off, 0, 0);
    },
    dispose() {},
  };
}
