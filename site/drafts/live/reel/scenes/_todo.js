// Stand-in for a scene still being built: the shot's id and notes on paper, so the cut can be timed before the scene exists.
import { el } from '../lib/kit.js';
export const meta = { id: '_todo', title: 'Scene to come' };
export async function create({ root, shot }) {
  root.style.background = 'var(--paper)';
  const box = el(root, 'div', { position: 'absolute', left: '160px', right: '160px', top: '380px', fontFamily: 'var(--sans)', color: 'var(--ink)' });
  el(box, 'div', { font: '400 26px/1.3 var(--mono)', color: 'var(--green)' }, `${shot.id} · scene “${shot.scene}” to come`);
  el(box, 'div', { font: '500 44px/1.25 var(--serif)', marginTop: '18px' }, shot.notes || '');
  const bar = el(root, 'div', { position: 'absolute', left: '0', bottom: '0', height: '10px', background: 'var(--green)' });
  return { render(t, d) { bar.style.width = `${Math.max(0, Math.min(1, t / d)) * 100}%`; }, dispose() {} };
}
