// The weather on the map: Portugal as the 3D land slab with one warm-coloured bar per district capital, each with its real
// IPMA reading from production/data-weather-snapshot.json (weather.promptugal.news, "reading of 1 Dec 2026, 17:00 UTC"), Faro
// in green. Bars rise on the beats, north to south; the source and date sit under the map in mono. Near the end the values
// settle and the camera starts turning south, ending on the framing that weather-map (s06) opens with.
// In the spirit of Site__Agent__Studio newsreel-weather-pt/scene.js (Apache-2.0). Transparent, over the reel's backdrop.
// Every number on screen comes from the snapshot file. Deterministic in t.
// Portrait (ctx.portrait, the vertical cut): the presenter window fills the top (y 250-790), so the heading with the date and
// source sits just under it and the map with its two label columns fills the zone below (y ~920-1360), above the subtitles.
import { clamp, smooth, outExpo, outCubic, keys, el } from '../lib/kit.js';
import { buildWorld, mx, mz, SLAB, HANDOFF } from '../lib/weather-world.js';
import { HANDOFF_P, fogFor } from '../lib/weather-pt-portrait.js';
export const meta = { id: 'weather-pt', title: 'Weather on the map: IPMA readings for the district capitals' };

const lerp = (a, b, k) => a + (b - a) * k;
const STOPS = [[5, '#f6e3b4'], [9, '#f3b648'], [13, '#e8923a'], [16, '#ec7a00']];
function warm(THREE, v) {
  let i = 0; while (i < STOPS.length - 2 && v > STOPS[i + 1][0]) i++;
  const [a, ca] = STOPS[i], [b, cb] = STOPS[i + 1], k = clamp((v - a) / (b - a));
  return new THREE.Color(ca).lerp(new THREE.Color(cb), k);
}

