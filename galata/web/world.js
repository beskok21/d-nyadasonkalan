// Galata world: plaza, hills and sea, real-scale tower (background) and the cut-away tower maquette
// with animatable floors (wood -> burnt -> concrete), flames, cone roof, debris, cables, lamp.
// Units: metres. Tower real height 67 m; the maquette scales it by MQ and sits on a table.
import * as THREE from 'three';
import { canvasTex, rng } from './kit.js';
import { addOutline, part, toon, TOON_RAMP } from '/pisa/karakter/rig.js';

export const MQ = 0.022;
export const R = 8.2, WALL = 3.2, RI = R - WALL, H1 = 44;     // shaft radius, wall, inner radius, shaft height
export const FLOORS = Array.from({ length: 9 }, (_, k) => 3.2 + k * 4.55);   // floor heights (model units)
export const TABLE_Y = 0.55;
export const PAL = { stone: 0xb4ab9b, stoneD: 0x8f877a, wood: 0x8a5a2e, woodD: 0x5e3b1f, char: 0x4a3426, red: 0xff4b4b, turq: 0x2ee6d6, conc: 0x8d9bab, concD: 0x6f7c8a, tile: 0xc8643a };

const mat = (o) => new THREE.MeshToonMaterial({ gradientMap: TOON_RAMP, ...o });
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, k)));

function stoneTex(rep = [6, 1]) {
  const t = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#b4ab9b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#a29988'; for (let r = 0; r < 12; r++) { const y = r * h / 12; g.fillRect(0, y, w, 3); const off = (r % 2) * 22; for (let x = off; x < w; x += 44) g.fillRect(x, y, 3, h / 12); }
    // narrow windows
    g.fillStyle = '#2b2520'; for (let i = 0; i < 4; i++) { const x = i * w / 4 + w / 8 - 6; g.fillRect(x, h * 0.18, 12, 46); g.fillRect(x, h * 0.62, 12, 46); }
  }, { repeat: rep, aniso: 4 });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); return t;
}
function woodTex() {
  const t = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#8a5a2e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6c4521'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 11 + 6); g.lineTo(w, i * 11 + 6); g.stroke(); } }, { repeat: [3, 1] });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
}

// ------------------------------------------------------------------ real-scale tower (static, background)
export function buildRealTower() {
  const g = new THREE.Group();
  const st = stoneTex([8, 3]);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.04, H1, 28), mat({ map: st })); shaft.position.y = H1 / 2; shaft.castShadow = shaft.receiveShadow = true; addOutline(shaft, shaft.geometry, 0.22); g.add(shaft);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(R + 2.0, R + 2.0, 1.4, 28), mat({ color: PAL.stoneD })); ring.position.y = H1; ring.castShadow = true; addOutline(ring, ring.geometry, 0.18); g.add(ring);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(R + 1.9, 0.18, 4, 28), mat({ color: 0x3a3430 })); rail.rotation.x = Math.PI / 2; rail.position.y = H1 + 2.4; g.add(rail);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 12, 24), mat({ map: stoneTex([5, 1]) })); drum.position.y = H1 + 7; drum.castShadow = true; addOutline(drum, drum.geometry, 0.2); g.add(drum);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(7.6, 12, 24), mat({ color: 0x7c6a5a })); cone.position.y = H1 + 13; cone.castShadow = true; addOutline(cone, cone.geometry, 0.2); g.add(cone);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4, 6), mat({ color: 0x3a3430 })); mast.position.y = H1 + 20; g.add(mast);
  return g;
}

