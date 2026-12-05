// TERZİ ATÖLYESİ + dev fermuar modeli (makro). Her şey t'nin saf fonksiyonu. Birim: metre, +Y yukarı, kamera +Z'den bakar.
// Fermuar kinematiği (Zipper): sürgü sy'de; sürgünün ALTI (rel<0.6p) kenetli, üstü Y kollarıyla açılır; dişler açıyla yaklaşır.
//   Diş = boyun + baş; sol diş başı merkezin sağına, sağ diş başı soluna uzanır (çapraz kilit); temas yüzünde tümsek (üstte) ve çukur (altta).
import * as THREE from 'three';
import { part, pivot, toon, clamp, smooth } from '../../pagoda/karakter/rig.js';

export const PAL = { cream: 0xf1e4c9, cream2: 0xe3d2b1, wood: 0xb98a55, woodDark: 0x8a6238, lilac: 0x9d86c9, lilacDark: 0x6d5399, navy: 0x1d2442, navy2: 0x2e3a66, steel: 0xdfe3ea, gold: 0xe8b33a, red: 0xe5483b, mont: 0x31457a, white: 0xf7f4ee, wall: 0xf3e8d0, shelf: 0xa87a48 };
const PI = Math.PI;
const mat = (hex, o = {}) => new THREE.MeshToonMaterial({ color: hex, gradientMap: toon(0).gradientMap, ...o });
const box = (w, h, d, hex, x = 0, y = 0, z = 0, o = {}) => { const m = part(new THREE.BoxGeometry(w, h, d), hex, { ow: 0.008, ...o }); m.position.set(x, y, z); return m; };
const cyl = (r, h, hex, x = 0, y = 0, z = 0, seg = 10, o = {}) => { const m = part(new THREE.CylinderGeometry(r, r, h, seg), hex, { ow: 0.008, ...o }); m.position.set(x, y, z); return m; };
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// ------------------------------------------------------------------ diş geometrisi (üstten görünüş şekli, kalınlık z)
// Sol diş yerel çerçevesi: x=0 boyun başlangıcı (tape kenarı), boyun [0,0.9p], baş [0.9p,1.4p]; baş -x yüzünde: üst bantta TÜMSEK, alt bantta ÇUKUR.
export function toothGeo(p) {
  const s = new THREE.Shape(), u = (v) => v * p;
  s.moveTo(0, u(-0.1)); s.lineTo(u(0.9), u(-0.1)); s.lineTo(u(0.9), u(-0.13));
  s.absarc(u(0.9), u(-0.25), u(0.12), PI / 2, -PI / 2, true);
  s.lineTo(u(0.9), u(-0.4)); s.lineTo(u(1.4), u(-0.4)); s.lineTo(u(1.4), u(0.4)); s.lineTo(u(0.9), u(0.4)); s.lineTo(u(0.9), u(0.36));
  s.absarc(u(0.9), u(0.25), u(0.11), PI / 2, (3 * PI) / 2, false);
  s.lineTo(u(0.9), u(0.1)); s.lineTo(0, u(0.1)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.32 * p, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -0.16 * p); return g;
}

