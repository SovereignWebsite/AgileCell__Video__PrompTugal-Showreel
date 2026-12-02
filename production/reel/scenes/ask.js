// s15: the Ask page typing, played frame-exact from the real capture (ask/frames/%05d.png, 30 fps, frame = floor(t*30)+1,
// clamped to the last) on a floating card that zooms to the input box as the text is typed. Title chip: the page's own name.
// Original code for the PrompTugal.news showreel (Apache-2.0).
import { browserCard, localBeats, nextBeat, clamp, smooth, outExpo, outBack, inOutCubic, el } from '../lib/screens.js';
import { askPortrait } from '../lib/ask-portrait.js';
export const meta = { id: 'ask', title: 'Ask page typing' };
export async function create(ctx) {
  const { root, params: p, shot, json, img, seed } = ctx;
  const rec = await json('../' + p.record), N = 144, fr = (n) => '../' + p.frames + String(n).padStart(5, '0') + '.png';
  const first = await img(fr(1));
  if (ctx.portrait) return askPortrait(ctx, { rec, first, fr, N }); // the vertical cut (lib/ask-portrait.js)
  const typed = p.typed !== false, right = p.side === 'right', CW = right ? 944 : 1180, CH = right ? 684 : 660, CX = right ? 880 : 96, CY = right ? 110 : 130;
  const C = browserCard(root, { x: CX, y: CY, w: CW, h: CH, url: rec.url, pageSrc: first.src, pageW: 1920, pageH: 1080 });
  const pageImg = C.layer.querySelector('img');
  const chipEl = el(C.stage, 'div', { position: 'absolute', left: '0', top: '0', padding: '14px 26px', borderRadius: '999px', background: '#fffdf8', border: '2px solid #006600', boxShadow: '0 14px 30px -10px rgba(0,60,0,.35), 0 3px 8px rgba(18,19,23,.12)', font: '500 36px/1 var(--serif)', color: '#121317', whiteSpace: 'nowrap', opacity: '0' }, 'Ask the newsroom');
  const box = { x: 1535, y: 968, w: 319, h: 44 }; // the input box on the capture (ask.json input_box)
  let last = 0;
  return {
    async render(t, d) {
      t = clamp(t, 0, d);
      const n = typed ? Math.max(1, Math.min(N, Math.floor(t * 30) + 1)) : 1;
      if (n !== last) { const im = await img(fr(n)); pageImg.src = im.src; await pageImg.decode().catch(() => {}); last = n; }
      // camera: whole page first, then in to the lower right where the box sits, easing with the typing
      let sc, cxy;
      if (right) { // calm push over the panel and its own suggestion chips
        const k = smooth(t / d), a0 = 0.62, a1 = 0.95; sc = a0 + (a1 - a0) * k; cxy = [1150 + 246 * k, 540 - 20 * k];
      } else {
        const k = inOutCubic((t - 0.2) / (typed ? 1.3 : 1.6)), sc0 = CW / 1920, sc1 = typed ? 2.55 : 1.55;
        sc = Math.exp(Math.log(sc0) + (Math.log(sc1) - Math.log(sc0)) * k);
        const ex = typed ? [1700, 975] : [1700, 520]; cxy = [960 + (ex[0] - 960) * k, 540 + (ex[1] - 540) * k];
      }
      C.cam(cxy[0], cxy[1], sc);
      const s = smooth(t / 1.6); C.tilt(right ? -(7 - 4.5 * s) : -7 + 4.6 * s, 3 - 1.8 * s, 0, 92);
      const a = outExpo((t - 0.15) / 0.6);
      chipEl.style.opacity = smooth((t - 0.1) / 0.4); chipEl.style.left = (right ? CX - 40 : CX + CW - 440) + 'px'; chipEl.style.top = ((right ? CY + 66 : CY - 28) + (1 - a) * 18) + 'px';
      chipEl.style.transform = `translateZ(50px) scale(${(0.92 + 0.08 * a).toFixed(3)}) rotate(1.2deg)`;
    },
    dispose() {},
  };
}