// ------------------------------------------------------------------ the maquette (model units, scaled by MQ)
export function buildMaquette() {
  const group = new THREE.Group();
  const inner = new THREE.Group(); inner.scale.setScalar(MQ); group.add(inner);
  const stoneM = mat({ map: stoneTex([4, 3]), side: THREE.DoubleSide });
  const stoneIn = mat({ color: PAL.stoneD, side: THREE.BackSide });
  const cutM = mat({ color: 0xcfc6b2 });
  // back half + cut faces
  const back = new THREE.Group(); inner.add(back);
  const bw = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H1, 28, 1, true, Math.PI / 2, Math.PI), stoneM); bw.position.y = H1 / 2; bw.castShadow = bw.receiveShadow = true; back.add(bw);
  const bi = new THREE.Mesh(new THREE.CylinderGeometry(RI, RI, H1, 24, 1, true, Math.PI / 2, Math.PI), stoneIn); bi.position.y = H1 / 2; back.add(bi);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(WALL, H1, 0.5), cutM); c.position.set(s * (R - WALL / 2), H1 / 2, 0); back.add(c); }
  // front half: door that swings open on the left hinge
  const doorPivot = new THREE.Group(); doorPivot.position.set(-R, 0, 0); inner.add(doorPivot);
  const front = new THREE.Group(); front.position.set(R, 0, 0); doorPivot.add(front);
  const fw = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H1, 28, 1, true, -Math.PI / 2, Math.PI), stoneM); fw.position.y = H1 / 2; fw.castShadow = true; front.add(fw);
  const fi = new THREE.Mesh(new THREE.CylinderGeometry(RI, RI, H1, 24, 1, true, -Math.PI / 2, Math.PI), stoneIn); fi.position.y = H1 / 2; front.add(fi);
  // gallery ring, drum, cone (always closed shells; the roof can fly off)
  const gal = new THREE.Mesh(new THREE.CylinderGeometry(R + 2.0, R + 2.0, 1.4, 28), mat({ color: PAL.stoneD })); gal.position.y = H1; gal.castShadow = true; inner.add(gal);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(R + 1.9, 0.2, 4, 28), mat({ color: 0x3a3430 })); rail.rotation.x = Math.PI / 2; rail.position.y = H1 + 2.4; inner.add(rail);
  const roof = new THREE.Group(); roof.position.y = H1 + 0.7; inner.add(roof);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 11, 24), mat({ map: stoneTex([4, 1]) })); drum.position.y = 5.5; drum.castShadow = true; roof.add(drum);
  const coneMat = mat({ color: PAL.wood });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(7.8, 12, 24), coneMat); cone.position.y = 17; cone.castShadow = true; roof.add(cone);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 4, 6), mat({ color: 0x3a3430 })); mast.position.y = 25; roof.add(mast);
  // floors
  const woodT = woodTex();
  const floors = FLOORS.map((y, k) => {
    const g = new THREE.Group(); g.position.y = y; inner.add(g);
    const slabMat = mat({ map: woodT, color: 0xffffff });
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(RI, RI, 0.9, 24, 1, false, Math.PI / 2, Math.PI), slabMat); slab.castShadow = slab.receiveShadow = true; g.add(slab);
    const edgeMat = mat({ color: PAL.wood });
    const edge = new THREE.Mesh(new THREE.BoxGeometry(RI * 2, 0.9, 0.5), edgeMat); edge.position.z = 0.05; g.add(edge);
    const beams = [];
    for (const z of [-1.4, -3.4]) { const b = new THREE.Mesh(new THREE.BoxGeometry(RI * 1.8, 0.9, 0.9), mat({ color: PAL.woodD })); b.position.set(0, -0.85, z); b.castShadow = true; g.add(b); beams.push(b); }
    const posts = [];
    for (const x of [-3.2, 3.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.4, 0.8), mat({ color: PAL.woodD })); p.position.set(x, 2.3, -2.4); g.add(p); posts.push(p); }
    const cslab = new THREE.Mesh(new THREE.CylinderGeometry(RI - 0.1, RI - 0.1, 1, 24, 1, false, Math.PI / 2, Math.PI), mat({ color: PAL.conc })); cslab.position.y = 0.0; cslab.visible = false; g.add(cslab);
    const cedge = new THREE.Mesh(new THREE.BoxGeometry(RI * 2 - 0.2, 1, 0.5), mat({ color: PAL.conc })); cedge.position.z = 0.1; cedge.visible = false; g.add(cedge);
    return { g, slab, slabMat, edge, edgeMat, beams, posts, cslab, cedge };
  });
  // concrete lining on the inner wall (radial thickness animated by scale)
  const liningMat = mat({ color: PAL.conc, side: THREE.DoubleSide });
  const lining = new THREE.Mesh(new THREE.CylinderGeometry(RI, RI, H1 - 1, 24, 1, true, Math.PI / 2, Math.PI), liningMat); lining.position.y = H1 / 2; lining.visible = false; inner.add(lining);
  // flames and smoke
  const flames = []; const R_ = rng(9);
  const fMat = basic(0xff7a1a), fMat2 = basic(0xffd23f);
  for (let i = 0; i < 22; i++) {
    const f = new THREE.Group(); const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.4, 6), fMat); c1.position.y = 1.7; f.add(c1); const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.0, 6), fMat2); c2.position.y = 1.0; f.add(c2);
    const k = 2 + (i % 7), a = (R_() - 0.5) * 2 * (RI - 1.6);
    f.position.set(a, FLOORS[Math.min(8, k)] + 0.5, -0.8 - R_() * 3.2); f.userData = { k, ph: R_() * 6.28, a }; f.visible = false; inner.add(f); flames.push(f);
  }
  const smoke = []; const sMat = mat({ color: 0x3b3834, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 0), sMat); s.visible = false; s.userData = { ph: i / 14, x: (R_() - 0.5) * 8 }; inner.add(s); smoke.push(s); }
  // cafe / office props (floors 0..5)
  const props = new THREE.Group(); props.visible = false; inner.add(props);
  const tableM = mat({ color: 0xe8e0d0 }), cupM = mat({ color: 0xff8a5c }), deskM = mat({ color: 0x6b7a8c }), screenM = basic(0x7fe0ff);
  [0, 1, 2].forEach((k, i) => { const y = FLOORS[k] + 0.5; for (const x of [-2.6, 2.4]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.25, 10), tableM); t.position.set(x, y + 1.3, -2.3); props.add(t); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.3, 6), tableM); l.position.set(x, y + 0.65, -2.3); props.add(l); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.4, 8), cupM); c.position.set(x + 0.3, y + 1.65, -2.2); props.add(c); } });
  [3, 4, 5].forEach((k) => { const y = FLOORS[k] + 0.5; const d = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 1.6), deskM); d.position.set(0, y + 1.3, -2.6); props.add(d); const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.12), screenM); m.position.set(0, y + 2.1, -3.0); props.add(m); const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.3, 0.2), deskM); l1.position.set(-1.5, y + 0.65, -2.6); props.add(l1); const l2 = l1.clone(); l2.position.x = 1.5; props.add(l2); });
  // debris chunks
  const debris = []; const dm = mat({ color: PAL.conc });
  for (let i = 0; i < 18; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(2 + (i % 3), 1.4 + (i % 2), 1.6 + (i % 4) * 0.4), dm); c.castShadow = true; c.visible = false; c.userData = { i }; inner.add(c); debris.push(c); }
  // cables: old (red, sparking) and new (turquoise)
  const mkTube = (pts, r, color) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 40, r, 5, false), basic(color)); m.visible = false; inner.add(m); return m; };
  const oldCable = mkTube([[-4.6, FLOORS[1], -1.6], [-4.8, FLOORS[3], -1.2], [-4.4, FLOORS[5], -1.8], [-4.8, FLOORS[7], -1.4]], 0.34, PAL.red);
  const newCable = mkTube([[-4.4, FLOORS[1], -1.0], [-4.6, FLOORS[3], -0.8], [-4.2, FLOORS[5], -1.0], [-4.6, FLOORS[7], -0.8]], 0.34, PAL.turq);
  const sparks = []; for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), basic(0xffe66b)); s.visible = false; s.userData = { k: 1 + (i % 4) * 2 }; inner.add(s); sparks.push(s); }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), basic(0x6a6a6a)); lamp.position.set(-3.4, FLOORS[3] + 3.2, -1.2); inner.add(lamp);
  const lampWire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 4), basic(0x222222)); lampWire.position.set(-3.4, FLOORS[3] + 4.3, -1.2); inner.add(lampWire);
  // table (display stand)
  const table = new THREE.Group(); group.add(table);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.6), mat({ color: PAL.tile })); top.position.y = TABLE_Y - 0.03; top.castShadow = top.receiveShadow = true; addOutline(top, top.geometry, 0.01); table.add(top);
  for (const x of [-0.21, 0.21]) for (const z of [-0.23, 0.23]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, TABLE_Y - 0.06, 0.06), mat({ color: 0x9c4a2a })); l.position.set(x, (TABLE_Y - 0.06) / 2, z); l.castShadow = true; table.add(l); }
  inner.position.y = TABLE_Y;      // tower base on the table top
  return { group, inner, doorPivot, roof, cone, coneMat, floors, lining, liningMat, flames, smoke, props, debris, oldCable, newCable, sparks, lamp, back, table };
}

