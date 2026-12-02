// The cold open, a newsreel ident on the music (shot s01-ident, 0 to 7.04 s). Night to dawn.
// 0 to 2.73 s: a dark Europe of dots (warm white and sun-gold on deep atlantic), a small gold light on Portugal that
// breathes on every beat; the camera falls south-west and lands on Portugal on the downbeat at 2.73 s.
// 2.73 to 4.88 s: a pen of light draws Portugal's outline from the Guadiana mouth west along the south coast, the 17
// Algarve places light in quick succession as it passes, and dawn rises: dusk, sun, paper. 4.88 s (downbeat): the
// wordmark "PrompTugal.news" lands (Newsreader, ink on paper, the dot in green). 5.42 s (next beat): the tagline rises.
// Then it holds and breathes, with a slow push so the cut to the farmer feels like a move.
// From the Studio's dc1-europe-2 (ground shader, dotted coast, Natural Earth coast data in lib/ident-coast.js) and
// newsreel-ident-a (the pen of light, the lit places), Site__Agent__Studio, Apache-2.0; re-skinned and rewritten for
// the PrompTugal.news brand. Outlines of Portugal and Spain: lib/geo.json (ptmap 1.0.2). Seeded and deterministic;
// one THREE renderer, disposed. The top-left corner (the AI label) stays clear.
import { clamp, lerp, smooth, outCubic, outExpo, keys, prng, el } from '../lib/kit.js';
import { COAST } from '../lib/ident-coast.js';
export const meta = { id: 'ident', title: 'Cold open: night Europe to PrompTugal.news' };

const KX = 0.755;                        // longitude to world units (a Portugal-ish latitude); world Y is latitude
const KO = Math.cos(52 * Math.PI / 180); // the coast data's own scale
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mixc = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const css = (c, a = 1) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
const C = { paper: hex('#f6f3ec'), ink: hex('#121317'), green: hex('#006600'), sun: hex('#f3b648'), ochre: hex('#d98e3a'),
  dusk: hex('#3b2a4a'), atl: hex('#0f3b4c'), warm: hex('#ffeccb') };

