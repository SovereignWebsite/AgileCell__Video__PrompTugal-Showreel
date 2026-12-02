// Portrait (1080x1920, the vertical cut) layout for the fact-chain scene: the same real sentence, line, source card and
// date stamp, stacked down the tall frame under the presenter window, type sized for a phone. Every word is from the live
// article (https://promptugal.news/articles/cost-holds-back-portuguese-firms-from-ai.html), as in scenes/fact-chain.js.
// Only used when ctx.portrait; landscape is untouched. Original code for the PrompTugal.news showreel (Apache-2.0).
import { localBeats, nextBeat, clamp, smooth, outExpo, el } from './screens.js';

export function factChainPortrait(ctx) {
  const { root, shot } = ctx;
  const X = 60, FROM = 556, FACT = 650, CARD = 1040;
  const from = el(root, 'div', { position: 'absolute', left: X + 'px', top: FROM + 'px', font: '400 25px/1.3 var(--mono)', color: '#666860', display: 'flex', alignItems: 'flex-start', gap: '14px' });
  el(from, 'span', { width: '12px', height: '12px', borderRadius: '50%', background: '#006600', marginTop: '10px', flex: 'none' });
  const fl = el(from, 'span', {}); el(fl, 'span', { display: 'block' }, 'promptugal.news/articles/'); el(fl, 'span', { display: 'block' }, 'cost-holds-back-portuguese-firms-from-ai.html');
  const fact = el(root, 'div', { position: 'absolute', left: X + 'px', top: FACT + 'px', width: '900px', font: '500 64px/1.16 var(--serif)', color: '#121317', letterSpacing: '-.012em' });
  const words = [['In 2025, '], ['60.4%', 'fig'], [' of Portuguese firms that had considered AI but did not use it said the cost seemed too high.']];
  let fig = null;
  for (const [w, k] of words) { const s = el(fact, 'span', { position: 'relative', display: 'inline' }, w); if (k) { fig = s; s.style.color = '#006600'; s.style.fontWeight = '600'; } }
  const endEl = el(fact, 'span', { display: 'inline-block', width: '1px', height: '1px' });
  const hl = el(root, 'div', { position: 'absolute', height: '14px', background: 'rgba(243,182,72,.7)', borderRadius: '3px', transformOrigin: '0 50%', transform: 'scaleX(0)' });
  const sc = el(root, 'div', { position: 'absolute', left: X + 'px', top: CARD + 'px', width: '820px', padding: '26px 34px 28px', background: '#fffdf8', border: '1.5px solid #d8d4cb', borderLeft: '9px solid #006600', borderRadius: '6px', boxShadow: '0 30px 60px -24px rgba(58,42,20,.45), 0 6px 16px rgba(58,42,20,.12)', opacity: '0' });
  el(sc, 'div', { font: '500 24px/1 var(--sans)', letterSpacing: '.08em', color: '#006600', textTransform: 'uppercase', marginBottom: '14px' }, 'Where this comes from');
  el(sc, 'div', { font: '500 40px/1.15 var(--serif)', color: '#121317' }, 'Eurostat, “Artificial intelligence by size class of enterprise” (isoc_eb_ai)');
  el(sc, 'div', { font: '400 23px/1.35 var(--mono)', color: '#444', marginTop: '16px', paddingTop: '14px', borderTop: '1px solid #d8d4cb', wordBreak: 'break-all' }, 'ec.europa.eu/eurostat/databrowser/view/isoc_eb_ai/default/table');
  const st = el(root, 'div', { position: 'absolute', left: '0', top: '0', padding: '12px 26px', border: '4px solid #006600', borderRadius: '10px', color: '#006600', font: '600 40px/1.1 var(--serif)', background: 'rgba(255,253,248,.9)', opacity: '0', transformOrigin: '50% 50%', whiteSpace: 'nowrap' }, 'read 23 November 2026');
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', 1080); svg.setAttribute('height', 1920); svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible';
  root.append(svg);
  const line = document.createElementNS(NS, 'path'); line.setAttribute('fill', 'none'); line.setAttribute('stroke', '#006600'); line.setAttribute('stroke-width', 6); line.setAttribute('stroke-linecap', 'round'); line.setAttribute('pathLength', 1000);
  const d0 = document.createElementNS(NS, 'circle'); d0.setAttribute('r', 10); d0.setAttribute('fill', '#006600');
  const d1 = document.createElementNS(NS, 'circle'); d1.setAttribute('r', 12); d1.setAttribute('fill', '#006600');
  svg.append(line, d0, d1);
  const bs = localBeats(ctx.beats, shot, shot.dur + 1);
  const T = { mark: nextBeat(bs, 0.5), line: nextBeat(bs, 1.05), card: nextBeat(bs, 2.1), stamp: nextBeat(bs, 3.2) };
  let geo = null;
  return {
    render(t, d) {
      t = clamp(t, 0, d);
      if (!geo) { // offsets inside the untransformed blocks, so a transition's scale cannot skew them
        geo = { x: X + fig.offsetLeft, y: FACT + fig.offsetTop, w: fig.offsetWidth, h: fig.offsetHeight, sx: X + endEl.offsetLeft + 14, sy: FACT + endEl.offsetTop + 30,
          ex: X + 820 - 90, ey: CARD, ch: sc.offsetHeight };
        hl.style.left = geo.x + 'px'; hl.style.top = geo.y + geo.h - 16 + 'px'; hl.style.width = geo.w + 'px';
        st.style.left = (960 - st.offsetWidth) + 'px'; st.style.top = (CARD + geo.ch - st.offsetHeight / 2 - 6) + 'px';
      }
      const a2 = smooth(t / 0.9); fact.style.transform = `translateY(${((1 - a2) * 16).toFixed(1)}px)`;
      hl.style.transform = `scaleX(${smooth((t - T.mark) / 0.4)})`;
      // from the end of the sentence, down to the top of the source card
      const { sx, sy, ex, ey } = geo, ax = Math.max(sx, ex) + 70;
      line.setAttribute('d', `M${sx},${sy} C${ax},${sy + 10} ${ax},${ey - 60} ${ex},${ey}`);
      const l = smooth((t - T.line) / 1.0); line.setAttribute('stroke-dasharray', '1000'); line.setAttribute('stroke-dashoffset', (1000 * (1 - l)).toFixed(1));
      d0.setAttribute('cx', sx); d0.setAttribute('cy', sy); d0.setAttribute('opacity', clamp((t - T.line) / 0.1));
      d1.setAttribute('cx', ex); d1.setAttribute('cy', ey); d1.setAttribute('opacity', l > 0.98 ? 1 : 0);
      const c = outExpo((t - T.card) / 0.6); sc.style.opacity = smooth((t - T.card) / 0.35);
      sc.style.transform = `translateY(${((1 - c) * 50).toFixed(1)}px) scale(${(0.97 + 0.03 * c).toFixed(3)})`;
      const k = (t - T.stamp) / 0.5, s = 1 + 0.18 * Math.pow(1 - smooth(k), 2);
      st.style.opacity = smooth(k * 1.6); st.style.transform = `rotate(-4deg) scale(${s.toFixed(3)})`;
    },
    dispose() {},
  };
}