// ------------------------------------------------------------------ Fermuar
export class Zipper {
  constructor({ p = 0.3, n = 34, ow = 0.02, tape = PAL.lilac, tooth = PAL.cream, tooth2 = 0xbfc9ee, slider = PAL.gold, xray = true, tab = true } = {}) {
    this.p = p; this.n = n; this.group = new THREE.Group(); this.xray = xray;
    const gT = toothGeo(p), edgeG = new THREE.EdgesGeometry(gT, 25), edgeM = new THREE.LineBasicMaterial({ color: PAL.navy }), tileGeo = new THREE.BoxGeometry(2.4 * p, 1.14 * p, 0.14 * p); this.teeth = [];
    for (let i = 0; i < n; i++) for (const side of [1, -1]) {
      const g = new THREE.Group(); const m = part(gT, side > 0 ? tooth : tooth2, { outline: false }); g.add(m); m.add(new THREE.LineSegments(edgeG, edgeM));
      const tile = part(tileGeo, tape, { outline: false, cast: true }); tile.position.set(-1.2 * p, 0, 0); g.add(tile);
      if (side < 0) g.scale.x = -1;
      this.group.add(g); this.teeth.push({ g, side, y: (i - (n - 1) / 2) * p + (side < 0 ? p / 2 : 0) });
    }
    this.Sopen = 2.1 * p; this.len = n * p;
    // sürgü: iki plaka (x-ray) + kama + çekme kolu
    this.slider = new THREE.Group(); this.group.add(this.slider);
    const h = (rel) => 1.0 * p + this.Sopen * this.o(rel), pts = [];
    for (let k = 0; k <= 16; k++) { const rel = 0.6 * p + (2.6 * p * k) / 16; pts.push([h(rel), rel]); }
    const sh = new THREE.Shape(); sh.moveTo(-1.0 * p, -0.9 * p); sh.lineTo(1.0 * p, -0.9 * p); sh.lineTo(1.0 * p, 0.6 * p);
    for (const [x, y] of pts) sh.lineTo(x, y); for (let k = pts.length - 1; k >= 0; k--) sh.lineTo(-pts[k][0], pts[k][1]); sh.lineTo(-1.0 * p, 0.6 * p); sh.closePath();
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.07 * p, bevelEnabled: false }); pg.translate(0, 0, -0.035 * p);
    this.plateMat = new THREE.MeshToonMaterial({ color: slider, gradientMap: toon(0).gradientMap, transparent: xray, opacity: xray ? 0.3 : 1, depthWrite: !xray, side: THREE.DoubleSide });
    this.edgeMat = new THREE.LineBasicMaterial({ color: PAL.navy });
    this.plates = [1, -1].map(() => { const m = new THREE.Mesh(pg, this.plateMat); m.castShadow = !xray; m.add(new THREE.LineSegments(new THREE.EdgesGeometry(pg), this.edgeMat)); this.slider.add(m); return m; });
    // kama (Y ayırıcı): ucu dişlerin iç kenarlarının ayrılmaya başladığı yerde, tabanı Y kollarının tepesinde
    const wp = []; for (let k = 0; k <= 12; k++) { const rel = 0.6 * p + (2.6 * p * k) / 12; wp.push([Math.max(0.0, this.Sopen * this.o(rel) - 0.55 * p), rel]); }
    const ws = new THREE.Shape(); const first = wp.find((q) => q[0] > 0.01) ?? wp[2]; ws.moveTo(0, first[1] - 0.15 * p);
    for (const [x, y] of wp) if (y >= first[1]) ws.lineTo(x * 1.0, y); for (let k = wp.length - 1; k >= 0; k--) if (wp[k][1] >= first[1]) ws.lineTo(-wp[k][0], wp[k][1]); ws.closePath();
    this.wedge = part(new THREE.ExtrudeGeometry(ws, { depth: 0.5 * p, bevelEnabled: false }), PAL.red, { ow: ow * 0.8 }); this.wedge.position.z = -0.25 * p; this.slider.add(this.wedge);
    if (tab) {
      const ts = new THREE.Shape(); const w = 0.62 * p, hh = 1.7 * p, r = 0.28 * p; ts.moveTo(-w / 2 + r, 0); ts.lineTo(w / 2 - r, 0); ts.quadraticCurveTo(w / 2, 0, w / 2, -r); ts.lineTo(w / 2, -hh + r); ts.quadraticCurveTo(w / 2, -hh, w / 2 - r, -hh); ts.lineTo(-w / 2 + r, -hh); ts.quadraticCurveTo(-w / 2, -hh, -w / 2, -hh + r); ts.lineTo(-w / 2, -r); ts.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0);
      const hole = new THREE.Path(); hole.absellipse(0, -hh * 0.6, w * 0.22, hh * 0.28, 0, PI * 2, true); ts.holes.push(hole);
      this.tab = part(new THREE.ExtrudeGeometry(ts, { depth: 0.1 * p, bevelEnabled: false }), slider, { ow }); this.tab.position.set(0, 0.55 * p, 0.3 * p); this.slider.add(this.tab);
    }
    this.update({ sy: 0 });
  }
  // açıklık eğrisi (0 = kenetli, 1 = tam açık): sürgünün üstü açık; zone sonlu ise sürgü arkasındaki kenetli bölge sonra yeniden açılır
  o(rel, zone = Infinity, loose = 0) {
    const p = this.p; let o = ss(0.6 * p, 3.2 * p, rel);
    if (Number.isFinite(zone)) o = Math.max(o, ss(zone, zone + 1.4 * p, -rel));
    return Math.max(o, loose * 0.26 * (rel < 3.2 * p ? 1 : 0));
  }
  update({ sy = 0, zone = Infinity, gap = 0.42, loose = 0, opacity, tabAngle = 0, sliderScale = 1 }) {
    const p = this.p, eps = 0.05 * p;
    for (const t of this.teeth) {
      const rel = t.y - sy, o = this.o(rel, zone, loose), s = this.Sopen * o;
      const dsd = (this.Sopen * (this.o(rel + eps, zone, loose) - this.o(rel - eps, zone, loose))) / (2 * eps), th = Math.atan(dsd) * 0.9;
      const dz = 0.18 * p * Math.sin(PI * clamp(o / 0.3)) * (o < 0.3 ? 1 : 0);
      t.g.position.set(t.side * -(0.9 * p + s), t.y, t.side * dz); t.g.rotation.z = -t.side * th;
    }
    this.slider.position.set(0, sy, 0); this.slider.scale.set(sliderScale, 1, 1);
    const zz = gap * p / 2 + 0.035 * p; this.plates[0].position.z = zz; this.plates[1].position.z = -zz;
    if (opacity !== undefined) this.plateMat.opacity = opacity;
    if (this.tab) { this.tab.position.z = zz + 0.05 * p + 0.02 * p; this.tab.rotation.x = tabAngle; }
  }
}

