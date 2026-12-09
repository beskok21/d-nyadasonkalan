// 3D low-poly toon dünya: gün batımı sokağı (kare + yuvarlak rögar), boğaz kesit sahnesi (3 sütun), kapaklar (silindir, küp, Reuleaux).
// Birim metre. Sokak X boyunca, kamera +Z'den bakar. Kesit sahnesi OFF.sec ofsetinde (taban y=0 çizgisi = asfalt üstü).
import * as THREE from 'three';
import { part, toon } from '../../pagoda/karakter/rig.js';

export const PAL = { asph: 0x7b8099, asph2: 0x626783, curb: 0xc2c6d8, walk: 0x9a9eb8, iron: 0x6a5850, ironHi: 0x9a8478, orange: 0xf2751f, red: 0xff3b3b, conc: 0xb4bad0, soil: 0x6b4a3a, soil2: 0x58392c, bld: 0x6a4a86, bld2: 0x7e5a98, bld3: 0x5b4080 };
export const OFF = { sec: [0, 100, 0] };
export const HOLE_SQ = 0.56, SEAT_SQ = 0.88, OPEN_SQ = 0.79, LID_SQ = 0.62, LID_DIAG = LID_SQ * Math.SQRT2;   // kare kapak (kenar 0.62), köşegen 0.877
export const LID_RD = 0.66, OPEN_RD = 0.60, SEAT_RD = 0.70;
export const CIRC_X = 3.2;
const PI = Math.PI;
const bas = (hex, o = {}) => new THREE.MeshBasicMaterial({ color: hex, ...o });
const box = (w, h, d, hex, x = 0, y = 0, z = 0, o = {}) => { const m = part(new THREE.BoxGeometry(w, h, d), hex, { ow: 0.012, ...o }); m.position.set(x, y, z); return m; };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// Reuleaux üçgeni: 3 dairenin kesişimi (genişlik w); düz (xz) plakada, kalınlık 0.05
export function reuleauxShape(w) {
  const h = w * Math.sqrt(3) / 2, V = [[0, h * 2 / 3], [-w / 2, -h / 3], [w / 2, -h / 3]], pts = [];
  for (let i = 0; i < 3; i++) { const c = V[i], a = V[(i + 1) % 3], b = V[(i + 2) % 3]; const a0 = Math.atan2(a[1] - c[1], a[0] - c[0]); let a1 = Math.atan2(b[1] - c[1], b[0] - c[0]); let d = a1 - a0; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; for (let k = 0; k < 14; k++) { const q = a0 + d * k / 14; pts.push(new THREE.Vector2(c[0] + w * Math.cos(q), c[1] + w * Math.sin(q))); } }
  return new THREE.Shape(pts);
}
// kapak: kind sq | rd | rx ; S = kenar / çap / genişlik
export function mkLid(kind, S) {
  const g = new THREE.Group(), T = 0.05; let body;
  if (kind === 'sq') { body = part(new THREE.BoxGeometry(S, T, S), PAL.iron, { ow: 0.01 }); g.add(body); for (const k of [-0.28, 0, 0.28]) { const r1 = box(S * 0.86, 0.018, 0.035 * S + 0.012, PAL.ironHi, 0, T / 2 + 0.006, k * S, { ow: 0.004, cast: false }), r2 = box(0.035 * S + 0.012, 0.018, S * 0.86, PAL.ironHi, k * S, T / 2 + 0.006, 0, { ow: 0.004, cast: false }); g.add(r1, r2); } }
  else if (kind === 'rd') { body = part(new THREE.CylinderGeometry(S / 2, S / 2, T, 28), PAL.iron, { ow: 0.01 }); g.add(body); for (const r of [0.38, 0.2]) { const m = part(new THREE.CylinderGeometry(S * r, S * r, 0.018, 28), PAL.ironHi, { ow: 0.004, cast: false }); m.position.y = T / 2 + 0.006; const hole = part(new THREE.CylinderGeometry(S * r - 0.03, S * r - 0.03, 0.02, 28), PAL.iron, { ow: 0.003, cast: false }); hole.position.y = T / 2 + 0.008; g.add(m, hole); } }
  else { const geo = new THREE.ExtrudeGeometry(reuleauxShape(S), { depth: T, bevelEnabled: false }); geo.rotateX(-PI / 2); geo.translate(0, -T / 2, 0); body = part(geo, PAL.iron, { ow: 0.01 }); g.add(body); const geo2 = new THREE.ExtrudeGeometry(reuleauxShape(S * 0.62), { depth: 0.018, bevelEnabled: false }); geo2.rotateX(-PI / 2); geo2.translate(0, T / 2, 0); const inn = part(geo2, PAL.ironHi, { ow: 0.004, cast: false }); inn.position.z = -S * 0.02; g.add(inn); }
  g.userData.thick = T; return g;
}
// ölçü oku: uzunluk ayarlanabilir çift başlı ok (X ekseni boyunca)
export function mkArrow(hex) {
  const g = new THREE.Group(), m = bas(hex, { depthTest: false, transparent: true }); const sh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.035, 0.035), m); sh.renderOrder = 20;
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8), m), c2 = c1.clone(); c1.rotation.z = PI / 2; c2.rotation.z = -PI / 2; c1.renderOrder = c2.renderOrder = 21; g.add(sh, c1, c2); g.userData = { sh, c1, c2, m };
  g.userData.set = (L) => { sh.scale.x = Math.max(0.01, L - 0.14); c1.position.x = -L / 2 + 0.07 * 0.0 + 0.0; c2.position.x = L / 2; c1.position.x = -L / 2; };
  g.userData.set(1); return g;
}