// ------------------------------------------------------------------ plaza + bay backdrop
export function buildPlaza() {
  const g = new THREE.Group();
  const cobble = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#b9b2a3'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a49c8c'; c.lineWidth = 3; for (let y = 0; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (y / 32 % 2) * 16; x < w; x += 32) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); } } }, { repeat: [40, 40], aniso: 4 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), mat({ map: cobble })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 260), mat({ color: 0x3f86c9 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.6, -420); g.add(sea);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(80, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat({ color: 0x7fa86a })); hill.scale.set(2.4, 0.5, 1); hill.position.set(70, -2, -190); g.add(hill);
  const R2 = rng(21);
  for (let i = 0; i < 90; i++) {       // low-poly town on the far slope
    const w = 12 + R2() * 14, h = 9 + R2() * 16, d = 10 + R2() * 8; const x = (R2() - 0.5) * 520, z = -170 - R2() * 120; if (Math.abs(x + 32) < 30 && z > -170) continue;
    const col = [0xe9d9b8, 0xd9b890, 0xe4b0a0, 0xf0e6d0, 0xc9d3dc][i % 5];
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat({ color: col })); b.position.set(x, h / 2 + (z + 170) * -0.12, z); b.castShadow = true; addOutline(b, b.geometry, 0.2); g.add(b);
    const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 4.4, 4), mat({ color: PAL.tile })); r.rotation.y = Math.PI / 4; r.position.set(x, h + 2.2 + (z + 170) * -0.12, z); r.castShadow = true; g.add(r);
  }
  return g;
}
