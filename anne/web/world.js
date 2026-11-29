// "Her ANNE öncekinden 100 kat yüksek": one continuous world. Everything is a pure function of the
// shock-wave radius R (distance from the house) so every frame is reproducible.
import * as THREE from 'three';
import { part, toon, clamp, smooth } from '../karakter/rig.js';

const rnd = (() => { let s = 12345; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })();
const mat = (hex, o = {}) => { const m = toon(hex); Object.assign(m, o); return m; };

// ---------------------------------------------------------------- instanced "things that get blown away"
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _l = new THREE.Matrix4(), _c = new THREE.Color();
class Swarm {
  // parts: [[geometry, material, [lx,ly,lz]]]; items: {x,z,s,sy,ry,col,d}
  constructor(parts, items, { cast = false } = {}) {
    this.items = items; this.group = new THREE.Group(); this.meshes = [];
    for (const [geo, material, off] of parts) {
      const im = new THREE.InstancedMesh(geo, material, items.length); im.castShadow = cast; im.receiveShadow = false; im.frustumCulled = false;
      im.userData.off = off || [0, 0, 0]; this.group.add(im); this.meshes.push(im);
    }
    items.forEach((it, i) => { it.d = Math.hypot(it.x, it.z) + 1e-3; it.col = it.col ?? 0xffffff; this.meshes.forEach((im, k) => im.setColorAt(i, _c.set(Array.isArray(it.col) ? it.col[k] ?? it.col[0] : it.col))); });
    this.meshes.forEach((im) => { if (im.instanceColor) im.instanceColor.needsUpdate = true; });
    this.last = -1;
  }
  update(R, shown = 1e9) {
    const key = Math.round(R * 10) + '_' + shown; if (key === this.last) return; this.last = key;
    const items = this.items;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const vis = i < shown ? 1 : 0;
      const w = it.d * 0.1 + 6, p = clamp((R - it.d) / w);
      const out = p * p * it.d * 0.22, lift = p > 0.25 ? (p - 0.25) * (p - 0.25) * (30 + it.d * 0.2) : 0;
      const dirx = it.x / it.d, dirz = it.z / it.d;
      const tilt = Math.min(1.35, 1.6 * p);       // topples before it flies off
      const sc = vis * (1 - smooth((p - 0.6) / 0.4));
      _p.set(it.x + dirx * out, (it.y0 || 0) + lift, it.z + dirz * out);
      // tilt axis: perpendicular to radial direction
      _e.set(dirz * tilt, it.ry, -dirx * tilt, 'YXZ'); _q.setFromEuler(_e);
      _e.set(0, it.ry, 0); const q0 = new THREE.Quaternion().setFromEuler(_e);
      const axis = new THREE.Vector3(dirz, 0, -dirx); const qt = new THREE.Quaternion().setFromAxisAngle(axis, tilt); _q.copy(qt).multiply(q0);
      _s.set(it.s * Math.max(sc, 1e-4), (it.sy ?? it.s) * Math.max(sc, 1e-4), it.s * Math.max(sc, 1e-4));
      _m.compose(_p, _q, _s);
      this.meshes.forEach((im) => { const o = im.userData.off; _l.makeTranslation(o[0], o[1], o[2]); im.setMatrixAt(i, _l.premultiply(_m)); _l.identity(); });
    }
    this.meshes.forEach((im) => { im.instanceMatrix.needsUpdate = true; });
  }
}

// ring helper: random polar positions in [r0,r1], skipping the road corridor in front of the house
function ring(n, r0, r1, { road = 0, aMin = 0, aMax = Math.PI * 2 } = {}) {
  const out = []; let guard = 0;
  while (out.length < n && guard++ < n * 20) {
    const a = aMin + rnd() * (aMax - aMin), r = Math.sqrt(r0 * r0 + rnd() * (r1 * r1 - r0 * r0));
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (road && z > 0 && Math.abs(x) < road) continue;
    out.push({ x, z, ry: rnd() * Math.PI * 2 });
  }
  return out;
}

