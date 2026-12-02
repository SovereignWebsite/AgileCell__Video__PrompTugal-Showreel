// The weather map: Portugal as a solid land slab on a pale sea in low Algarve sun; the camera glides from the whole
// country down to the Algarve and the 17 places light up on the beat as green pins with their names, then "17 places".
// No values of any kind: only places and names (nothing reads as today's forecast).
// From: Site__Agent__Studio site/productions/lab/newsreel-weather-pt/scene.js (Apache-2.0): the extruded Portugal slab
// and the projected pins, re-lit as a daylight scene in the PrompTugal.news brand. Portugal's outline is the 1:50m
// ring in lib/weather-map-pt50.json (Natural Earth, public domain, via world-atlas, ISC; copied from newsreel-weather-pt/data.js);
// Spain is the simpler 110m outline, hazed. Deterministic in t.
import { clamp, smooth, outExpo, outCubic, outBack, keys, el } from '../lib/kit.js';
export const meta = { id: 'weather-map', title: 'Weather map: 17 places in the Algarve' };

const LON0 = -8.15, LAT0 = 37.15, CS = Math.cos(37.2 * Math.PI / 180);
const mx = (lon) => (lon - LON0) * CS, mz = (lat) => -(lat - LAT0);
const SLAB = 0.15;

