// A real full-page capture shown as itself on a floating browser card: gentle 3D tilt that settles, an eased scroll from
// the top to the highlighted part, a green marker box drawn on around it, a source chip and (if params.caption) a caption.
// Highlight boxes come from the capture records or from ../media/capture/boxes.json (measured live, Playwright 1920x1080).
// Written for the PrompTugal.news showreel; original code (Apache-2.0).
import { browserCard, chip, localBeats, nextBeat, clamp, smooth, outExpo, outBack, inOutCubic, el } from '../lib/screens.js';
import { pagePortrait } from '../lib/page-portrait.js';
export const meta = { id: 'page', title: 'Live page with highlight' };

// per highlight: where the words live (live URLs), and the chip (real hrefs read from the live HTML)
const CHIPS = {
  'source-time': { host: 'www.ipma.pt', path: '/en/otempo/obs.superficie/', note: 'reading of 1 Dec 2026, 17:00 UTC' },
  'no-warning': { host: 'www.ipma.pt', path: '/en/otempo/prev-sam/' },
  mark: { host: 'eurohpc-ju.europa.eu', path: '/eurohpc-joint-undertaking-launches-ai-gigafactories-call-2026-07-30_en', max: 44 },
  sources: { host: 'ec.europa.eu', path: '/eurostat/databrowser/view/isoc_eb_ai/default/table', max: 50 },
  heading: { host: 'promptugal.news', path: '/newsletter/index.html' },
};

