// Portrait (1080x1920, the vertical cut) layout for the page scene: a tall phone-width browser card in the content zone
// under the presenter window, the real capture inside it, scrolled and zoomed to the highlighted part so the words read on
// a phone; the marker box, the source chip and the caption scaled up. Only used when ctx.portrait; landscape is untouched.
// Written for the PrompTugal.news showreel; original code (Apache-2.0).
import { browserCard, chip, localBeats, nextBeat, clamp, smooth, outExpo, inOutCubic, el } from './screens.js';

// zones (see the vertical brief): content x 60-960, the presenter window above y 830 on window shots and in the top right
// (to y 520) otherwise, subtitles from y 1440, Instagram's caption below 1580 (the card may run on under it, decoratively)
const X = 60, W = 920, BOTTOM = 1600, KEEP = 1320; // the highlight sits above KEEP (the chip and the subtitles are below)

// the calm scroll on the presenter shots: [cx, cy, scale] in page px, from and to (params.portrait.from/to override)
const PATHS = {
  now: { from: [960, 190, 1.45], to: [680, 567, 1.42] }, // the masthead, then the lead story and its mark
  newsroom: { from: [730, 470, 1.45], to: [910, 700, 1.45] }, // "The newsroom", then "run by AI agents under a named human operator"
};
// a narrower box where the measured one is wider than a phone card can read (same words, the first part of the block)
const BOX = { sources: { x: 374, y: 3632, w: 690, h: 330 } };
const MAX = { mark: 2.4, 'no-warning': 1.5, 'source-time': 1.55, sources: 1.3 };

