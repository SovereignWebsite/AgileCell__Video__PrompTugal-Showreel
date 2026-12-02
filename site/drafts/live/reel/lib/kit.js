// Small deterministic helpers shared by the scenes. Pure functions of their inputs: no clock, no Math.random.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const outCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
export const inOutCubic = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const outExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(x)));
export const outBack = (x, s = 1.4) => { x = clamp(x) - 1; return 1 + (s + 1) * x * x * x + s * x * x; };
// progress of t through [a, b], eased
export const span = (t, a, b, e = smooth) => e((t - a) / (b - a));
// keyframes [[t, v], ...] with smooth easing between them; v may be a number or an array of numbers
export function keys(t, k, e = inOutCubic) {
  if (t <= k[0][0]) return k[0][1]; const n = k.length - 1; if (t >= k[n][0]) return k[n][1];
  let i = 0; while (t > k[i + 1][0]) i++;
  const [ta, a] = k[i], [tb, b] = k[i + 1], m = e((t - ta) / (tb - ta));
  return Array.isArray(a) ? a.map((x, j) => lerp(x, b[j], m)) : lerp(a, b, m);
}
export function prng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// a DOM element with styles and text, appended to a parent
export function el(parent, tag, style = {}, text) { const e = document.createElement(tag); Object.assign(e.style, style); if (text != null) e.textContent = text; parent.append(e); return e; }
// the beat grid of the music, when timeline.json carries one: the time of the beat at or before t, and the phase
export function beat(t, grid) { if (!grid?.length) return { i: -1, at: 0, ph: 0 }; let i = 0; while (i + 1 < grid.length && grid[i + 1] <= t) i++; const nx = grid[i + 1] ?? grid[i] + 0.5; return { i, at: grid[i], ph: clamp((t - grid[i]) / (nx - grid[i])) }; }
