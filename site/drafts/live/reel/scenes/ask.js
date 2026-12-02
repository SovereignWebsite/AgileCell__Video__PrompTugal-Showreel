// s15: the Ask page typing, played frame-exact from the real capture (ask/frames/%05d.png, 30 fps, frame = floor(t*30)+1,
// clamped to the last) on a floating card that zooms to the input box as the text is typed. Title chip: the page's own name.
// Original code for the PrompTugal.news showreel (Apache-2.0).
import { backdrop, browserCard, localBeats, nextBeat, clamp, smooth, outExpo, outBack, inOutCubic, el } from '../lib/screens.js';
export const meta = { id: 'ask', title: 'Ask page typing' };
export async function create(ctx) {
  const { root, params: p, shot, json, img, seed } = ctx;
  const rec = await json('../' + p.record), N = 144, fr = (n) => '../' + p.frames + String(n).padStart(5, '0') + '.png';
  const first = await img(fr(1));
  root.style.background = '#f6f3ec';
  backdrop(root, seed, 300, 120);
  const typed = p.typed !== false, CW = 1500, CH = 660, CX = 210, CY = 170;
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
      // typed: from the whole page in to the input box (type at 40 px or more on screen); untyped: in to the panel and its chips
      const k = inOutCubic((t - 0.2) / (typed ? 1.3 : 1.6)), sc0 = CW / 1920, sc1 = typed ? 2.55 : 1.55;
      const sc = Math.exp(Math.log(sc0) + (Math.log(sc1) - Math.log(sc0)) * k);
      const ex = typed ? [1700, 975] : [1700, 520];
      C.cam(960 + (ex[0] - 960) * k, 540 + (ex[1] - 540) * k, sc);
      const s = smooth(t / 1.6); C.tilt(-7 + 4.6 * s, 3 - 1.8 * s, 0, 92);
      const a = outBack((t - 0.2) / 0.5, 1.4);
      chipEl.style.opacity = clamp((t - 0.2) / 0.1); chipEl.style.left = (CX + CW - 360) + 'px'; chipEl.style.top = (CY - 28 + (1 - a) * 18) + 'px';
      chipEl.style.transform = `translateZ(50px) scale(${(0.7 + 0.3 * a).toFixed(3)}) rotate(1.2deg)`;
    },
    dispose() {},
  };
}