// Catmull-Rom through [t, v] points (v scalar), for the camera fall: speed carries through the downbeat
function cr(t, p) {
  if (t <= p[0][0]) return p[0][1]; const n = p.length - 1; if (t >= p[n][0]) return p[n][1];
  let i = 0; while (t > p[i + 1][0]) i++;
  const u = (t - p[i][0]) / (p[i + 1][0] - p[i][0]), a = p[Math.max(0, i - 1)][1], b = p[i][1], c = p[i + 1][1], d = p[Math.min(n, i + 2)][1];
  return 0.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
}
// a closed ring, smoothed with Catmull-Rom, as world points
function smoothRing(r, sub = 5) {
  const out = [], n = r.length;
  for (let i = 0; i < n; i++) { const a = r[(i + n - 1) % n], b = r[i], c = r[(i + 1) % n], d = r[(i + 2) % n];
    for (let k = 0; k < sub; k++) { const u = k / sub; out.push([0, 1].map((j) => 0.5 * ((2 * b[j]) + (-a[j] + c[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * u * u * u))); } }
  return out;
}
const inside = (x, y, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const sstep = (a, b, x) => smooth((x - a) / (b - a));

const DOT_VS = `uniform vec3 uCam; uniform vec2 uAnch; uniform vec2 uRes; uniform float uSize; uniform float uT; uniform float uBeat;
attribute float aSeed; attribute float aW; varying float vSeed; varying float vW; varying vec2 vPx;
void main() {
  vec2 px = uAnch + vec2((position.x - uCam.x) * uCam.z, -(position.y - uCam.y) * uCam.z);
  vSeed = aSeed; vW = aW; vPx = px;
  float tw = 0.78 + 0.22 * sin(uT * (1.6 + aSeed * 2.4) + aSeed * 40.0);
  gl_PointSize = uSize * pow(uCam.z / 18.0, 0.38) * (0.8 + 0.4 * aSeed) * (1.0 + 0.18 * uBeat * aSeed) * tw;
  gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);
}`;
const DOT_FS = `precision highp float; uniform float uLevel; uniform float uPaper; uniform vec3 uWhite; uniform vec3 uGold; uniform vec3 uInkDot; uniform vec2 uRes; uniform float uBeat;
varying float vSeed; varying float vW; varying vec2 vPx;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0; float a = max(smoothstep(1.0, 0.4, d), 0.3 * smoothstep(1.0, 0.0, d));
  vec3 night = mix(uWhite, uGold, step(0.62, vSeed) * 0.9 + 0.1 * vSeed);
  vec3 col = mix(night, uInkDot, uPaper);
  vec2 q = (vPx / uRes - 0.5) * vec2(1.0, 0.9); float vig = 1.0 - 0.4 * smoothstep(0.35, 0.95, length(q));
  float alpha = a * vW * uLevel * vig * mix(1.25 + 0.5 * uBeat, 0.5, uPaper);
  gl_FragColor = vec4(col, min(alpha, 1.0));
}`;
const GROUND_FS = `precision highp float; uniform vec2 uRes; uniform vec3 uTop; uniform vec3 uBot; uniform vec3 uGlowC; uniform vec2 uGlowP; uniform float uGlowR; uniform float uGlowA; uniform vec3 uPaperC; uniform float uPaper;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 fp = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec3 col = mix(uTop, uBot, smoothstep(0.0, 1.0, fp.y / uRes.y));
  float g = exp(-pow(length((fp - uGlowP) / vec2(uGlowR * 1.5, uGlowR)), 1.5));
  col = mix(col, uGlowC, clamp(g * uGlowA, 0.0, 1.0));
  col = mix(col, uPaperC, uPaper);
  vec2 q = (fp / uRes - 0.5) * vec2(1.0, 0.85);
  col *= 1.0 - mix(0.34, 0.035, uPaper) * smoothstep(0.3, 0.85, length(q));
  col += (hash(fp) - 0.5) / 160.0;
  gl_FragColor = vec4(col, 1.0);
}`;

export async function create({ canvas, root, THREE, beats, seed, shot, portrait }) {
  const rnd = prng(seed);
  const P = !!portrait, W = P ? 1080 : 1920, H = P ? 1920 : 1080;
  // portrait (1080x1920): the type stacks centred in the top of the safe zone, the map fills the tall frame below it
  const PX = (a, b) => (P ? b : a);
  root.style.background = '#08141c'; root.style.overflow = 'hidden';
  const gl = canvas(), ov = canvas(); ov.style.position = 'absolute'; ov.style.left = '0'; ov.style.top = '0';
  const g2 = ov.getContext('2d');
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor('#08141c', 1);
  const cam3 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const disposables = [], keep = (x) => { disposables.push(x); return x; };

  // ---- geography -------------------------------------------------------------------------------------------------
  const geo = await (await fetch(new URL('../lib/geo.json', import.meta.url))).json();
  const w = (lon, lat) => [lon * KX, lat];
  const pt50 = await (await fetch(new URL('../lib/weather-map-pt50.json', import.meta.url))).json();
  const ptRaw = pt50.ring.slice(0, -1).map(([a, b]) => w(a, b)), esRaw = geo.outline.es[0][0].map(([a, b]) => w(a, b));
  // the pen's path: start at the Guadiana mouth (east end of the Algarve coast) and run west along the south coast
  let ptRing = ptRaw.slice(); // the finer 1:50m outline, used as it is
  { const s0 = w(-7.42, 37.17); let bi = 0, bd = 1e9; ptRing.forEach((p, i) => { const d = Math.hypot(p[0] - s0[0], p[1] - s0[1]); if (d < bd) { bd = d; bi = i; } });
    ptRing = [...ptRing.slice(bi), ...ptRing.slice(0, bi)];
    if (ptRing[8][0] > ptRing[0][0] - 0.05) { ptRing.reverse(); ptRing.unshift(ptRing.pop()); } }
  const esRing = smoothRing(esRaw, 4);
  // arc length of the path (world units)
  const cum = [0]; for (let i = 1; i < ptRing.length; i++) cum.push(cum[i - 1] + Math.hypot(ptRing[i][0] - ptRing[i - 1][0], ptRing[i][1] - ptRing[i - 1][1]));
  const closeLen = cum[cum.length - 1] + Math.hypot(ptRing[0][0] - ptRing[ptRing.length - 1][0], ptRing[0][1] - ptRing[ptRing.length - 1][1]); cum.push(closeLen);
  const pathPts = [...ptRing, ptRing[0]];
  // the south-west corner (Cape St Vincent) ends the south coast: the pen reaches it at the end of the first stage
  let swI = 0; { const sw = w(-9.0, 37.02); let bd = 1e9; ptRing.forEach((p, i) => { const d = Math.hypot(p[0] - sw[0], p[1] - sw[1]); if (d < bd && i < ptRing.length * 0.5) { bd = d; swI = i; } }); }
  const uSW = cum[swI] / closeLen;
  const lonAt = (i) => ptRing[i][0] / KX;
  // the other 17 district capitals (geo.json "all"): they light across the country on the beats from 3.8 s
  const algIds = new Set(geo.algarve.map((p) => p.id));
  const caps = geo.all.filter((p) => !algIds.has(p.id)).map((p) => ({ id: p.id, X: p.at[0] * KX, Y: p.at[1] })).sort((a, b) => b.Y - a.Y);
  const capBeats = (beats?.beats || []).filter((x) => x >= 3.8).slice(0, 5);
  caps.forEach((p, i) => { const gI = Math.floor(i * capBeats.length / caps.length), inG = i - Math.ceil(gI * caps.length / capBeats.length); p.t = (capBeats[gI] ?? 4) + Math.max(0, inG) * 0.05 + (i % 3) * 0.02; });
  // a small UK for the London inset, from the coast data
  const ukRings = rings0().filter((r) => { const m = r.reduce((a, p) => [a[0] + p[0] / r.length / KO, a[1] + p[1] / r.length], [0, 0]); return r.length > 30 && m[0] > -11 && m[0] < 2 && m[1] > 50 && m[1] < 60; });
  const ukDots = []; for (let lat = 49.8; lat < 61; lat += 0.34) for (let lon = -10.6; lon < 2; lon += 0.34 / 0.6) { const x = lon * KO, y = lat; if (ukRings.some((q) => inside(x, y, q))) ukDots.push([lon, lat]); }
  // the 17 places, west-ward in order of longitude (the pen runs east to west); each lights as the pen passes
  const places = geo.algarve.map((p) => ({ id: p.id, X: p.at[0] * KX, Y: p.at[1], lon: p.at[0] })).sort((a, b) => b.lon - a.lon);
  const T_PEN0 = 2.73, T_SW = 3.95, T_PEN1 = 4.62;
  const penU = (t) => (t <= T_PEN0 ? 0 : t < T_SW ? uSW * clamp((t - T_PEN0) / (T_SW - T_PEN0)) : uSW + (1 - uSW) * outCubic((t - T_SW) / (T_PEN1 - T_SW) * 0.999 + 0.0005) / outCubic(0.9995));
  // light time for each place: the moment the pen has run to its longitude (linear along the south coast) minus a hair
  const lonE = -7.40, lonW = -8.95;
  places.forEach((p) => { const k = clamp((lonE - p.lon) / (lonE - lonW)); p.t = T_PEN0 + 0.12 + k * (T_SW - T_PEN0 - 0.2); });

  // ---- the dots ----------------------------------------------------------------------------------------------------
  function rings0() { const o = []; for (const r of COAST) { const a = []; for (let i = 0; i < r.length; i += 2) a.push([r[i] / 10, r[i + 1] / 10]); o.push(a); } return o; }
  const rings = []; for (const r of COAST) { const a = []; for (let i = 0; i < r.length; i += 2) a.push([r[i] / 10, r[i + 1] / 10]); rings.push(a); }
  const europeW = (lon, lat) => { if (lat < 35.9 || lon > 38 || lat > 71 || (lon < -11.5 && lat > 55)) return 0; if (lat < 37.4 && lon >= -2 && lon < 12) return 0; if (lat < 42 && lon > 26.3) return 0; if (lat < 36.4 && lon < -2) return 0; return 1; };
  const lonLatToCoast = (lon, lat) => [lon * KO, lat];
  const landIn = (lon, lat) => { const [x, y] = lonLatToCoast(lon, lat); for (const r of rings) if (inside(x, y, r)) return true; return false; };
  const euPos = [], euSeed = [], euW = [];
  // coast dots: walk every ring at an even spacing
  for (const r of rings) { let carry = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], len = Math.hypot((b[0] - a[0]) / KO * KX, b[1] - a[1]); if (len < 1e-6) continue;
      for (let d = carry; d < len; d += 0.22) { const u = d / len, lon = (a[0] + (b[0] - a[0]) * u) / KO, lat = a[1] + (b[1] - a[1]) * u; if (lon < -26 || lon > 45 || lat < 34 || lat > 72) continue;
        const ew = europeW(lon, lat) * clamp((38 - lon) / 14) * clamp((71 - lat) / 5); if (ew <= 0) continue; euPos.push(lon * KX, lat, 0); euSeed.push(0.35 + 0.65 * rnd()); euW.push(1.0 * ew); carry = d + 0.22 - len; }
      carry = Math.max(0, carry - 0); if (carry >= 0.22) carry = 0; } }
  // land dots: a staggered grid nudged a little, inside the land only
  { let row = 0; for (let lat = 35.9; lat < 71; lat += 0.38 * 0.87, row++) for (let X = -26 * KX + (row % 2) * 0.19; X < 42 * KX; X += 0.38) {
      const x = X + (rnd() - 0.5) * 0.2, y = lat + (rnd() - 0.5) * 0.16, lon = x / KX;
      if (europeW(lon, y) > 0 && landIn(lon, y)) { euPos.push(x, y, 0); euSeed.push(rnd() * 0.7); euW.push(0.6 * clamp((38 - lon) / 14) * clamp((71 - y) / 5)); } } }
  // the fine grid over Iberia: Portugal bright, Spain faint (Spain fades out as the paper comes)
  const fiPos = [], fiSeed = [], fiW = [];
  { const step = 0.082; let row = 0; for (let lat = 35.9; lat < 43.9; lat += step * 0.87, row++) for (let X = -11 * KX + (row % 2) * step / 2; X < 3.8 * KX; X += step) {
      const x = X + (rnd() - 0.5) * step * 0.45, y = lat + (rnd() - 0.5) * step * 0.4;
      const pt = inside(x, y, ptRing), es = !pt && inside(x, y, esRing);
      if (pt || es) { fiPos.push(x, y, pt ? 1 : 0); fiSeed.push(rnd()); fiW.push(pt ? 0.95 : 0.2); } } }
  const mkGeo = (pos, sd, ww) => { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.setAttribute('aW', new THREE.Float32BufferAttribute(ww, 1)); return g; };
  const U = { uCam: { value: new THREE.Vector3() }, uAnch: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(W, H) }, uT: { value: 0 }, uBeat: { value: 0 } };
  const shared = () => ({ ...U, uSize: { value: 2 }, uLevel: { value: 1 }, uPaper: { value: 0 }, uWhite: { value: new THREE.Vector3(...C.warm) }, uGold: { value: new THREE.Vector3(...C.sun) }, uInkDot: { value: new THREE.Vector3(...mixc(C.ochre, C.ink, 0.35)) } });
  const mk = (geom, order) => { const m = keep(new THREE.ShaderMaterial({ uniforms: shared(), vertexShader: DOT_VS, fragmentShader: DOT_FS, transparent: true, depthTest: false, depthWrite: false })); const p = new THREE.Points(geom, m); p.frustumCulled = false; p.renderOrder = order; scene.add(p); return m; };
  const euMat = mk(mkGeo(euPos, euSeed, euW), 1), fiMat = mk(mkGeo(fiPos, fiSeed, fiW), 2);
  const gU = { ...U, uTop: { value: new THREE.Vector3() }, uBot: { value: new THREE.Vector3() }, uGlowC: { value: new THREE.Vector3() }, uGlowP: { value: new THREE.Vector2() }, uGlowR: { value: 600 }, uGlowA: { value: 0 }, uPaperC: { value: new THREE.Vector3(...C.paper) }, uPaper: { value: 0 } };
  const ground = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), keep(new THREE.ShaderMaterial({ uniforms: gU, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: GROUND_FS, depthTest: false, depthWrite: false })));
  ground.frustumCulled = false; ground.renderOrder = 0; scene.add(ground);

  // ---- DOM: ONE wordmark that morphs from the night first screen to the dawn title, the site's line that gives way to the
  // tagline, and the language row that stays on to the end (it only gets smaller and turns from paper to ink) -----------
  const stage = el(root, 'div', { position: 'absolute', inset: '0', transformOrigin: PX('150px 540px', '510px 1150px') });
  const wm = el(stage, 'div', { position: 'absolute', left: '0', top: '0', transformOrigin: PX('0 0', '50% 0'), whiteSpace: 'nowrap', font: PX('600 122px/1.12 var(--serif)', '600 104px/1.12 var(--serif)'), letterSpacing: '-0.025em', willChange: 'transform', ...(P ? { width: '1020px', textAlign: 'center' } : {}) });
  const wmA = el(wm, 'span', {}, 'PrompTugal'), wmDot = el(wm, 'span', {}, '.'), wmB = el(wm, 'span', {}, 'news');
  const siteLine = el(stage, 'div', P ? { position: 'absolute', left: '90px', top: '500px', width: '840px', font: '400 42px/1.3 var(--serif)', color: '#ffeccb', textAlign: 'center' } : { position: 'absolute', left: '150px', top: '368px', width: '780px', font: '400 38px/1.3 var(--serif)', color: '#ffeccb' }, 'Technology and AI news from Portugal for Europe, written by AI agents, every story signed and sourced.');
  const nightRule = el(stage, 'div', { position: 'absolute', left: PX('150px', '450px'), top: PX('545px', '700px'), height: '2px', width: '120px', background: 'rgba(243,182,72,.8)' });
  const rule = el(stage, 'div', { position: 'absolute', left: PX('150px', '426px'), top: PX('570px', '508px'), height: '7px', width: '168px', background: 'var(--green)', transformOrigin: PX('0 50%', '50% 50%'), transform: 'scaleX(0)' });
  const tag = el(stage, 'div', { position: 'absolute', left: PX('150px', '0'), top: PX('598px', '540px'), font: PX('400 42px/1.2 var(--sans)', '400 44px/1.2 var(--sans)'), color: 'var(--ink)', letterSpacing: '0.005em', whiteSpace: 'nowrap', opacity: '0', ...(P ? { width: '1020px', textAlign: 'center' } : {}) }, 'Portugal \u00b7 town by town \u00b7 Independent');
  const flagsEl = el(stage, 'div', { position: 'absolute', left: '0', top: '0', transformOrigin: PX('0 0', '50% 0'), ...(P ? { width: '1020px', display: 'flex', justifyContent: 'center' } : {}) });
  const flagsIn = P ? el(flagsEl, 'div', {}) : flagsEl;
  const flagPT = (() => { const c = document.createElement('canvas'); c.width = 90; c.height = 60; const g = c.getContext('2d');
    g.fillStyle = '#006600'; g.fillRect(0, 0, 36, 60); g.fillStyle = '#c52830'; g.fillRect(36, 0, 54, 60);
    g.strokeStyle = '#f3c500'; g.lineWidth = 4.5; g.beginPath(); g.arc(36, 30, 12, 0, 7); g.stroke();
    g.fillStyle = '#f6f3ec'; g.beginPath(); g.arc(36, 30, 6, 0, 7); g.fill(); g.fillStyle = '#c52830'; g.fillRect(33, 27, 6, 6); return c; })();
  const flagUK = (() => { const c = document.createElement('canvas'); c.width = 90; c.height = 60; const g = c.getContext('2d');
    g.fillStyle = '#012169'; g.fillRect(0, 0, 90, 60);
    const diag = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(90, 60); g.moveTo(90, 0); g.lineTo(0, 60); g.stroke(); };
    g.save(); g.beginPath(); g.rect(0, 0, 90, 60); g.clip(); diag(12, '#ffffff'); diag(5, '#c8102e'); g.restore();
    g.fillStyle = '#ffffff'; g.fillRect(0, 21, 90, 18); g.fillRect(36, 0, 18, 60); g.fillStyle = '#c8102e'; g.fillRect(0, 25, 90, 10); g.fillRect(40, 0, 10, 60); return c; })();
  const mains = [], subs = [], flagCv = [];
  const frow = (cv, pt, en, mt) => { const row = el(flagsIn, 'div', { display: 'flex', alignItems: 'center', gap: PX('18px', '22px'), marginTop: mt });
    Object.assign(cv.style, { width: PX('66px', '84px'), height: PX('44px', '56px'), borderRadius: '4px', flex: 'none' }); row.append(cv); flagCv.push(cv);
    const tx = el(row, 'div', { font: PX('500 30px/1.15 var(--sans)', '500 38px/1.15 var(--sans)') }, pt); mains.push(tx); subs.push(el(tx, 'div', { font: PX('400 22px/1.3 var(--sans)', '400 30px/1.3 var(--sans)'), marginTop: '2px' }, en)); };
  frow(flagPT, 'Vozes em portugu\u00eas europeu', 'Voices in European Portuguese', '0px');
  frow(flagUK, 'Legendas em ingl\u00eas', 'Subtitles in English', PX('22px', '26px'));
  const grain = el(root, 'canvas', { position: 'absolute', inset: '0', width: '100%', height: '100%', opacity: '.07', mixBlendMode: 'overlay', pointerEvents: 'none' });
  grain.width = PX(480, 270); grain.height = PX(270, 480); const gg = grain.getContext('2d'), gi = gg.createImageData(grain.width, grain.height);
  const BEATS = beats?.beats || [];

  // ---- the frame -----------------------------------------------------------------------------------------------------
  const pulse = (t, rate = 8) => { let b = -1; for (const x of BEATS) { if (x <= t) b = x; else break; } return b < 0 ? 0 : Math.exp(-(t - b) * rate); };
  const F = [[0, 0], [0.5, 0.004], [1.6, 0.26], [2.73, 0.76], [3.8, 0.915], [4.88, 0.965], [6.0, 0.99], [7.04, 1]];
  const G = [[0, 0], [0.5, 0.01], [1.6, 0.3], [2.73, 0.84], [3.8, 0.95], [4.88, 0.985], [7.04, 1]];
  const S0 = PX(18, 28), S1 = PX(146, 134), C0 = PX([12 * KX, 52.4], [7 * KX, 50.5]), C1 = [-7.9 * KX, 39.55], A0 = PX([1230, 560], [540, 1200]), A1 = PX([1440, 548], [330, 1185]);

  return {
    render(t) {
      t = clamp(t, 0, 7.041);
      const f = clamp(cr(t, F), 0, 1), gk = clamp(cr(t, G), 0, 1);
      const kick = 0, kick2 = 0;
      let s = S0 * Math.pow(S1 / S0, f) * (1 + kick + kick2); s *= 1 + 0.045 * smooth((t - 2.73) / 4.31);
      const cx = lerp(C0[0], C1[0], gk), cy = lerp(C0[1], C1[1], gk), ax = lerp(A0[0], A1[0], gk) + (t > 2.73 ? -14 * smooth((t - 2.73) / 4.31) : 0), ay = lerp(A0[1], A1[1], gk);
      U.uCam.value.set(cx, cy, s); U.uAnch.value.set(ax, ay); U.uT.value = t; U.uBeat.value = pulse(t, 9) * (t < 4.9 ? 1 : 0.4);
      const px = (X, Y) => [ax + (X - cx) * s, ay - (Y - cy) * s];
      const paper = sstep(2.05, 2.7, t);
      // sky: night, dusk, sun, paper
      const top = keys(t, [[0, [0.015, 0.04, 0.065]], [1.2, [0.04, 0.09, 0.15]], [1.7, [0.17, 0.13, 0.26]], [2.1, [0.5, 0.36, 0.42]], [2.5, [0.93, 0.76, 0.58]]]);
      const bot = keys(t, [[0, [0.035, 0.13, 0.17]], [1.2, [0.23, 0.17, 0.29]], [1.8, [0.45, 0.27, 0.27]], [2.2, [0.9, 0.62, 0.3]], [2.6, [0.98, 0.88, 0.62]]]);
      gU.uTop.value.set(...top); gU.uBot.value.set(...bot); gU.uPaper.value = paper;
      const alg = px(-8.1 * KX, 37.05), rise = smooth((t - 1.3) / 1.4);
      gU.uGlowC.value.set(...mixc(C.sun, C.warm, sstep(2.1, 2.7, t) * 0.6)); gU.uGlowP.value.set(alg[0] + 60, alg[1] + 340 - 470 * rise); gU.uGlowR.value = 420 + 560 * rise; gU.uGlowA.value = smooth((t - 1.2) / 0.8) * 0.8 * (1 - 0.4 * paper);
      // dots
      const euLevel = clamp((1 - sstep(1.2, 2.5, t)), 0, 1), fiLevel = sstep(1.2, 2.3, t);
      euMat.uniforms.uLevel.value = euLevel; euMat.uniforms.uSize.value = 3.6; euMat.uniforms.uPaper.value = paper;
      fiMat.uniforms.uLevel.value = fiLevel; fiMat.uniforms.uSize.value = 1.9; fiMat.uniforms.uPaper.value = paper;
      renderer.render(scene, cam3);

      // 2D: flare and ripples on Portugal, the pen, the places
      g2.clearRect(0, 0, W, H);
      const pf = px(-8.0 * KX, 39.4), flare = 1 - sstep(2.3, 2.7, t);
      if (flare > 0) {
        for (const b of BEATS) { const k = (t - b) / 1.0; if (k < 0 || k > 1 || b > 2.8) continue; const r = (14 + 190 * outExpo(k)) * Math.min(1, s / 40 + 0.35); g2.strokeStyle = css(C.sun, 0.5 * (1 - k) * flare); g2.lineWidth = 2.5 * (1 - k) + 0.6; g2.beginPath(); g2.arc(pf[0], pf[1], r, 0, 7); g2.stroke(); }
        const rr = (16 + 8 * pulse(t, 5)) * Math.min(1.4, 0.8 + s / 120), gr = g2.createRadialGradient(pf[0], pf[1], 0, pf[0], pf[1], rr * 3.2);
        gr.addColorStop(0, css(C.warm, 0.95 * flare)); gr.addColorStop(0.22, css(C.sun, 0.55 * flare)); gr.addColorStop(1, css(C.sun, 0)); g2.fillStyle = gr; g2.beginPath(); g2.arc(pf[0], pf[1], rr * 3.2, 0, 7); g2.fill();
      }
      if (P && paper < 1) { // portrait: the night sky darkens softly under the type so the northern dots never cross it
        const sk = (y, a) => css(mixc(top, bot, smooth(y / H)), a * (1 - paper)), sg = g2.createLinearGradient(0, 560, 0, 980);
        sg.addColorStop(0, sk(560, 0)); sg.addColorStop(0.4, sk(728, 0.88)); sg.addColorStop(0.62, sk(820, 0.7)); sg.addColorStop(1, sk(980, 0));
        g2.fillStyle = sg; g2.fillRect(0, 560, W, 420); }
      const u = penU(t), headLen = u * closeLen;
      const pathPx = (i) => px(pathPts[i][0], pathPts[i][1]);
      let last = 0; while (last + 1 < cum.length - 1 && cum[last + 1] <= headLen) last++;
      const head = (() => { if (u <= 0) return null; const i = Math.min(last, pathPts.length - 2), k = (headLen - cum[i]) / Math.max(1e-9, cum[i + 1] - cum[i]), a = pathPts[i], b = pathPts[i + 1]; return px(lerp(a[0], b[0], clamp(k)), lerp(a[1], b[1], clamp(k))); })();
      // land tint once the outline closes
      const tint = sstep(4.3, 4.9, t);
      if (tint > 0) { g2.beginPath(); ptRing.forEach((p, i) => { const q = px(p[0], p[1]); i ? g2.lineTo(q[0], q[1]) : g2.moveTo(q[0], q[1]); }); g2.closePath(); g2.fillStyle = css(mixc(C.sun, C.ochre, 0.3), 0.2 * tint * (0.4 + 0.6 * paper)); g2.fill(); }
      if (head) {
        const strokeTo = (from, to, w, col) => { g2.beginPath(); let started = false; for (let i = from; i <= Math.min(last, pathPts.length - 1); i++) { const q = pathPx(i); if (!started) { g2.moveTo(q[0], q[1]); started = true; } else g2.lineTo(q[0], q[1]); } if (to) g2.lineTo(head[0], head[1]); g2.lineJoin = 'round'; g2.lineCap = 'round'; g2.lineWidth = w; g2.strokeStyle = col; g2.stroke(); };
        const glowA = 0.35 + 0.65 * (1 - paper), drawn = Math.min(1, u);
        strokeTo(0, true, 20, css(C.sun, 0.14 * glowA)); strokeTo(0, true, 9, css(C.sun, 0.36 * glowA)); strokeTo(0, true, 4, css(mixc(C.warm, C.sun, 0.2), 0.95 * (1 - paper)));
        strokeTo(0, true, 3.4, css(mixc(C.ink, C.green, 0.0), 0.88 * paper));
        if (t < T_PEN1 + 0.05) { const hr = 34, hg = g2.createRadialGradient(head[0], head[1], 0, head[0], head[1], hr); hg.addColorStop(0, css([1, 1, 0.95], 1)); hg.addColorStop(0.2, css(C.warm, 0.85)); hg.addColorStop(1, css(C.sun, 0)); g2.fillStyle = hg; g2.beginPath(); g2.arc(head[0], head[1], hr, 0, 7); g2.fill(); }
        void drawn;
      }
      // the 17 places
      const placeCol = mixc(C.sun, C.green, paper);
      for (const p of places) {
        const k = t - p.t; if (k < 0) continue; const q = px(p.X, p.Y), r0 = 5.2 + 1.2 * pulse(t, 6) * (t > 4.9 ? 0.5 : 0);
        const ringK = clamp(k / 0.55); if (ringK < 1) { g2.strokeStyle = css(C.sun, 0.7 * (1 - ringK) * (1 - paper) + 0.4 * (1 - ringK) * paper); g2.lineWidth = 2.5 * (1 - ringK) + 0.5; g2.beginPath(); g2.arc(q[0], q[1], 6 + 34 * outExpo(ringK), 0, 7); g2.stroke(); }
        const gr = g2.createRadialGradient(q[0], q[1], 0, q[0], q[1], 24); gr.addColorStop(0, css(C.sun, 0.55 * (0.4 + 0.6 * (1 - paper)) * smooth(k / 0.2))); gr.addColorStop(1, css(C.sun, 0)); g2.fillStyle = gr; g2.beginPath(); g2.arc(q[0], q[1], 24, 0, 7); g2.fill();
        g2.fillStyle = css(placeCol, 1); g2.beginPath(); g2.arc(q[0], q[1], r0 * (1 + 0.2 * Math.exp(-k * 8)), 0, 7); g2.fill();
        if (paper > 0.5) { g2.strokeStyle = css(C.paper, 0.9); g2.lineWidth = 1.5; g2.stroke(); }
      }
      // the district capitals: small ink dots, lighting across the country on the beats
      for (const p of caps) { const k = t - p.t; if (k < 0) continue; const q = px(p.X, p.Y), rk2 = clamp(k / 0.5);
        if (rk2 < 1) { g2.strokeStyle = css(C.ink, 0.32 * (1 - rk2)); g2.lineWidth = 1.6; g2.beginPath(); g2.arc(q[0], q[1], 4 + 14 * outExpo(rk2), 0, 7); g2.stroke(); }
        g2.fillStyle = css(C.ink, 0.88); g2.beginPath(); g2.arc(q[0], q[1], 3.6 * (1 + 0.2 * Math.exp(-k * 8)), 0, 7); g2.fill(); g2.strokeStyle = css(C.paper, 0.9); g2.lineWidth = 1.2; g2.stroke(); }
      // Great Britain and Ireland, top right, on the paper in the same style as Portugal; London has a clear green dot
      { const ia = smooth((t - 4.0) / 0.7); if (ia > 0) { g2.save(); g2.globalAlpha = ia;
          const sy = PX(23, 34), sx = sy * 0.6, ox = PX(1660, 636), oy = PX(62, 830), Pj = (lon, lat) => [ox + (lon + 10.5) * sx, oy + (60.9 - lat) * sy];
          g2.fillStyle = css(mixc(C.sun, C.ochre, 0.3), 0.24); g2.strokeStyle = css(C.ink, 0.85); g2.lineWidth = 2.4; g2.lineJoin = 'round';
          for (const r of ukRings) { g2.beginPath(); r.forEach((p, i) => { const q = Pj(p[0] / KO, p[1]); i ? g2.lineTo(q[0], q[1]) : g2.moveTo(q[0], q[1]); }); g2.closePath(); g2.fill(); g2.stroke(); }
          g2.fillStyle = css(mixc(C.ochre, C.ink, 0.35), 0.5); for (const d of ukDots) { const q = Pj(d[0], d[1]); g2.beginPath(); g2.arc(q[0], q[1], PX(1.7, 2.3), 0, 7); g2.fill(); }
          const lq = Pj(-0.1276, 51.5072), la = smooth((t - 4.88) / 0.6), rr = ((t - 4.88) % 2.4) / 2.4;
          if (t > 4.88) { g2.strokeStyle = css(C.green, 0.45 * (1 - rr)); g2.lineWidth = 2; g2.beginPath(); g2.arc(lq[0], lq[1], 9 + 20 * rr, 0, 7); g2.stroke(); }
          g2.fillStyle = css(C.green, la); g2.beginPath(); g2.arc(lq[0], lq[1], 8.5, 0, 7); g2.fill(); g2.strokeStyle = css(C.paper, la); g2.lineWidth = 2; g2.stroke();
          g2.strokeStyle = css(C.green, la); g2.lineWidth = 2; g2.beginPath(); g2.moveTo(lq[0], lq[1] + 12); g2.lineTo(lq[0], lq[1] + 40); g2.stroke();
          g2.font = PX('500 28px "IBM Plex Sans"', '500 36px "IBM Plex Sans"'); g2.textAlign = 'right'; g2.fillStyle = css(C.ink, la); g2.fillText('London', PX(1822, lq[0] + 44), lq[1] + PX(70, 80));
          g2.restore(); } }
      // a short note beside the Algarve: the next shot is its weather map
      { const na = smooth((t - 5.42) / 0.5); if (na > 0) { const al = px(-8.2 * KX, 37.1); g2.save(); g2.globalAlpha = na; g2.textAlign = 'right'; g2.font = '400 30px "IBM Plex Sans"'; g2.fillStyle = css(C.ink, 0.9);
          if (!P) { g2.fillText('Next: a closer look at the Algarve', al[0] - 120 - (1 - na) * 14, al[1] - 8);
          g2.strokeStyle = css(C.green, 0.9); g2.lineWidth = 3; g2.beginPath(); g2.moveTo(al[0] - 106, al[1] - 18); g2.lineTo(al[0] - 62, al[1] - 18); g2.stroke(); g2.beginPath(); g2.moveTo(al[0] - 72, al[1] - 27); g2.lineTo(al[0] - 62, al[1] - 18); g2.lineTo(al[0] - 72, al[1] - 9); g2.stroke(); }
          else { // portrait: the note sits east of the Algarve (in Spain's faded dots), the arrow points west to it
            const nx = al[0] + 262 + (1 - na) * 14, ny = al[1] - 10; g2.textAlign = 'left'; g2.font = '400 36px "IBM Plex Sans"';
            g2.fillText('Next: a closer look', nx, ny - 22); g2.fillText('at the Algarve', nx, ny + 24);
            g2.strokeStyle = css(C.green, 0.9); g2.lineWidth = 3.5; g2.beginPath(); g2.moveTo(nx - 22, ny - 18); g2.lineTo(nx - 82, ny - 18); g2.stroke(); g2.beginPath(); g2.moveTo(nx - 70, ny - 29); g2.lineTo(nx - 82, ny - 18); g2.lineTo(nx - 70, ny - 7); g2.stroke(); }
          g2.restore(); } }
      // after the landing the places breathe on the beats
      if (t > 4.88) for (const b of BEATS) { const k = (t - b) / 0.9; if (k < 0 || k > 1 || b < 4.8) continue; for (const p of places) { const q = px(p.X, p.Y); g2.strokeStyle = css(C.green, 0.28 * (1 - k)); g2.lineWidth = 1.6; g2.beginPath(); g2.arc(q[0], q[1], 6 + 14 * outCubic(k), 0, 7); g2.stroke(); } }

      // one wordmark, one continuous move: night first screen (top left, smaller) to the dawn title; paper to ink with the sky
      { const mm = smooth((t - 1.75) / 0.98), cc = smooth((t - 2.05) / 0.25), push = smooth((t - 2.73) / 4.31);
        const ink = css(mixc(C.paper, C.ink, cc)), sub = css(mixc(hex('#d9d4c6'), hex('#666860'), cc));
        wm.style.transform = P ? `translate(0px, ${lerp(350, 362, mm).toFixed(2)}px) scale(${lerp(0.86, 1, mm).toFixed(4)})` : `translate(150px, ${lerp(236, 410, mm).toFixed(2)}px) scale(${lerp(0.803, 1, mm).toFixed(4)})`;
        wmA.style.color = wmB.style.color = ink; wmDot.style.color = css(mixc(hex('#4fbf4f'), C.green, cc));
        flagsEl.style.transform = P ? `translate(0px, ${lerp(732, 634, mm).toFixed(2)}px) scale(${lerp(1, 0.9, mm).toFixed(4)})` : `translate(150px, ${lerp(565, 722, mm).toFixed(2)}px) scale(${lerp(1, 0.82, mm).toFixed(4)})`;
        mains.forEach((m) => { m.style.color = ink; }); subs.forEach((m) => { m.style.color = sub; }); flagCv.forEach((c) => { c.style.boxShadow = `0 0 0 1.5px ${css(mixc(C.paper, C.ink, cc), 0.45)}`; });
        const lo = 1 - smooth((t - 1.75) / 0.4); siteLine.style.opacity = String(lo); nightRule.style.opacity = String(lo);
        rule.style.transform = `scaleX(${smooth((t - 2.5) / 0.9)})`;
        const tk = smooth((t - 2.45) / 0.7); tag.style.opacity = String(tk); tag.style.transform = `translateY(${((1 - tk) * 12).toFixed(2)}px)`;
        stage.style.transform = `scale(${(1 + 0.03 * push).toFixed(4)})`; }
      const r = prng(seed + Math.floor(t * 24)); for (let i = 0; i < gi.data.length; i += 4) { const v = r() * 255; gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v; gi.data[i + 3] = 255; } gg.putImageData(gi, 0, 0);
      void shot;
    },
    dispose() { for (const d of disposables) d.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); },
  };
}
