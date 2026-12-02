// A presenter or cutaway clip from higgsfield-portfolio.b (Seedance 2.5, vault 556k0zqh), played frame-exact from its
// extracted JPEG frames (media/clips/<id>/%05d.jpg, 24 fps, top 32 px cropped so the clip's own label does not sit under
// the film's). Lips stay on the voice: the frame shown is (film time - clipAt) x fps. A slow push-in, a warm grade,
// grain, and on the first shot of each presenter a lower third with who and where. Deterministic in t.
import { clamp, smooth, outExpo, el, prng } from '../lib/kit.js';
export const meta = { id: 'clip', title: 'Presenter or cutaway clip' };
export async function create({ root, params, shot, img, seed }) {
  const p = params, fps = p.fps || 24;
  // framed: the presenter is drawn in the film's presenter window (reel.js); this shot is the warm, soft backdrop behind it
  const frame = el(root, 'img', { position: 'absolute', inset: '0', width: '100%', height: '100%', objectFit: 'cover', transformOrigin: p.origin || '50% 40%',
    filter: p.framed ? 'blur(26px) saturate(1.15) brightness(.82)' : 'saturate(1.06) contrast(1.04)' });
  if (p.framed) { frame.style.display = 'none'; }
  const grade = p.framed ? null : el(root, 'div', { position: 'absolute', inset: '0', background: 'radial-gradient(120% 90% at 60% 30%, rgba(243,182,72,.10), rgba(18,19,23,0) 55%, rgba(18,19,23,.38) 100%)', mixBlendMode: 'multiply' });
  const grain = el(root, 'canvas', { position: 'absolute', inset: '0', width: '100%', height: '100%', opacity: p.framed ? '0' : '.06', mixBlendMode: 'overlay' });
  grain.width = 480; grain.height = 270; const g = grain.getContext('2d'), gi = g.createImageData(480, 270);
  let third = null;
  if (p.who && !p.framed) {
    third = el(root, 'div', { position: 'absolute', left: '96px', bottom: '200px', display: 'flex', alignItems: 'stretch', gap: '0', fontFamily: 'var(--sans)' });
    el(third, 'div', { width: '6px', background: 'var(--green)' });
    const box = el(third, 'div', { background: '#fffdf8', boxShadow: '0 10px 30px -12px rgba(18,19,23,.45)', padding: '14px 26px 16px 20px', color: 'var(--ink)' });
    el(box, 'div', { font: '600 46px/1.1 var(--serif)' }, p.who);
    el(box, 'div', { font: '400 27px/1.4 var(--mono)', color: '#3d3e39', marginTop: '8px' }, `${p.role} · ${p.place}`);
  }
  let disc = null;
  if (p.disclosure) { // the spoken AI line, also set large on screen (rule: one line says presenters and voices are made by AI)
    disc = el(root, 'div', { position: 'absolute', right: '96px', top: '190px', width: '720px', padding: '28px 34px 30px', textAlign: 'left', color: '#fff', font: '500 54px/1.12 var(--serif)', background: 'rgba(18,19,23,.72)', borderLeft: '6px solid var(--red)', borderRadius: '0 8px 8px 0' });
    el(disc, 'div', {}, 'Os apresentadores e as vozes foram feitos por IA');
    el(disc, 'div', { font: '400 30px/1.3 var(--sans)', marginTop: '14px', color: '#f3ead8' }, 'The presenters and their voices were made by AI');
  }
  const last = { n: -1 };
  return {
    async render(t, d) {
      const ft = shot.at + t - p.clipAt, n0 = Math.max(1, Math.min(p.nframes || p.frames || 1e9, Math.floor(ft * fps) + 1)), n = p.framed && document.documentElement.dataset.live === '1' ? Math.max(1, n0 - ((n0 - 1) % 12)) : n0;
      if (!p.framed && n !== last.n) { const im = await img(`../${p.clip}/${String(n).padStart(5, '0')}.jpg`).catch(() => null); if (im) frame.src = im.src; last.n = n; }
      const k = clamp(t / d), s = (p.framed ? 1.12 : 1) + (p.push ?? 0.04) * smooth(k);
      frame.style.transform = `scale(${s.toFixed(4)})`;
      const r = prng(seed + Math.floor(t * 24)); for (let i = 0; i < gi.data.length; i += 4) { const v = r() * 255; gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v; gi.data[i + 3] = 255; } g.putImageData(gi, 0, 0);
      if (third) { const a = outExpo((t - 0.35) / 0.6), b = 1 - smooth((t - 3.6) / 0.4); third.style.opacity = Math.min(a, b); third.style.transform = `translateX(${(1 - a) * -40}px)`; }
      if (disc) { const ft0 = shot.at + t, [a0, a1] = p.disclosure, a = smooth((ft0 - a0) / 0.5) * (1 - smooth((ft0 - a1 - 0.4) / 0.5)); disc.style.opacity = a; disc.style.transform = `translateY(${(1 - a) * 18}px)`; }
      void grade;
    },
    dispose() {},
  };
}