// ------------------------------------------------------------------ pense (iki çene + iki sap; close 0 = açık, 1 = kapalı)
export function buildPliers(sc = 1) {
  const G = new THREE.Group(), pv = new THREE.Group(); G.add(pv); const jaws = [];
  for (const s of [1, -1]) {
    const arm = new THREE.Group(); pv.add(arm);
    const jaw = box(0.9 * sc, 0.34 * sc, 0.5 * sc, 0xb8bec9, -0.5 * sc, 0, 0, { ow: 0.015 }); arm.add(jaw);
    const handle = box(2.4 * sc, 0.26 * sc, 0.4 * sc, PAL.red, 1.35 * sc, 0, 0, { ow: 0.015 }); arm.add(handle); arm.userData.s = s; jaws.push(arm);
  }
  G.userData.set = (close) => { const a = 0.34 * (1 - close) + 0.02; jaws[0].rotation.z = a; jaws[1].rotation.z = -a; };
  G.userData.set(0); return G;
}

// ------------------------------------------------------------------ mont (askıda; ön ortada küçük ölçekli fermuar)
export function buildMont() {
  const G = new THREE.Group();
  G.add(box(0.58, 0.74, 0.15, PAL.mont, 0, 0, 0));
  for (const s of [1, -1]) { const sl = box(0.17, 0.62, 0.14, PAL.mont, s * 0.37, -0.03, 0); sl.rotation.z = s * 0.14; G.add(sl); const cf = box(0.18, 0.05, 0.145, PAL.lilacDark, s * 0.42, -0.34, 0); cf.rotation.z = s * 0.14; G.add(cf); }
  G.add(box(0.36, 0.09, 0.17, PAL.navy2, 0, 0.4, 0)); G.add(box(0.58, 0.05, 0.155, PAL.lilacDark, 0, -0.35, 0));
  for (const s of [1, -1]) G.add(box(0.14, 0.11, 0.03, PAL.navy2, s * 0.19, -0.2, 0.082));
  const z = new Zipper({ p: 0.018, n: 40, ow: 0.002, tape: PAL.lilacDark, xray: false }); z.group.position.set(0, 0, 0.085); G.add(z.group);
  G.userData.zip = z; return G;
}

