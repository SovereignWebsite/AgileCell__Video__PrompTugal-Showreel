// Shared world for the two weather scenes (weather-pt, weather-map): Portugal as a 3D land slab (1:50m outline, lib/weather-map-pt50.json:
// Natural Earth public domain via world-atlas ISC, copied from Site__Agent__Studio newsreel-weather-pt/data.js, Apache-2.0) beside a hazed
// Spain (110m), a soft sea that fades to transparent (the reel's backdrop shows through), a low warm sun and a real shadow.
// Rendering is transparent (alpha). Deterministic: no clock, no random.
export const LON0 = -8.15, LAT0 = 37.15, CS = Math.cos(37.2 * Math.PI / 180);
export const mx = (lon) => (lon - LON0) * CS, mz = (lat) => -(lat - LAT0);
export const SLAB = 0.15;


export async function buildWorld({ THREE, json, canvas, W, H }) {
  const cv = canvas;
  const geo = await json('lib/geo.json');
  const fine = await json('lib/weather-map-pt50.json');
  let pt = fine.ring.slice(); if (pt[0][0] === pt[pt.length - 1][0] && pt[0][1] === pt[pt.length - 1][1]) pt.pop();
  const coarse = new Set(geo.outline.pt[0][0].map((q) => q.join()));
  const es0 = geo.outline.es[0][0].slice(0, -1);
  // Spain tucks 0.3 degrees under Portugal along the shared border, so no sliver of sea shows between the two outlines
  const es = es0.map((q, i) => (coarse.has(q.join()) && i > 0 && i < 18 && q[1] > 37.2 && q[1] < 41.8 ? [q[0] - 0.3, q[1]] : q));

    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#e6eef2', 12, 24);
  const own = []; const keep = (x) => { own.push(x); return x; };

  // sea: pale near the coast, deeper to the Atlantic, from a blurred land mask
  const MW = 2200, MH = 1100, L0 = -32, L1 = 14, B0 = 28, B1 = 52;
  const mc = document.createElement('canvas'); mc.width = MW; mc.height = MH; const g = mc.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, MW, MH); g.filter = 'blur(9px)'; g.fillStyle = '#fff';
  for (const ring of [pt, es]) { g.beginPath(); ring.forEach(([lo, la], i) => { const x = (lo - L0) / (L1 - L0) * MW, y = (B1 - la) / (B1 - B0) * MH; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill(); }
  const mc2 = document.createElement('canvas'); mc2.width = MW; mc2.height = MH; const g2 = mc2.getContext('2d');
  g2.fillStyle = '#000'; g2.fillRect(0, 0, MW, MH); g2.filter = 'blur(46px)'; g2.fillStyle = '#fff';
  for (const ring of [pt, es]) { g2.beginPath(); ring.forEach(([lo, la], i) => { const x = (lo - L0) / (L1 - L0) * MW, y = (B1 - la) / (B1 - B0) * MH; i ? g2.lineTo(x, y) : g2.moveTo(x, y); }); g2.closePath(); g2.fill(); }
  const maskTex = keep(new THREE.CanvasTexture(mc)); maskTex.colorSpace = THREE.NoColorSpace;
  const maskTex2 = keep(new THREE.CanvasTexture(mc2)); maskTex2.colorSpace = THREE.NoColorSpace;
  const sx0 = mx(L0), sx1 = mx(L1), sz0 = mz(B1), sz1 = mz(B0);
  const sea = new THREE.Mesh(keep(new THREE.PlaneGeometry(sx1 - sx0, sz1 - sz0)), keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uM: { value: maskTex }, uW: { value: maskTex2 }, uC: { value: new THREE.Vector2(mx(-9.2), mz(38.5)) }, uS: { value: new THREE.Vector2(mx(-11), mz(34.5)) } },
    vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D uM, uW; uniform vec2 uC, uS; varying vec2 vU; varying vec3 vW;
      void main(){
        float m = texture2D(uM, vU).r, wm = texture2D(uW, vU).r;
        vec3 sea = vec3(0.902, 0.933, 0.949), shallow = vec3(0.80, 0.88, 0.89), deep = vec3(0.059, 0.231, 0.298);
        float far = smoothstep(3.0, 11.0, length(vW.xz - uC));
        vec3 c = mix(sea, deep, far * 0.42);
        c = mix(c, shallow, smoothstep(0.0, 0.5, m) * 0.9 * (1.0 - far));
        float rip = 0.5 + 0.5 * sin(m * 38.0); c += (rip - 0.5) * 0.018 * smoothstep(0.02, 0.2, m) * (1.0 - smoothstep(0.4, 0.8, m));
        float sg = length(vW.xz - uS); c += vec3(1.0, 0.74, 0.32) * 0.05 * exp(-sg * sg / 10.0) + vec3(1.0, 0.8, 0.5) * 0.035 * exp(-sg * sg / 70.0);
        gl_FragColor = vec4(c, 0.88 * smoothstep(0.015, 0.4, wm) * (1.0 - far * 0.6));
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
  const spainMesh = slabOf(es, SLAB * 0.55, '#e9e5db', 0, '#7c8a90', 0.3); spainMesh.material.transparent = true; spainMesh.material.opacity = 0.62;
  slabOf(pt, SLAB, '#faf7ee', 0.0);

  scene.add(keep(new THREE.HemisphereLight('#fffaf0', '#e6eef2', 2.9)));
  const sun = new THREE.DirectionalLight('#f8d08a', 1.15); sun.position.set(-5, 4.4, -5); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 0.5; sc.far = 30; sun.shadow.radius = 9; sun.shadow.blurSamples = 12; sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);


  const dispose = () => { renderer.dispose(); own.forEach((o) => o.dispose?.()); };
  return { renderer, scene, keep, own, pt, es, dispose, geo, slabs: [] };
}

// The camera state that weather-pt (s05) ends on and weather-map (s06) starts from, so the cut is a glide:
// the whole country, framed in the right-hand region of s05 (centre x 1352, y 440), starting to turn south.
export const HANDOFF = { lat: 39.3, d: 13.2, el: 46, az: -8, shift: 392, shy: -100 };