export async function create({ root, canvas, THREE, json, params, W, H, portrait }) {
  const PT = !!portrait, HO = PT ? HANDOFF_P : HANDOFF;
  const snap = await json('../' + (params.data || 'data-weather-snapshot.json'));
  const R = PT ? [80, 920, 900, 440] : (params.region || [880, 70, 944, 800]);
  const world = await buildWorld({ THREE, json, canvas: canvas(), W, H });
  const { renderer, scene, keep } = world;
  const cx = R[0] + R[2] / 2, cy = PT ? 1150 : 440;
  // north to south, so the bars climb down the country; Faro (the south coast) is last
  const cities = [...snap.places].sort((a, b) => b.at[1] - a.at[1]);
  const T0 = 0.54, STEP = 0.125, K = 0.052, BW = 0.075;
  const barGeo = keep(new THREE.BoxGeometry(BW, 1, BW)); barGeo.translate(0, 0.5, 0);
  const bars = cities.map((c, i) => {
    const isFaro = c.id === 'faro', col = isFaro ? new THREE.Color('#006600') : warm(THREE, c.temp_c);
    const m = new THREE.Mesh(barGeo, keep(new THREE.MeshLambertMaterial({ color: col })));
    m.position.set(mx(c.at[0]), SLAB, mz(c.at[1])); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const foot = new THREE.Mesh(keep(new THREE.CircleGeometry(0.06, 24)), keep(new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false })));
    foot.rotation.x = -Math.PI / 2; foot.position.set(m.position.x, SLAB + 0.002, m.position.z); scene.add(foot);
    return { c, m, foot, h: c.temp_c * K, t: T0 + i * STEP, left: c.at[0] < -8.3, isFaro };
  });

  const ui = el(root, 'div', { position: 'absolute', inset: '0', pointerEvents: 'none' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H); Object.assign(svg.style, { position: 'absolute', inset: '0' }); ui.append(svg);
  const LFS = 30;
  const labs = bars.map((b) => {
    const faro = b.isFaro;
    const fs = PT ? (faro ? LFS + 2 : LFS) : (faro ? 23 : 20);
    const d = el(ui, 'div', { position: 'absolute', left: '0', top: '0', whiteSpace: 'nowrap', background: faro ? '#006600' : '#fffdf8', color: faro ? '#fff' : '#121317', font: `500 ${fs}px/1 var(--sans)`, padding: PT ? '6px 9px 7px 8px' : '7px 10px 8px 10px', borderLeft: faro ? '5px solid #fff' : '4px solid ' + warm(THREE, b.c.temp_c).getStyle(), boxShadow: '0 3px 10px rgba(15,59,76,.2)', opacity: '0' });
    el(d, 'span', {}, b.c.name + ' '); el(d, 'b', { font: `700 ${fs}px/1 var(--sans)`, fontVariantNumeric: 'tabular-nums' }, b.c.temp_c.toFixed(1) + (PT ? '°' : ' °C'));
    const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); ln.setAttribute('stroke', faro ? '#006600' : '#121317'); ln.setAttribute('stroke-width', '1.4'); svg.append(ln);
    return { d, ln, w: 0, h: 0 };
  });
  try { await Promise.all(['500 20px "IBM Plex Sans"', '700 20px "IBM Plex Sans"', '400 20px "IBM Plex Mono"'].map((f) => document.fonts.load(f))); await document.fonts.ready; } catch { /* fallback */ }
  labs.forEach((l) => { const r = l.d.getBoundingClientRect(); l.w = r.width; l.h = r.height; });
  const src = PT
    ? el(ui, 'div', { position: 'absolute', left: '60px', width: '900px', top: '856px', textAlign: 'center', font: '400 27px/1.3 var(--mono)', color: '#4d4e48', whiteSpace: 'nowrap' }, 'IPMA, °C · 1 Dec 2026, 17:00 UTC · weather.promptugal.news')
    : el(ui, 'div', { position: 'absolute', left: R[0] + 'px', width: R[2] + 'px', top: '806px', textAlign: 'center', font: '400 20px/1.3 var(--mono)', color: '#666860', whiteSpace: 'nowrap' }, 'IPMA observations via weather.promptugal.news · 1 Dec 2026, 17:00 UTC');
  const hint = PT
    ? el(ui, 'div', { position: 'absolute', left: '60px', width: '900px', top: '802px', textAlign: 'center', font: '500 42px/1.15 var(--serif)', color: '#121317', whiteSpace: 'nowrap' }, 'The 18 district capitals, as IPMA measured them')
    : el(ui, 'div', { position: 'absolute', left: R[0] + 'px', width: R[2] + 'px', top: '770px', textAlign: 'center', font: '500 24px/1.2 var(--serif)', color: '#121317', whiteSpace: 'nowrap' }, 'The 18 district capitals, as IPMA measured them');

  const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 80);
  const tgtOf = (lat) => [mx(-8.1), 0, mz(lat)];
  const setCam = (lat, d, elv, az, shift, shy) => {
    const t = tgtOf(lat), e = elv * Math.PI / 180, a = az * Math.PI / 180;
    camera.position.set(t[0] + d * Math.cos(e) * Math.sin(a), t[1] + d * Math.sin(e), t[2] + d * Math.cos(e) * Math.cos(a));
    camera.lookAt(t[0], t[1], t[2]); camera.setViewOffset(W, H, -shift, -shy, W, H); camera.updateMatrixWorld(true);
  };
  const toPx = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };
  const SH = cx - W / 2, SY = cy - H / 2, DP = 34, LCP = 100, RCP = 110;
  const gl = (x) => smooth(x);
  const camAt = (t) => {
    const k = (kk) => keys(t, kk, gl);
    const D0 = PT ? DP : 15.4, D1 = PT ? DP * 14.6 / 15.4 : 14.6;
    return { lat: k([[0, 39.6], [3.0, 39.55], [4.32, HO.lat]]), d: Math.exp(k([[0, Math.log(D0)], [3.0, Math.log(D1)], [4.32, Math.log(HO.d)]])), el: k([[0, 47], [3.0, 47], [4.32, HO.el]]), az: k([[0, -16], [3.0, -10], [4.32, HO.az]]), shift: k([[0, SH], [3.0, SH], [4.32, HO.shift]]), shy: k([[0, SY], [3.0, SY], [4.32, HO.shy]]) };
  };

  return {
    render(t, d) {
      t = clamp(t, 0, d);
      const c = camAt(t); setCam(c.lat, c.d, c.el, c.az, c.shift, c.shy); if (PT) fogFor(world.scene, c.d);
      const sink = 1 - smooth((t - 3.0) / 0.9);  // the values settle as the camera turns south
      const lab = [[], []];
      bars.forEach((b, i) => {
        const rk = outCubic((t - b.t) / 0.55), h = Math.max(0.0001, b.h * rk * sink);
        b.m.scale.y = h; b.m.visible = b.foot.visible = rk > 0 && sink > 0.01; b.foot.material.opacity = 0.35 * Math.min(1, rk) * sink;
        const [px, py] = toPx(b.m.position.x, SLAB + h, b.m.position.z);
        const a = clamp((t - b.t - 0.25) / 0.35) * clamp(sink * 1.6 - 0.2);
        labs[i].d.style.opacity = String(a); b.px = px; b.py = py; b.a = a; lab[b.left ? 0 : 1].push(b);
      });
      const LC = PT ? cx - LCP : cx - 150, RC = PT ? cx + RCP : cx + 170;   // inner edges of the label columns
      lab.forEach((col, side) => {
        col.sort((p, q) => p.py - q.py);
        let prev = -1e9; const GAP = PT ? 48 : 34, top = PT ? 948 : 96, bot = PT ? 1335 : 790;
        col.forEach((b) => { b.ly = Math.max(b.py, prev + GAP, top); prev = b.ly; });
        const over = prev - bot; if (over > 0) { let nxt = 1e9; for (let j = col.length - 1; j >= 0; j--) { col[j].ly = Math.min(col[j].ly, nxt - GAP, bot); nxt = col[j].ly; } }
        col.forEach((b) => {
          const l = labs[bars.indexOf(b)], x = side === 0 ? LC - l.w : RC, y = b.ly - l.h / 2;
          l.d.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
          l.ln.setAttribute('x1', b.px.toFixed(1)); l.ln.setAttribute('y1', b.py.toFixed(1)); l.ln.setAttribute('x2', (side === 0 ? LC : RC).toFixed(1)); l.ln.setAttribute('y2', b.ly.toFixed(1));
          l.ln.setAttribute('opacity', String(b.a * 0.8));
        });
      });
      const sk = smooth((t - 0.3) / 0.5), tl = 1 - smooth((t - 3.6) / 0.5);
      src.style.opacity = String(sk * tl); hint.style.opacity = String(sk * tl);
      renderer.render(scene, camera);
    },
    dispose() { world.dispose(); },
  };
}
