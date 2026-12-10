// "2000 yıllık bilgisayar: Antikythera mekanizması" — 3D low-poly toon dünya (karaktersiz açıklayıcı).
// Birim metre. Deniz dibi (SEA) orijinde; zaman çizelgesi (TIME) x=+40, atölye (WORK) z=-40 sahneleri aynı sahnede.
// Cihaz: tek nesne `dev`. Bronz yığın (kabuk) ↔ x-ray kabuk ↔ içindeki 34 dişli ↔ ön/arka kadran. Hepsi aynı grup.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, toon, facet, addOutline, TOON_RAMP } from '../../pagoda/karakter/rig.js';

export const PAL = { deep: 0x0a3a52, deep2: 0x0e5f78, sand: 0x2a7f8c, sand2: 0x236f7c, sand3: 0x1d6573, bronze: 0xc98a2e, bronzeD: 0x8a5a22, gold: 0xffc83d, goldHi: 0xf5b942, patina: 0x3fb8a5, patinaD: 0x2c8f82, rust: 0x9a4b25, wood: 0x5c3d2b, ink: 0x07202e, ice: 0x8fefff };
export const OFF = { time: [40, 0, 0], work: [0, 0, -40] };
const PI = Math.PI, TAU = PI * 2;
const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const bas = (hex, o = {}) => new THREE.MeshBasicMaterial({ color: hex, ...o });

// ---------- x-ray (fresnel, toplamsal) malzemesi
export function xrayMat(color = PAL.ice, base = 0.10, rim = 0.8) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(color) }, uB: { value: base }, uR: { value: rim }, uOp: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uC; uniform float uB,uR,uOp; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2); gl_FragColor=vec4(uC*(uB+uR*f)*uOp,1.); }',
  });
}

// ---------- dişli
const gearCache = new Map();
export function gearGeo(N, m, thick) {
  const key = N + '_' + m + '_' + thick; if (gearCache.has(key)) return gearCache.get(key);
  const r = m * N / 2, tip = r + m * 0.7, root = r - m * 0.9, w = TAU / N, sh = new THREE.Shape();
  for (let i = 0; i < N; i++) {
    const a0 = i * w;
    for (const [rr, f] of [[root, 0.20], [tip, 0.36], [tip, 0.64], [root, 0.80]]) { const a = a0 + f * w, x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i === 0 && f === 0.20) sh.moveTo(x, y); else sh.lineTo(x, y); }
  }
  sh.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, Math.max(0.0035, r * 0.14), 0, TAU, true); sh.holes.push(hole);
  if (r > 0.026) {                                   // kollar arasında pencereler
    const k = r > 0.04 ? 5 : 4, a_in = Math.max(0.0035, r * 0.14) * 1.9, a_out = root * 0.78;
    for (let s = 0; s < k; s++) {
      const a0 = (s + 0.14) * TAU / k, a1 = (s + 0.86) * TAU / k, p = new THREE.Path();
      p.absarc(0, 0, a_out, a0, a1, false); p.absarc(0, 0, a_in, a1, a0, true); p.closePath(); sh.holes.push(p);
    }
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false, curveSegments: 3 }); g.translate(0, 0, -thick / 2);
  gearCache.set(key, g); return g;
}

// ---------- dişli düzeni üretici (aynı katmanda çakışma yok; mesh = temas, axle = aynı mil)
export const GEAR_M = 0.0026, GEAR_T = 0.0055, LAYER_DZ = 0.016, LAYERS = 4, FX = 0.078, FY = 0.150;
export function genGears() {
  for (let seed = 7; seed < 400; seed++) {
    const rng = mulberry(seed), gears = [], Ns = [12, 14, 16, 18, 20, 22, 24, 28, 32];
    const add = (x, y, l, N, parent, kind) => { const g = { x, y, l, N, r: GEAR_M * N / 2, parent, kind, i: gears.length }; gears.push(g); return g; };
    const ok = (x, y, l, r, ex) => { if (Math.abs(x) + r > FX || Math.abs(y) + r > FY) return false; for (const g of gears) { if (g === ex || g.l !== l) continue; if (Math.hypot(g.x - x, g.y - y) < g.r + r + 2.3 * GEAR_M) return false; } return true; };
    add(0, 0.02, 1, 28, null, 'root');
    for (let tries = 0; tries < 30000 && gears.length < 36; tries++) {
      const g = gears[Math.floor(rng() * gears.length)], N = Ns[Math.floor(rng() * Ns.length)], r = GEAR_M * N / 2;
      if (rng() < 0.42) {
        const l = Math.floor(rng() * LAYERS); if (l === g.l || !ok(g.x, g.y, l, r, null)) continue; add(g.x, g.y, l, N, g, 'axle');
      } else {
        const th = rng() * TAU, x = g.x + (g.r + r) * Math.cos(th), y = g.y + (g.r + r) * Math.sin(th); if (!ok(x, y, g.l, r, g)) continue;
        const h = add(x, y, g.l, N, g, 'mesh'); h.th = th;
      }
    }
    if (gears.length >= 34) {
      // ω ve başlangıç fazı (temas eden dişlilerin dişleri birbirine geçer)
      gears[0].w = 1; gears[0].rot = 0;
      for (const g of gears) {
        if (!g.parent) continue;
        const p = g.parent;
        if (g.kind === 'axle') { g.w = p.w; g.rot = rng() * TAU; continue; }
        g.w = -p.w * p.N / g.N;
        const th = g.th, uA = p.N * ((p.rot - th + PI / p.N) / TAU), uB = uA - 0.5, dB = -TAU * uB / g.N; g.rot = th + PI - PI / g.N + dB;
      }
      return gears;
    }
  }
  throw new Error('dişli düzeni bulunamadı');
}

