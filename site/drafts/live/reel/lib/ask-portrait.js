// Portrait (1080x1920, the vertical cut) layout for the ask scene: the Ask panel of the real capture (x 1520-1920 of the
// 1920x1080 frames) fills a phone-width card at about 2.2x, so its own words read on a phone. s14 (presenter shot): a calm
// scroll down the panel under the big window. s15: from the panel down and in to the input box as it is typed.
// Only used when ctx.portrait; landscape is untouched. Original code for the PrompTugal.news showreel (Apache-2.0).
import { browserCard, clamp, smooth, outExpo, inOutCubic, el } from './screens.js';

export function askPortrait(ctx, { rec, first, fr, N }) {
  const { root, params: p, img } = ctx;
  const typed = p.typed !== false, right = p.side === 'right';
  const X = 60, W = 920, top = right ? 850 : 610, bottom = right ? 1600 : 1420, BAR = 64;
  const C = browserCard(root, { x: X, y: top, w: W, h: bottom - top - BAR, url: rec.url, pageSrc: first.src, pageW: 1920, pageH: 1080, big: true });
  const pageImg = C.layer.querySelector('img');
  const chipEl = el(C.stage, 'div', { position: 'absolute', left: '0', top: '0', padding: '16px 30px', borderRadius: '999px', background: '#fffdf8', border: '2.5px solid #006600', boxShadow: '0 14px 30px -10px rgba(0,60,0,.35), 0 3px 8px rgba(18,19,23,.12)', font: '500 44px/1 var(--serif)', color: '#121317', whiteSpace: 'nowrap', opacity: '0' }, 'Ask the newsroom');
  let last = 0;
  return {
    async render(t, d) {
      t = clamp(t, 0, d);
      const n = typed ? Math.max(1, Math.min(N, Math.floor(t * 30) + 1)) : 1;
      if (n !== last) { const im = await img(fr(n)); pageImg.src = im.src; await pageImg.decode().catch(() => {}); last = n; }
      let sc, cx, cy;
      if (right) { // down the panel: its title and what it does, then its own suggested questions
        const k = smooth(t / d), kk = k * (2 - k) * 0.5 + k * 0.5; sc = 2.15 + 0.12 * kk; cx = 1720; cy = 235 + 190 * kk;
      } else { // the panel (its suggested questions), then down and in to the input box at the foot of the panel
        const k = inOutCubic((t - 0.2) / 1.4), s0 = 1.6, s1 = 2.28; sc = Math.exp(Math.log(s0) + (Math.log(s1) - Math.log(s0)) * k);
        cx = 1720; cy = 520 + (1080 - 520) * k; // the camera clamps at the page's foot
      }
      C.cam(cx, cy, sc);
      const s = smooth(t / 1.6); C.tilt(-(4 - 3 * s), 2.2 - 1.5 * s, 0, 50);
      const a = outExpo((t - 0.15) / 0.6);
      chipEl.style.opacity = smooth((t - 0.1) / 0.4); chipEl.style.left = (960 - chipEl.offsetWidth) + 'px'; chipEl.style.top = (top - (right ? 44 : 70) + (1 - a) * 16) + 'px';
      chipEl.style.transform = `translateZ(50px) scale(${(0.92 + 0.08 * a).toFixed(3)}) rotate(1.2deg)`;
    },
    dispose() {},
  };
}