const PAL = [0xf0d9a8, 0xe9c58a, 0xd9a07a, 0xe8b9a0, 0xc9d6a8, 0xb9cfe0, 0xf2e2c0];
const ROOF = [0xc0553a, 0xa8483a, 0x8a4a3a, 0xb8603c];

export function buildWorld(scene) {
  const W = { group: new THREE.Group() }; scene.add(W.group);
  const L = W.group;

  // ---- ground
  const ground = new THREE.Mesh(new THREE.CircleGeometry(9000, 48), mat(0x9bc46a)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; L.add(ground);
  const scMat = mat(0x8a7a66); scMat.polygonOffset = true; scMat.polygonOffsetFactor = -2; scMat.polygonOffsetUnits = -2; const scorch = new THREE.Mesh(new THREE.CircleGeometry(1, 64), scMat); scorch.rotation.x = -Math.PI / 2; scorch.position.y = 0.03; scorch.receiveShadow = true; scorch.scale.setScalar(0.001); L.add(scorch); W.scorch = scorch;
  const slab = part(new THREE.BoxGeometry(7.2, 0.3, 5.2), 0xcfc7b8, { ow: 0.02 }); slab.position.set(0, -0.12, -0.8); slab.receiveShadow = true; L.add(slab);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 900), mat(0x6d6f78)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.04, 450 + 2.5); road.receiveShadow = true; L.add(road);
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.25, 3), new THREE.MeshBasicMaterial({ color: 0xf1e9c9 }), 150);
  for (let i = 0; i < 150; i++) { _m.compose(new THREE.Vector3(0, 0.06, 7 + i * 6), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1)); dash.setMatrixAt(i, _m); } L.add(dash); W.dash = dash;

  // ---- swarms (blown away by the shock wave)
  const boxG = new THREE.BoxGeometry(1, 1, 1); boxG.translate(0, 0.5, 0);
  const roofG = new THREE.ConeGeometry(0.78, 0.5, 4); roofG.rotateY(Math.PI / 4); roofG.translate(0, 1.25, 0);
  const winG = new THREE.BoxGeometry(0.18, 0.18, 1.02); winG.translate(0, 0.62, 0);
  const wmat = new THREE.MeshToonMaterial({ color: 0x6fb2d9 });
  const mkHouses = (n, r0, r1, size, road) => ring(n, r0, r1, { road }).map((p) => Object.assign(p, { s: size * (0.8 + rnd() * 0.5), sy: size * (0.7 + rnd() * 0.4), col: [PAL[(rnd() * PAL.length) | 0], ROOF[(rnd() * ROOF.length) | 0], 0x6fb2d9] }));
  const roadHouses = []; for (let k = 0; k < 14; k++) for (const sd of [-1, 1]) roadHouses.push({ x: sd * (11 + rnd() * 2), z: 12 + k * 7.5, ry: sd > 0 ? -Math.PI / 2 : Math.PI / 2, s: 5.2 + rnd(), sy: 4.4 + rnd() * 1.2, col: [PAL[(rnd() * PAL.length) | 0], ROOF[(rnd() * ROOF.length) | 0], 0x6fb2d9] });
  const houseItems = roadHouses.concat(mkHouses(30, 16, 90, 5, 8), mkHouses(220, 90, 280, 6, 8));
  W.houses = new Swarm([[boxG, mat(0xffffff), [0, 0, 0]], [roofG, mat(0xffffff), [0, 0, 0]]], houseItems, { cast: true });
  L.add(W.houses.group);
  // town: tiny
  W.town = new Swarm([[boxG, mat(0xffffff), [0, 0, 0]], [roofG, mat(0xffffff), [0, 0, 0]]], mkHouses(380, 280, 620, 7, 0)); L.add(W.town.group);
  // city towers
  const towers = ring(110, 620, 1100).map((p) => Object.assign(p, { s: 20 + rnd() * 14, sy: 60 + rnd() * 140, col: [[0xb9c6d6, 0xd8c8b0, 0x9fb4c8][(rnd() * 3) | 0]] }));
  W.towers = new Swarm([[boxG, mat(0xffffff), [0, 0, 0]]], towers, { cast: false }); L.add(W.towers.group);
  // forest
  const trunkG = new THREE.CylinderGeometry(0.25, 0.35, 2, 5); trunkG.translate(0, 1, 0);
  const coneG = new THREE.ConeGeometry(1.5, 4.6, 6); coneG.translate(0, 4.0, 0);
  const trees = ring(2600, 1100, 2000).map((p) => Object.assign(p, { s: 3 + rnd() * 2.2, col: [0x6b4a2e, [0x3f8a4c, 0x4c9a55, 0x3a7a46][(rnd() * 3) | 0]] }));
  W.forest = new Swarm([[trunkG, mat(0xffffff), [0, 0, 0]], [coneG, mat(0xffffff), [0, 0, 0]]], trees); L.add(W.forest.group);
  // mountains + snow caps
  const mtG = new THREE.ConeGeometry(0.5, 1, 7); mtG.translate(0, 0.5, 0);
  const capG = new THREE.ConeGeometry(0.2, 0.36, 7); capG.translate(0, 0.82, 0);
  const mts = ring(26, 2050, 3100).map((p) => Object.assign(p, { s: 500 + rnd() * 450, sy: 600 + rnd() * 500, col: [0x7a6f66, 0xffffff] }));
  W.mountains = new Swarm([[mtG, mat(0xffffff), [0, 0, 0]]], mts); L.add(W.mountains.group);
  W.snow = new Swarm([[capG, mat(0xffffff), [0, 0, 0]]], mts.map((m) => Object.assign({}, m, { col: [0xffffff], d: m.d })), {}); L.add(W.snow.group);
  // clouds
  const cloudG = new THREE.IcosahedronGeometry(1, 1);
  const cl = []; for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, r = 150 + rnd() * 2400; for (let k = 0; k < 4; k++) cl.push({ x: Math.sin(a) * r + (k - 1.5) * 38, z: Math.cos(a) * r + rnd() * 20, ry: 0, s: 48 + rnd() * 34, sy: 16 + rnd() * 10, y0: 360 + rnd() * 260, col: 0xffffff }); }
  W.clouds = new Swarm([[cloudG, new THREE.MeshToonMaterial({ color: 0xffffff }), [0, 0, 0]]], cl); L.add(W.clouds.group);
  // lift clouds up (item base y)
  cl.forEach((c, i) => { W.clouds.meshes[0]; });
  W.cloudItems = cl;

  // sea ring (retreats outward) over a sand ring
  const sand = new THREE.Mesh(new THREE.RingGeometry(3200, 8500, 64), mat(0xe6d3a1)); sand.rotation.x = -Math.PI / 2; sand.position.y = 0.05; L.add(sand);
  const sea = new THREE.Mesh(new THREE.RingGeometry(3200, 8500, 64), new THREE.MeshToonMaterial({ color: 0x2f8fd0 })); sea.rotation.x = -Math.PI / 2; sea.position.y = 0.4; L.add(sea); W.sea = sea;

  // ---- crowd (street)
  const bodyG = new THREE.CapsuleGeometry(0.22, 0.7, 3, 6); bodyG.translate(0, 0.65, 0);
  const headG = new THREE.IcosahedronGeometry(0.2, 0); headG.translate(0, 1.5, 0);
  const crowd = []; for (let i = 0; i < 1400; i++) { const z = 7 + Math.pow(rnd(), 0.8) * 70, x = (rnd() - 0.5) * 18; crowd.push({ x, z, ry: rnd() * 6.28, s: 0.9 + rnd() * 0.3, col: [[0xe35d5b, 0x4a90d9, 0xf2c230, 0x6bbf6b, 0xb06bd9, 0xff9a3c][(rnd() * 6) | 0], [0xf3d1b0, 0xc89972, 0x8d5a3b, 0x5a3825][(rnd() * 4) | 0]] }); }
  W.crowd = new Swarm([[bodyG, mat(0xffffff), [0, 0, 0]], [headG, mat(0xffffff), [0, 0, 0]]], crowd); L.add(W.crowd.group);

  // ---- the house (cut-away, 2 floors)
  const H = new THREE.Group(); L.add(H); W.house = H;
  const wallMat = mat(0xf4e3bf), wallIn = mat(0xe7d2a3);
  const mk = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; H.add(b); return b; };
  mk(5.0, 0.2, 3.2, 0, 0.0, -0.8, mat(0xcaa070)).userData.floor = 1;          // ground floor top y=0.1
  mk(5.0, 0.22, 3.2, 0, 2.7 - 0.11, -0.8, mat(0xcaa070));                      // 2nd floor
  W.walls = [];
  W.walls.push(mk(5.0, 5.2, 0.2, 0, 2.6, -2.3, wallMat));
  W.walls.push(mk(0.2, 5.2, 3.2, -2.5, 2.6, -0.8, wallMat), mk(0.2, 5.2, 3.2, 2.5, 2.6, -0.8, wallMat));
  // roof (gable) separate group
  const roof = new THREE.Group(); const rf = part(new THREE.CylinderGeometry(0.1, 3.9, 1.8, 4, 1), 0xb4553a, { ow: 0.02 }); rf.rotation.y = Math.PI / 4; rf.scale.set(1.0, 1, 0.66); rf.position.set(0, 0.9, 0); roof.add(rf);
  const chim = part(new THREE.BoxGeometry(0.4, 1.0, 0.4), 0x8a8078, { ow: 0.015 }); chim.position.set(1.4, 1.4, -0.4); roof.add(chim);
  roof.position.set(0, 5.2, -0.8); H.add(roof); W.roof = roof;
  const ceil2 = mk(5.0, 0.2, 3.2, 0, 5.2 - 0.1, -0.8, mat(0xb08a5c));           // ceiling under roof
  roof.traverse((o) => { o.castShadow = false; }); ceil2.castShadow = false; W.walls.forEach((w) => { w.castShadow = false; });
  for (const [y, i] of [[3.7, 9], [1.4, 7]]) { const pl = new THREE.PointLight(0xfff0d8, i, 11, 1.6); pl.position.set(0, y, 0.2); H.add(pl); }
  // interior: ground floor carpet + sofa + tv
  const carpet = mk(3.2, 0.03, 2.0, 0, 0.115, -0.7, mat(0xb86a6a)); carpet.castShadow = false;
  mk(1.7, 0.45, 0.7, -0.9, 0.35, -1.85, mat(0x5f8fb0)); mk(1.7, 0.5, 0.15, -0.9, 0.75, -2.1, mat(0x5f8fb0));  // sofa
  mk(0.9, 0.55, 0.1, 1.55, 1.2, -2.17, mat(0x222831));                                                         // tv
  // upper floor: desk right, monitor, bed left, shelf
  const desk = new THREE.Group(); H.add(desk); W.desk = desk;
  const dt = part(new THREE.BoxGeometry(0.9, 0.06, 1.5), 0xb5865a, { ow: 0.01 }); dt.position.set(0, 0.74, 0); desk.add(dt);
  for (const [lx, lz] of [[-0.4, -0.65], [0.4, -0.65], [-0.4, 0.65], [0.4, 0.65]]) { const lg = part(new THREE.BoxGeometry(0.06, 0.74, 0.06), 0x8a6642, { ow: 0.01 }); lg.position.set(lx, 0.37, lz); desk.add(lg); }
  const mon = part(new THREE.BoxGeometry(0.06, 0.4, 0.66), 0x25272e, { ow: 0.01 }); mon.position.set(0.25, 1.1, 0); desk.add(mon);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), new THREE.MeshBasicMaterial({ color: 0x59d4ff })); scr.rotation.y = -Math.PI / 2; scr.position.set(0.215, 1.1, 0); desk.add(scr); W.screen = scr;
  const kb = part(new THREE.BoxGeometry(0.22, 0.02, 0.5), 0x3a3d48, { ow: 0.006 }); kb.position.set(-0.15, 0.78, 0); desk.add(kb);
  const glass = part(new THREE.CylinderGeometry(0.045, 0.04, 0.14, 8, 1, true), 0xcfe8f5, { ow: 0.004 }); glass.position.set(-0.28, 0.85, 0.55); desk.add(glass);
  const straw = part(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 5), 0xff5a5a, { outline: false }); straw.position.set(-0.27, 0.92, 0.56); straw.rotation.z = 0.2; desk.add(straw);
  desk.position.set(1.75, 2.7, -1.0);
  const chair = new THREE.Group(); const cs = part(new THREE.BoxGeometry(0.5, 0.06, 0.5), 0x3a3d48, { ow: 0.01 }); cs.position.y = 0.4; chair.add(cs);
  const cb = part(new THREE.BoxGeometry(0.5, 0.55, 0.06), 0x3a3d48, { ow: 0.01 }); cb.position.set(-0.22, 0.72, 0); cb.rotation.y = Math.PI / 2; chair.add(cb);
  const cp = part(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 6), 0x777777, { outline: false }); cp.position.y = 0.2; chair.add(cp); chair.position.set(0.8, 2.7, -1.0); H.add(chair); W.chair = chair;
  mk(1.5, 0.4, 0.95, -1.5, 2.7 + 0.2, -1.55, mat(0x7da9c9));                     // bed
  mk(0.5, 0.12, 0.35, -1.8, 2.7 + 0.46, -1.7, mat(0xffffff));
  W.poster = (() => { const p = part(new THREE.BoxGeometry(0.7, 0.9, 0.03), 0xe9556d, { ow: 0.01 }); p.position.set(-0.6, 4.0, -2.17); H.add(p); return p; })();
  W.lamp = (() => { const g = new THREE.Group(); const s = part(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 5), 0x555555, { outline: false }); s.position.y = 0.6; g.add(s); const sh = part(new THREE.ConeGeometry(0.2, 0.3, 7), 0xf2c230, { ow: 0.008 }); sh.position.y = 1.3; g.add(sh); g.position.set(-2.1, 2.7, -0.2); H.add(g); return g; })();
  // props that tremble with the shock: [object, baseY]
  W.shake = [W.lamp, W.desk, W.chair];

  // ---- shock-wave shell (fresnel) + ground ring + white flash sprite handled in film.js
  W.shellMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uO: { value: 0.0 }, uC: { value: new THREE.Color(0xfff2c0) } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float uO; uniform vec3 uC; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.2); gl_FragColor = vec4(uC, (0.10+0.7*f)*uO); }' });
  W.shell = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), W.shellMat); W.shell.visible = false; W.shell.renderOrder = 5; W.shell.frustumCulled = false; L.add(W.shell);
  return W;
}

export function updateWorld(W, R, t, opt = {}) {
  W.houses.update(R); W.town.update(R); W.towers.update(R); W.forest.update(R); W.mountains.update(R);
  W.snow.update(R * 1.9);      // snow caps are lost first
  // clouds: far enough (3D distance) -> scatter
  W.crowd.update(R, opt.crowdN ?? 0);
  const sr = Math.min(R, 3150); W.scorch.scale.setScalar(Math.max(0.001, sr)); W.scorch.position.y = 0.05 + 0.0004 * sr; W.scorch.visible = R > 5;
  const retreat = clamp((R - 2400) / 1400); W.sea.scale.setScalar(1 + 0.9 * smooth(retreat));
}
