// s03: the Now front page (real capture) on a floating card, scrolling a little, while source chips (real hosts and paths
// of sources linked from those very stories, read from the live HTML on 2 Dec 2026) pop out of the page on the beats and
// fan to the side. Original code for the PrompTugal.news showreel (Apache-2.0).
import { backdrop, browserCard, chip, localBeats, nextBeat, clamp, smooth, outExpo, outBack, inOutCubic, el } from '../lib/screens.js';
export const meta = { id: 'sources', title: 'Front page with sources popping out' };

// [story, y of its row on the capture (page px), host, path]; each is a link in that story's "Where this comes from"
const SRC = [
  ['Portugal AI gigafactory plan (lead story)', 470, 'eurohpc-ju.europa.eu', '/eurohpc-joint-undertaking-launches-ai-gigafactories-call-2026-07-30_en'],
  ["Portugal's tech investment ... top ten", 735, 'portugalglobal.pt', '/en/news/2026/novembro/portugal-enters-europe-s-top-10-for-tech-investment/'],
  ["Porto's Smartex ... fabric checks", 825, 'fortune.com', '/2026/11/19/smartex-ai-tony-fadell-fashion-hm/'],
  ['Cost holds back Portuguese firms from AI', 915, 'ec.europa.eu', '/eurostat/databrowser/view/isoc_eb_ai/default/table'],
  ["Europe's startups ... 81 billion dollars", 1010, 'tech.eu', '/2026/11/18/investment-in-european-startups-surges-to-81bn-but-capital-concentration-is-a-challenge-for-startups-says-atomico/'],
  ['AWS interruption and an AI tool', 1075, 'www.thestack.technology', '/aws-adds-safeguards-denies-ai-agent-caused-outage/'],
];

export async function create(ctx) {
  const { root, params: p, shot, json, img, seed } = ctx;
  const rec = await json('../' + p.record), im = await img('../' + p.page);
  root.style.background = '#f6f3ec';
  backdrop(root, seed, 1500, 100);
  const CW = 1130, CH = 640, CX = 96, CY = 120;
  const C = browserCard(root, { x: CX, y: CY, w: CW, h: CH, url: rec.url, pageSrc: im.src, pageH: im.naturalHeight });
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', 1920); svg.setAttribute('height', 1080); svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;pointer-events:none';
  root.append(svg);
  const sc = 0.84, y0 = 80, y1 = 420;
  const chips = SRC.map(([, py, host, path], i) => {
    const c = chip(C.stage, { host, path, max: 40, small: true });
    const ln = document.createElementNS(NS, 'path'); ln.setAttribute('fill', 'none'); ln.setAttribute('stroke', '#006600'); ln.setAttribute('stroke-width', 2.5); ln.setAttribute('stroke-linecap', 'round'); ln.setAttribute('stroke-dasharray', '2 7'); svg.append(ln);
    const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', 6); dot.setAttribute('fill', '#006600'); svg.append(dot);
    return { c, ln, dot, py, w: 0 };
  });
  const bs = localBeats(ctx.beats, shot, shot.dur + 1);
  const at = chips.map((_, i) => nextBeat(bs, 0.3 + i * 0.52));
  // fan: slots on a shallow arc down the right-hand side
  const slot = (i) => ({ x: 1824, y: 130 + i * 66, r: -3 + i * 1.2 });
  return {
    render(t, d) {
      t = clamp(t, 0, d);
      const k = smooth(t / d), top = y0 + (y1 - y0) * k;
      const cam = C.cam(990, top + CH / 2 / sc, sc * (1 + 0.04 * k));
      const s = smooth(t / 1.4);
      C.tilt(8 - 5.6 * s, 3.4 - 2.4 * s, 0, 8);
      chips.forEach((o, i) => {
        const a = (t - at[i]) / 0.55, e = outExpo(a), b = outBack(a, 1.5);
        if (!o.w) o.w = o.c.offsetWidth;
        const [ox, oy] = cam.map(1010, o.py), vis = oy > CY + 60 && oy < CY + CH + 20;
        const sl = slot(i), tx = sl.x - o.w, ty = sl.y;
        // from the story's row to its slot
        const x = ox + (tx - ox) * e, y = oy + (ty - oy) * e + Math.sin(e * Math.PI) * -34;
        o.c.style.opacity = clamp(a * 6);
        o.c.style.left = x.toFixed(1) + 'px'; o.c.style.top = y.toFixed(1) + 'px';
        o.c.style.transform = `translateZ(${30 + i * 4}px) scale(${(0.35 + 0.65 * b).toFixed(3)}) rotate(${(sl.r * e).toFixed(2)}deg)`;
        // a dotted line back to the story it belongs to, drawn while it flies, then held
        const show = a > 0 && vis ? clamp(a * 3) : 0, ex = x + 4, ey = y + 28;
        o.ln.setAttribute('d', `M${ox.toFixed(1)},${oy.toFixed(1)} C${(ox + 120).toFixed(1)},${oy.toFixed(1)} ${(ex - 140).toFixed(1)},${ey.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`);
        o.ln.setAttribute('opacity', (show * 0.6).toFixed(2));
        o.dot.setAttribute('cx', ox.toFixed(1)); o.dot.setAttribute('cy', oy.toFixed(1)); o.dot.setAttribute('opacity', show.toFixed(2));
      });
    },
    dispose() {},
  };
}
