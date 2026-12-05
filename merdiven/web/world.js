// AVM atriyumu + yürüyen merdiven yandan kesit (x-ray). Her şey t'nin saf fonksiyonu. Birim: metre, +Y yukarı, kamera +Z'den bakar (merdiven XY düzleminde, sağa yükselir).
// Kinematik: basamak zinciri kapalı bir döngü (alt/üst düz bölüm, 30° eğim, iki dönüş yayı). Her basamağın iki tekerlek takımı iki ayrı rayda:
//   A (mavi) = zincir rayı (yol P), B (turuncu) = P + R(φ)·(0.45, 0). Eğimde B rayı A'nın 0.26 m altında, düz uçlarda aynı çizgide (raylar birleşir).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, pivot, toon, clamp } from '../../pagoda/karakter/rig.js';

export const PAL = { cream: 0xf1e4c9, cream2: 0xe3d2b1, steel: 0xd6dae0, steelDark: 0x555d6e, rail1: 0x3f8cff, rail2: 0xff8a2a, red: 0xe5483b, navy: 0x1d2442, glass: 0x9fd8ff, wall: 0x61729a, pit: 0x394560, wood: 0xb98a55, yellow: 0xffd23f };
const PI = Math.PI;
export const ESC = { H: 3.5, X1: 0, X2: 6.062, YL: -0.3, YU: 3.2, XL: -2.4, XR: 7.5, DROP: 0.95, TREAD: 0.5, RISER: 0.2887, WB: 0.45, WHEEL: 0.055, HALF: 0.5 };
const hh = (a, b = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- zincir yolu
function filletPoly(P, R) {
  const out = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const V = P[i], A = P[i - 1], B = P[i + 1];
    const u1 = [A[0] - V[0], A[1] - V[1]], u2 = [B[0] - V[0], B[1] - V[1]];
    const l1 = Math.hypot(...u1), l2 = Math.hypot(...u2); u1[0] /= l1; u1[1] /= l1; u2[0] /= l2; u2[1] /= l2;
    const ang = Math.acos(clamp(u1[0] * u2[0] + u1[1] * u2[1], -1, 1)), tl = R / Math.tan(ang / 2);
    const p0 = [V[0] + u1[0] * tl, V[1] + u1[1] * tl], p1 = [V[0] + u2[0] * tl, V[1] + u2[1] * tl];
    const bis = [u1[0] + u2[0], u1[1] + u2[1]], bl = Math.hypot(...bis), cd = R / Math.sin(ang / 2), C = [V[0] + bis[0] / bl * cd, V[1] + bis[1] / bl * cd];
    const a0 = Math.atan2(p0[1] - C[1], p0[0] - C[0]); let a1 = Math.atan2(p1[1] - C[1], p1[0] - C[0]); let da = a1 - a0; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI;
    for (let k = 0; k <= 14; k++) { const a = a0 + da * k / 14; out.push([C[0] + R * Math.cos(a), C[1] + R * Math.sin(a)]); }
  }
  out.push(P[P.length - 1]); return out;
}
export function buildLoop() {
  const E = ESC;
  const F = filletPoly([[E.XL, E.YL], [E.X1, E.YL], [E.X2, E.YU], [E.XR, E.YU]], 1.6);
  const G = F.map(([x, y]) => [x, y - E.DROP]);
  const pts = [], ph = [];
  const push = (x, y, f) => { pts.push([x, y]); ph.push(f); };
  for (const [x, y] of F) push(x, y, 0);
  { const r = E.DROP / 2, cx = E.XR, cy = E.YU - r; for (let k = 1; k < 24; k++) { const a = PI / 2 - PI * k / 24; push(cx + r * Math.cos(a), cy + r * Math.sin(a), -(PI / 2 - a)); } }
  for (let i = G.length - 1; i >= 0; i--) push(G[i][0], G[i][1], -PI);
  { const r = E.DROP / 2, cx = E.XL, cy = E.YL - r; for (let k = 1; k < 24; k++) { const a = -PI / 2 - PI * k / 24; push(cx + r * Math.cos(a), cy + r * Math.sin(a), -PI - (-PI / 2 - a)); } }
  // yeniden örnekle (düzgün yay uzunluğu), kapalı
  const n = pts.length, cum = [0]; for (let i = 0; i < n; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n]; cum.push(cum[i] + Math.hypot(x1 - x0, y1 - y0)); }
  const L = cum[n], M = Math.round(L / 0.01), X = new Float32Array(M), Y = new Float32Array(M), PH = new Float32Array(M);
  let j = 0;
  for (let m = 0; m < M; m++) {
    const s = m * L / M; while (cum[j + 1] < s && j < n - 1) j++;
    const k = (s - cum[j]) / Math.max(cum[j + 1] - cum[j], 1e-9), [x0, y0] = pts[j], [x1, y1] = pts[(j + 1) % n];
    X[m] = x0 + (x1 - x0) * k; Y[m] = y0 + (y1 - y0) * k;
    const f0 = ph[j], f1 = j + 1 < n ? ph[j + 1] : -2 * PI; PH[m] = f0 + (f1 - f0) * k;
  }
  const at = (s, out = {}) => { s = ((s % L) + L) % L; const f = s / L * M, i = Math.floor(f) % M, k = f - Math.floor(f), i2 = (i + 1) % M; out.x = X[i] + (X[i2] - X[i]) * k; out.y = Y[i] + (Y[i2] - Y[i]) * k; const p2 = i2 === 0 ? PH[M - 1] + (PH[M - 1] - PH[M - 2]) : PH[i2]; out.phi = PH[i] + (p2 - PH[i]) * k; return out; };
  return { L, M, X, Y, PH, at };
}