export async function create(ctx) {
  const { root, params: p, shot, json, img, seed } = ctx;
  const boxes = await json('../media/capture/boxes.json');
  const hl = boxes[p.highlight];
  // the weather map capture has no such line; the line is on the weather front page (checker, no-warning-no-risk)
  const src = hl.image && !(p.shot || '').includes(hl.image.split('/').pop().split('.')[0]) && p.highlight === 'no-warning' ? hl.image : p.shot;
  const rec = src === p.shot ? await json('../' + p.record) : await json('../media/capture/' + src.split('/').pop().replace('.full.png', '.json'));
  const im = await img('../' + src);
  const pageH = im.naturalHeight, box = hl.box;
  if (ctx.portrait) return pagePortrait(ctx, { rec, hl, im, pageH, CHIPS }); // the vertical cut (lib/page-portrait.js)
  if (p.side === 'right') { // the site on the right of the film, the presenter window on the left (drawn by reel.js): calm scroll and push, no marker
    const RW = 944, RH = 684, RX = 880, RY = 110, R = browserCard(root, { x: RX, y: RY, w: RW, h: RH, url: rec.url, pageSrc: im.src, pageH });
    const s0 = RW / 1290, s1 = s0 * 1.08, y0 = RH / 2 / s0, y1 = y0 + Math.min(560, p.scroll ?? 560);
    return {
      render(t, d) {
        t = clamp(t, 0, d);
        const k = smooth(t / d), kk = k * (2 - k) * 0.5 + k * 0.5; // a long gentle ease
        R.cam(960, y0 + (y1 - y0) * kk, s0 + (s1 - s0) * kk);
        const s = smooth(t / 1.6); R.tilt(-(7 - 4.5 * s), 2.6 - 1.6 * s, 0, 92);
      },
      dispose() {},
    };
  }
  const CW = p.highlight === 'no-warning' ? 1190 : 1180, CH = 660, CY = 120, CX = 96;
  const C = browserCard(root, { x: CX, y: CY, w: CW, h: CH, url: rec.url || hl.url, pageSrc: im.src, pageH });
  // marker, inside the page layer so it moves with the page
  const pad = box.h < 30 ? 6 : 12, mx = box.x - pad, my = box.y - pad, mw = box.w + 2 * pad, mh = box.h + 2 * pad;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', 1920); svg.setAttribute('height', pageH); svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible';
  const fill = document.createElementNS(NS, 'rect'); fill.setAttribute('x', mx); fill.setAttribute('y', my); fill.setAttribute('width', mw); fill.setAttribute('height', mh); fill.setAttribute('rx', 10); fill.setAttribute('fill', 'rgba(0,102,0,.10)');
  const rr = Math.min(12, mh / 2), path = document.createElementNS(NS, 'path');
  path.setAttribute('d', `M${mx + rr},${my} H${mx + mw - rr} Q${mx + mw},${my} ${mx + mw},${my + rr} V${my + mh - rr} Q${mx + mw},${my + mh} ${mx + mw - rr},${my + mh} H${mx + rr} Q${mx},${my + mh} ${mx},${my + mh - rr} V${my + rr} Q${mx},${my} ${mx + rr},${my} H${mx + rr + 30}`);
  path.setAttribute('fill', 'none'); path.setAttribute('stroke', '#006600'); path.setAttribute('stroke-width', 7); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('pathLength', 1000); path.setAttribute('vector-effect', 'non-scaling-stroke');
  const halo = path.cloneNode(); halo.setAttribute('stroke', '#fffdf8'); halo.setAttribute('stroke-width', 13); halo.setAttribute('opacity', '.95');
  svg.append(fill, halo, path); C.layer.append(svg);
  // caption + chip live in the perspective stage, to the side of the card
  const colX = CX + CW + 56, colW = 1920 - 96 - colX;
  let cap = null;
  if (p.caption) {
    cap = el(C.stage, 'div', { position: 'absolute', left: colX + 'px', top: '150px', width: colW + 'px', opacity: '0', transformStyle: 'preserve-3d' });
    el(cap, 'div', { width: '64px', height: '6px', background: '#006600', borderRadius: '3px', marginBottom: '22px' });
    el(cap, 'div', { font: '500 46px/1.14 var(--serif)', color: '#121317', letterSpacing: '-.01em' }, p.caption.replace(/ · /g, '\u00a0·\u00a0'));
  }
  const cdef = CHIPS[p.highlight], ch = chip(C.stage, cdef);
  const d0 = shot.dur;
  const bs = localBeats(ctx.beats, shot, d0 + 1);
  const mStart = d0 < 3 ? 0.7 : nextBeat(bs, Math.min(0.5 * d0, 1.6) - 0.05), chipAt = nextBeat(bs, mStart + 0.3), capAt = nextBeat(bs, 0.2);
  // camera ends: base fit, then the highlight
  const sc0 = CW / 1920;
  const fit = Math.min((CW * (p.highlight === 'no-warning' ? 0.94 : 0.9)) / box.w, (CH * 0.8) / box.h);
  const sc1 = clamp(fit, sc0, { mark: 1.8, 'no-warning': 1.85 }[p.highlight] || 1.25);
  const c0 = { cx: 960, cy: CH / 2 / sc0 }, c1 = { cx: box.x + box.w / 2, cy: box.y + box.h / 2 - 0.08 * CH / sc1 };
  const tScroll = mStart + 0.05;
  return {
    render(t, d) {
      t = clamp(t, 0, d);
      const k = inOutCubic(t / tScroll), drift = smooth((t - tScroll) / Math.max(0.5, d - tScroll));
      const sc = Math.exp(Math.log(sc0) + (Math.log(sc1) - Math.log(sc0)) * k) * (1 + 0.035 * drift);
      const cx = c0.cx + (c1.cx - c0.cx) * k, cy = c0.cy + (c1.cy - c0.cy) * k;
      C.cam(cx, cy, sc);
      const s = smooth(t / 1.4), e = outExpo(t / 0.5);
      C.tilt(9 - 6.2 * s, 4 - 2.7 * s, 0, 8);
      C.card.style.opacity = 1;
      // marker draws on
      const m = smooth((t - mStart) / 0.55);
      for (const q of [path, halo]) { q.setAttribute('stroke-dasharray', '1000'); q.setAttribute('stroke-dashoffset', (1000 * (1 - m)).toFixed(1)); }
      fill.setAttribute('opacity', smooth((t - mStart - 0.35) / 0.3));
      // chip pops with a little overshoot
      const cp = outExpo((t - chipAt) / 0.6), cy0 = CY + 46 + CH - 120;
      ch.style.opacity = smooth((t - chipAt) / 0.3);
      ch.style.left = (1824 - ch.offsetWidth) + 'px'; ch.style.top = '400px';
      ch.style.transform = `translateZ(40px) scale(${(0.85 + 0.15 * cp).toFixed(3)}) translateY(${((1 - cp) * 18).toFixed(1)}px) rotate(-1.5deg)`;
      if (cap) { const a = outExpo((t - capAt) / 0.7); cap.style.opacity = smooth((t - capAt) / 0.5); cap.style.transform = `translateZ(20px) translateX(${((1 - a) * 50).toFixed(1)}px)`; }
      void e; void cy0;
    },
    dispose() {},
  };
}
