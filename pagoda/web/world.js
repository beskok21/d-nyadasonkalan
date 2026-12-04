// Japon tapınak bahçesi: beş katlı ahşap pagoda (kesit, şinbaşira, sarkaç), taş platform, sakura, gölet, fener, Tokyo silueti,
// Skytree dioraması. Her şey t'nin saf fonksiyonu (frame-exact). Birim: metre.
import * as THREE from 'three';
import { part, pivot, toon, smooth, clamp } from '../karakter/rig.js';

export const PAL = { roof: 0xa23d2b, roofDark: 0x7a2b21, wood: 0xb9824a, post: 0x6b2a1c, base: 0x8c8479, sakura: 0xf5a9bd, sakura2: 0xf9c6d3, navy: 0x1d2142, accent: 0xffd23f, grass: 0x6f8a52, stone: 0xa59f94, pond: 0x4b7d9c };
const hh = (a, b = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const mkBox = (w, h, d, hex, x, y, z, o = {}) => { const m = part(box(w, h, d), hex, o); m.position.set(x, y, z); return m; };

export const TIER_H = 2.0, N_TIER = 5, W0 = 6.4, SHRINK = 0.83;
export const TOWER_H = N_TIER * TIER_H + 0.8;
const tierW = (i) => W0 * Math.pow(SHRINK, i);

function skyDome() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x2c3068) }, mid: { value: new THREE.Color(0xd985a6) }, hor: { value: new THREE.Color(0xffc08a) } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, mid, hor; varying vec3 vD; void main(){ float y = max(vD.y, 0.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.22, y)); c = mix(c, top, smoothstep(0.18, 0.75, y)); gl_FragColor = vec4(c, 1.0); }' });
  const s = new THREE.Mesh(new THREE.SphereGeometry(3000, 24, 12), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}