export async function create({ root, canvas, THREE, json, W, H }) {
  const geo = await json('lib/geo.json');
  const places = [...geo.algarve].sort((a, b) => a.at[0] - b.at[0]);
  const fine = await json('lib/weather-map-pt50.json');
  let pt = fine.ring.slice(); if (pt[0][0] === pt[pt.length - 1][0] && pt[0][1] === pt[pt.length - 1][1]) pt.pop();
  const coarse = new Set(geo.outline.pt[0][0].map((q) => q.join()));
  const es0 = geo.outline.es[0][0].slice(0, -1);
  // Spain tucks 0.3 degrees under Portugal along the shared border, so no sliver of sea shows between the two outlines
  const es = es0.map((q, i) => (coarse.has(q.join()) && i > 0 && i < 18 && q[1] > 37.2 && q[1] < 41.8 ? [q[0] - 0.3, q[1]] : q));

  const cv = canvas();
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#e6eef2'); scene.fog = new THREE.Fog('#e6eef2', 12, 24);
  const own = []; const keep = (x) => { own.push(x); return x; };

  // sea: pale near the coast, deeper to the Atlantic, from a blurred land mask
  const MW = 2200, MH = 1100, L0 = -32, L1 = 14, B0 = 28, B1 = 52;
  const mc = document.createElement('canvas'); mc.width = MW; mc.height = MH; const g = mc.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, MW, MH); g.filter = 'blur(9px)'; g.fillStyle = '#fff';
  for (const ring of [pt, es]) { g.beginPath(); ring.forEach(([lo, la], i) => { const x = (lo - L0) / (L1 - L0) * MW, y = (B1 - la) / (B1 - B0) * MH; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill(); }
  const maskTex = keep(new THREE.CanvasTexture(mc)); maskTex.colorSpace = THREE.NoColorSpace;
  const sx0 = mx(L0), sx1 = mx(L1), sz0 = mz(B1), sz1 = mz(B0);
  const sea = new THREE.Mesh(keep(new THREE.PlaneGeometry(sx1 - sx0, sz1 - sz0)), keep(new THREE.ShaderMaterial({
    uniforms: { uM: { value: maskTex }, uC: { value: new THREE.Vector2(mx(-9.2), mz(38.5)) }, uS: { value: new THREE.Vector2(mx(-11), mz(34.5)) } },
    vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uM; uniform vec2 uC, uS; varying vec2 vU; varying vec3 vW;
      void main(){
        float m = texture2D(uM, vU).r;
        vec3 sea = vec3(0.902, 0.933, 0.949), shallow = vec3(0.80, 0.88, 0.89), deep = vec3(0.059, 0.231, 0.298);
        float far = smoothstep(3.0, 11.0, length(vW.xz - uC));
        vec3 c = mix(sea, deep, far * 0.42);
        c = mix(c, shallow, smoothstep(0.0, 0.5, m) * 0.9 * (1.0 - far));
        float rip = 0.5 + 0.5 * sin(m * 38.0); c += (rip - 0.5) * 0.018 * smoothstep(0.02, 0.2, m) * (1.0 - smoothstep(0.4, 0.8, m));
        float sg = length(vW.xz - uS); c += vec3(1.0, 0.74, 0.32) * 0.05 * exp(-sg * sg / 10.0) + vec3(1.0, 0.8, 0.5) * 0.035 * exp(-sg * sg / 70.0);
        gl_FragColor = vec4(c, 1.0);
      }` })));
  sea.rotation.x = -Math.PI / 2; sea.position.set((sx0 + sx1) / 2, -0.001, (sz0 + sz1) / 2); sea.rotation.z = 0;
  // PlaneGeometry after -90deg x rotation: v up is -z (north), as the mask is drawn north at the top
  scene.add(sea);
  const shadowPlane = new THREE.Mesh(keep(new THREE.PlaneGeometry(40, 40)), keep(new THREE.ShadowMaterial({ color: '#0f3b4c', opacity: 0.34 })));
  shadowPlane.rotation.x = -Math.PI / 2; shadowPlane.position.set(0, 0.0005, -2); shadowPlane.receiveShadow = true; scene.add(shadowPlane);

  // land
  const slabOf = (ring, depth, color, y, edge = '#121317', edgeA = 1) => {
    const shape = new THREE.Shape(ring.map(([lo, la]) => new THREE.Vector2(mx(lo), -mz(la))));
    const geom = keep(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 }));
    const m = new THREE.Mesh(geom, keep(new THREE.MeshLambertMaterial({ color })));
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.castShadow = true; m.receiveShadow = true; scene.add(m);
    const ln = new THREE.LineSegments(keep(new THREE.EdgesGeometry(geom, 20)), keep(new THREE.LineBasicMaterial({ color: edge, transparent: edgeA < 1, opacity: edgeA })));
    ln.rotation.x = -Math.PI / 2; ln.position.y = y; scene.add(ln); return m;
  };
  slabOf(es, SLAB * 0.55, '#e9e5db', 0, '#7c8a90', 0.3);
  slabOf(pt, SLAB, '#ece7da', 0.0);

  scene.add(keep(new THREE.HemisphereLight('#fffaf0', '#e6eef2', 2.9)));
  const sun = new THREE.DirectionalLight('#f8d08a', 1.15); sun.position.set(-5, 4.4, -5); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 0.5; sc.far = 30; sun.shadow.radius = 9; sun.shadow.blurSamples = 12; sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);

  // pins
  const T0 = 0.539, STEP = 0.135;
  const pinGeo = keep(new THREE.SphereGeometry(0.0145, 20, 14)), stemGeo = keep(new THREE.CylinderGeometry(0.0028, 0.0028, 1, 8)), ringGeo = keep(new THREE.RingGeometry(0.9, 1, 40));
  const gm = keep(new THREE.MeshBasicMaterial({ color: '#006600' }));
  const pins = places.map((p, i) => {
    const grp = new THREE.Group(); grp.position.set(mx(Math.min(p.at[0], -7.49)), SLAB, mz(p.at[1])); scene.add(grp);
    const head = new THREE.Mesh(pinGeo, gm); const stem = new THREE.Mesh(stemGeo, gm);
    const rm = keep(new THREE.MeshBasicMaterial({ color: '#006600', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    const ring = new THREE.Mesh(ringGeo, rm); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.004;
    const dot = new THREE.Mesh(keep(new THREE.CircleGeometry(0.009, 16)), keep(new THREE.MeshBasicMaterial({ color: '#121317' }))); dot.rotation.x = -Math.PI / 2; dot.position.y = 0.003;
    const pm = keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uA; varying vec2 vU; void main(){ float d = length(vU - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 1.6); gl_FragColor = vec4(mix(vec3(0.0, 0.4, 0.0), vec3(0.95, 0.72, 0.28), 0.35), a * uA); }' }));
    const pool = new THREE.Mesh(keep(new THREE.CircleGeometry(0.1, 32)), pm); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.002;
    grp.add(pool);
    head.castShadow = true; stem.castShadow = true; grp.add(head, stem, ring, dot);
    return { p, grp, head, stem, ring, rm, dot, pm, t: T0 + i * STEP };
  });
  const HEAD_H = 0.06;

  // tags (DOM, projected) and their leaders
  const ui = el(root, 'div', { position: 'absolute', inset: '0', pointerEvents: 'none' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H); Object.assign(svg.style, { position: 'absolute', inset: '0' }); ui.append(svg);
  const tags = pins.map((pn) => {
    const d = el(ui, 'div', { position: 'absolute', left: '0', top: '0', whiteSpace: 'nowrap', background: '#fffdf8', color: '#121317', font: '600 21px/1 var(--sans)', padding: '7px 10px 8px 9px', borderLeft: '5px solid #006600', boxShadow: '0 3px 10px rgba(15,59,76,.22)', opacity: '0' }, pn.p.name);
    const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); ln.setAttribute('stroke', '#121317'); ln.setAttribute('stroke-width', '1.5'); svg.append(ln);
    return { d, ln, w: 0, h: 0 };
  });

  // title: a counter that ticks with the pins, then "places" and the line
  const title = el(ui, 'div', { position: 'absolute', left: '96px', top: '330px', color: '#121317' });
  const row = el(title, 'div', { display: 'flex', alignItems: 'baseline', gap: '26px', font: '500 230px/0.95 var(--serif)', letterSpacing: '-0.02em' });
  const num = el(row, 'span', { display: 'inline-block', minWidth: '2.3ch', textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: '#006600' }, '0');
  const word = el(row, 'span', { font: '500 92px/1 var(--serif)', letterSpacing: '-0.01em' }, 'places');
  const rib = el(title, 'div', { display: 'flex', height: '8px', width: '470px', margin: '30px 0 0 10px' });
  for (const c of ['#3a8f3a', '#f2c200', '#ec7a00', '#d0202a']) el(rib, 'div', { flex: '1', background: c });
  const mono = el(title, 'div', { font: '400 25px/1.35 var(--mono)', color: '#666860', margin: '16px 0 0 10px', whiteSpace: 'nowrap' }, 'weather.promptugal.news · IPMA warnings · fire risk · sea · UV');

  // tag placement: chosen once at the final camera, from a fixed list of slots, so no two tags or pins collide
  const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 80);
  const SHIFT = 400, SHY = -60;
  const FIN = { tgt: [mx(-8.17), 0, mz(37.14)], d: 2.7, el: 40, az: 4 };
  const setCam = (tgt, d, elv, az, shift, shy = SHY) => {
    const e = elv * Math.PI / 180, a = az * Math.PI / 180;
    camera.position.set(tgt[0] + d * Math.cos(e) * Math.sin(a), tgt[1] + d * Math.sin(e), tgt[2] + d * Math.cos(e) * Math.cos(a));
    camera.lookAt(tgt[0], tgt[1], tgt[2]); camera.setViewOffset(W, H, -shift, -shy, W, H); camera.updateMatrixWorldBounds?.(); camera.updateMatrixWorld(true);
  };
  const toPx = (v3) => { const v = v3.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };
  setCam(FIN.tgt, FIN.d, FIN.el, FIN.az, SHIFT, SHY);
  const fin = pins.map((pn) => toPx(new THREE.Vector3(pn.grp.position.x, SLAB + HEAD_H, pn.grp.position.z)));
  const base = pins.map((pn) => toPx(new THREE.Vector3(pn.grp.position.x, SLAB, pn.grp.position.z)));
  const sc0 = base[0]; void sc0;
  // measure tags (after the fonts are in)
  try { await Promise.all(['600 21px "IBM Plex Sans"', '500 92px Newsreader', '400 25px "IBM Plex Mono"'].map((f) => document.fonts.load(f))); await document.fonts.ready; } catch { /* system fallback */ }
  tags.forEach((tg, i) => { tg.d.textContent = pins[i].p.name; });
  tags.forEach((tg) => { tg.d.style.opacity = '0'; const r = tg.d.getBoundingClientRect(); tg.w = r.width; tg.h = r.height; });
  const UP = new Set(['monchique', 'alcoutim', 'silves', 'sao-bras-de-alportel', 'aljezur', 'lagoa', 'castro-marim']);
  const slotsFor = (id) => { const sg = UP.has(id) ? -1 : 1, out = []; for (const m of [46, 92, 138, 184, 230]) for (const dx of [0, -70, 70, -140, 140, -210, 210]) out.push([dx, sg * m]); for (const m of [50, 100, 150]) for (const dx of [0, -70, 70]) out.push([dx, -sg * m]); return out; };
  const placed = [], off = [], segs = [];
  const hit = (a, b) => a[0] < b[2] + 6 && a[2] > b[0] - 6 && a[1] < b[3] + 6 && a[3] > b[1] - 6;
  const ccw = (a, b, c) => (c[1] - a[1]) * (b[0] - a[0]) > (b[1] - a[1]) * (c[0] - a[0]);
  const cross = (p, q, r, u) => ccw(p, r, u) !== ccw(q, r, u) && ccw(p, q, r) !== ccw(p, q, u);
  const edgePt = (px, r, up) => [Math.max(r[0], Math.min(px, r[2])), up ? r[3] : r[1]];
  const crowd = fin.map((f, i) => fin.filter((g, j) => j !== i && Math.hypot(f[0] - g[0], f[1] - g[1]) < 110).length);
  const seq = pins.map((_, i) => i).sort((a, b) => crowd[b] - crowd[a] || a - b), offs = [], placedBy = [], segBy = [];
  for (const i of seq) {
    const [px, py] = fin[i];
    let best = null;
    for (const [dx, dy] of slotsFor(pins[i].p.id)) {
      const cx = px + dx, cy = py + dy, r = [cx - tags[i].w / 2, cy - tags[i].h / 2, cx + tags[i].w / 2, cy + tags[i].h / 2];
      if (r[0] < 96 || r[2] > 1830 || r[1] < 150 || r[3] > 860) continue;
      if (placed.some((q) => hit(r, q))) continue;
      if (fin.some((f, j) => j !== i && f[0] > r[0] - 16 && f[0] < r[2] + 16 && f[1] > r[1] - 26 && f[1] < r[3] + 16)) continue;
      const e = edgePt(px, r, cy > py), seg = [[px, py], e];
      let sc = Math.hypot(e[0] - px, e[1] - py) + Math.abs(dx) * 0.3;
      for (const [a, b] of segs) if (cross(seg[0], seg[1], a, b)) sc += 500;
      for (const q of placed) { const o2 = [q[0], q[1]], o3 = [q[2], q[3]]; if (cross(seg[0], seg[1], o2, [q[2], q[1]]) || cross(seg[0], seg[1], [q[0], q[3]], o3)) sc += 300; }
      if (!best || sc < best.sc) best = { dx, dy, r, sc, seg };
    }
    if (!best) console.warn('weather-map: no tag slot for', pins[i].p.id);
    if (!best) best = { dx: 0, dy: -60, r: [px - tags[i].w / 2, py - 80, px + tags[i].w / 2, py - 40], seg: [[px, py], [px, py - 40]] };
    placed.push(best.r); offs[i] = [best.dx, best.dy]; segs.push(best.seg);
  }
  offs.forEach((o, i) => { off[i] = o; });

  const glide = (x) => 0.4 * smooth(x) + 0.6 * outCubic(x);
  const lookAt = (t) => {
    const k = clamp(t / 2.6), e = outCubic(k), slow = clamp((t - 2.6) / 1.9);
    const logd = keys(t, [[0, Math.log(15)], [2.1, Math.log(FIN.d * 1.04)], [4.4, Math.log(FIN.d)]], glide);
    const tgt = [0, 1, 2].map((j) => keys(t, [[0, [mx(-8.1), 0, mz(39.6)][j]], [2.1, FIN.tgt[j]], [4.4, FIN.tgt[j]]], glide));
    void e; void slow;
    return { tgt, d: Math.exp(logd), el: keys(t, [[0, 44], [2.1, FIN.el + 1], [4.4, FIN.el]], glide), az: keys(t, [[0, -26], [2.1, 4], [4.4, 4]], glide), shift: SHIFT * glide(t / 2.1) };
  };

  const v = new THREE.Vector3();
  return {
    render(t, d) {
      t = clamp(t, 0, d);
      const c = lookAt(t); setCam(c.tgt, c.d, c.el, c.az, c.shift, SHY * glide(t / 2.1));
      // atlantic grade drifts a touch warmer as we arrive
      let n = 0;
      pins.forEach((pn, i) => {
        const a = (t - pn.t) / 0.32, on = a > 0; if (on) n++;
        const zs = Math.pow(clamp(c.d / FIN.d, 1, 6), 0.75), k = outBack(clamp(a), 1.8) * zs, drop = (1 - clamp(a * 1.4)) * 0.18;
        pn.head.visible = pn.stem.visible = pn.dot.visible = on;
        pn.head.position.y = HEAD_H + drop; pn.stem.scale.y = HEAD_H; pn.stem.position.y = HEAD_H / 2 + drop * 0.5;
        pn.head.scale.setScalar(Math.max(0.01, k)); pn.stem.scale.x = pn.stem.scale.z = Math.max(0.01, k);
        const rk = clamp((t - pn.t - 0.05) / 0.6); pn.ring.scale.setScalar(0.02 + 0.07 * outExpo(rk)); pn.rm.opacity = on ? 0.55 * (1 - rk) : 0;
        { const pk = clamp((t - pn.t) / 0.5); pn.pm.uniforms.uA.value = on ? 0.55 * (0.7 + 0.3 * (1 - pk)) * outExpo(pk * 2) : 0; }
        const tg = tags[i], zk = smooth((FIN.d * 1.0 / c.d - 0.55) / 0.25), ta = clamp((t - pn.t - 0.12) / 0.3) * zk, e = outExpo(ta);
        v.set(pn.grp.position.x, SLAB + HEAD_H + 0.02, pn.grp.position.z); const [px, py] = toPx(v);
        const [dx, dy] = off[i], ox = px + dx * e, oy = py + dy * e;
        tg.d.style.opacity = String(on ? clamp(ta * 1.6) : 0);
        tg.d.style.transform = `translate(${(ox - tg.w / 2).toFixed(1)}px, ${(oy - tg.h / 2).toFixed(1)}px)`;
        const ex = Math.max(ox - tg.w / 2, Math.min(px, ox + tg.w / 2)), ey = oy > py ? oy - tg.h / 2 : oy + tg.h / 2;
        tg.ln.setAttribute('x1', px.toFixed(1)); tg.ln.setAttribute('y1', py.toFixed(1)); tg.ln.setAttribute('x2', ex.toFixed(1)); tg.ln.setAttribute('y2', ey.toFixed(1));
        tg.ln.setAttribute('opacity', String(on ? clamp(ta * 1.6) : 0));
      });
      renderer.render(scene, camera);
      // counter and title
      const cnt = Math.min(17, n); num.textContent = String(cnt);
      const showNum = clamp((t - T0) / 0.2);
      const hit0 = 2.699, wk = outExpo((t - hit0) / 0.5);
      row.style.opacity = String(showNum);
      const pop = t > hit0 ? 1 + 0.05 * Math.max(0, 1 - (t - hit0) / 0.35) : 1;
      num.style.transform = `scale(${pop})`; num.style.transformOrigin = '70% 80%';
      word.style.opacity = String(wk); word.style.transform = `translateX(${(1 - wk) * -40}px)`;
      const rk = outExpo((t - hit0 - 0.15) / 0.5), mk = outExpo((t - hit0 - 0.35) / 0.5);
      rib.style.opacity = String(rk); rib.style.transform = `scaleX(${0.2 + 0.8 * rk})`; rib.style.transformOrigin = '0 50%';
      mono.style.opacity = String(mk); mono.style.transform = `translateY(${(1 - mk) * 14}px)`;
    },
    dispose() { renderer.dispose(); own.forEach((o) => o.dispose?.()); },
  };
}