// ---------------------------------------------------------------- doku
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } t.anisotropy = 4; return t; }
const mat = (hex, o = {}) => new THREE.MeshToonMaterial({ color: hex, gradientMap: toon(0).gradientMap, ...o });
const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const cyl = (r, h, x, y, z, seg = 10) => { const g = new THREE.CylinderGeometry(r, r, h, seg); g.rotateX(PI / 2); g.translate(x, y, z); return g; };
const merge = (a) => mergeGeometries(a.map((g) => (g.index ? g.toNonIndexed() : g)), false);

export function buildWorld(scene) {
  const W = { root: new THREE.Group() }; scene.add(W.root); const R = W.root;
  scene.background = new THREE.Color(0xf6ecd6); scene.fog = new THREE.Fog(0xf0e4cc, 40, 120);
  scene.add(new THREE.HemisphereLight(0xfff6e4, 0xb59a78, 2.3));
  const sun = W.sun = new THREE.DirectionalLight(0xfff0d8, 2.6); sun.position.set(-10, 20, 16); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -8, near: 1, far: 80 }); scene.add(sun, sun.target); sun.target.position.set(3, 0, 0);
  const E = ESC;

  // ---------- zeminler
  const tile = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f1e4c9'; g.fillRect(0, 0, w, h); g.fillStyle = '#e4d3b1'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); g.strokeStyle = '#cdb98f'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, [14, 14]);
  const floorL = new THREE.Mesh(new THREE.BoxGeometry(26, 0.14, 30), new THREE.MeshToonMaterial({ map: tile, gradientMap: toon(0).gradientMap })); floorL.position.set(-1.4 - 13, -0.07, 4); floorL.receiveShadow = true; R.add(floorL);
  const floorU = new THREE.Mesh(new THREE.BoxGeometry(26, 0.14, 30), new THREE.MeshToonMaterial({ map: tile, gradientMap: toon(0).gradientMap })); floorU.position.set(7.25 + 13, E.H - 0.07, 4); floorU.receiveShadow = true; R.add(floorU);
  const pitFloor = new THREE.Mesh(new THREE.PlaneGeometry(16, 8), toon(PAL.pit)); pitFloor.rotation.x = -PI / 2; pitFloor.position.set(3.8, -1.9, 3); pitFloor.receiveShadow = true; R.add(pitFloor);
  // makine boşluğu arka duvarı (x-ray kesit arka planı) + sol/sağ yan duvar
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 6.4), toon(PAL.wall)); backWall.position.set(3.7, 1.35, -0.78); R.add(backWall);
  // atriyum arka planı: mağaza vitrinleri
  const shopTex = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#f7ecd4'; g.fillRect(0, 0, w, h);
    const cols = ['#ff9a8b', '#8bd3ff', '#ffd86b', '#b3e08a', '#d6a8ff', '#ffb36b'], names = ['KAFE', 'ÇANTA', 'OYUNCAK', 'KİTAP', 'ÇİÇEK', 'ŞEKER'];
    for (let i = 0; i < 6; i++) { const x = 12 + i * 168; g.fillStyle = '#394560'; g.fillRect(x, 60, 152, 170); g.fillStyle = '#cfeaff'; g.fillRect(x + 8, 90, 136, 134); g.fillStyle = cols[i]; g.fillRect(x, 20, 152, 42); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText(names[i], x + 76, 50);
      g.fillStyle = cols[(i + 2) % 6]; g.fillRect(x + 30, 140 + (i % 2) * 20, 40, 60); g.fillStyle = cols[(i + 4) % 6]; g.beginPath(); g.arc(x + 100, 170, 24, 0, 7); g.fill(); }
    g.fillStyle = '#e8d8b6'; g.fillRect(0, 250, w, 6);
    for (let i = 0; i < 6; i++) { const x = 12 + i * 168; g.fillStyle = '#394560'; g.fillRect(x, 300, 152, 180); g.fillStyle = '#cfeaff'; g.fillRect(x + 8, 330, 136, 144); g.fillStyle = cols[(i + 3) % 6]; g.fillRect(x, 276, 152, 42); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText(names[(i + 3) % 6], x + 76, 306);
      g.fillStyle = cols[i]; g.fillRect(x + 20, 380, 50, 70); g.fillStyle = cols[(i + 1) % 6]; g.fillRect(x + 90, 400, 40, 50); }
  });
  const shops = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ map: shopTex, color: 0xdedede })); shops.position.set(2, 8.2, -4.2); shops.material.map.repeat.set(1, 1); R.add(shops);
  // üst kat korkuluğu (cam) ve alt kat ek duvarı
  const rail = new THREE.Mesh(new THREE.BoxGeometry(26, 1.0, 0.04), new THREE.MeshBasicMaterial({ color: PAL.glass, transparent: true, opacity: 0.25 })); rail.position.set(7.25 + 13, E.H + 0.5, -3.3); R.add(rail);
  // tavan lambaları (asılı)
  for (let i = 0; i < 9; i++) { const x = -14 + i * 4.2, y = 13 - (i % 2) * 0.8; const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 4, 4), toon(0x3a3a46)); cord.position.set(x, y + 2, -2.6); R.add(cord); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1b8 })); lamp.position.set(x, y, -2.6); R.add(lamp); }
  // saksı bitkileri ve bank
  const plantAt = (x, z) => { const pot = part(new THREE.CylinderGeometry(0.34, 0.26, 0.5, 8), 0xa4532f); pot.position.set(x, 0.25, z); R.add(pot); for (let k = 0; k < 4; k++) { const leaf = part(new THREE.IcosahedronGeometry(0.4 - k * 0.05, 0), k % 2 ? 0x4f9b55 : 0x3f8a4a); leaf.position.set(Math.sin(k * 2) * 0.12, 0.8 + k * 0.28, Math.cos(k * 2) * 0.12); pot.add(leaf); } };
  plantAt(-5.2, -2.2); plantAt(-12, 0.6); plantAt(-15.5, -1.8);
  const bench = new THREE.Group(); const bpart = (g, c, x, y, z) => { const m = part(g, c); m.position.set(x, y, z); return m; };
  bench.add(bpart(new THREE.BoxGeometry(1.6, 0.08, 0.5), PAL.wood, 0, 0.45, 0), bpart(new THREE.BoxGeometry(1.6, 0.5, 0.06), PAL.wood, 0, 0.75, -0.22)); for (const sx of [-0.7, 0.7]) bench.add(bpart(new THREE.BoxGeometry(0.08, 0.45, 0.46), 0x5a4630, sx, 0.22, 0)); bench.position.set(-15, 0, -2.5); R.add(bench);

  // ---------- zincir yolu, raylar
  const loop = W.loop = buildLoop(), L = loop.L;
  const NSTEP = Math.round(L / 0.5774), PITCH = L / NSTEP; W.NSTEP = NSTEP; W.PITCH = PITCH;
  const mRail1 = W.mRail1 = mat(PAL.rail1, { emissive: 0x1a55c8, emissiveIntensity: 0.0 }), mRail2 = W.mRail2 = mat(PAL.rail2, { emissive: 0xd05a00, emissiveIntensity: 0.0 });
  const mWA = W.mWA = mat(PAL.rail1, { emissive: 0x1a55c8, emissiveIntensity: 0.0 }), mWB = W.mWB = mat(PAL.rail2, { emissive: 0xd05a00, emissiveIntensity: 0.0 });
  const track = (fn, mt, z, rad = 0.028) => {
    const pts = []; const n = 520; for (let i = 0; i < n; i++) { const p = fn(i / n * L); pts.push(new THREE.Vector3(p[0], p[1], z)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), 900, rad, 6, true);
    const m = new THREE.Mesh(g, mt); m.castShadow = false; R.add(m); return m;
  };
  const tmp = {};
  const pA = (s) => { loop.at(s, tmp); return [tmp.x, tmp.y]; };
  const pB = (s) => { loop.at(s, tmp); return [tmp.x + Math.cos(tmp.phi) * E.WB, tmp.y + Math.sin(tmp.phi) * E.WB]; };
  W.railA = track(pA, mRail1, 0.545); W.railB = track(pB, mRail2, 0.545); W.railA2 = track(pA, mRail1, -0.545); W.railB2 = track(pB, mRail2, -0.545);
  W.pA = pA; W.pB = pB;
  // dönüş dişlileri (sprocket)
  W.gears = [];
  for (const [cx, cy] of [[E.XR, E.YU - E.DROP / 2], [E.XL, E.YL - E.DROP / 2]]) {
    const g = new THREE.Group(); const rr = E.DROP / 2 - 0.05;
    const disc = part(new THREE.CylinderGeometry(rr, rr, 0.06, 12), 0x8a93a3); disc.rotation.x = PI / 2; g.add(disc);
    for (let k = 0; k < 8; k++) { const t = part(new THREE.BoxGeometry(0.1, 0.07, 0.07), 0x6b7485, { outline: false }); const a = k * PI / 4; t.position.set(Math.cos(a) * (rr + 0.02), Math.sin(a) * (rr + 0.02), 0); t.rotation.z = a; g.add(t); }
    g.position.set(cx, cy, 0.46); R.add(g); W.gears.push(g);
    const g2 = g.clone(); g2.position.z = -0.46; R.add(g2); W.gears.push(g2);
  }
  // truss (arkada), tutamak (önde), kesit üst/alt kirişler
  const steelM = mat(0x8892a3);
  { const pts = filletPoly([[E.XL + 0.2, E.YL - E.DROP - 0.55], [E.X1, E.YL - E.DROP - 0.55], [E.X2, E.YU - E.DROP - 0.55], [E.XR - 0.2, E.YU - E.DROP - 0.55]], 1.6);
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, -0.62))); const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.05, 5), steelM); R.add(m);
    for (let i = 1; i < 14; i++) { const u = i / 14, p = curve.getPointAt(u), q = curve.getPointAt(Math.min(1, u + 0.02)); const tt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.05), steelM); tt.position.set(p.x, p.y + 0.5, -0.62); R.add(tt); void q; } }
  const handPts = filletPoly([[E.XL - 0.4, E.YL + 1.35], [E.X1, E.YL + 1.35], [E.X2, E.YU + 1.35], [E.XR - 0.9, E.YU + 1.35]], 1.6);
  const hr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handPts.map(([x, y]) => new THREE.Vector3(x, y, 0.66))), 200, 0.045, 6), toon(0x1c1c22)); hr.castShadow = true; R.add(hr);
  const glass = new THREE.Mesh(new THREE.ShapeGeometry((() => { const sh = new THREE.Shape(); sh.moveTo(handPts[0][0], handPts[0][1] - 1.05); for (const [x, y] of handPts) sh.lineTo(x, y); const last = handPts[handPts.length - 1]; sh.lineTo(last[0], last[1] - 1.05); for (let i = handPts.length - 1; i >= 0; i--) sh.lineTo(handPts[i][0], handPts[i][1] - 1.05); return sh; })()), new THREE.MeshBasicMaterial({ color: PAL.glass, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false })); glass.position.z = 0.64; R.add(glass);
  for (const [x, y] of [handPts[0], handPts[handPts.length - 1]]) { const post = part(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 8), 0x2c2c36); post.position.set(x, y - 0.65, 0.66); R.add(post); }

  // ---------- basamak
  const topG = merge([box(0.5, 0.04, 1.0, 0.25, 0.28, 0), box(0.035, 0.3, 1.0, 0.0175, 0.15, 0), ...Array.from({ length: 13 }, (_, k) => box(0.4, 0.014, 0.025, 0.2, 0.307, -0.46 + k * 0.0767))]);
  const edgeG = merge([box(0.06, 0.012, 1.0, 0.47, 0.306, 0)]);
  const bodyG = merge([box(0.42, 0.14, 0.9, 0.25, 0.19, 0), box(0.5, 0.2, 0.04, 0.25, 0.17, 0.48), box(0.5, 0.2, 0.04, 0.25, 0.17, -0.48)]);
  const wAG = merge([cyl(E.WHEEL, 0.05, 0, 0, 0.575), cyl(E.WHEEL, 0.05, 0, 0, -0.575)]);
  const wBG = merge([cyl(E.WHEEL, 0.05, E.WB, 0, 0.575), cyl(E.WHEEL, 0.05, E.WB, 0, -0.575)]);
  W.steps = [];
  const topMat = mat(PAL.steel), bodyMat = mat(PAL.steelDark), edgeMat = new THREE.MeshBasicMaterial({ color: PAL.yellow });
  for (let i = 0; i < NSTEP; i++) {
    const g = new THREE.Group();
    const top = new THREE.Mesh(topG, topMat); top.castShadow = true; top.receiveShadow = true; g.add(top);
    const body = new THREE.Mesh(bodyG, bodyMat); body.castShadow = true; g.add(body);
    g.add(new THREE.Mesh(edgeG, edgeMat)); g.add(new THREE.Mesh(wAG, mWA)); g.add(new THREE.Mesh(wBG, mWB));
    R.add(g); W.steps.push(g);
  }
  // kontur: tek bir geniş ters kabuk (üst ve gövde)
  const outlineOf = (geo) => { const m = new THREE.Mesh(geo); return m; }; void outlineOf;
  W.setPhase = (ph) => { // ph: dolaşılan mesafe (m)
    const o = {};
    for (let i = 0; i < NSTEP; i++) { loop.at(i * PITCH + ph, o); const g = W.steps[i]; g.position.set(o.x, o.y, 0); g.rotation.z = o.phi; }
    const rot = ph / (E.DROP / 2); W.gears.forEach((g) => { g.rotation.z = -rot; });
  };
  // ---------- tarak (comb) plakası: üst ve alt uç
  const combMat = mat(0xe9c34a), plateMat = mat(0xcfd3d8);
  W.combs = [];
  const mkComb = (x0, dir, y) => {
    const g = new THREE.Group(), n = 14;
    const plate = part(new THREE.BoxGeometry(0.6, 0.14, 1.0), 0xcfd3d8, { outline: true }); plate.position.set(x0 + dir * 0.3, y - 0.07, 0); g.add(plate);
    for (let k = 0; k < n; k++) { const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.034), combMat); tooth.position.set(x0 - dir * 0.11, y - 0.012, -0.46 + 0.0723 * (k + 0.5) - 0.0765 * 0.5 + 0.0383); tooth.castShadow = true; g.add(tooth); }
    R.add(g); W.combs.push(g); return g;
  };
  W.combTop = mkComb(7.25, 1, E.H); W.combBot = mkComb(-1.4, -1, 0);
  // comb dişleri x yönü: üstte -x'e (basamağa) uzanır, altta +x'e uzanır
  W.combBot.children.forEach((c, i) => { if (i > 0) c.position.x = -1.4 + 0.11; });

  // ---------- Teyfik'in kendi merdiveni (konveyör bant + bantla yapıştırılmış kutular)
  W.diy = buildDiy(R);
  W.root.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshToonMaterial) o.receiveShadow = true; });
  return W;
}