export function buildWorld(scene) {
  const W = { scene, root: new THREE.Group() }; scene.add(W.root);
  scene.background = new THREE.Color(0x2c3068);
  W.sky = skyDome(); scene.add(W.sky);
  scene.add(new THREE.HemisphereLight(0xffd0dc, 0x6a4a5a, 2.1));
  const sun = W.sun = new THREE.DirectionalLight(0xffc696, 3.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 120 }); scene.add(sun, sun.target);
  sun.position.set(-26, 22, 18); // alçak güneş, sol-ön
  scene.fog = new THREE.Fog(0xd98fa8, 70, 330);
  const R = W.root;

  // ---------- zemin: çakıl avlu + çimen, taş yol
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), toon(0x8d8a74)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; R.add(ground);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(34, 30), toon(0xcdbfa5)); court.rotation.x = -Math.PI / 2; court.position.set(-1, 0.01, 1); court.receiveShadow = true; R.add(court);
  for (let i = 0; i < 9; i++) { const rk = new THREE.Mesh(new THREE.PlaneGeometry(34, 0.12), toon(0xb3a58b)); rk.rotation.x = -Math.PI / 2; rk.position.set(-1, 0.015, 9 - i * 1.5); R.add(rk); }
  for (let i = 0; i < 7; i++) { const st = mkBox(2.2, 0.08, 1.4, PAL.stone, -2 + (i % 2) * 0.35, 0.05, 11 - i * 1.7, { ow: 0.03 }); R.add(st); }

  // ---------- pagoda
  const px = -2.2, pz = 0;
  const P = W.pagoda = { group: new THREE.Group(), tiers: [], front: [] };
  P.group.position.set(px, 0, pz); R.add(P.group);
  const podium = mkBox(W0 * 1.38, 0.7, W0 * 1.38, PAL.base, 0, 0.35, 0, { ow: 0.05 }); P.group.add(podium);
  const podium2 = mkBox(W0 * 1.2, 0.35, W0 * 1.2, 0xb0a99b, 0, 0.88, 0, { ow: 0.05 }); P.group.add(podium2);
  const stepsG = mkBox(3.0, 0.18, 1.0, PAL.stone, 0, 0.09, W0 * 0.69 + 0.5, { ow: 0.04 }); P.group.add(stepsG);
  const baseY = 1.05;
  const frontMats = [];
  for (let i = 0; i < N_TIER; i++) {
    const w = tierW(i), tg = pivot(0, baseY + i * TIER_H, 0, 'tier' + i); P.group.add(tg);
    const slab = mkBox(w * 1.05, 0.22, w * 1.05, 0x4c2f1d, 0, 0.11, 0, { ow: 0.04 }); tg.add(slab);
    const inner = w * 0.8;
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) tg.add(mkBox(0.3, TIER_H - 0.3, 0.3, PAL.post, sx * inner / 2, 0.22 + (TIER_H - 0.3) / 2, sz * inner / 2, { ow: 0.04 }));
    tg.add(mkBox(inner, TIER_H - 0.4, 0.14, PAL.wood, 0, 0.22 + (TIER_H - 0.4) / 2, -inner / 2, { ow: 0.04 }));
    tg.add(mkBox(0.14, TIER_H - 0.4, inner, PAL.wood, -inner / 2, 0.22 + (TIER_H - 0.4) / 2, 0, { ow: 0.04 }));
    tg.add(mkBox(0.14, TIER_H - 0.4, inner, PAL.wood, inner / 2, 0.22 + (TIER_H - 0.4) / 2, 0, { ow: 0.04 }));
    const fm = new THREE.MeshToonMaterial({ color: PAL.wood, gradientMap: toon(0).gradientMap, transparent: true, opacity: 1 }); frontMats.push(fm);
    const fw = new THREE.Mesh(box(inner, TIER_H - 0.4, 0.14), fm); fw.position.set(0, 0.22 + (TIER_H - 0.4) / 2, inner / 2); fw.castShadow = true; tg.add(fw); P.front.push(fw);
    // çatı: dört kenarlı geniş saçaklı külah + saçak şeridi
    const roof = part(new THREE.ConeGeometry(w * 1.12, 1.15, 4), PAL.roof, { ow: 0.06 }); roof.rotation.y = Math.PI / 4; roof.position.y = TIER_H + 0.35; tg.add(roof);
    const eave = mkBox(w * 1.48, 0.16, w * 1.48, PAL.roofDark, 0, TIER_H - 0.1, 0, { ow: 0.05 }); tg.add(eave);
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const tip = part(new THREE.ConeGeometry(0.2, 0.55, 4), PAL.roofDark, { ow: 0.04 }); tip.position.set(sx * w * 0.76, TIER_H + 0.05, sz * w * 0.76); tip.rotation.z = -sx * 0.7; tip.rotation.x = sz * 0.7; tg.add(tip); }
    P.tiers.push(tg);
  }
  P.frontMats = frontMats;
  // üst: sorin (spire)
  const spire = pivot(0, baseY + N_TIER * TIER_H + 0.55, 0); P.group.add(spire); P.spire = spire;
  spire.add(part(new THREE.CylinderGeometry(0.12, 0.2, 2.6, 8), PAL.accent, { ow: 0.04 })).position.set(0, 0, 0);
  for (let i = 0; i < 6; i++) { const rg = part(new THREE.CylinderGeometry(0.45 - i * 0.05, 0.45 - i * 0.05, 0.1, 10), PAL.accent, { ow: 0.03 }); rg.position.y = -0.2 + i * 0.35; spire.add(rg); }
  // şinbaşira: ortadaki serbest sütun (yerden çatıya, parlar)
  const pil = new THREE.Group(); pil.position.set(0, 0.95, 0); P.group.add(pil); P.pillar = pil;
  const pmat = new THREE.MeshToonMaterial({ color: 0xffd23f, gradientMap: toon(0).gradientMap, emissive: 0xff9d1a, emissiveIntensity: 0.0 });
  const pmesh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, TOWER_H + 1.4, 8), pmat); pmesh.position.y = (TOWER_H + 1.4) / 2; pmesh.castShadow = true; pil.add(pmesh); P.pillarMat = pmat;
  const poutline = new THREE.Mesh(new THREE.CylinderGeometry(0.34 + 0.05, 0.38 + 0.05, TOWER_H + 1.4, 8), new THREE.MeshBasicMaterial({ color: 0x17120d, side: THREE.BackSide })); poutline.position.y = pmesh.position.y; pil.add(poutline);
  // sarkaç (3. kat içinde asılı)
  const pend = P.pend = new THREE.Group(); pend.position.set(0, baseY + 3 * TIER_H + TIER_H - 0.15, 0); P.group.add(pend);
  const rod = mkBox(0.08, 1.5, 0.08, 0x333333, 0, -0.75, 0, { ow: 0.03 }); pend.add(rod);
  const bob = part(new THREE.IcosahedronGeometry(0.42, 1), PAL.accent, { ow: 0.05 }); bob.position.y = -1.55; pend.add(bob); pend.visible = false;
  // oklar (zıt yön): düz 3B oklar
  const arrowGeo = (() => { const s = new THREE.Shape(); s.moveTo(-1.2, -0.28); s.lineTo(0.5, -0.28); s.lineTo(0.5, -0.7); s.lineTo(1.4, 0); s.lineTo(0.5, 0.7); s.lineTo(0.5, 0.28); s.lineTo(-1.2, 0.28); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false }); })();
  P.arrowA = part(arrowGeo, 0xff8fab, { ow: 0.05 }); P.arrowB = part(arrowGeo, PAL.accent, { ow: 0.05 });
  P.arrowA.position.set(0, baseY + 7.4, 3.6); P.arrowB.position.set(0, baseY + 4.6, 3.6); P.group.add(P.arrowA, P.arrowB); P.arrowA.visible = P.arrowB.visible = false;

  // ---------- platform (halaycılar) ve merdiven
  const plat = W.platform = new THREE.Group(); R.add(plat);
  const platX = 8.5, platZ = -14;
  plat.add(mkBox(15, 3.6, 9, 0x9a9183, platX, 1.8, platZ, { ow: 0.06 }));
  plat.add(mkBox(15.6, 0.3, 9.6, 0xb7ae9e, platX, 3.75, platZ, { ow: 0.06 }));
  for (let i = 0; i < 12; i++) plat.add(mkBox(4.0, 0.32 * (i + 1), 0.7, 0xa59f94, platX - 6.2, 0.16 * (i + 1), platZ + 4.9 + 0.7 * (11 - i) - 8.0, { ow: 0.04 }));
  W.platTop = new THREE.Vector3(platX + 0.5, 3.9, platZ + 0.5);
  for (const x of [platX - 7.4, platX + 7.4]) { const fp = mkBox(0.5, 1.4, 0.5, PAL.post, x, 4.65, platZ + 4.2, { ow: 0.04 }); plat.add(fp); }

  // ---------- fener (taş)
  const lantern = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    g.add(mkBox(0.9, 0.3, 0.9, PAL.stone, 0, 0.15, 0, { ow: 0.04 })); g.add(mkBox(0.35, 1.3, 0.35, PAL.stone, 0, 0.95, 0, { ow: 0.04 }));
    g.add(mkBox(0.95, 0.2, 0.95, PAL.stone, 0, 1.7, 0, { ow: 0.04 }));
    g.add(mkBox(0.6, 0.6, 0.6, 0xffe2a0, 0, 2.1, 0, { ow: 0.04 }));
    const cap = part(new THREE.ConeGeometry(0.95, 0.6, 4), PAL.stone, { ow: 0.04 }); cap.rotation.y = Math.PI / 4; cap.position.y = 2.7; g.add(cap);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd98a })); light.position.y = 2.1; g.add(light); R.add(g); return g; };
  W.lanterns = [lantern(-9.5, 6.5), lantern(5.2, 7.5, 0.9), lantern(-12.5, -3.5, 1.1), lantern(12, 3.5)];

  // ---------- sakura ağaçları
  const treeSpots = [[-14, 4], [-11, -6], [-16, -9], [-8.5, -13], [6.5, -6.5], [14.5, 1], [16, -6], [-3.5, -18], [-20, -2], [20, -10], [12, 11], [-17, 12], [0, -26], [-11, 15]];
  W.trees = [];
  treeSpots.forEach(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); const s = 0.9 + hh(i) * 0.7; g.scale.setScalar(s);
    const trunk = part(new THREE.CylinderGeometry(0.28, 0.42, 4.2, 6), 0x5a3a28, { ow: 0.05 }); trunk.position.y = 2.1; trunk.rotation.z = (hh(i, 1) - 0.5) * 0.18; g.add(trunk);
    for (let k = 0; k < 6; k++) { const bl = part(new THREE.IcosahedronGeometry(1.9 + hh(i, k) * 0.9, 1), k % 2 ? PAL.sakura : PAL.sakura2, { ow: 0.06 }); bl.position.set((hh(i, k + 3) - 0.5) * 4.2, 4.8 + hh(i, k + 5) * 2.0, (hh(i, k + 7) - 0.5) * 4.2); g.add(bl); }
    R.add(g); W.trees.push(g);
  });

  // ---------- gölet (sağ ön) + halkalar
  const pond = new THREE.Mesh(new THREE.CircleGeometry(4.6, 18), new THREE.MeshToonMaterial({ color: PAL.pond, gradientMap: toon(0).gradientMap })); pond.rotation.x = -Math.PI / 2; pond.position.set(7.2, 0.03, 6.8); pond.scale.set(1.25, 1, 0.9); pond.receiveShadow = true; R.add(pond);
  const rim = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.1, 18), toon(PAL.stone)); rim.rotation.x = -Math.PI / 2; rim.position.copy(pond.position); rim.position.y = 0.04; rim.scale.copy(pond.scale); R.add(rim);
  W.rings = []; for (let i = 0; i < 4; i++) { const rg = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 24), new THREE.MeshBasicMaterial({ color: 0xe9f6ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); rg.rotation.x = -Math.PI / 2; rg.position.set(7.2, 0.06, 6.8); R.add(rg); W.rings.push(rg); }
  const lily = (x, z) => { const l = new THREE.Mesh(new THREE.CircleGeometry(0.45, 6), toon(0x5d8f48)); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.05, z); R.add(l); };
  [[5.5, 6.2], [8.8, 7.6], [6.8, 8.3], [9.6, 5.8]].forEach(([x, z]) => lily(x, z));

  // ---------- uzak Tokyo silueti + küçük Skytree
  const sil = new THREE.Group(); R.add(sil);
  for (let i = 0; i < 46; i++) { const hgt = 10 + hh(i, 2) * 38 + (Math.abs(i - 23) < 6 ? 14 : 0), w = 5 + hh(i, 3) * 8; const b = new THREE.Mesh(box(w, hgt, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x3a3d70).lerp(new THREE.Color(0x6a5a8a), hh(i, 4) * 0.5) })); b.position.set(-130 + i * 5.8, hgt / 2, -140); sil.add(b); }
  W.skyline = sil;
  W.farTree = skytreeModel(0.18, false); W.farTree.position.set(-40, 0, -150); R.add(W.farTree);

  // ---------- yapraklar (petal): saf fonksiyon
  const N = 420; const petalGeo = new THREE.PlaneGeometry(0.16, 0.12);
  const pm = new THREE.InstancedMesh(petalGeo, new THREE.MeshBasicMaterial({ color: PAL.sakura2, side: THREE.DoubleSide }), N); pm.frustumCulled = false; R.add(pm); W.petals = pm;
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
  W.updatePetals = (t, Q, focus) => {
    for (let i = 0; i < N; i++) {
      const sx = (hh(i, 1) - 0.5) * 60 + focus.x, sz = (hh(i, 2) - 0.5) * 44 + focus.z - 2, per = 9 + hh(i, 3) * 9, ph = (t / per + hh(i, 4)) % 1;
      const y = 14 * (1 - ph) + (Q > 0.2 ? Math.sin(t * 3 + i) * 0.4 * Q : 0);
      const lift = Q * 2.6 * Math.max(0, Math.sin(ph * 3.14)) * hh(i, 5);
      _p.set(sx + Math.sin(t * 0.9 + i) * 1.2 + t * 0.5 % 8 * 0.0 + ph * 3.0, y * 0.9 + lift, sz + Math.cos(t * 0.7 + i * 1.3) * 1.0);
      _e.set(t * (2 + hh(i, 6) * 3) + i, t * 1.7 + i * 2, i); _q.setFromEuler(_e);
      _s.setScalar(0.8 + hh(i, 7) * 0.8); _m.compose(_p, _q, _s); pm.setMatrixAt(i, _m);
    }
    pm.instanceMatrix.needsUpdate = true;
  };
  W.updateRings = (t, Q) => { W.rings.forEach((rg, i) => { const ph = ((t * 0.55 + i * 0.25) % 1), a = Q * (1 - ph); rg.scale.set(1.25 * (0.4 + ph * 4.6), 0.9 * (0.4 + ph * 4.6), 1); rg.material.opacity = a * 0.8; rg.visible = a > 0.02; }); };

  // ---------- Skytree dioraması (büyük ölçek, uzakta)
  const dio = W.dio = new THREE.Group(); dio.position.set(0, 0, -2600); scene.add(dio);
  const dg = new THREE.Mesh(new THREE.CircleGeometry(1500, 24), toon(0x7d8a64)); dg.rotation.x = -Math.PI / 2; dg.receiveShadow = true; dio.add(dg);
  W.sky2 = null;
  const st = W.skytree = skytreeModel(1, true); st.position.set(70, 0, 0); dio.add(st);
  const pg2 = W.pagoda2 = new THREE.Group(); pg2.position.set(-70, 0, 70); dio.add(pg2);
  const clone = P.group.clone(true); clone.position.set(0, 0, 0); pg2.add(clone); pg2.scale.setScalar(1.6);
  W.dioSun = new THREE.DirectionalLight(0xffb27a, 2.6); W.dioSun.position.set(-600, 900, 700); W.dioSun.target.position.set(0, 200, -2600); scene.add(W.dioSun, W.dioSun.target); W.dioSun.castShadow = false;
  dio.visible = false; W.dioSun.visible = false;
  return W;
}

