// "Ev çatısı": SIFIRDAN İNŞA ET, bölüm 1. Her kare t'nin saf fonksiyonu.
import * as THREE from 'three';
import { createEnvironment, U } from './env.js';
import { Teyfik } from '../karakter/teyfik.js';
import { toon, track, exprAt, talkAt, blinkAmount, clamp, smooth, inOut, outBack, TOON_RAMP } from '../karakter/rig.js';

const W_ = 1080, H_ = 1920;
const LINES = await (await fetch('/cati/timeline_lines.json')).json();
const S = (i) => LINES[i].start, E = (i) => LINES[i].end, Wd = (i, k) => LINES[i].words[k].s;
const WT = LINES.filter((l) => l.sp === 'T').flatMap((l) => l.words);
const END_CARD = S(16) - 0.35;
await document.fonts.load('700 96px Pop');
const RED = '#ff5a5a', YEL = '#ffd23f', TQ = '#2ee6d6';
const DEG = Math.PI / 180;
const fr = (x) => x - Math.floor(x);
const hh = (a, b, c) => fr(Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453);

// ---- olay zamanları (ses satırlarından)
const T_WINTER = 40.55, T_SUMMER2 = 49.8;
const T_FLATIN = 7.55, T_TILT = 10.6, T_STEEP = S(4) + 0.05, T_TILES = S(5), T_LIFT = Wd(5, 6) - 0.3, T_UNDER = Wd(5, 8), T_SETTLE = Wd(5, 8) + 1.9;
const T_CHIM = S(8) + 0.1, T_LEAK = Wd(8, 3), T_FLASH = Wd(8, 5), T_WALLWET = S(9) - 0.05, T_GUT = Wd(9, 4) - 0.1, T_PIPE = Wd(9, 6), T_OUT = Wd(9, 8) + 0.3;
const T_ICE = Wd(12, 2), T_ICE1 = Wd(12, 7) + 0.4, T_MEMB = Wd(13, 2) - 0.1;

// ---- geometri sabitleri (metre)
const WH = 3.8, EZ = 4.0, RX = 5.5, IX = 4.7, IZ = 3.35, OX = 5.0, OZ = 3.65, THF = 35 * DEG;