export function pagePortrait(ctx, { rec, hl, im, pageH, CHIPS }) {
  const { root, params: p, shot } = ctx, pp = p.portrait || {};
  if (p.side === 'right') { // a presenter shot: the window is big above, the card fills the zone below it
    const top = 850, R = browserCard(root, { x: X, y: top, w: W, h: BOTTOM - top - 64, url: rec.url, pageSrc: im.src, pageH, big: true });
    const key = (p.shot || '').split('/').pop().split('.')[0], path = { ...(PATHS[key] || { from: [960, 300, 1.2], to: [960, 600, 1.2] }), ...pp };
    return {
      render(t, d) {
        t = clamp(t, 0, d);
        const k = smooth(t / d), kk = k * (2 - k) * 0.5 + k * 0.5, [a, b] = [path.from, path.to];
        const kx = 1 - Math.pow(1 - kk, 3); // across first, so the column's left edge stays in view on the way down
        R.cam(a[0] + (b[0] - a[0]) * kx, a[1] + (b[1] - a[1]) * kk, a[2] * Math.pow(b[2] / a[2], kk));
        const s = smooth(t / 1.6); R.tilt(-(4 - 3 * s), 2.2 - 1.5 * s, 0, 50);
      },
      dispose() {},
    };
  }
  const box = pp.box || BOX[p.highlight] || hl.box;
  // caption first (under the small window's row), then the card
  let cap = null;
  if (p.caption) {
    cap = el(root, 'div', { position: 'absolute', left: X + 'px', top: '560px', width: '900px', opacity: '0' });
    el(cap, 'div', { width: '72px', height: '7px', background: '#006600', borderRadius: '4px', marginBottom: '20px' });
    el(cap, 'div', { font: '500 66px/1.08 var(--serif)', color: '#121317', letterSpacing: '-.012em' }, p.caption.replace(/ · /g, ' · '));
  }
  const top = pp.top ?? (p.caption ? (p.caption.length > 24 ? 790 : 720) : 580), BAR = 64, CH = BOTTOM - top - BAR;
  const C = browserCard(root, { x: X, y: top, w: W, h: CH, url: rec.url || hl.url, pageSrc: im.src, pageH, big: true });
  // the marker, in the page layer so it moves with the page
  const pad = box.h < 30 ? 6 : 12, mx = box.x - pad, my = box.y - pad, mw = box.w + 2 * pad, mh = box.h + 2 * pad;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', 1920); svg.setAttribute('height', pageH); svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible';
  const fill = document.createElementNS(NS, 'rect'); fill.setAttribute('x', mx); fill.setAttribute('y', my); fill.setAttribute('width', mw); fill.setAttribute('height', mh); fill.setAttribute('rx', 10); fill.setAttribute('fill', 'rgba(0,102,0,.10)');
  const rr = Math.min(12, mh / 2), path = document.createElementNS(NS, 'path');
  path.setAttribute('d', `M${mx + rr},${my} H${mx + mw - rr} Q${mx + mw},${my} ${mx + mw},${my + rr} V${my + mh - rr} Q${mx + mw},${my + mh} ${mx + mw - rr},${my + mh} H${mx + rr} Q${mx},${my + mh} ${mx},${my + mh - rr} V${my + rr} Q${mx},${my} ${mx + rr},${my} H${mx + rr + 30}`);
  path.setAttribute('fill', 'none'); path.setAttribute('stroke', '#006600'); path.setAttribute('stroke-width', 8); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('pathLength', 1000); path.setAttribute('vector-effect', 'non-scaling-stroke');
  const halo = path.cloneNode(); halo.setAttribute('stroke', '#fffdf8'); halo.setAttribute('stroke-width', 15); halo.setAttribute('opacity', '.95');
  svg.append(fill, halo, path); C.layer.append(svg);
  const cd = CHIPS[p.highlight], ch = chip(C.stage, { ...cd, max: Math.min(cd.max || 40, 34) }); // shorter: it is scaled up
  const d0 = shot.dur, bs = localBeats(ctx.beats, shot, d0 + 1);
  const mStart = d0 < 3 ? 0.7 : nextBeat(bs, Math.min(0.5 * d0, 1.6) - 0.05), chipAt = nextBeat(bs, mStart + 0.3), capAt = nextBeat(bs, 0.2);
  // camera: the whole page width at the top, then in to the highlight, its centre placed mid-way down the readable part
  const sc0 = W / 1920, fit = Math.min(900 / (box.w + 40), ((KEEP - top - BAR) * 0.8) / box.h);
  const sc1 = clamp(fit, 1, pp.scale || MAX[p.highlight] || 2);
  const vy = top + BAR + CH / 2, ty = (top + BAR + KEEP) / 2;
  const c0 = { cx: 960, cy: CH / 2 / sc0 }, c1 = { cx: box.x + box.w / 2, cy: box.y + box.h / 2 + (vy - ty) / sc1 };
  const tScroll = mStart + 0.05;
  return {
    render(t, d) {
      t = clamp(t, 0, d);
      const k = inOutCubic(t / tScroll), drift = smooth((t - tScroll) / Math.max(0.5, d - tScroll));
      const sc = Math.exp(Math.log(sc0) + (Math.log(sc1) - Math.log(sc0)) * k) * (1 + 0.03 * drift);
      C.cam(c0.cx + (c1.cx - c0.cx) * k, c0.cy + (c1.cy - c0.cy) * k, sc);
      const s = smooth(t / 1.4); C.tilt(5 - 3.6 * s, 3 - 2 * s, 0, 8);
      const m = smooth((t - mStart) / 0.55);
      for (const q of [path, halo]) { q.setAttribute('stroke-dasharray', '1000'); q.setAttribute('stroke-dashoffset', (1000 * (1 - m)).toFixed(1)); }
      fill.setAttribute('opacity', smooth((t - mStart - 0.35) / 0.3));
      // the chip, scaled up for a phone, right-aligned to the content edge just above the subtitles
      const cp = outExpo((t - chipAt) / 0.6);
      ch.style.opacity = smooth((t - chipAt) / 0.3);
      ch.style.left = (960 - ch.offsetWidth) + 'px'; ch.style.top = (KEEP + 4) + 'px';
      ch.style.transform = `translateZ(40px) scale(${(1.4 * (0.88 + 0.12 * cp)).toFixed(3)}) translateY(${((1 - cp) * 14).toFixed(1)}px) rotate(-1.5deg)`;
      if (cap) { const a = outExpo((t - capAt) / 0.7); cap.style.opacity = smooth((t - capAt) / 0.5); cap.style.transform = `translateY(${((1 - a) * 24).toFixed(1)}px)`; }
    },
    dispose() {},
  };
}