/** Tokyo Skytree (stilize): üç ayaklı taban, konik kule, iki gözlem güvertesi, anten; ortada parlayan merkez sütunu. Gerçek 634 m. */
export function skytreeModel(k = 1, detailed = true) {
  const g = new THREE.Group();
  const prof = [[26, 0], [20, 40], [12, 140], [8.5, 260], [7.2, 340], [6.4, 400], [5.2, 460], [3.2, 520], [2.0, 560]];
  const shellMat = new THREE.MeshToonMaterial({ color: 0xc9d4e6, gradientMap: toon(0).gradientMap, transparent: true, opacity: detailed ? 0.5 : 1.0 });
  const shell = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * k, y * k)), 3), shellMat); shell.castShadow = true; g.add(shell);
  const edge = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * k + 1.4 * k, y * k)), 3), new THREE.MeshBasicMaterial({ color: 0x1a1d3a, side: THREE.BackSide })); g.add(edge);
  for (const [y, r, h] of [[350, 22, 14], [450, 15, 10]]) { const d = part(new THREE.CylinderGeometry(r * k, r * 0.7 * k, h * k, 12), 0xe9eef7, { ow: 0.8 * k }); d.position.y = y * k; g.add(d); }
  const ant = part(new THREE.CylinderGeometry(0.5 * k, 1.6 * k, 134 * k, 6), 0xe9eef7, { ow: 0.4 * k }); ant.position.y = 567 * k; g.add(ant);
  const colMat = new THREE.MeshToonMaterial({ color: 0xffd23f, emissive: 0xff9d1a, emissiveIntensity: 0.0, gradientMap: toon(0).gradientMap });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(7.5 * k, 8.5 * k, 375 * k, 10), colMat); col.position.y = 187 * k; col.castShadow = true; g.add(col);
  const colO = new THREE.Mesh(new THREE.CylinderGeometry(9.5 * k, 10.5 * k, 375 * k, 10), new THREE.MeshBasicMaterial({ color: 0x17120d, side: THREE.BackSide })); colO.position.y = col.position.y; g.add(colO);
  g.userData = { col, colMat, shell, shellMat };
  return g;
}