// ---------------------------------------------------------------- DIY merdiven: iki silindir, bant, 6 kutu (bant şeritli)
export const DIY = { x0: -11.2, y0: 0.35, len: 3.6, ang: 0.52, ox: 0, z: 1.8 };
function buildDiy(R) {
  const D = new THREE.Group(); R.add(D);
  const { len, ang } = DIY; const x1 = DIY.x0 + Math.cos(ang) * len, y1 = DIY.y0 + Math.sin(ang) * len;
  // iki ayak/rampa
  const frame = part(new THREE.BoxGeometry(len + 0.3, 0.12, 0.9), 0x7a5a38); frame.position.set((DIY.x0 + x1) / 2, (DIY.y0 + y1) / 2 - 0.12, DIY.z); frame.rotation.z = ang; D.add(frame);
  for (const [x, y] of [[DIY.x0, DIY.y0], [x1, y1]]) { const rl = part(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 10), 0x30343e); rl.rotation.x = PI / 2; rl.position.set(x, y, DIY.z); D.add(rl); }
  for (const x of [DIY.x0 + 0.3, x1 - 0.3]) { const leg = part(new THREE.BoxGeometry(0.12, 1, 0.12), 0x5a4630); const y = DIY.y0 + (x - DIY.x0) * Math.tan(ang); leg.position.set(x, y / 2 - 0.1, DIY.z + 0.38); D.add(leg); const leg2 = leg.clone(); leg2.position.z = DIY.z - 0.38; D.add(leg2); }
  D.userData.boxes = [];
  const cols = [0xff6b6b, 0x4dabf7, 0xffd43b, 0x69db7c, 0xda77f2, 0xff922b];
  for (let i = 0; i < 6; i++) { const b = new THREE.Group(); const body = part(new THREE.BoxGeometry(0.5, 0.26, 0.82), cols[i]); b.add(body); const tape = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.275, 0.84), new THREE.MeshToonMaterial({ color: 0xe8d9a8, gradientMap: toon(0).gradientMap })); tape.position.x = 0.0; b.add(tape); D.add(b); D.userData.boxes.push(b); }
  D.userData.geo = { x1, y1 };
  return D;
}
export function diyUpdate(D, t, run) {   // run: bant mesafesi (m); kutular bant yolunda gider, eğimde bant yönünde eğilir
  const { len, ang, x0, y0, z } = DIY, n = D.userData.boxes.length, pitch = (2 * len + 2 * 0.5) / n, Lp = n * pitch;
  D.userData.boxes.forEach((b, i) => {
    let s = ((i * pitch + run) % Lp + Lp) % Lp, x, y, rot;
    if (s < len) { x = x0 + Math.cos(ang) * s; y = y0 + Math.sin(ang) * s + 0.14; rot = ang; }                  // çıkış (üst yüzey)
    else if (s < len + 0.5) { const k = (s - len) / 0.5; x = x0 + Math.cos(ang) * len; y = y0 + Math.sin(ang) * len + 0.14; rot = ang - PI * k; x += Math.sin(PI * k) * 0.3; y -= (1 - Math.cos(PI * k)) * 0.14; }   // üst dönüş
    else if (s < 2 * len + 0.5) { const k = (s - len - 0.5); x = x0 + Math.cos(ang) * (len - k); y = y0 + Math.sin(ang) * (len - k) - 0.35; rot = ang + PI; }   // altta geri dönüş
    else { const k = (s - 2 * len - 0.5) / 0.5; x = x0; y = y0 - 0.35 + 0.14 * 0; rot = ang + PI - PI * k; x -= Math.sin(PI * k) * 0.3; y += (1 - Math.cos(PI * k)) * 0.25; }
    b.position.set(x, y, z); b.rotation.z = rot;
  });
  void t;
}