// ------------------------------------------------------------------ atölye
export function buildWorld(scene) {
  const W = { root: new THREE.Group() }; scene.add(W.root); const R = W.root;
  scene.background = new THREE.Color(0xf0e2c4); scene.fog = new THREE.Fog(0xf0e2c4, 30, 90);
  scene.add(new THREE.HemisphereLight(0xfff6e4, 0xa88c66, 2.2));
  const sun = W.sun = new THREE.DirectionalLight(0xfff0d8, 2.7); sun.position.set(-6, 12, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -5, near: 1, far: 50 }); scene.add(sun, sun.target); sun.target.position.set(0, 0, 0);
  // ---- zemin (ahşap) + duvar
  const plank = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c99a62'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#bd8d56' : '#d0a26b'; g.fillRect(0, (i * h) / 8, w, h / 8); g.fillStyle = '#9a6e3e'; g.fillRect(0, (i * h) / 8, w, 3); const o = (i * 97) % 300; g.fillRect(o, (i * h) / 8, 3, h / 8); } }, [6, 4]);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(30, 0.1, 18), new THREE.MeshToonMaterial({ map: plank, gradientMap: toon(0).gradientMap })); floor.position.set(0, -0.05, 2); floor.receiveShadow = true; R.add(floor);
  const wallTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f3e8d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ecdfc2'; for (let i = 0; i < 8; i++) g.fillRect(i * 64, 0, 32, h); }, [6, 2]);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 9), new THREE.MeshToonMaterial({ map: wallTex, gradientMap: toon(0).gradientMap })); wall.position.set(0, 4.5, -3.2); wall.receiveShadow = true; R.add(wall);
  const wains = box(30, 1.2, 0.1, PAL.lilacDark, 0, 0.6, -3.14, { outline: false }); R.add(wains); R.add(box(30, 0.08, 0.14, PAL.wood, 0, 1.22, -3.1, { outline: false }));
  // pencere
  const win = new THREE.Group(); win.add(box(2.4, 1.8, 0.1, 0xcfe7f7, 0, 0, 0, { outline: false })); win.add(box(2.6, 0.08, 0.16, PAL.wood, 0, 0.94, 0)); win.add(box(2.6, 0.08, 0.16, PAL.wood, 0, -0.94, 0)); win.add(box(0.08, 1.9, 0.16, PAL.wood, 0, 0, 0)); win.add(box(2.5, 0.07, 0.16, PAL.wood, 0, 0, 0)); win.position.set(5.2, 2.6, -3.08); R.add(win);
  // raf + kumaş topları
  const shelf = new THREE.Group(); shelf.position.set(-5.6, 0, -2.85);
  for (const y of [0.9, 1.7, 2.5]) { shelf.add(box(2.6, 0.07, 0.6, PAL.shelf, 0, y, 0)); }
  shelf.add(box(0.07, 2.7, 0.6, PAL.shelf, -1.3, 1.35, 0)); shelf.add(box(0.07, 2.7, 0.6, PAL.shelf, 1.3, 1.35, 0));
  const bolt = [PAL.lilac, PAL.cream2, PAL.navy2, 0xc8b6e8, 0xd9c6a0]; for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const b = part(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 10), bolt[(i + r) % 5], { ow: 0.008 }); b.rotation.z = PI / 2; b.position.set(-1.0 + i * 0.4, 0.07 + (r === 0 ? 0.9 : r === 1 ? 1.7 : 2.5) + 0.12, 0); shelf.add(b); }
  R.add(shelf);
  // askılık + paltolar
  const rack = new THREE.Group(); rack.position.set(5.0, 0, -2.2);
  rack.add(box(2.6, 0.06, 0.06, PAL.woodDark, 0, 2.2, 0)); rack.add(box(0.07, 2.2, 0.07, PAL.woodDark, -1.3, 1.1, 0)); rack.add(box(0.07, 2.2, 0.07, PAL.woodDark, 1.3, 1.1, 0));
  rack.add(box(2.6, 0.06, 0.5, PAL.woodDark, 0, 0.03, 0));
  [[PAL.navy2, -0.9], [PAL.lilac, -0.3], [PAL.cream2, 0.3], [PAL.lilacDark, 0.9]].forEach(([c, x], i) => { const co = new THREE.Group(); co.add(box(0.5, 1.2, 0.12, c, 0, 1.45, 0)); co.add(box(0.3, 0.06, 0.1, PAL.woodDark, 0, 2.1, 0)); co.position.x = x; co.rotation.y = 0.08 * (i % 2 ? 1 : -1); rack.add(co); });
  R.add(rack);
  // manken
  const man = new THREE.Group(); man.position.set(3.0, 0, -1.6); { const tors = part(new THREE.LatheGeometry([[0.0, 0], [0.17, 0.05], [0.2, 0.3], [0.17, 0.55], [0.11, 0.65], [0.05, 0.7], [0.0, 0.72]].map(([r, y]) => new THREE.Vector2(r, y)), 10), PAL.cream2, { ow: 0.008 }); tors.position.y = 0.95; man.add(tors); man.add(cyl(0.03, 0.95, PAL.woodDark, 0, 0.48, 0, 6)); man.add(cyl(0.3, 0.05, PAL.woodDark, 0, 0.03, 0, 10)); const neck = part(new THREE.SphereGeometry(0.06, 8, 6), PAL.cream2, { ow: 0.006 }); neck.position.y = 1.7; man.add(neck); } R.add(man);
  // dikiş makinesi (yan masada); iğne ritimle iner
  const sm = new THREE.Group(); sm.position.set(-3.5, 0, -1.2);
  sm.add(box(1.3, 0.05, 0.7, PAL.wood, 0, 0.62, 0)); for (const [x, z] of [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]]) sm.add(box(0.05, 0.6, 0.05, PAL.woodDark, x, 0.3, z));
  sm.add(box(0.8, 0.12, 0.3, 0x2f3a66, 0, 0.71, 0)); sm.add(box(0.14, 0.42, 0.26, 0x2f3a66, -0.34, 0.95, 0)); sm.add(box(0.6, 0.12, 0.24, 0x2f3a66, -0.07, 1.14, 0)); sm.add(box(0.14, 0.2, 0.22, 0x2f3a66, 0.25, 1.04, 0));
  const wheel = part(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12), PAL.lilacDark, { ow: 0.006 }); wheel.rotation.x = PI / 2; wheel.position.set(-0.45, 1.05, 0.16); sm.add(wheel);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 5), mat(0xd6dae0)); needle.position.set(0.25, 0.9, 0.0); sm.add(needle); W.needle = needle; W.wheel = wheel;
  const spool = part(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 8), PAL.red, { ow: 0.005 }); spool.position.set(-0.1, 1.26, 0); sm.add(spool);
  R.add(sm);
  // çöp kovası
  const bin = new THREE.Group(); bin.position.set(-2.1, 0, 0.9); const bm = part(new THREE.CylinderGeometry(0.33, 0.26, 0.6, 12, 1, true), PAL.navy2, { ow: 0.012 }); bm.material.side = THREE.DoubleSide; bm.position.y = 0.3; bin.add(bm); bin.add(cyl(0.26, 0.04, PAL.navy, 0, 0.02, 0, 12)); const rim = part(new THREE.TorusGeometry(0.33, 0.025, 5, 14), PAL.steel, { ow: 0.006 }); rim.rotation.x = PI / 2; rim.position.y = 0.6; bin.add(rim); R.add(bin); W.bin = bin;
  // tezgâh
  const tab = new THREE.Group(); tab.position.set(0, 0, -0.1);
  const top = box(3.6, 0.09, 1.3, PAL.wood, 0, 0.62, 0, { ow: 0.012 }); top.receiveShadow = true; tab.add(top);
  const matTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.012, 0.95), mat(PAL.lilac)); matTop.position.set(0, 0.672, 0); matTop.receiveShadow = true; tab.add(matTop);
  for (const [x, z] of [[-1.65, -0.55], [1.65, -0.55], [-1.65, 0.55], [1.65, 0.55]]) tab.add(box(0.12, 0.6, 0.12, PAL.woodDark, x, 0.3, z));
  tab.add(box(3.4, 0.05, 1.0, PAL.woodDark, 0, 0.22, 0, { outline: false }));
  // mezura çizgisi, iğnelik, makas
  const ruler = box(1.8, 0.012, 0.07, PAL.cream, 0.1, 0.684, 0.5, { outline: false }); tab.add(ruler);
  const cush = part(new THREE.SphereGeometry(0.1, 8, 6), PAL.red, { ow: 0.006 }); cush.scale.y = 0.55; cush.position.set(1.3, 0.72, 0.25); tab.add(cush);
  for (let i = 0; i < 6; i++) { const pn = cyl(0.006, 0.07, [PAL.gold, PAL.white, 0x4aa3ff][i % 3], 1.3 + 0.04 * Math.cos(i), 0.78, 0.25 + 0.04 * Math.sin(i), 4, { outline: false }); pn.rotation.z = 0.5 * Math.cos(i * 2); tab.add(pn); }
  const sc = new THREE.Group(); sc.add(box(0.26, 0.012, 0.035, 0xc9ced8, 0, 0, 0, { outline: false })); sc.add(box(0.07, 0.014, 0.09, PAL.red, -0.15, 0, 0, { outline: false })); sc.position.set(-1.35, 0.69, 0.3); sc.rotation.y = 0.4; tab.add(sc);
  R.add(tab); W.table = tab; W.tableY = 0.675;
  // dev makro fermuar: aynı dünyada, tezgâhın sağındaki "ders panosu" (lacivert fon), uzakta (x=40)
  const MAC = new THREE.Group(); MAC.position.set(40, 0, 0); R.add(MAC);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mat(PAL.navy)); back.position.set(0, 0, -1.2); MAC.add(back);
  const zip = new Zipper({ p: 0.3, n: 34, ow: 0.035 }); MAC.add(zip.group); W.zip = zip; W.MAC = MAC;
  // yan ışık (makro): sıcak, hafif soldan
  const ml = new THREE.DirectionalLight(0xfff0d8, 1.5); ml.position.set(38, 6, 8); ml.target.position.set(40, 0, 0); scene.add(ml, ml.target); W.macLight = ml;
  W.hh = (a) => { const x = Math.sin(a * 12.9898) * 43758.5453; return x - Math.floor(x); };
  return W;
}
