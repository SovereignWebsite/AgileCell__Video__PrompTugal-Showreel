// s18 finale: the farmer says "Portugal, vila a vila" and the harvester "PrompTugal ponto news" (lips on the voice, frame =
// film time - line start + clip time), then cuts on every beat through the accordion player, the dancer and the couple, and
// a 2x2 of the four presenters with the wordmark landing on the downbeat at 76.12 s. Drawn on one canvas from the clip
// JPEGs (top 32 px cropped, warm grade). Deterministic in t.
import { clamp, smooth, outExpo, outBack, lerp } from '../lib/kit.js';
export const meta = { id: 'finale', title: 'Finale: the line, the cuts, the wall of four' };
export async function create({ canvas, params, shot, beats, img, W, H }) {
  await document.fonts.load('600 150px Newsreader'); await document.fonts.load('400 20px "IBM Plex Mono"');
  const cv = canvas(), g = cv.getContext('2d'), C = params.clips, fps = 24;
  const DOWN = params.wordmarkAt || 76.12, bts = (beats?.beats || []).filter((b) => b >= shot.at - 0.1 && b <= shot.at + shot.dur);
  const O = shot.at - 69.65; // the plan below was timed with the shot at 69.65 s; O moves it with the edit
  const CUT = 32, [S1, S2] = params.speakers, FOUR = params.four, DOWN2 = params.wordmarkAt || DOWN;
  const N = {}; // frame counts, found by probing the first request that fails (clips are about 95 to 217 frames)
  const count = { [S1.clip]: 95, [S2.clip]: 95, [FOUR.farmer]: 217, [FOUR.farmwoman]: 193, [FOUR.fisherman]: 217, [FOUR.harvester]: 169 };
  const plan = [
    { a: 0, b: 75.04 + O, clip: S2.clip, at: (f) => (f - S2.at), pre: S1 },
    { a: 75.04 + O, b: 75.58 + O, clip: FOUR.farmwoman, at: (f) => f - (75.04 + O) + 5.0 },
    { a: 75.58 + O, b: DOWN2, clip: FOUR.fisherman, at: (f) => f - (75.58 + O) + 7.0 },
  ];
  void N;
  const frameOf = (clip, ct) => Math.max(1, Math.min(count[clip], Math.floor(ct * fps) + 1));
  const get = (clip, n) => img(`../${clip}/${String(n).padStart(5, '0')}.jpg`).catch(() => null);
  // grid: each presenter plays from a silent-looking stretch (clip time offsets chosen by eye in the stills)
  const GRID = [[FOUR.farmer, 1.0], [FOUR.farmwoman, 5.0], [FOUR.fisherman, 6.5], [FOUR.harvester, 1.0]];
  const draw = (im, x, y, w, h, zoom = 1, ox = 0.5, oy = 0.4) => {
    if (!im) return; const sw = 1280, sh = 720 - CUT, ar = w / h; let cw = sw / zoom, ch = cw / ar; if (ch > sh / zoom) { ch = sh / zoom; cw = ch * ar; }
    const cx = clamp((sw - cw) * ox, 0, sw - cw), cy = CUT + clamp((sh - ch) * oy, 0, sh - ch);
    g.drawImage(im, cx, cy, cw, ch, x, y, w, h);
  };
  const grade = (x, y, w, h) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const r = g.createRadialGradient(x + w * .6, y + h * .3, 0, x + w * .5, y + h * .5, Math.max(w, h) * .75);
    r.addColorStop(0, 'rgba(243,182,72,.10)'); r.addColorStop(.55, 'rgba(18,19,23,0)'); r.addColorStop(1, 'rgba(18,19,23,.38)');
    g.globalCompositeOperation = 'multiply'; g.fillStyle = r; g.fillRect(x, y, w, h); g.restore();
  };
  const since = (f) => { let a = null; for (const b of bts) if (b <= f + 1e-6) a = b; return a == null ? 9 : f - a; };
  return {
    async render(t) {
      t = clamp(t, 0, shot.dur); const f = shot.at + t;
      g.fillStyle = '#121317'; g.fillRect(0, 0, W, H);
      if (f < DOWN) {
        const seg = f < S2.at ? { a: 0, b: S2.at, clip: S1.clip, at: (x) => x - S1.at } : (plan.find((p) => f >= (p.a || shot.at) && f < p.b) || plan[plan.length - 1]);
        const segA = seg.a || shot.at, im = await get(seg.clip, frameOf(seg.clip, seg.at(f)));
        const bs = since(f), local = f - segA, cutaway = seg.clip === FOUR.farmwoman || seg.clip === FOUR.fisherman;
        // slow push over the segment, a small punch on each beat (anticipation: none, the hit lands on the beat)
        const punch = 0.022 * Math.max(0, 1 - bs / 0.22), s = 1 + (cutaway ? 0.1 * (1 - smooth(local / 0.5)) : 0.05 * smooth((f - segA) / 3)) + punch;
        draw(im, 0, 0, W, H, s, 0.5, 0.35); grade(0, 0, W, H);
        const fa = Math.max(0, 1 - local / 0.12) * (segA > shot.at && f >= 75.0 + O ? 0.22 : 0) + (plan.some((p) => p.a && Math.abs(f - p.a) < 0.3) ? 0 : 0.07 * Math.max(0, 1 - bs / 0.12));
        if (fa > 0) { g.fillStyle = `rgba(246,243,236,${fa.toFixed(3)})`; g.fillRect(0, 0, W, H); }
        if (f >= DOWN - 0.12) { g.fillStyle = `rgba(246,243,236,${((f - DOWN + 0.12) * 0).toFixed(2)})`; }
      } else {
        const lt = f - DOWN, cw = 624, ch = 351, gp = 16, x0 = (W - 2 * cw - gp) / 2, y0 = 156;
        g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, W, H);
        const bg = g.createRadialGradient(W * .7, H * .2, 0, W * .5, H * .5, 1200); bg.addColorStop(0, '#fbe9c4'); bg.addColorStop(1, '#ece7da'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 4; i++) {
          const [id, off] = GRID[i], c = i % 2, r = Math.floor(i / 2), k = outExpo((lt - i * 0.07) / 0.35);
          const bs = since(f), pu = 1 + 0.012 * Math.max(0, 1 - bs / 0.2) * (lt > 0.3 ? 1 : 0);
          const im = await get(id, frameOf(id, off + lt)); const cx = x0 + c * (cw + gp) + cw / 2, cy = y0 + r * (ch + gp) + ch / 2;
          const sc = lerp(1.25, 1, k) * pu; g.save(); g.globalAlpha = clamp(k * 3);
          g.translate(cx, cy); g.scale(sc, sc); g.shadowColor = 'rgba(60,40,10,.4)'; g.shadowBlur = 36; g.shadowOffsetY = 14;
          g.fillStyle = '#fffdf8'; g.fillRect(-cw / 2 - 4, -ch / 2 - 4, cw + 8, ch + 8); g.shadowColor = 'transparent';
          draw(im, -cw / 2, -ch / 2, cw, ch, 1.15, 0.5, 0.3); grade(-cw / 2, -ch / 2, cw, ch); g.restore();
        }
        // wordmark on the downbeat
        const k = lt / 0.6, a = clamp(k * 5), sc = lerp(1.2, 1, outExpo(k)) * (1 + 0.02 * Math.max(0, 1 - since(f) / 0.2) * (lt > 0.3 ? 1 : 0));
        g.save(); g.globalAlpha = a; g.translate(W / 2, 515); g.scale(sc, sc);
        g.font = '600 150px Newsreader, Georgia, serif'; g.textBaseline = 'alphabetic';
        const wa = g.measureText('PrompTugal').width, wb = g.measureText('.').width, wc = g.measureText('news').width, tw = wa + wb + wc;
        g.shadowColor = 'rgba(60,40,10,.4)'; g.shadowBlur = 50; g.shadowOffsetY = 18; g.fillStyle = 'rgba(255,253,248,.97)'; g.fillRect(-tw / 2 - 60, -105, tw + 120, 210);
        g.shadowColor = 'transparent'; g.fillStyle = '#006600'; g.fillRect(-tw / 2 - 60, -105, tw + 120, 7);
        g.fillStyle = '#121317'; g.textAlign = 'left'; g.fillText('PrompTugal', -tw / 2, 42); g.fillStyle = '#006600'; g.fillText('.', -tw / 2 + wa, 42); g.fillStyle = '#121317'; g.fillText('news', -tw / 2 + wa + wb, 42);
        g.restore();
        const fl = Math.max(0, 1 - lt / 0.14) * 0.3, ft = since(f) < 0.12 && lt > 0.3 ? 0.06 : 0;
        if (fl + ft > 0) { g.fillStyle = `rgba(251,227,168,${(fl + ft).toFixed(3)})`; g.fillRect(0, 0, W, H); }
        void outBack;
      }
    },
    dispose() {},
  };
}
