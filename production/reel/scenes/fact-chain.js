// s11: the site's rule as a motion graphic, one real example from the live article (cost-holds-back-portuguese-firms-from-ai):
// a fact sentence, a line drawn from its figure to the source it cites, then the date it was read, stamped.
// Every word is from the live article (https://promptugal.news/articles/cost-holds-back-portuguese-firms-from-ai.html).
// Original code for the PrompTugal.news showreel (Apache-2.0).
import { backdrop, localBeats, nextBeat, clamp, smooth, outExpo, outBack, inOutCubic, el } from '../lib/screens.js';
export const meta = { id: 'fact-chain', title: 'Fact, source, date' };
export async function create(ctx) {
  const { root, shot, seed } = ctx;
  root.style.background = '#f6f3ec';
  backdrop(root, seed, 1560, 60);
  // ledger rules, like the page's own hairlines
  el(root, 'div', { position: 'absolute', inset: '0', background: 'repeating-linear-gradient(180deg, rgba(18,19,23,0) 0 71px, rgba(18,19,23,.05) 71px 72px)' });
  // top: where the sentence is from (the article's own address)
  const from = el(root, 'div', { position: 'absolute', left: '128px', top: '110px', font: '400 22px/1 var(--mono)', color: '#666860', opacity: '0', display: 'flex', alignItems: 'center', gap: '12px' });
  el(from, 'span', { width: '10px', height: '10px', borderRadius: '50%', background: '#006600' });
  el(from, 'span', {}, 'promptugal.news/articles/cost-holds-back-portuguese-firms-from-ai.html');
  // the fact
  const fact = el(root, 'div', { position: 'absolute', left: '128px', top: '170px', width: '1000px', font: '500 64px/1.2 var(--serif)', color: '#121317', letterSpacing: '-.012em', opacity: '0' });
  const words = [['In 2025, '], ['60.4%', 'fig'], [' of Portuguese firms that had considered AI but did not use it said the cost seemed too high.']];
  let fig = null, endEl = null;
  for (const [w, k] of words) { const s = el(fact, 'span', { position: 'relative', display: 'inline' }, w); if (k) { fig = s; s.style.color = '#006600'; s.style.fontWeight = '600'; } }
  endEl = el(fact, 'span', { display: 'inline-block', width: '1px', height: '1px' });
  // marker under the figure (drawn on)
  const hl = el(root, 'div', { position: 'absolute', height: '12px', background: 'rgba(243,182,72,.7)', borderRadius: '3px', transformOrigin: '0 50%', transform: 'scaleX(0)' });
  // the source card
  const sc = el(root, 'div', { position: 'absolute', left: '128px', top: '560px', width: '872px', padding: '28px 34px 30px', background: '#fffdf8', border: '1.5px solid #d8d4cb', borderLeft: '8px solid #006600', borderRadius: '6px', boxShadow: '0 30px 60px -24px rgba(58,42,20,.45), 0 6px 16px rgba(58,42,20,.12)', opacity: '0', transformOrigin: '100% 50%' });
  el(sc, 'div', { font: '500 21px/1 var(--sans)', letterSpacing: '.08em', color: '#006600', textTransform: 'uppercase', marginBottom: '14px' }, 'Where this comes from');
  el(sc, 'div', { font: '500 38px/1.15 var(--serif)', color: '#121317' }, 'Eurostat, “Artificial intelligence by size class of enterprise” (isoc_eb_ai)');
  el(sc, 'div', { font: '400 19px/1.35 var(--mono)', color: '#444', marginTop: '18px', paddingTop: '16px', borderTop: '1px solid #d8d4cb', wordBreak: 'break-all' }, 'ec.europa.eu/eurostat/databrowser/view/isoc_eb_ai/default/table');
  // the date stamp
  const st = el(root, 'div', { position: 'absolute', left: '640px', top: '740px', padding: '12px 26px', border: '4px solid #006600', borderRadius: '10px', color: '#006600', font: '600 34px/1.1 var(--serif)', background: 'rgba(255,253,248,.82)', opacity: '0', transformOrigin: '50% 50%', whiteSpace: 'nowrap' }, 'read 23 November 2026');
  // the line
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', 1920); svg.setAttribute('height', 1080); svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible';
  root.append(svg);
  const line = document.createElementNS(NS, 'path'); line.setAttribute('fill', 'none'); line.setAttribute('stroke', '#006600'); line.setAttribute('stroke-width', 5); line.setAttribute('stroke-linecap', 'round'); line.setAttribute('pathLength', 1000);
  const d0 = document.createElementNS(NS, 'circle'); d0.setAttribute('r', 9); d0.setAttribute('fill', '#006600');
  const d1 = document.createElementNS(NS, 'circle'); d1.setAttribute('r', 11); d1.setAttribute('fill', '#006600');
  svg.append(line, d0, d1);
  const bs = localBeats(ctx.beats, shot, shot.dur + 1);
  const T = { from: nextBeat(bs, 0.05), fact: nextBeat(bs, 0.05), mark: nextBeat(bs, 0.5), line: nextBeat(bs, 1.05), card: nextBeat(bs, 2.1), stamp: nextBeat(bs, 3.2) };
  let geo = null;
  return {
    render(t, d) {
      t = clamp(t, 0, d);
      if (!geo) { // offsets inside the (untransformed) fact block, so a transition's scale cannot skew them
        const fx = 128 + fig.offsetLeft, fy = 170 + fig.offsetTop;
        geo = { x: fx, y: fy, w: fig.offsetWidth, h: fig.offsetHeight, ex: 128 + endEl.offsetLeft + 12, ey: 170 + endEl.offsetTop + 40 };
        hl.style.left = geo.x + 'px'; hl.style.top = geo.y + geo.h - 14 + 'px'; hl.style.width = geo.w + 'px';
      }
      const a = outExpo((t - T.fact) / 0.7);
      fact.style.opacity = clamp(a * 2); fact.style.transform = `translateY(${((1 - a) * 36).toFixed(1)}px)`;
      from.style.opacity = clamp((t - T.from - 0.1) / 0.4);
      hl.style.transform = `scaleX(${smooth((t - T.mark) / 0.4)})`;
      // curve from under the figure down and across to the card's left edge
      const sx = geo.ex, sy = geo.ey, ex = 1026, ey = 680;
      line.setAttribute('d', `M${sx},${sy} C${sx + 520},${sy + 20} 1230,${ey - 150} ${ex + 14},${ey}`);
      const l = smooth((t - T.line) / 1.0); line.setAttribute('stroke-dasharray', '1000'); line.setAttribute('stroke-dashoffset', (1000 * (1 - l)).toFixed(1));
      d0.setAttribute('cx', sx); d0.setAttribute('cy', sy); d0.setAttribute('opacity', clamp((t - T.line) / 0.1));
      d1.setAttribute('cx', ex + 14); d1.setAttribute('cy', ey); d1.setAttribute('opacity', l > 0.98 ? 1 : 0);
      const c = outBack((t - T.card) / 0.5, 1.2); sc.style.opacity = clamp((t - T.card) / 0.12);
      sc.style.transform = `translateX(${((1 - c) * -70).toFixed(1)}px) scale(${(0.94 + 0.06 * c).toFixed(3)})`;
      const k = (t - T.stamp) / 0.32, s = k < 0 ? 0 : 1 + 0.9 * Math.pow(1 - clamp(k), 3), sh = k > 0 && k < 0.5 ? Math.sin(k * 40) * (1 - k * 2) * 3 : 0;
      st.style.opacity = k > 0 ? clamp(k * 5) : 0; st.style.transform = `rotate(${(-4 + sh).toFixed(2)}deg) scale(${s.toFixed(3)})`;
    },
    dispose() {},
  };
}