export function buildWorld(scene) {
  const W = { root: new THREE.Group() }; scene.add(W.root); const R = W.root;
  const skyT = canvasTex(8, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b1f55'); gr.addColorStop(0.35, '#5b3a86'); gr.addColorStop(0.55, '#c0507a'); gr.addColorStop(0.7, '#f2795a'); gr.addColorStop(0.8, '#ffb866'); gr.addColorStop(1, '#ffd98a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  W.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })); R.add(W.sky);
  scene.background = new THREE.Color(0x8a4a7a); scene.fog = new THREE.Fog(0x9a5a7c, 50, 240);
  W.hemi = new THREE.HemisphereLight(0xffe2cc, 0x6a5a8a, 2.1); scene.add(W.hemi);
  W.sun = new THREE.DirectionalLight(0xffc088, 3.0); W.sun.position.set(-8, 6, 10); W.sun.castShadow = true; W.sun.shadow.mapSize.set(2048, 2048); const sc = W.sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 1; sc.far = 40; W.sun.shadow.bias = -0.0008; scene.add(W.sun, W.sun.target);
  W.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(16, 28), bas(0xffe9a8, { fog: false })); W.sunDisc.position.set(-22, 8, -170); R.add(W.sunDisc);
  // ---- sokak
  W.street = new THREE.Group(); R.add(W.street);
  const sh = new THREE.Shape(); sh.moveTo(-70, -30); sh.lineTo(70, -30); sh.lineTo(70, 4.5); sh.lineTo(-70, 4.5); sh.closePath();   // y = -z : z ∈ [-4.5, 30]
  const hole1 = new THREE.Path(); hole1.moveTo(-HOLE_SQ / 2, -HOLE_SQ / 2); hole1.lineTo(-HOLE_SQ / 2, HOLE_SQ / 2); hole1.lineTo(HOLE_SQ / 2, HOLE_SQ / 2); hole1.lineTo(HOLE_SQ / 2, -HOLE_SQ / 2); hole1.closePath();
  const hole2 = new THREE.Path(); hole2.absarc(CIRC_X, 0, OPEN_RD / 2, 0, PI * 2, true);
  sh.holes.push(hole1, hole2);
  const gg = new THREE.ShapeGeometry(sh, 24); gg.rotateX(-PI / 2);
  const ground = new THREE.Mesh(gg, toon(PAL.asph)); ground.receiveShadow = true; W.street.add(ground);
  // kaldırım (uzak taraf) + bordür
  W.street.add(box(140, 0.16, 12, PAL.walk, 0, 0.08, -10.5, { ow: 0.02 }), box(140, 0.2, 0.3, PAL.curb, 0, 0.1, -4.5, { ow: 0.015 }));
  for (let x = -60; x < 60; x += 3) W.street.add(box(1.6, 0.012, 0.16, 0xe9e3d2, x, 0.008, 9, { ow: 0.003, cast: false }));
  for (let x = -60; x < 60; x += 2.4) W.street.add(box(0.012 + 0.0, 0.16, 0.012, PAL.walk, x, 0.17, -10.5, { outline: false, cast: false }));
  // uzak bina silüeti (sıcak pencereler)
  const wins = []; const bl = new THREE.Group(); R.add(bl); let sd = 11; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) { const w = 5 + rn() * 5, h = 5 + rn() * 8, x = -64 + i * 8.2 + rn() * 2; bl.add(box(w, h, 5, [PAL.bld, PAL.bld2, PAL.bld3][i % 3], x, h / 2, -26 - rn() * 6, { ow: 0.05, cast: false })); for (let a = 0; a < Math.floor(w / 1.4); a++) for (let b = 0; b < Math.floor(h / 2.2); b++) if (rn() < 0.55) wins.push([x - w / 2 + 0.9 + a * 1.4, 1.2 + b * 2.2, -23.4 - 0, rn()]); }
  const wi = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.7, 1.0), bas(0xffd27a), wins.length); const dm = new THREE.Object3D(); wins.forEach((w, i) => { dm.position.set(w[0], w[1], -23.45 - (i % 3) * 3.0 + 3.0 * 0); dm.updateMatrix(); wi.setMatrixAt(i, dm.matrix); });
  void wi; // pencereler binanın ön yüzünde değil; sade silüet daha temiz (karakterlerle çakışmasın)
  // sokak lambası
  for (const lx of [-5.5, 7.5]) { const pole = box(0.12, 4.2, 0.12, 0x2b2a3a, lx, 2.1, -4.0, { ow: 0.01 }); const head = box(0.9, 0.12, 0.24, 0x2b2a3a, lx + 0.4, 4.2, -4.0, { ow: 0.01 }); const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.16), bas(0xfff2c0)); bulb.position.set(lx + 0.5, 4.12, -4.0); W.street.add(pole, head, bulb); }
  // ---- rögar delikleri: kare + yuvarlak (çerçeve/yuva çıkıntısı + karanlık boğaz)
  const shaftMat = (mat) => { mat.vertexColors = true; return mat; };
  const shaftGeo = (g) => { const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(); for (let i = 0; i < pos.count; i++) { const k = Math.min(1, Math.max(0, -pos.getY(i) / 1.4)); c.setRGB(0.42 * (1 - k) + 0.03, 0.43 * (1 - k) + 0.03, 0.55 * (1 - k) + 0.06); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };
  const sg = new THREE.BoxGeometry(HOLE_SQ, 4, HOLE_SQ, 1, 8, 1); sg.translate(0, -2, 0); shaftGeo(sg);
  const sqShaft = new THREE.Mesh(sg, [0, 1, 2, 3, 4, 5].map((i) => i === 2 ? new THREE.MeshBasicMaterial({ visible: false }) : shaftMat(new THREE.MeshBasicMaterial({ side: THREE.BackSide })))); W.street.add(sqShaft);
  const cg = new THREE.CylinderGeometry(OPEN_RD / 2, OPEN_RD / 2, 4, 28, 8, true); cg.translate(0, -2, 0); shaftGeo(cg);
  const cShaft = new THREE.Mesh(cg, shaftMat(new THREE.MeshBasicMaterial({ side: THREE.BackSide }))); cShaft.position.x = CIRC_X; W.street.add(cShaft);
  const fr = 0.11, fo = HOLE_SQ + fr * 2;   // kare çerçeve
  for (const [w, d, x, z] of [[fo, fr, 0, -(HOLE_SQ + fr) / 2], [fo, fr, 0, (HOLE_SQ + fr) / 2], [fr, HOLE_SQ, -(HOLE_SQ + fr) / 2, 0], [fr, HOLE_SQ, (HOLE_SQ + fr) / 2, 0]]) W.street.add(box(w, 0.035, d, PAL.iron, x, 0.0175, z, { ow: 0.006 }));
  const ring = part(new THREE.TorusGeometry(OPEN_RD / 2 + 0.05, 0.05, 6, 28), PAL.iron, { ow: 0.006 }); ring.rotation.x = PI / 2; ring.scale.z = 0.7; ring.position.set(CIRC_X, 0.02, 0); W.street.add(ring);
  // ---- sokak kapakları (hareket film.js'te)
  W.lidSq = mkLid('sq', LID_SQ); W.lidRd = mkLid('rd', LID_RD); W.lidBig = mkLid('sq', 1.0); W.lidRoll = mkLid('rd', LID_RD);
  W.lidBigB = W.lidBig; for (const l of [W.lidSq, W.lidRd, W.lidBig, W.lidRoll]) { l.visible = false; R.add(l); }
  W.rx3 = mkLid('rx', LID_RD); W.rx3.visible = false; R.add(W.rx3);   // Teyfik'in yanında beliren Reuleaux
  W.dust = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 28), bas(0xf4e6d0, { transparent: true, opacity: 0, depthWrite: false })); W.dust.rotation.x = -PI / 2; W.dust.position.y = 0.02; R.add(W.dust);
  // ---- kesit sahnesi (3 sütun): koyu boğaz, yuva (seat) çıkıntısı, kapak profili
  const S = W.sec = new THREE.Group(); S.position.set(...OFF.sec); R.add(S);
  S.add(box(14, 4.4, 0.05, 0x14172f, 0, -2.2, -0.62, { ow: 0, outline: false, cast: false }));
  for (const s of [-1, 1]) { S.add(box(3.2, 0.1, 0.9, PAL.asph2, s * 3.9, -0.05, 0, { ow: 0.012 })); S.add(box(3.2, 3.9, 0.9, PAL.conc, s * 3.9, -2.05, 0, { ow: 0.012 })); }
  S.add(box(14, 0.4, 1.2, PAL.soil, 0, -4.2, 0, { ow: 0.012 }));
  W.cols = [];
  const column = (cx, kind, seatW, openW, lidLen, lidKind, lidS) => {
    const dep = 0.9, up = [0.1, 0], c = {};
    for (const s of [-1, 1]) {
      const x0 = cx + s * 0.75, xs = cx + s * seatW / 2, xo = cx + s * openW / 2;
      S.add(box(Math.abs(x0 - xs), 0.1, dep, PAL.asph2, (x0 + xs) / 2, -0.05, 0, { ow: 0.012 }));              // asfalt kenar
      S.add(box(Math.abs(xs - cx - s * 1.0) * 0 + Math.abs(x0 - xo), 3.9, dep, PAL.conc, (x0 + xo) / 2, -2.05, 0, { ow: 0.012 }));   // boğaz duvarı + yuva çıkıntısı
      S.add(box(Math.abs(x0 - xo), 0.0, dep, PAL.soil, (x0 + xo) / 2, -4.05, 0, { ow: 0, outline: false }));
    }
    for (let y = -0.6; y > -3.8; y -= 0.5) for (const s of [-1, 1]) S.add(box(0.1, 0.05, 0.5, 0x59506b, cx + s * (openW / 2 - 0.0), y, -0.15, { ow: 0.006, cast: false }));
    const lid = mkLid(lidKind, lidS); lid.visible = false; const prof = box(lidLen, 0.1, 0.8, PAL.iron, 0, 0, 0, { ow: 0.01 }); const ridge = box(lidLen * 0.8, 0.02, 0.5, PAL.ironHi, 0, 0.055, 0, { ow: 0.004, cast: false }); const lg = new THREE.Group(); lg.add(prof, ridge); lg.position.set(cx, -0.07, 0); S.add(lg);
    c.lid = lg; c.cx = cx; c.seatW = seatW; c.openW = openW; c.len = lidLen; c.kind = lidKind; c.icon = mkLid(lidKind, lidS * (lidKind === 'sq' ? 0.75 : 1)); c.icon.position.set(cx, 1.35, 0.1); c.icon.scale.setScalar(0.9); S.add(c.icon);
    W.cols.push(c); return c;
  };
  column(-1.5, 'sq', SEAT_SQ, OPEN_SQ, LID_DIAG, 'sq', LID_SQ);
  column(0.0, 'rd', SEAT_RD, OPEN_RD, LID_RD, 'rd', LID_RD);
  column(1.5, 'rx', SEAT_RD, OPEN_RD, LID_RD, 'rx', LID_RD);
  W.arrowRed = mkArrow(PAL.red); W.arrowOr = mkArrow(PAL.orange); W.arrowBlue = mkArrow(0x6fb7ff); S.add(W.arrowRed, W.arrowOr, W.arrowBlue);
  W.ticks = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(); g.visible = false; S.add(g); W.ticks.push(g); }
  return W;
}