export function startFilm(renderer, params) {
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W_ / H_, 0.1, 2500);
  const env = createEnvironment(renderer, scene, { preset: 'overcast', scale: 90 });
  const M = (hex, o = {}) => new THREE.MeshToonMaterial({ color: hex, gradientMap: TOON_RAMP, ...o });
  const box = (w, h, d, mat, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = cast; m.receiveShadow = true; return m; };
  const glowMats = [];                        // çözüm parçaları: turkuaz parıltı
  const GM = (hex, t0) => { const m = M(hex, { emissive: new THREE.Color(0x000000) }); glowMats.push({ m, t0 }); return m; };
  const TQC = new THREE.Color(TQ);

  // ================================================================ dünya: zemin, tepeler, ağaçlar
  const gMat = M('#6aa84f'); const ground = new THREE.Mesh(new THREE.CircleGeometry(220, 28), gMat); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const hills = []; const hillMat = M('#5c9744');
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, r = 70 + hh(i, 1, 1) * 30; const h = new THREE.Mesh(new THREE.IcosahedronGeometry(14 + hh(i, 2, 1) * 14, 1), hillMat); h.scale.y = 0.42; h.position.set(Math.sin(a) * r, -2, -Math.abs(Math.cos(a)) * r - 20); h.rotation.y = i; scene.add(h); }
  const treeLeaf = M('#3f7a3a'), treeLeaf2 = M('#4d8f44'), trunkM = M('#6b4a35'), snowM = M('#f2f7fb');
  const treeSnow = [];
  const trees = new THREE.Group(); scene.add(trees);
  for (const [x, z, s] of [[-16, 3, 1.3], [-18, -6, 1.6], [-14, -14, 1.2], [16, -4, 1.5], [18, 6, 1.2], [14, -12, 1.4], [-22, 12, 1.5], [20, 15, 1.3], [-10, -22, 1.8], [9, -22, 1.6], [26, -8, 1.8], [-27, -2, 1.6], [4, -30, 2], [-3, 24, 1.3]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.4, 6), trunkM); tr.position.y = 0.7; tr.castShadow = true; g.add(tr);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.6, 6), treeLeaf); c1.position.y = 2.4; c1.castShadow = true; g.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.1, 6), treeLeaf2); c2.position.y = 3.9; c2.castShadow = true; g.add(c2);
    const sn = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.1, 6), snowM); sn.position.y = 4.7; g.add(sn); treeSnow.push(sn);
    const sn1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.0, 6), snowM); sn1.position.y = 3.35; sn1.scale.set(0.95, 1, 0.95); g.add(sn1); treeSnow.push(sn1);
    trees.add(g);
  }

  // ================================================================ ev: duvarlar, zemin, iç su
  const house = new THREE.Group(); scene.add(house);
  const wallM = M('#ece0c8'), wallDark = M('#d8c9aa'), floorM = M('#b98f62');
  const fl = box(2 * IX, 0.16, 2 * IZ, floorM); fl.position.y = 0.08; house.add(fl);
  const wFront = box(2 * OX, WH, 0.3, wallM); wFront.position.set(0, WH / 2, OZ - 0.15); house.add(wFront);
  const wBack = box(2 * OX, WH, 0.3, wallM); wBack.position.set(0, WH / 2, -OZ + 0.15); house.add(wBack);
  const wL = box(0.3, WH, 2 * OZ - 0.6, wallM); wL.position.set(-OX + 0.15, WH / 2, 0); house.add(wL);
  const wR = box(0.3, WH, 2 * OZ - 0.6, wallM); wR.position.set(OX - 0.15, WH / 2, 0); house.add(wR);
  const base = box(2 * OX + 0.2, 0.35, 2 * OZ + 0.2, wallDark); base.position.y = 0.17; house.add(base);
  const doorM = M('#6b4a35'), glassM = M('#9ec7e0'), frameM = M('#f6f1e6');
  const door = box(1.0, 2.2, 0.12, doorM); door.position.set(-2.4, 1.45, OZ + 0.04); house.add(door);
  for (const x of [0.4, 3.0]) { const f = box(1.5, 1.3, 0.1, frameM); f.position.set(x, 2.0, OZ + 0.03); house.add(f); const g = box(1.28, 1.08, 0.12, glassM); g.position.set(x, 2.0, OZ + 0.05); house.add(g); }
  const table = box(1.6, 0.1, 1.0, M('#8a6a4a')); table.position.set(-1.5, 0.9, -0.6); house.add(table);
  for (const [dx, dz] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]]) { const l = box(0.1, 0.8, 0.1, M('#8a6a4a')); l.position.set(-1.5 + dx, 0.5, -0.6 + dz); house.add(l); }
  const bed = box(2.0, 0.5, 1.3, M('#7aa6c2')); bed.position.set(2.6, 0.4, -1.8); house.add(bed);
  const water = box(2 * IX - 0.05, 1, 2 * IZ - 0.05, M('#5aa9e6', { transparent: true, opacity: 0.8 }), false); house.add(water);
  const gableM = wallM;
  const gShape = new THREE.Shape(); gShape.moveTo(-3.7, 0); gShape.lineTo(3.7, 0); gShape.lineTo(0, 3.7); gShape.lineTo(-3.7, 0);
  const gables = [-1, 1].map((sg) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(gShape, { depth: 0.3, bevelEnabled: false }), gableM); m.rotation.y = Math.PI / 2; m.position.set(sg * (OX - 0.3) + (sg > 0 ? 0.3 : 0), WH, 0); m.castShadow = true; m.receiveShadow = true; house.add(m); return m; });
  // düz çatı çerçevesi (parapet)
  const rimM = M('#c89a5a'); const rims = new THREE.Group(); house.add(rims);
  for (const [w, d, x, z] of [[2 * RX, 0.25, 0, EZ - 0.12], [2 * RX, 0.25, 0, -EZ + 0.12], [0.25, 2 * EZ, RX - 0.12, 0], [0.25, 2 * EZ, -RX + 0.12, 0]]) { const r = box(w, 0.4, d, rimM); r.position.set(x, 0.2, z); rims.add(r); }
  rims.position.y = WH + 0.2;

  // ================================================================ çatı levhaları (ön + arka)
  const NR = 15, NC = 24, tileW = 2 * RX / NC;
  const deckM = M('#c89a5a'), underM = GM('#202328', 0), tileM = M('#5b6577'), membM = GM('#2ee6d6', 0), snowRoofM = M('#f4f8fc'), iceM = M('#7fcdea', { transparent: true, opacity: 0.92 }), tailM = M('#a87c45');
  const tileGeo = new THREE.BoxGeometry(tileW * 0.92, 0.17, 1);
  const slabs = [];
  function makeSlab(sg) {
    const P = new THREE.Group(); P.position.set(0, WH, sg * EZ); P.rotation.y = sg > 0 ? 0 : Math.PI; house.add(P);
    const Sl = new THREE.Group(); P.add(Sl);
    const unit = (w, h, mat, y) => { const m = box(w, h, 1, mat); m.position.y = y; Sl.add(m); return m; };
    const deck = unit(2 * RX, 0.2, deckM, 0.1), under = unit(2 * RX, 0.06, underM, 0.23), memb = unit(2 * RX, 0.07, membM, 0.5), snow = unit(2 * RX - 0.2, 0.16, snowRoofM, 0.56);
    under.visible = memb.visible = snow.visible = false;
    const tiles = new THREE.InstancedMesh(tileGeo, tileM, NR * NC); tiles.castShadow = true; tiles.receiveShadow = true; tiles.frustumCulled = false; Sl.add(tiles);
    const tails = new THREE.Group(); Sl.add(tails);
    for (let i = 0; i <= 10; i++) { const r = box(0.16, 0.22, 0.9, tailM); r.position.set(-RX + 0.5 + i * (2 * RX - 1) / 10, -0.11, -0.2); tails.add(r); }
    const iceG = new THREE.Group(); Sl.add(iceG);
    const blocks = [], icicles = [];
    for (let i = 0; i < 22; i++) { const w = 0.5 + hh(i, 1, sg) * 0.3, b = box(w, 0.5 + hh(i, 2, sg) * 0.3, 0.7, iceM, false); b.position.set(-RX + 0.4 + i * (2 * RX - 0.8) / 21, 0.42, -0.35); b.userData.k = i / 21; iceG.add(b); blocks.push(b);
      const ic = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.9 + hh(i, 3, sg) * 0.9, 5), iceM); ic.rotation.x = Math.PI; ic.position.set(b.position.x + 0.1, -0.35, 0.05); ic.userData.k = i / 21; ic.userData.h = 0.9 + hh(i, 3, sg) * 0.9; iceG.add(ic); icicles.push(ic); }
    const o = { P, Sl, deck, under, memb, snow, tiles, tails, iceG, blocks, icicles, sg, L: EZ };
    slabs.push(o); return o;
  }
  const front = makeSlab(1), back = makeSlab(-1);
  const slice = (m, L, s0, s1, sx = 1) => { m.scale.set(sx, 1, Math.max(1e-3, L * (s1 - s0))); m.position.z = -L * (s0 + s1) / 2; };
  const dm = new THREE.Object3D();

  // baca + flashing
  const chim = new THREE.Group(); scene.add(chim);
  const chimBody = box(1.0, 2.2, 1.0, M('#cdbba0')); chimBody.position.y = 0.9; chim.add(chimBody);
  const chimCap = box(1.3, 0.22, 1.3, M('#8c7a66')); chimCap.position.y = 2.1; chim.add(chimCap);
  const CS = 2.5, CX = 1.9;   // eğim boyunca konum (saçaktan), x
  const fMetal = GM('#aab4be', 0), flashParts = [];
  const fl_apron = box(1.45, 0.06, 0.7, fMetal); fl_apron.userData.d = [0, 0.52, CS - 0.78]; flashParts.push(fl_apron);    // alt yaka
  const fl_cricket = box(1.4, 0.06, 0.8, fMetal); fl_cricket.userData.d = [0, 0.5, CS + 0.8]; flashParts.push(fl_cricket); // üst
  const fl_sideA = box(0.06, 0.06, 1.3, fMetal); fl_sideA.userData.d = [-0.7, 0.52, CS]; flashParts.push(fl_sideA);
  const fl_sideB = box(0.06, 0.06, 1.3, fMetal); fl_sideB.userData.d = [0.7, 0.52, CS]; flashParts.push(fl_sideB);
  for (const p of flashParts) front.Sl.add(p);
  const bandG = new THREE.Group(); chim.add(bandG);
  for (const [w, d, x, z] of [[1.14, 0.08, 0, 0.55], [1.14, 0.08, 0, -0.55], [0.08, 1.0, 0.55, 0], [0.08, 1.0, -0.55, 0]]) { const b = box(w, 0.42, d, fMetal); b.position.set(x, 0.42, z); bandG.add(b); }
  const leakRingM = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const leakRing = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.92, 4, 1, Math.PI / 4), leakRingM); front.Sl.add(leakRing);
  const chimPool = box(1.1, 0.12, 0.6, M('#5aa9e6', { transparent: true, opacity: 0.85 }), false); front.Sl.add(chimPool);

  // havuz (düz çatıda)
  const pool = box(2 * RX - 0.6, 1, 1, M('#5aa9e6', { transparent: true, opacity: 0.85 }), false); house.add(pool);

  // oluk + iniş borusu
  const gutM = GM('#9aa5b1', 0), pipeM = GM('#9aa5b1', 0);
  const gutGeo = new THREE.CylinderGeometry(0.28, 0.28, 2 * RX, 14, 1, true, Math.PI * 0.5, Math.PI); gutGeo.rotateZ(Math.PI / 2);
  const gut = new THREE.Mesh(gutGeo, gutM); gutM.side = THREE.DoubleSide; gut.position.set(0, WH - 0.18, EZ + 0.16); gut.castShadow = true; scene.add(gut);
  const gutWater = box(2 * RX - 0.3, 0.1, 0.36, M('#5aa9e6'), false); gutWater.position.set(0, WH - 0.4, EZ + 0.16); scene.add(gutWater);
  const PX = RX - 0.25, PZ = EZ + 0.16, PTOP = WH - 0.3, PBOT = 1.05;
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, PTOP - PBOT, 8), pipeM); pipe.castShadow = true; scene.add(pipe);
  const elbow = box(0.7, 0.2, 0.2, pipeM); scene.add(elbow);
  const pipeWater = box(0.1, 1, 0.1, M('#5aa9e6'), false); scene.add(pipeWater);
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.07, 0.14), new THREE.MeshBasicMaterial({ color: 0xcfeaff }), 14); dashes.frustumCulled = false; scene.add(dashes);
  const streamM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: 0xcfeaff }), 40); streamM.frustumCulled = false; scene.add(streamM);
  const streaks = []; const streakM = M('#7fb0d4', { transparent: true, opacity: 0.6 });
  for (let i = 0; i < 9; i++) { const s = box(0.22, 1, 0.02, streakM, false); s.position.x = -4.2 + i * 1.05 + hh(i, 4, 4) * 0.4; scene.add(s); streaks.push(s); }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 16), new THREE.MeshBasicMaterial({ color: 0x7fc0f0, transparent: true, opacity: 0.8 })); puddle.rotation.x = -Math.PI / 2; puddle.position.set(PX + 1.7, 0.03, PZ - 0.1); scene.add(puddle);

  // ================================================================ yağmur / kar
  const NDROP = 4200;
  const streakGeo = new THREE.BoxGeometry(0.03, 0.7, 0.03), beadGeo = new THREE.BoxGeometry(0.1, 0.07, 0.16);
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.75 });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
  const dropI = new THREE.InstancedMesh(streakGeo, rainMat, NDROP), beadI = new THREE.InstancedMesh(beadGeo, rainMat, NDROP * 2);
  dropI.frustumCulled = beadI.frustumCulled = false; scene.add(dropI, beadI);

  // ================================================================ Teyfik
  const tey = new Teyfik(); tey.group.scale.setScalar(1.3); scene.add(tey.group);

  // ================================================================ zaman fonksiyonları
  const thetaAt = (t) => track([[T_TILT, 0], [T_TILT + 1.3, 4 * DEG], [T_STEEP, 4 * DEG], [T_STEEP + 2.9, 35 * DEG, 'back']], t);
  const roofKAt = (t) => smooth((t - T_FLATIN) / 0.9);
  const winterAt = (t) => t >= T_WINTER && t < T_SUMMER2;
  const arrive = (t, t0, d = 0.8) => outBack((t - t0) / d);
  function state(t) {
    const th = thetaAt(t), rk = roofKAt(t), tilesK = t >= T_TILES;
    return { th, rk, tilesK, underK: smooth((t - T_UNDER) / 1.5), lift: smooth((t - T_LIFT) / 0.5) * (1 - smooth((t - T_SETTLE) / 0.5)),
      chimK: clamp((t - T_CHIM) / 0.8), flashK: t >= T_FLASH, gutK: clamp((t - T_GUT) / 0.9), win: winterAt(t), rain: true };
  }

  // yüzey yüksekliği (yağmur çarpışması)
  function surface(x, z, ST) {
    const ax = Math.abs(x), az = Math.abs(z);
    if (ST.rk > 0.5 && ax < RX && az < EZ) { const tt = ST.tilesK ? 0.5 : (ST.underK > 0.5 ? 0.3 : 0.22); return { h: WH + (EZ - az) * Math.tan(ST.th) + tt / Math.cos(ST.th), kind: 3, sg: z >= 0 ? 1 : -1, s0: (EZ - az) / Math.cos(ST.th) }; }
    if (ax < IX && az < IZ && ST.rk <= 0.5) return { h: 0.16 + waterLevel(ST.t), kind: 1 };
    if (ax < OX && az < OZ) return { h: WH, kind: 2 };
    return { h: 0, kind: 0 };
  }
  const waterLevel = (t) => 0.55 * smooth((t - 3.9) / 3.6) * (1 - smooth((t - 7.6) / 1.2));

  function setM(arr, i, px, py, pz, X, Y, Z) { const o = i * 16; arr[o] = X[0]; arr[o + 1] = X[1]; arr[o + 2] = X[2]; arr[o + 3] = 0; arr[o + 4] = Y[0]; arr[o + 5] = Y[1]; arr[o + 6] = Y[2]; arr[o + 7] = 0; arr[o + 8] = Z[0]; arr[o + 9] = Z[1]; arr[o + 10] = Z[2]; arr[o + 11] = 0; arr[o + 12] = px; arr[o + 13] = py; arr[o + 14] = pz; arr[o + 15] = 1; }
  const AX = [1, 0, 0], AY = [0, 1, 0], AZ = [0, 0, 1];
  const sc = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
  const ZERO = [0, 0, 0];

  function drops(t, ST) {
    const winter = ST.win, vf = winter ? 2.3 : 15, Y0 = winter ? 15 : 19, Tc = winter ? 10 : 3.0, g = 9.8;
    const sa = dropI.instanceMatrix.array, sb = beadI.instanceMatrix.array;
    let ns = 0, nb = 0; const th = ST.th, sn = Math.sin(th), cs = Math.cos(th), slide = th > 6 * DEG && !winter;
    const chimActive = ST.chimK > 0.9;
    for (let i = 0; i < NDROP; i++) {
      const u = t / Tc + hh(i, 7, 7), c = Math.floor(u), a = (u - c) * Tc;
      const x = -17 + 34 * hh(i, c, 1), z = -15 + 30 * hh(i, c, 2);
      const sf = surface(x, z, ST);
      const Tf = (Y0 - sf.h) / vf;
      if (a < Tf) {
        const y = Y0 - vf * a;
        if (winter) setM(sb, nb++, x + Math.sin(a * 2 + i) * 0.4, y, z, sc(AX, 1.2), sc(AY, 1.2), sc(AZ, 0.8));
        else setM(sa, ns++, x, y + 0.27, z, AX, AY, AZ);
        continue;
      }
      const b = a - Tf;
      if (winter) { if (b < 0.15) setM(sb, nb++, x, sf.h + 0.03, z, sc(AX, 1.0 * (1 - b / 0.15)), sc(AY, 0.4), sc(AZ, 0.6)); continue; }
      if (sf.kind !== 3 || !slide) {
        if (b < 0.14) { const k = b / 0.14; setM(sb, nb++, x, sf.h + 0.04, z, sc(AX, 1 + 2.4 * k), sc(AY, 0.5 * (1 - k) + 0.1), sc(AZ, 0.6 + 2.2 * k)); }
        continue;
      }
      // çatıda kayma
      const sg = sf.sg, vs = 1.4 + 4.5 * sn; let s = sf.s0 - vs * b;
      let px = x; let leak = false;
      if (sg > 0 && chimActive) {                       // baca: üstteki su kenarlardan sapar (flashing) ya da dibine sızar
        const dx = x - CX, cu = CS + 0.62, cl = CS - 0.62;
        if (Math.abs(dx) < 0.95 && sf.s0 > cu) {
          if (s < cu) { if (!ST.flashK) { if (b < (sf.s0 - cu) / vs + 0.25) { leak = true; s = Math.max(s, cu - 0.05); } else continue; }
            else px = x + Math.sign(dx || 1) * (1.0 - Math.abs(dx)) * smooth((cu - s) / 0.7); }
        }
      }
      if (s > 0) {
        const yy = WH + s * sn + (ST.tilesK ? 0.5 : (ST.underK > 0.5 ? 0.3 : 0.22)) / cs, zz = sg * (EZ - s * cs);
        const nrm = [0, cs, sg * sn], tan = [0, -sn, sg * cs];
        setM(sb, nb++, px, yy + 0.04, zz, leak ? sc(AX, 1.8) : AX, nrm, sc(tan, 1.4));
        continue;
      }
      const te = (sf.s0 / vs);               // saçağa varış (b cinsinden)
      const bd = b - te;
      if (sg > 0 && ST.gutK > 0.95 && Math.abs(px) < RX - 0.1) { if (bd < 0.1) setM(sb, nb++, px, WH - 0.2, EZ + 0.16, sc(AX, 1.5), sc(AY, 0.6), sc(AZ, 1.4)); continue; }
      const yd = WH - 0.5 * g * bd * bd, zd = sg * (EZ + 0.04);
      if (yd > 0.05) setM(sa, ns++, px, yd + 0.1, zd, AX, sc(AY, 0.55), AZ);
      else if (bd - Math.sqrt(2 * WH / g) < 0.14) { const k = (bd - Math.sqrt(2 * WH / g)) / 0.14; setM(sb, nb++, px, 0.04, zd, sc(AX, 1 + 2 * k), sc(AY, 0.5), sc(AZ, 0.6 + 2 * k)); }
    }
    dropI.count = ns; beadI.count = nb; dropI.instanceMatrix.needsUpdate = true; beadI.instanceMatrix.needsUpdate = true;
    rainMat.color.set(winter ? 0xffffff : 0xbfe3ff); rainMat.opacity = winter ? 0.95 : 0.75;
  }

  // ================================================================ kareye göre sahne durumu
  const hide = (o, v) => { o.visible = v; };
  function step(t) {
    const ST = state(t); ST.t = t; const th = ST.th, L = EZ / Math.cos(th), win = ST.win;
    ST.L = L;
    // mevsim
    gMat.color.set(win ? '#c9d8e8' : '#6aa84f'); hillMat.color.set(win ? '#dce7f0' : '#5c9744'); for (const s of treeSnow) s.visible = win; treeLeaf.color.set(win ? '#2f5f40' : '#3f7a3a'); treeLeaf2.color.set(win ? '#3a7048' : '#4d8f44');
    // iç su
    const wl = waterLevel(t); water.visible = wl > 0.01; water.scale.y = Math.max(wl, 0.01); water.position.y = 0.16 + wl / 2;
    // gable + parapet
    for (const gb of gables) { gb.visible = ST.rk > 0.5 && th > 1 * DEG; gb.scale.y = Math.max(0.001, Math.tan(th)); }
    rims.scale.y = 1 - smooth((t - T_TILT) / 0.8); rims.visible = ST.rk > 0.05 && rims.scale.y > 0.02; rims.position.y = WH + 0.2 * rims.scale.y;
    // levhalar
    for (const o of slabs) {
      o.P.visible = ST.rk > 0.02; o.Sl.rotation.x = th; o.Sl.scale.x = outBack(ST.rk, 1.2) ;
      slice(o.deck, L, 0, 1);
      o.under.visible = ST.underK > 0.01; slice(o.under, L, 1 - ST.underK * 1.0, 1);
      o.under.position.y = 0.23 + ST.lift * 0.0;
      // kiremitler
      const lf = ST.lift * 0.95; o.tiles.visible = ST.tilesK;
      if (ST.tilesK) {
        const Lt = L, rowH = Lt / NR; let n = 0;
        for (let r = 0; r < NR; r++) {
          const ta = T_TILES + 0.07 * r, kk = clamp((t - ta) / 0.45), drop = (1 - outBack(kk, 1.4)) * 2.2 + (kk <= 0 ? 4 : 0);
          for (let cc = 0; cc < NC; cc++) {
            const x = -RX + tileW * (cc + 0.5 + (r % 2) * 0.5); if (x > RX - 0.1) { dm.scale.setScalar(0.0001); dm.position.set(0, -99, 0); dm.updateMatrix(); o.tiles.setMatrixAt(n++, dm.matrix); continue; }
            dm.position.set(x, 0.23 + 0.115 + drop + lf + 0.0, -(r + 0.5) * rowH); dm.rotation.set(0.08, 0, 0); dm.scale.set(1, 1, rowH * 0.95 * (kk > 0 ? 1 : 0.0001)); dm.updateMatrix(); o.tiles.setMatrixAt(n++, dm.matrix);
          }
        }
        o.tiles.instanceMatrix.needsUpdate = true;
      }
      // kar, membran, buz
      o.snow.visible = win; slice(o.snow, L, 0.0, 1.0, 1); o.snow.position.y = 0.56;
      const mk = smooth((t - T_MEMB) / 1.3); o.memb.visible = win && mk > 0.01; slice(o.memb, L, 0, 0.34 * mk);
      o.memb.position.y = 0.66;
      o.iceG.visible = win;
      const iceFade = 1 - smooth((t - (T_MEMB + 1.0)) / 1.2);
      for (const b of o.blocks) { const k = clamp((t - T_ICE - b.userData.k * 1.7) / 0.5); b.scale.set(1, Math.max(0.001, k * iceFade), 1); b.position.y = 0.2 + 0.25 * k * iceFade; }
      for (const ic of o.icicles) { const k = clamp((t - T_ICE - ic.userData.k * 1.7 - 0.2) / 0.6); ic.scale.set(1, Math.max(0.001, k * iceFade), 1); ic.position.y = -0.1 - ic.userData.h * 0.5 * k * iceFade; }
      o.tails.visible = true;
    }
    // baca
    const ck = ST.chimK; chim.visible = ck > 0.01 && t < T_WINTER || (ck > 0.01 && t >= T_WINTER);
    const sFront = CS; const cy = WH + sFront * Math.sin(th) + 0.22 / Math.cos(th), cz = EZ - sFront * Math.cos(th);
    chim.position.set(CX, cy, cz); const cg = outBack(ck, 1.5); chim.scale.set(1, Math.max(0.001, cg), 1);
    // flashing parçaları (levha yerel koordinatı)
    const fk = t >= T_FLASH ? arrive(t, T_FLASH, 0.7) : 0;
    for (const p of flashParts) { p.visible = fk > 0.01; const d = p.userData.d; p.position.set(CX + d[0], d[1] + (1 - clamp(fk)) * 1.4, -(d[2])); p.rotation.set(0, 0, 0); p.scale.setScalar(Math.max(0.001, fk)); }
    bandG.visible = fk > 0.01; bandG.scale.set(1, Math.max(0.001, fk), 1);
    const leakOn = t >= T_LEAK && t < T_FLASH && !win;
    leakRing.visible = leakOn; leakRing.position.set(CX, 0.5, -(CS)); leakRing.rotation.x = -Math.PI / 2; leakRing.scale.setScalar(1 + 0.08 * Math.sin(t * 9));
    chimPool.visible = leakOn || (t >= T_LEAK && t < T_FLASH + 0.2); chimPool.position.set(CX, 0.5, -(CS + 0.85)); chimPool.scale.set(1, 1, 0.4 + 0.6 * smooth((t - T_LEAK) / 1.2));
    // havuz
    const pv = t >= T_FLATIN && t < 12.8; pool.visible = pv;
    if (pv) { const dpt = 0.3 * smooth((t - 8.3) / 1.9) * (1 - smooth((t - 11.5) / 1.0)); const lp = 7.4 * (1 - 0.0 * 1), zc = 0.5 * smooth((t - 11.4) / 1.2) * 2.6; pool.scale.set(1, Math.max(dpt, 0.001), lp * (1 - 0.45 * smooth((t - 11.4) / 1.2))); pool.position.set(0, WH + 0.2 + dpt / 2, zc); }
    // oluk, boru
    const gk = ST.gutK, gS = outBack(gk, 1.3); gut.visible = gk > 0.01; gut.scale.set(Math.max(0.001, gS), 1, 1); gut.position.y = WH - 0.18;
    const pk = clamp((t - T_PIPE) / 0.7); pipe.visible = pk > 0.01; const pl = (PTOP - PBOT) * pk; pipe.scale.y = Math.max(0.001, pk); pipe.position.set(PX, PTOP - pl / 2, PZ);
    elbow.visible = pk > 0.99; elbow.position.set(PX + 0.3, PBOT - 0.05, PZ);
    const flowOn = gk > 0.95 && !win; const wetOn = t >= T_OUT && !win;
    gutWater.visible = flowOn; pipeWater.visible = flowOn && pk > 0.99; pipeWater.scale.set(1, PTOP - PBOT, 1); pipeWater.position.set(PX, (PTOP + PBOT) / 2, PZ);
    dashes.visible = flowOn; streamM.visible = wetOn && pk > 0.99;
    if (flowOn) for (let i = 0; i < 14; i++) { const x = -RX + 0.3 + ((t * 2.2 + i * 0.8) % (2 * RX - 0.6)); dm.position.set(x, WH - 0.35, PZ); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); dashes.setMatrixAt(i, dm.matrix); }
    dashes.instanceMatrix.needsUpdate = true;
    if (wetOn) { for (let i = 0; i < 40; i++) { const ph = fr(t * 1.5 + i / 40), x = PX + 0.5 + ph * 2.3, y = PBOT - 0.05 - 0.5 * 9.8 * Math.pow(ph * 0.46, 2) * 1.0 + 0.0; dm.position.set(x, y, PZ + (hh(i, 3, 3) - 0.5) * 0.08); dm.scale.setScalar(1 + 0.5 * hh(i, 5, 5)); dm.updateMatrix(); streamM.setMatrixAt(i, dm.matrix); } streamM.instanceMatrix.needsUpdate = true; }
    puddle.visible = wetOn && !win; puddle.scale.setScalar(0.4 + 1.1 * smooth((t - T_OUT) / 2.0)); puddle.position.set(PX + 2.6, 0.03, PZ);
    // duvar akıntıları (sorun)
    const wk = t >= T_WALLWET && t < T_GUT + 0.7 && !win;
    streaks.forEach((s, i) => { s.visible = wk; if (wk) { const g2 = clamp(((t - T_WALLWET) * 0.8 + hh(i, 1, 1)) % 1.0 * 1.0); const len = Math.max(0.2, g2 * (WH - 0.4)); s.scale.y = len; s.position.set(s.position.x, WH - 0.1 - len / 2, OZ + 0.06); } });
    // parıltı (turkuaz)
    for (const gm of glowMats) {
      let t0 = 0; if (gm.m === underM) t0 = T_UNDER; else if (gm.m === fMetal) t0 = T_FLASH; else if (gm.m === gutM || gm.m === pipeM) t0 = T_GUT; else if (gm.m === membM) t0 = T_MEMB;
      const age = t - t0; const k = age < 0 ? 0 : Math.exp(-age * 1.1) * (0.6 + 0.4 * Math.sin(age * 8));
      gm.m.emissive.copy(TQC).multiplyScalar(gm.m === membM ? 0.55 : 0.7 * k);
    }
    ST.pos = chim.position;
    drops(t, ST);
    return ST;
  }

  // ================================================================ kamera planı
  const V = (x, y, z) => [x, y, z];
  const SHOTS = [
    [0, 3.9, V(-3, 19, 19), V(0, 2, 0), 44, V(-1, 15, 17), V(0, 2.5, 0), 44],
    [3.9, 8.3, V(2, 12.5, 12.5), V(0, 0.8, 0), 42, V(0, 10, 10.5), V(0, 0.6, 0), 42],
    [8.3, 17.4, V(23, 6.0, 1.2), V(0, 4.0, 0.4), 40, V(17.5, 5.4, 1.0), V(0, 4.4, 0.2), 40],
    [17.4, 25.9, 'orbit'],
    [25.9, 32.3, V(10.5, 11.5, 12.5), V(2.0, 5.6, 2.0), 42, V(8.0, 10.0, 10.5), V(1.9, 5.5, 2.0), 40],
    [32.3, 36.0, V(1.5, 6.5, 19), V(1.0, 7.0, 3.5), 42, V(3.0, 4.2, 15.5), V(6.0, 1.6, 4.4), 42],
    [36.0, T_WINTER, V(3.0, 4.2, 15.5), V(6.0, 1.6, 4.4), 42, V(4.0, 3.6, 14), V(6.6, 1.3, 4.4), 42],
    [T_WINTER, T_SUMMER2, V(-8, 17, 26), V(0, 3.4, 2.5), 42, V(-4, 10.5, 18), V(0, 4.0, 3.0), 42, 'cut'],
    [T_SUMMER2, END_CARD, V(-13, 6.5, 22), V(0, 2.4, 3.0), 42, V(-10, 6, 20), V(0, 2.4, 3.0), 42, 'cut'],
  ];
  const lerp3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  function shotAt(sh, t) {
    const k = clamp((t - sh[0]) / Math.max(sh[1] - sh[0], 1e-3)), e = inOut(k) * 0.5 + k * 0.5;
    if (sh[2] === 'orbit') { const ph = 0.9 - 1.55 * e, r = 14 - 2 * e, tg = [0.5, 5.8, 1.8]; return { P: [tg[0] + r * Math.sin(ph), 12.2 - 1.5 * e, tg[2] + r * Math.cos(ph)], T: tg, F: 42 }; }
    return { P: lerp3(sh[2], sh[5], e), T: lerp3(sh[3], sh[6], e), F: sh[4] + (sh[7] - sh[4]) * k };
  }
  function camAt(t) {
    let i = SHOTS.findIndex((s, k) => !(SHOTS[k + 1] && t >= SHOTS[k + 1][0])); if (i < 0) i = SHOTS.length - 1;
    const sh = SHOTS[i], nx = SHOTS[i + 1]; let c = shotAt(sh, t);
    if (nx && nx[8] !== 'cut' && t > sh[1] - 0.7 && t < sh[1]) { const n = shotAt(nx, nx[0]); const f = smooth((t - (sh[1] - 0.7)) / 0.7); c = { P: lerp3(c.P, n.P, f), T: lerp3(c.T, n.T, f), F: c.F + (n.F - c.F) * f }; }
    return c;
  }

  // ================================================================ Teyfik: yol + jestler
  const WP = [[0, [-3.2, 0, 7.4]], [7.6, [-3.2, 0, 7.4]], [9.8, [8.0, 0, 0.9]], [16.8, [8.0, 0, 0.9]], [19.6, [3.4, 0, 5.5]], [27.0, [3.4, 0, 5.5]], [33.5, [8.5, 0, 4.4]], [T_WINTER - 0.01, [8.5, 0, 4.4]], [T_WINTER, [-5.0, 0, 6.0]], [T_SUMMER2 - 0.01, [-5.0, 0, 6.0]], [T_SUMMER2, [-3.8, 0, 9.0]], [60, [-3.8, 0, 9.0]]];
  const REST = [[0, 0.5], [9.6, 1.0], [17, 1.0], [19.8, 0.1], [27, 0.1], [33.5, -1.25], [T_WINTER - 0.01, -1.25], [T_WINTER, 0.35], [T_SUMMER2 - 0.01, 0.35], [T_SUMMER2, 0.05], [60, 0.05]];
  const during = (t, a, b, f = 0.25) => smooth((t - a) / f) * (1 - smooth((t - b) / f));
  const lerpA = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  const TE = [[0, 'troubled'], [S(1) + 0.4, 'surprised'], [8.8, 'curious'], [S(3) - 0.15, 'surprised'], [E(3) + 0.1, 'happy'], [S(5), 'curious'], [S(6) - 0.1, 'curious'], [E(6) + 0.2, 'understood'], [S(8), 'neutral'], [S(9) + 1.2, 'troubled'], [S(10) - 0.2, 'surprised'], [E(10) + 0.3, 'happy'], [S(12), 'troubled'], [Wd(13, 3), 'troubled'], [S(14), 'neutral'], [S(15) - 0.1, 'happy']];
  let _tp = -1, _pos = [0, 0, 0], _dist = 0;
  function teyAt(t) {
    const pos = track(WP.map(([a, p]) => [a, p, 'io']), t), p2 = track(WP.map(([a, p]) => [a, p, 'io']), t + 0.05);
    const vx = (p2[0] - pos[0]) / 0.05, vz = (p2[2] - pos[2]) / 0.05, spd = Math.hypot(vx, vz), mv = smooth(spd / 0.5);
    // yürüme fazı: kat edilen yol (zaman integrali, saf fonksiyon: dilimli toplama)
    let dist = 0; for (let tt = 0; tt < t; tt += 0.1) { const a = track(WP.map(([x, p]) => [x, p, 'io']), tt), b = track(WP.map(([x, p]) => [x, p, 'io']), Math.min(tt + 0.1, t)); dist += Math.hypot(b[0] - a[0], b[2] - a[2]); }
    const head = Math.atan2(vx, vz), rest = track(REST.map(([a, v]) => [a, v]), t);
    let d = head - rest; d = Math.atan2(Math.sin(d), Math.cos(d));
    const rot = spd > 0.15 ? rest + d * mv : rest;
    return { pos, rot, walk: dist * 4.2, mv };
  }
  function stepTey(t) {
    const w = teyAt(t); const tt = talkAt(WT, t);
    let armL = [0.1, 0.12, 0.3], armR = [0.1, 0.12, 0.3], look = [0, 0], lean = 0, hop = 0;
    const cover = during(t, 0.2, 3.5, 0.3); armL = lerpA(armL, [2.5, 0.2, 1.7], cover); armR = lerpA(armR, [2.5, 0.2, 1.7], cover);
    if (t < 8) look = [0, 0.5];
    const tl = during(t, 9.5, 17, 0.5); look = [0.25 * tl + look[0] * (1 - tl), 0.45 * tl + look[1] * (1 - tl)];
    armL = lerpA(armL, [1.7, 0.4, 0.2], during(t, S(3) - 0.1, E(3) + 0.5));                    // "Burası havuz oldu"
    lean += 0.28 * during(t, S(6) - 0.2, E(6) + 0.6); look = lerpA(look, [0, 0.7], during(t, S(6) - 0.2, E(6) + 0.8));   // eğilip bakar
    armL = lerpA(armL, [1.35, 0.15, 0.5], during(t, S(9) + 2.0, S(11) + 1.0)); lean += 0.05 * during(t, S(9) + 2.0, S(11) + 1.0);   // avucu açık
    const hit = Math.max(0, 1 - Math.abs(t - S(10) - 0.1) / 0.25); lean -= 0.18 * hit; hop += 0.06 * hit;
    const shrug = during(t, 46.2, 48.2, 0.3); armL = lerpA(armL, [0.5, 1.15, 1.5], shrug); armR = lerpA(armR, [0.5, 1.15, 1.5], shrug);
    const cheer = during(t, S(15) + 0.1, END_CARD, 0.3); armL = lerpA(armL, [1.9, 0.35, 1.25], cheer); hop += 0.1 * Math.abs(Math.sin(clamp((t - S(15)) / 0.7) * Math.PI)) * cheer;
    if (t >= 56) look = [0, 0];
    tey.setPose({ t, pos: [w.pos[0], 0, w.pos[2]], rotY: w.rot, walk: w.walk, walkAmt: w.mv, expr: exprAt(TE, t), talk: tt, blink: blinkAmount(t, 3), armL: w.mv > 0.3 ? undefined : armL, armR: w.mv > 0.3 ? undefined : armR, look, lean, hop, sway: 0.01 * Math.sin(t * 1.2) });
  }

  // ================================================================ yer paylaşımı + overlay
  const $ = (id) => document.getElementById(id);
  const chipEl = $('chip'), subEl = $('sub'), flash = $('flash'), card = $('card'), canvas = $('gl'), sig = $('sig'), stepEl = $('step'), bangEl = $('bang');
  const BANG = [[3.9, 7.5, [0, 4.5, 0]], [8.6, 11.4, [0, WH + 1.2, 0]], [17.7, 20.2, [0, WH + 3.3, 2.2]], [27.0, 28.5, 'chim'], [S(9) + 0.1, T_GUT + 0.3, [0, WH - 1.6, OZ + 0.3]], [41.0, 43.9, [0, WH + 0.6, EZ + 0.2]]];
  const CHIPS = [[0.3, 3.3, 'EV NEDEN ISLANMIYOR?', YEL], [3.9, 8.3, '! SORUN: YAĞMUR İÇERİ GİRİYOR', RED], [8.6, 10.9, '! SORUN: SU BİRİKİR', RED], [Wd(2, 4), 17.1, 'EĞİM', TQ],
    [17.7, T_UNDER, '! SORUN: KİREMİT ALTI SIZAR', RED], [T_UNDER, 25.3, 'ALT ÖRTÜ', TQ], [26.7, Wd(8, 5) - 0.4, '! SORUN: BACA DİBİ SIZAR', RED], [Wd(8, 5) - 0.3, 31.9, 'FLASHING', TQ],
    [S(9) + 0.05, Wd(9, 4) - 0.2, '! SORUN: SU DUVARDAN AKAR', RED], [Wd(9, 4) - 0.1, 39.9, 'OLUK', TQ], [S(12) + 0.1, Wd(12, 8) - 0.1, '! SORUN: SAÇAKTA BUZ', RED], [Wd(12, 8), 49.0, 'BUZ SETİ (SOĞUK İKLİM)', TQ],
    [S(14) - 0.1, E(14) + 0.3, 'ÇATIYI KONTROL ET', YEL], [S(15) - 0.05, END_CARD, 'TEBRİKLER!', YEL]];
  const FLASH_T = [T_WINTER, T_SUMMER2];
  const RED_W = new Set(['girer', 'birikir', 'sızabilir', 'sızdırır', 'donar', 'buzlanır']);
  const YEL_W = new Set(['eğim', 'alt', 'örtü', 'bariyer', 'flashing', 'metal', 'şerit', 'oluk', 'iniş', 'borusu', 'buz', 'seti', 'membran', 'önleyici', 'kontrol', 'tebrikler', 'icat', 'çatıyı', 'eksik', 'takip']);
  const norm = (w) => w.toLowerCase().replace(/[^a-zçğıöşüâîû]/g, '');
  const chunks = [];
  for (const Ln of LINES) { let cur = []; Ln.words.forEach((w, i) => { if (cur.length && cur.map((x) => x.w).concat(w.w).join(' ').length > 15) { chunks.push(Object.assign(cur, { sp: Ln.sp })); cur = []; } cur.push(w); const last = i === Ln.words.length - 1, pu = /[.,?!]$/.test(w.w); if (last || pu || cur.length >= 3) { chunks.push(Object.assign(cur, { sp: Ln.sp })); cur = []; } }); }
  chunks.forEach((c, k) => { c.start = c[0].s; const nx = chunks[k + 1]; c.end = Math.min(nx ? nx[0].s : 99, c[c.length - 1].e + 0.35); });
  function subHTML(t) {
    const c = chunks.find((q) => t >= q.start - 0.02 && t < q.end); if (!c) return '';
    return c.map((w) => { const n = norm(w.w); const col = RED_W.has(n) ? RED : YEL_W.has(n) ? YEL : c.sp === 'T' ? '#bff5ff' : '#fff'; const act = t >= w.s; return `<span style="color:${col};opacity:${act ? 1 : 0.4};--s:${act ? 1 : 0.92}">${w.w.replace(/[.,]$/, '').toLocaleUpperCase('tr')}</span>`; }).join(' ');
  }
  const fit = (el, base) => { el.style.fontSize = base + 'px'; if (el.scrollWidth > 900) el.style.fontSize = Math.floor(base * 900 / el.scrollWidth) + 'px'; };
  const proj = new THREE.Vector3();
  function overlay(t, ST) {
    stepEl.textContent = t < 8.3 ? '' : t < 17.4 ? 'ADIM 1/5' : t < 25.9 ? 'ADIM 2/5' : t < 32.3 ? 'ADIM 3/5' : t < T_WINTER ? 'ADIM 4/5' : t < T_SUMMER2 ? 'ADIM 5/5' : 'BİTTİ'; stepEl.style.display = stepEl.textContent ? '' : 'none';
    const ch = CHIPS.find((c) => t >= c[0] && t < c[1]);
    if (ch) { const a = clamp((t - ch[0]) / 0.18), b = clamp((ch[1] - t) / 0.18); chipEl.textContent = ch[2]; chipEl.style.setProperty('--c', ch[3]); chipEl.style.setProperty('--o', Math.min(a, b)); chipEl.style.setProperty('--s', 0.88 + 0.12 * outBack(a)); } else chipEl.style.setProperty('--o', 0);
    const bg = BANG.find((c) => t >= c[0] && t < c[1]);
    if (bg) { const wp = bg[2] === 'chim' ? [chim.position.x, chim.position.y + 2.3, chim.position.z] : bg[2]; proj.set(...wp).project(camera); bangEl.style.left = ((proj.x * 0.5 + 0.5) * W_) + 'px'; bangEl.style.top = ((-proj.y * 0.5 + 0.5) * H_) + 'px';
      const a = clamp((t - bg[0]) / 0.2), b = clamp((bg[1] - t) / 0.2); bangEl.style.setProperty('--o', Math.min(a, b)); bangEl.style.setProperty('--s', (0.7 + 0.3 * outBack(a)) * (1 + 0.07 * Math.sin(t * 10))); } else bangEl.style.setProperty('--o', 0);
    const fl = FLASH_T.reduce((m, f) => Math.max(m, 1 - Math.abs(t - f) / 0.1), 0); flash.style.setProperty('--o', Math.max(0, fl));
    subEl.innerHTML = subHTML(t); fit(subEl, 92);
    sig.style.opacity = t < END_CARD ? 1 : 0;
  }

  const tmpT = new THREE.Vector3();
  function renderAt(tr) {
    const t = Math.max(0, Math.min(tr, 59.999));
    if (t >= END_CARD) {
      card.style.display = 'block'; canvas.style.visibility = 'hidden'; chipEl.style.setProperty('--o', 0); flash.style.setProperty('--o', 0); sig.style.opacity = 0; bangEl.style.setProperty('--o', 0); $('hud').style.display = 'none'; stepEl.style.display = 'none';
      const pul = 1 + 0.025 * Math.sin((t - END_CARD) * 5); $('cuser').style.transform = `scale(${pul})`; card.querySelector('.follow').style.transform = `translateY(${6 * Math.sin((t - END_CARD) * 3)}px)`;
      const a = clamp((t - END_CARD) / 0.3); $('b1').style.transform = `scale(${(0.9 + 0.1 * outBack(a)) * (1 + 0.02 * Math.sin((t - END_CARD) * 4))})`; $('b2').style.transform = `scale(${(0.9 + 0.1 * outBack(clamp((t - END_CARD - 0.12) / 0.3))) * (1 + 0.02 * Math.sin((t - END_CARD) * 4 + 1.5))})`;
      $('csub').innerHTML = subHTML(t); fit($('csub'), 84); return;
    }
    card.style.display = 'none'; canvas.style.visibility = 'visible'; $('hud').style.display = '';
    U.uTime.value = t; const ST = step(t); stepTey(t);
    const { P, T, F } = camAt(t);
    camera.position.set(...P); camera.fov = F; camera.updateProjectionMatrix(); camera.lookAt(T[0], T[1], T[2]); camera.updateMatrixWorld();
    scene.fog.density = 0.0009;
    env.update(camera, tmpT.set(T[0], Math.min(Math.max(T[1], 0), 5), T[2]));
    renderer.render(scene, camera); overlay(t, ST);
  }
  window.__dbg = { camAt, state }; window.__renderAt = renderAt; window.__recordFrame = renderAt;
  const still = params.get('still'); renderAt(still !== null ? parseFloat(still) : 0);
  window.__ready = true;
}