function blobGeo(rng) {                    // paslı bronz yığın (yuvarlatılmış kutu + gürültü)
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 5, k = Math.pow(Math.pow(Math.abs(x), n) + Math.pow(Math.abs(y), n) + Math.pow(Math.abs(z), n), 1 / n);
    x /= k; y /= k; z /= k; const h = 1 + 0.07 * Math.sin(x * 9 + y * 5) * Math.cos(z * 7 + x * 3) + 0.05 * Math.sin(y * 13 + z * 11);
    p.setXYZ(i, x * 0.118 * h, y * 0.205 * h, z * 0.075 * h);
  }
  g.computeVertexNormals(); return g;
}

// ---------- ana dünya
export function buildWorld(scene) {
  const W = { drive: 0 };
  scene.fog = new THREE.Fog(0x0c4c66, 2.2, 20);
  // arka plan degradesi
  const bgc = document.createElement('canvas'); bgc.width = 4; bgc.height = 256; const bx = bgc.getContext('2d'); const gr = bx.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#2a93a8'); gr.addColorStop(0.45, '#0f6a85'); gr.addColorStop(1, '#06304a'); bx.fillStyle = gr; bx.fillRect(0, 0, 4, 256);
  const bgt = new THREE.CanvasTexture(bgc); bgt.colorSpace = THREE.SRGBColorSpace; scene.background = bgt;
  // ışıklar
  scene.add(new THREE.HemisphereLight(0x8fe3f2, 0x0e3a50, 0.75));
  const sun = new THREE.DirectionalLight(0xd8f4ff, 1.5); sun.position.set(2, 8, 3); scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffb060, 1.0); rim.position.set(-3, 2, -4); scene.add(rim);
  W.warm = new THREE.PointLight(0xffc070, 0, 2.5); scene.add(W.warm);

  // ----- deniz dibi
  const tH = (x, z) => { const r = Math.hypot(x, z), f = ss(1.4, 5.5, r); return f * (0.55 * Math.sin(x * 0.33) * Math.cos(z * 0.29) + 0.22 * Math.sin(x * 0.9 + z * 0.7)) + 0.012 * Math.sin(x * 9) * Math.sin(z * 8); };
  W.terrainH = tH;
  const tg = new THREE.PlaneGeometry(44, 44, 76, 76); tg.rotateX(-PI / 2); const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) tp.setY(i, tH(tp.getX(i), tp.getZ(i)));
  const tf = facet(tg), tpos = tf.attributes.position, cols = new Float32Array(tpos.count * 3), c1 = new THREE.Color(PAL.sand), c2 = new THREE.Color(PAL.sand2), c3 = new THREE.Color(PAL.sand3), cc = new THREE.Color();
  for (let i = 0; i < tpos.count; i += 3) {
    const cy = (tpos.getY(i) + tpos.getY(i + 1) + tpos.getY(i + 2)) / 3, h = Math.sin(i * 12.9898) * 43758.5453, hh = h - Math.floor(h);
    cc.copy(hh < 0.34 ? c1 : hh < 0.68 ? c2 : c3).lerp(c1, ss(-0.3, 0.9, cy) * 0.4); for (let k = 0; k < 3; k++) cols.set([cc.r, cc.g, cc.b], (i + k) * 3);
  }
  tf.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const ground = new THREE.Mesh(tf, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TOON_RAMP })); scene.add(ground);

  const rng = mulberry(11), sea = new THREE.Group(); scene.add(sea); W.sea = sea;
  // kayalar
  for (let i = 0; i < 26; i++) {
    const a = rng() * TAU, d = 1.6 + rng() * 11, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.18 + rng() * 0.7;
    const m = part(new THREE.IcosahedronGeometry(1, 0), [PAL.sand3, PAL.deep2, 0x1a5a6b][i % 3], { ow: 0.02, cast: false }); m.scale.set(s * 1.3, s * 0.8, s); m.position.set(x, tH(x, z) + s * 0.25, z); m.rotation.y = rng() * 6; sea.add(m);
  }
  // amforalar (devrik, yarı gömülü)
  const ap = [[0.0, 0.0], [0.05, 0.12], [0.1, 0.22], [0.16, 0.3], [0.2, 0.36], [0.2, 0.46], [0.13, 0.55], [0.09, 0.6], [0.1, 0.64], [0.13, 0.66]].map(([r, y]) => new THREE.Vector2(r, y));
  const ampGeo = new THREE.LatheGeometry(ap, 9);
  [[-1.1, -0.5, 1.3, 0.4], [1.5, -0.7, -1.2, 2.3], [-0.6, 0.9, 1.7, 5.0], [0.9, 1.1, -0.6, 3.6], [-1.9, 0.2, -0.3, 1.1], [2.3, 0.6, 1.0, 4.2]].forEach(([x, z, tilt, ry], i) => {
    const a = part(ampGeo, i % 2 ? PAL.rust : PAL.bronzeD, { ow: 0.007, cast: false }); a.position.set(x, tH(x, z) + 0.1, z); a.rotation.set(1.25 + tilt * 0.05, ry, tilt * 0.35); a.scale.setScalar(1.15); sea.add(a);
  });
  // ahşap kaburgalar + tahtalar (batık)
  for (let i = 0; i < 9; i++) {
    const rb = part(new THREE.TorusGeometry(0.9, 0.045, 5, 14, PI * 0.62), PAL.wood, { ow: 0.01, cast: false }); const x = -2.3 + i * 0.42 + 0.9, z = -1.9;
    rb.position.set(x - 0.9, tH(x, z) - 0.05, z - 0.4 * Math.sin(i)); rb.rotation.set(0, PI / 2, PI * 0.19 + (i % 3) * 0.05); sea.add(rb);
  }
  for (let i = 0; i < 6; i++) { const p = part(new THREE.BoxGeometry(1.1 + rng() * 0.8, 0.045, 0.14), PAL.wood, { ow: 0.008, cast: false }); const x = -1.5 + rng() * 3.4, z = -1.1 - rng() * 1.2; p.position.set(x, tH(x, z) + 0.03, z); p.rotation.set(0, rng() * 3, (rng() - 0.5) * 0.3); sea.add(p); }
  // mercan/yosun düğümleri (turkuaz yamuk koniler)
  for (let i = 0; i < 40; i++) { const a = rng() * TAU, d = 2 + rng() * 9, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.15 + rng() * 0.5; const m = part(new THREE.ConeGeometry(0.05 + rng() * 0.06, h, 5), i % 2 ? PAL.patina : PAL.patinaD, { ow: 0.006, cast: false }); m.position.set(x, tH(x, z) + h / 2, z); m.rotation.z = (rng() - 0.5) * 0.4; sea.add(m); }

  // ----- su yüzeyi, tekne, dalgıç
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), bas(0x2f95aa, { fog: false })); surf.rotation.x = PI / 2; surf.position.y = 9.0; scene.add(surf);
  const hull = part(new THREE.SphereGeometry(1, 9, 5, 0, TAU, PI / 2, PI / 2), PAL.ink, { ow: 0.02, cast: false }); hull.scale.set(2.0, 0.7, 0.85); hull.position.set(-2.6, 9.0, -2.6); hull.rotation.y = 0.5; scene.add(hull);
  W.diver = new THREE.Group(); const dm = (g, x, y, z, rx = 0, rz = 0) => { const m = part(g, 0x07202e, { ow: 0.006, cast: false }); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); W.diver.add(m); return m; };
  dm(new THREE.CapsuleGeometry(0.09, 0.26, 3, 8), 0, 0, 0); dm(new THREE.SphereGeometry(0.1, 8, 6), 0, 0.28, 0.02); dm(new THREE.CapsuleGeometry(0.035, 0.22, 3, 6), -0.05, -0.34, -0.02, 0.5); dm(new THREE.CapsuleGeometry(0.035, 0.22, 3, 6), 0.05, -0.34, 0.08, -0.4);
  dm(new THREE.CapsuleGeometry(0.03, 0.2, 3, 6), -0.13, 0.04, 0.05, 0.2, 0.6); dm(new THREE.CapsuleGeometry(0.03, 0.2, 3, 6), 0.14, -0.02, 0.1, -1.3, -0.2);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.09, 6), bas(PAL.gold)); lamp.position.set(0.16, -0.09, 0.24); lamp.rotation.x = 1.2; W.diver.add(lamp);
  W.beam = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.2, 12, 1, true), bas(0xfff0b0, { transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(W.beam);
  scene.add(W.diver); W.hose = new THREE.Mesh(new THREE.BufferGeometry(), bas(0x0b2a3b)); scene.add(W.hose); W.hoseTop = new THREE.Vector3(-2.2, 9.0, -2.3);
  // güneş huzmeleri
  W.shafts = []; for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1.3, 11, 6, 1, true), bas(0xb8f1ff, { transparent: true, opacity: 0.04, fog: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(-4 + i * 1.1 + (rng() - 0.5), 4.4, -3 + rng() * 3); m.userData = { ph: rng() * 6, x0: m.position.x }; scene.add(m); W.shafts.push(m);
  }
  // kabarcıklar (kameraya göre sarılır)
  const NB = 170; W.bub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), bas(0xd8fbff, { transparent: true, opacity: 0.55, fog: false }), NB); W.bubD = [];
  for (let i = 0; i < NB; i++) W.bubD.push({ x: (rng() - 0.5) * 5, z: (rng() - 0.5) * 5 - 0.5, y0: rng() * 7, sp: 0.25 + rng() * 0.7, s: 0.008 + rng() * rng() * 0.03, ph: rng() * 6 }); scene.add(W.bub); W.bub.frustumCulled = false;
  // deniz karı
  const sp = new Float32Array(500 * 3); for (let i = 0; i < 500; i++) { sp[i * 3] = (rng() - 0.5) * 16; sp[i * 3 + 1] = rng() * 6; sp[i * 3 + 2] = (rng() - 0.5) * 16; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); W.snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcdf6ff, size: 0.012, transparent: true, opacity: 0.7 })); scene.add(W.snow);

  // ----- CİHAZ
  const dev = new THREE.Group(); scene.add(dev); W.dev = dev;
  const gdata = genGears(); W.gears = gdata;
  const crustGeo = blobGeo(rng), cf = facet(crustGeo), cp = cf.attributes.position, ccol = new Float32Array(cp.count * 3), kc = [new THREE.Color(0x4a5a33), new THREE.Color(0x7a3a1c), new THREE.Color(0x35503f), new THREE.Color(0x6a4418), new THREE.Color(0x4d7a62)];
  for (let i = 0; i < cp.count; i += 3) { const cy = cp.getX(i) * 91 + cp.getY(i) * 57 + cp.getZ(i) * 33, h = Math.sin(cy * 12.9898) * 43758.5453, c = kc[Math.floor((h - Math.floor(h)) * kc.length)]; for (let k = 0; k < 3; k++) ccol.set([c.r, c.g, c.b], (i + k) * 3); }
  cf.setAttribute('color', new THREE.BufferAttribute(ccol, 3));
  W.crustMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TOON_RAMP, transparent: true });
  const crust = new THREE.Mesh(cf, W.crustMat); addOutline(crust, crustGeo, 0.0035); crust.castShadow = false; dev.add(crust); W.crust = crust;
  W.xrayBlobMat = xrayMat(PAL.ice, 0.07, 1.0); const xb = new THREE.Mesh(crustGeo, W.xrayBlobMat); xb.scale.setScalar(1.015); dev.add(xb); W.xrayBlob = xb;
  // x-ray kutu (kasa) + 12 kenar çubuğu
  const CW = 0.2, CH = 0.34, CD = 0.1; W.xrayBoxMat = xrayMat(PAL.ice, 0.05, 0.6); const xbox = new THREE.Group(); xbox.add(new THREE.Mesh(new THREE.BoxGeometry(CW, CH, CD), W.xrayBoxMat));
  const eb = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bas(PAL.ice)); m.position.set(x, y, z); xbox.add(m); };
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { eb(0.003, 0.003, CD, sx * CW / 2, sy * CH / 2, 0); eb(0.003, CH, 0.003, sx * CW / 2, 0, sy * CD / 2); eb(CW, 0.003, 0.003, 0, sx * CH / 2, sy * CD / 2); }
  dev.add(xbox); W.xbox = xbox;
  // dişli yığını
  const stack = new THREE.Group(); dev.add(stack); W.stack = stack; W.gm = [];
  const solidMats = [PAL.bronze, PAL.goldHi, 0xd9a040, PAL.bronzeD]; W.ghostGearMat = xrayMat(PAL.ice, 0.1, 0.9); W.goldMat = null;
  for (const g of gdata) {
    const grp = new THREE.Group(); grp.position.set(g.x, g.y, (g.l - (LAYERS - 1) / 2) * LAYER_DZ); const geo = gearGeo(g.N, GEAR_M, GEAR_T);
    const solid = part(geo, solidMats[g.i % 4], { ow: 0.0009, cast: false }); const ghost = new THREE.Mesh(geo, W.ghostGearMat); ghost.visible = false; grp.add(solid, ghost);
    stack.add(grp); W.gm.push({ g, grp, solid, ghost, z0: grp.position.z });
  }
  // mil çubukları (aynı eksendeki dişliler arası)
  const rodM = toon(0xb88a40); for (const g of gdata) if (g.kind === 'axle') {
    const z0 = (g.l - 1.5) * LAYER_DZ, z1 = (g.parent.l - 1.5) * LAYER_DZ, lo = Math.min(z0, z1), hi = Math.max(z0, z1), r = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, hi - lo + 0.004, 6), rodM);
    r.rotation.x = PI / 2; r.position.set(g.x, g.y, (lo + hi) / 2); stack.add(r);
  }
  // ön plaka (kadran)
  const ring = (R0, R1, depth, hex, ow = 0.0012) => { const s = new THREE.Shape(); s.absarc(0, 0, R1, 0, TAU, false); const h = new THREE.Path(); h.absarc(0, 0, R0, 0, TAU, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 24 }); return part(g, hex, { ow, cast: false }); };
  const ticks = (n, R, len, w, depth, hex, every = 1) => { const gs = []; for (let i = 0; i < n; i++) { const g = new THREE.BoxGeometry(w * (i % every === 0 ? 1.8 : 1), len * (i % every === 0 ? 1.5 : 1), depth); const a = i * TAU / n; g.rotateZ(a); g.translate(Math.cos(a + PI / 2 * 0) * R * 0 - Math.sin(a) * -R * 0, 0, 0); const m = new THREE.Matrix4().makeTranslation(Math.cos(a) * R, Math.sin(a) * R, 0); g.rotateZ(PI / 2 * 0); g.applyMatrix4(m); gs.push(g); } const mm = new THREE.Mesh(mergeGeometries(gs), toon(hex)); return mm; };
  const front = new THREE.Group(); front.position.z = 0.046; dev.add(front); W.front = front;
  const plate = part(new THREE.BoxGeometry(CW - 0.004, CH - 0.004, 0.004), 0x71491c, { ow: 0.0016, cast: false }); front.add(plate);
  const d1 = new THREE.Group(); d1.position.set(0, 0.06, 0.0035); front.add(d1);
  d1.add(ring(0.058, 0.084, 0.003, PAL.patina)); const t1 = ticks(72, 0.0715, 0.008, 0.0016, 0.004, PAL.ink, 6); t1.position.z = 0.003; d1.add(t1);
  const rg2 = ring(0.036, 0.056, 0.003, PAL.bronze); d1.add(rg2); const t2 = ticks(60, 0.046, 0.006, 0.0014, 0.004, PAL.ink, 5); t2.position.z = 0.003; d1.add(t2);
  const hub = part(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 14), PAL.gold, { ow: 0.0012, cast: false }); hub.rotation.x = PI / 2; hub.position.z = 0.004; d1.add(hub);
  W.sunPtr = new THREE.Group(); const sb = part(new THREE.BoxGeometry(0.0035, 0.07, 0.003), PAL.gold, { ow: 0.001, cast: false }); sb.position.y = 0.035; const ss_ = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 8), bas(PAL.gold)); ss_.position.y = 0.074; W.sunPtr.add(sb, ss_); W.sunPtr.position.z = 0.007; d1.add(W.sunPtr);
  W.moonPtr = new THREE.Group(); const mb = part(new THREE.BoxGeometry(0.003, 0.055, 0.003), 0xcfe9f2, { ow: 0.001, cast: false }); mb.position.y = 0.0275; W.moonPtr.add(mb); W.moonPtr.position.z = 0.009; d1.add(W.moonPtr);
  const mkMoon = (R) => { const g = new THREE.Group(), lit = new THREE.Mesh(new THREE.SphereGeometry(R, 14, 10), bas(0xf1fbff)); const dk = new THREE.Mesh(new THREE.SphereGeometry(R * 1.03, 14, 10, 0, PI), bas(0x0a2233)); g.add(lit); g.userData.dark = dk; const pv = new THREE.Group(); pv.add(dk); g.add(pv); g.userData.pv = pv; return g; };
  W.moonSmall = mkMoon(0.0075); W.moonSmall.position.y = 0.055; W.moonPtr.add(W.moonSmall);
  const d2 = new THREE.Group(); d2.position.set(0, -0.082, 0.0035); front.add(d2); d2.add(ring(0.038, 0.046, 0.003, PAL.patina)); const win = new THREE.Mesh(new THREE.CircleGeometry(0.038, 24), bas(0x0a2233)); win.position.z = 0.0015; d2.add(win);
  W.moonBig = mkMoon(0.027); W.moonBig.position.z = 0.012; d2.add(W.moonBig);
  // arka plaka: yukarıda iki sarmal kadran, aşağıda 4 bölmeli Olimpiyat kadranı (halka/logo YOK)
  const back = new THREE.Group(); back.position.z = -0.046; back.rotation.y = PI; dev.add(back); W.back = back;
  back.add(part(new THREE.BoxGeometry(CW - 0.004, CH - 0.004, 0.004), 0x71491c, { ow: 0.0016, cast: false }));
  const bu = new THREE.Group(); bu.position.set(0, 0.092, 0.0035); back.add(bu);
  for (const [a, b, hex] of [[0.056, 0.074, PAL.patina], [0.036, 0.052, PAL.bronze], [0.018, 0.032, PAL.patinaD]]) bu.add(ring(a, b, 0.003, hex)); const t3 = ticks(96, 0.065, 0.006, 0.0012, 0.004, PAL.ink, 8); t3.position.z = 0.003; bu.add(t3);
  W.bkPtr = new THREE.Group(); const pb = part(new THREE.BoxGeometry(0.003, 0.06, 0.003), PAL.gold, { ow: 0.001, cast: false }); pb.position.y = 0.03; W.bkPtr.add(pb); W.bkPtr.position.z = 0.007; bu.add(W.bkPtr);
  const ol = new THREE.Group(); ol.position.set(0, -0.085, 0.0035); back.add(ol); W.olDial = ol;
  const sect = (R0, R1, a0, a1, hex) => { const s = new THREE.Shape(); s.absarc(0, 0, R1, a0, a1, false); s.absarc(0, 0, R0, a1, a0, true); s.closePath(); return part(new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false, curveSegments: 12 }), hex, { ow: 0.0012, cast: false }); };
  W.olSect = []; for (let k = 0; k < 4; k++) {
    const a0 = k * PI / 2 + 0.05, a1 = (k + 1) * PI / 2 - 0.05, sc = sect(0.026, 0.06, a0, a1, k % 2 ? PAL.patinaD : PAL.patina); ol.add(sc); W.olSect.push(sc);
    const am = (a0 + a1) / 2; for (let n = 0; n <= k; n++) { const pip = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 8, 6), bas(PAL.gold)); const aa = am + (n - k / 2) * 0.2; pip.position.set(Math.cos(aa) * 0.048, Math.sin(aa) * 0.048, 0.006); ol.add(pip); }
  }
  // zeytin dalı: kavisli dal + yapraklar (halkalar yok)
  const twig = new THREE.Group(); twig.position.z = 0.005; ol.add(twig); const crv = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.016, -0.012, 0), new THREE.Vector3(-0.005, -0.004, 0), new THREE.Vector3(0.006, 0.004, 0), new THREE.Vector3(0.016, 0.014, 0)]);
  twig.add(new THREE.Mesh(new THREE.TubeGeometry(crv, 8, 0.0012, 5), bas(PAL.gold)));
  for (let i = 0; i < 6; i++) { const p = crv.getPoint((i + 0.5) / 6), side = i % 2 ? 1 : -1, lf = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 6, 5), bas(i % 2 ? PAL.goldHi : PAL.gold)); lf.scale.set(1.9, 0.7, 0.5); lf.position.set(p.x - side * 0.002, p.y + side * 0.005, 0.001); lf.rotation.z = 0.75 + side * 0.4; twig.add(lf); }
  W.olPtr = new THREE.Group(); const tri = new THREE.Shape(); tri.moveTo(0, 0.064); tri.lineTo(-0.007, 0.026); tri.lineTo(0.007, 0.026); tri.closePath(); const pm = part(new THREE.ExtrudeGeometry(tri, { depth: 0.004, bevelEnabled: false }), PAL.gold, { ow: 0.0011, cast: false }); pm.position.z = 0.006; W.olPtr.add(pm); ol.add(W.olPtr);
  // hayalet kol (varsayım)
  W.crank = new THREE.Group(); W.crankMat = xrayMat(PAL.ice, 0.18, 1.1); const cm = (geo, x, y, z) => { const m = new THREE.Mesh(geo, W.crankMat); m.position.set(x, y, z); W.crank.add(m); return m; };
  const ax = cm(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 10), 0.05, 0, 0); ax.rotation.z = PI / 2; const arm = cm(new THREE.BoxGeometry(0.012, 0.1, 0.012), 0.09, 0.05, 0); cm(new THREE.SphereGeometry(0.019, 12, 8), 0.09, 0.1, 0); const hn = cm(new THREE.CylinderGeometry(0.008, 0.008, 0.045, 8), 0.112, 0.1, 0); hn.rotation.z = PI / 2; void arm;
  W.crank.position.set(CW / 2, -0.02, 0); dev.add(W.crank);
  // ok işaretleri (dişli yönü)
  W.arrows = []; const sel = [...gdata].sort((a, b) => b.r - a.r).filter((g, i) => i < 14).slice(0, 5);
  for (const g of sel) {
    const ag = new THREE.Group(), rr = g.r * 0.62; const arc = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.0028, 5, 16, PI * 1.45), bas(PAL.gold)); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.0085, 0.02, 6), bas(PAL.gold)); hd.position.set(Math.cos(PI * 1.45) * rr, Math.sin(PI * 1.45) * rr, 0); hd.rotation.z = PI * 1.45 - PI / 2 + PI; ag.add(arc, hd);
    ag.position.set(g.x, g.y, 0.034); ag.userData = { g }; ag.scale.x = g.w > 0 ? 1 : -1; ag.visible = false; dev.add(ag); W.arrows.push(ag);
  }

  // ----- gök küresi göstergesi + tutulma maketi (cihazın üstünde)
  const arm2 = new THREE.Group(); W.armil = arm2; for (const [rx, ry, hex] of [[0, 0, PAL.gold], [PI / 2, 0, PAL.goldHi], [0.41, PI / 2, PAL.bronze]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.0028, 6, 40), bas(hex)); t.rotation.set(rx, ry, 0); arm2.add(t); }
  const earth0 = part(new THREE.IcosahedronGeometry(0.02, 1), 0x1d7fa3, { ow: 0.001, cast: false }); arm2.add(earth0); W.armSun = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), bas(PAL.gold)); W.armMoon = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), bas(0xf1fbff)); arm2.add(W.armSun, W.armMoon); dev.add(arm2); arm2.position.set(0, 0.28, 0.0); arm2.visible = false;
  const dio = new THREE.Group(); W.dio = dio; dev.add(dio); dio.position.set(0, 0.255, 0.0); dio.visible = false;
  W.dioSun = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), bas(PAL.gold)); W.dioSun.position.x = -0.18; const glow = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), bas(PAL.gold, { transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false })); W.dioSun.add(glow);
  const eg = new THREE.IcosahedronGeometry(0.032, 1), ef = facet(eg), ep = ef.attributes.position, ec = new Float32Array(ep.count * 3), oc = new THREE.Color(0x1d7fa3), lc = new THREE.Color(0x6fd6a0);
  for (let i = 0; i < ep.count; i += 3) { const v = Math.sin((ep.getX(i) + ep.getY(i) * 2 + ep.getZ(i) * 3) * 190) > 0.15 ? lc : oc; for (let k = 0; k < 3; k++) ec.set([v.r, v.g, v.b], (i + k) * 3); } ef.setAttribute('color', new THREE.BufferAttribute(ec, 3));
  W.dioEarth = new THREE.Mesh(ef, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TOON_RAMP })); addOutline(W.dioEarth, eg, 0.0012); W.dioEarth.position.x = 0.14;
  W.dioMoon = part(new THREE.IcosahedronGeometry(0.0125, 1), 0xe3f2f7, { ow: 0.0008, cast: false });
  W.dioShadow = new THREE.Mesh(new THREE.ConeGeometry(0.022, 1, 14, 1, true), bas(0x031620, { transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })); W.dioShadow.geometry.translate(0, 0.5, 0); W.dioShadow.geometry.rotateZ(-PI / 2);
  const orb = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.0012, 4, 48), bas(PAL.ice, { transparent: true, opacity: 0.5 })); orb.rotation.x = PI / 2; orb.position.x = 0.14; dio.add(W.dioSun, W.dioEarth, W.dioMoon, W.dioShadow, orb);

  // ----- ZAMAN ÇİZELGESİ sahnesi
  const T = new THREE.Group(); T.position.set(...OFF.time); scene.add(T); W.time = T;
  const tfl = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), toon(0x1a6f86)); tfl.rotation.x = -PI / 2; T.add(tfl);
  const tl = part(new THREE.BoxGeometry(8.4, 0.14, 1.8), 0x14607a, { ow: 0.02, cast: false }); tl.position.set(0, 0.07, 0); T.add(tl);
  for (let i = 0; i <= 14; i++) { const m = part(new THREE.BoxGeometry(0.12, i % 2 ? 0.45 : 0.8, 0.5), i % 2 ? PAL.patina : PAL.gold, { ow: 0.012, cast: false }); m.position.set(-3.5 + i * 0.5, 0.14 + (i % 2 ? 0.225 : 0.4), 0); T.add(m); }
  W.pulse = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), bas(PAL.gold)); W.pulse.position.y = 0.4; T.add(W.pulse);
  const dm_ = new THREE.Group(); dm_.position.set(-3.5, 0.85, 0); T.add(dm_); dm_.add(part(new THREE.BoxGeometry(0.9, 1.5, 0.45), PAL.bronzeD, { ow: 0.02, cast: false }));
  for (const [x, y, N, hex] of [[-0.12, 0.35, 18, PAL.gold], [0.15, 0.1, 14, PAL.bronze], [-0.1, -0.2, 22, PAL.goldHi], [0.18, -0.48, 12, PAL.gold]]) { const gm = part(gearGeo(N, 0.0126, 0.03), hex, { ow: 0.006, cast: false }); gm.scale.setScalar(4.2); gm.position.set(x, y, 0.26); dm_.add(gm); }
  W.tlGear = dm_.children.slice(1);
  W.bgGears = []; for (const [x, y, N, m, z, hex] of [[-2.5, 4.2, 20, 0.2, -5, 0x19738a], [1.2, 5.4, 26, 0.22, -6, 0x16667c], [3.9, 3.4, 16, 0.2, -4.5, 0x1a7a90]]) { const g = new THREE.Mesh(gearGeo(N, m, 0.3), toon(hex)); g.position.set(x, y, z); T.add(g); W.bgGears.push(g); }
  const tw = new THREE.Group(); tw.position.set(3.6, 0, 0); T.add(tw);
  const tb = part(new THREE.BoxGeometry(1.4, 3.3, 1.4), 0x3b7f8f, { ow: 0.03, cast: false }); tb.position.y = 1.65; tw.add(tb); const ro = part(new THREE.ConeGeometry(1.15, 1.3, 4), PAL.bronzeD, { ow: 0.03, cast: false }); ro.position.y = 3.95; ro.rotation.y = PI / 4; tw.add(ro);
  const cf2 = part(new THREE.CylinderGeometry(0.52, 0.52, 0.1, 20), PAL.gold, { ow: 0.02, cast: false }); cf2.rotation.x = PI / 2; cf2.position.set(0, 2.55, 0.72); tw.add(cf2);
  const hh = part(new THREE.BoxGeometry(0.07, 0.42, 0.05), PAL.ink, { ow: 0.008, cast: false }); hh.position.set(0, 2.75, 0.8); tw.add(hh); const mh = part(new THREE.BoxGeometry(0.06, 0.34, 0.05), PAL.ink, { ow: 0.008, cast: false }); mh.position.set(0.1, 2.58, 0.8); mh.rotation.z = -1.0; tw.add(mh);
  const arch = part(new THREE.BoxGeometry(0.6, 0.7, 0.1), PAL.ink, { ow: 0.01, cast: false }); arch.position.set(0, 0.5, 0.72); tw.add(arch);

  // ----- ATÖLYE sahnesi (karanlık, yüzsüz silüet, dev soru işareti)
  const K = new THREE.Group(); K.position.set(...OFF.work); scene.add(K); W.work = K;
  const wf = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), toon(0x07263a)); wf.rotation.x = -PI / 2; K.add(wf);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), toon(0x0a3550)); wall.position.set(0, 7, -5); K.add(wall);
  const desk = part(new THREE.BoxGeometry(2.2, 0.08, 0.9), PAL.wood, { ow: 0.015, cast: false }); desk.position.set(0, 0.86, 0); K.add(desk); for (const sx of [-1, 1]) { const l = part(new THREE.BoxGeometry(0.08, 0.86, 0.8), PAL.wood, { ow: 0.012, cast: false }); l.position.set(sx * 1.0, 0.43, 0); K.add(l); }
  const fig = new THREE.Group(); fig.position.set(-0.75, 0, -0.9); K.add(fig); const fm = (g, x, y, z, rx = 0, rz = 0) => { const m = part(g, 0x14425c, { ow: 0.012, cast: false }); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); fig.add(m); };
  fm(new THREE.CapsuleGeometry(0.24, 0.75, 4, 10), 0, 1.15, 0); fm(new THREE.SphereGeometry(0.17, 10, 8), 0, 1.82, 0.03); fm(new THREE.CapsuleGeometry(0.07, 0.65, 3, 8), -0.32, 1.25, 0.1, 0.7, 0.2); fm(new THREE.CapsuleGeometry(0.07, 0.65, 3, 8), 0.32, 1.25, 0.1, 0.7, -0.2); fm(new THREE.CapsuleGeometry(0.1, 0.8, 3, 8), -0.14, 0.38, 0); fm(new THREE.CapsuleGeometry(0.1, 0.8, 3, 8), 0.14, 0.38, 0);
  const qcrv = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.0, 3.0, 0), new THREE.Vector3(-0.9, 3.9, 0), new THREE.Vector3(0, 4.45, 0), new THREE.Vector3(0.95, 3.95, 0), new THREE.Vector3(0.7, 3.0, 0), new THREE.Vector3(0, 2.35, 0), new THREE.Vector3(0, 1.75, 0)]);
  W.qm = new THREE.Group(); W.qmGeo = new THREE.TubeGeometry(qcrv, 34, 0.24, 7); const qA = new THREE.Mesh(W.qmGeo, bas(PAL.gold, { fog: false })); const qO = new THREE.Mesh(W.qmGeo, bas(0x4a3000, { side: THREE.BackSide, fog: false })); qO.scale.setScalar(1.12);
  const qd = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), bas(PAL.gold, { fog: false })); qd.position.set(0, 0.85, 0); W.qm.add(qO, qA, qd); W.qm.position.set(0, 0, -4.2); W.qm.scale.setScalar(1.15); K.add(W.qm);
  W.lantern = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), bas(0xffd890)); W.lantern.position.set(-0.8, 1.15, 0.2); K.add(W.lantern);
  W.lantGlow = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), bas(0xffc070, { transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })); W.lantGlow.position.copy(W.lantern.position); K.add(W.lantGlow);
  W.devGlow = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), bas(PAL.gold, { transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(W.devGlow);
  return W;
}

// dişli duruşu: t anındaki sürücü açısı drive için
export function poseGears(W, drive) { for (const e of W.gm) e.grp.rotation.z = e.g.rot + e.g.w * drive; }
