// Wind turbine world (real scale, metres): ground cross-section, 90 m tower, cut-away nacelle with
// gearbox / shafts / brake / generator, 3 pitchable blades, cable, lamp, storm props.
// Rotor faces +z. Wind blows toward -z. Camera mostly looks from +x or +z.
import * as THREE from 'three';
import { canvasTex, rng } from './kit.js';
import { addOutline, TOON_RAMP } from '/pisa/karakter/rig.js';

export const HUB_Y = 90, TOWER_H = 87.8, BLADE_L = 48, HUB_Z = 9.3;
export const PAL = { red: 0xff4b4b, turq: 0x2ee6d6, yel: 0xffd23f, white: 0xf1f3f5, steel: 0x8e99a6, dark: 0x4a5560, conc: 0xb5b8bb };
const mat = (o) => new THREE.MeshToonMaterial({ gradientMap: TOON_RAMP, ...o });
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const ol = (m, w = 0.12) => { addOutline(m, m.geometry, w); return m; };

// ------------------------------------------------------------------ gear (shape with teeth), axis along +x after rotateY
function gearGeo(N, r, thick) {
  const sh = new THREE.Shape(); const tooth = r * 0.16, a = (Math.PI * 2) / N;
  for (let i = 0; i < N; i++) {
    const a0 = i * a, pts = [[r - tooth, a0], [r, a0 + a * 0.18], [r, a0 + a * 0.5], [r - tooth, a0 + a * 0.68]];
    pts.forEach(([rr, aa], k) => { const x = Math.cos(aa) * rr, y = Math.sin(aa) * rr; if (i === 0 && k === 0) sh.moveTo(x, y); else sh.lineTo(x, y); });
  }
  sh.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.18, 0, Math.PI * 2, true); sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false }); g.translate(0, 0, -thick / 2);
  g.rotateY(Math.PI / 2);           // gear axis -> +x ; gear plane = z-y
  return g;
}

// ------------------------------------------------------------------ ground slab with cross-section face (z = +10)
export function buildGround() {
  const g = new THREE.Group();
  const W = 900, D = 700, Z1 = 10;
  const layer = (y0, y1, color, name) => { const m = new THREE.Mesh(new THREE.BoxGeometry(W, y0 - y1, D), mat({ color })); m.position.set(0, (y0 + y1) / 2, Z1 - D / 2); m.receiveShadow = true; m.name = name; g.add(m); return m; };
  const grassTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#6ea85a'; c.fillRect(0, 0, w, h); c.fillStyle = '#639c4f'; for (let i = 0; i < 12; i++) c.fillRect(0, i * 22, w, 9); }, { repeat: [80, 60], aniso: 4 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(W, 1.2, D), mat({ map: grassTex })); top.position.set(0, -0.6, Z1 - D / 2); top.receiveShadow = true; g.add(top);
  layer(-1.2, -12, 0x8a6a48, 'soil'); layer(-12, -30, 0x6e7378, 'rock'); layer(-30, -48, 0x565b61, 'rock2');
  // foundation (concrete) in the section face, tower base on top
  const fnd = new THREE.Mesh(new THREE.BoxGeometry(22, 4, 20), mat({ color: PAL.conc })); fnd.position.set(0, -2.6, 0); fnd.receiveShadow = fnd.castShadow = true; addOutline(fnd, fnd.geometry, 0.12); g.add(fnd);
  for (let i = -4; i <= 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 19.6, 5), mat({ color: 0x6a4a3a })); b.rotation.x = Math.PI / 2; b.position.set(i * 2.2, -4.0, 0); g.add(b); }
  // section face stripes (strata lines)
  for (const [y, c] of [[-1.2, 0x2f5f2a], [-12, 0x4a4f55], [-30, 0x3c4147]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(W, 0.25, 0.2), basic(c)); s.position.set(0, y, Z1 + 0.02); g.add(s); }
  // gravel apron, hills, trees
  const R = rng(5);
  for (let i = 0; i < 26; i++) {
    const x = (R() - 0.5) * 700, z = -60 - R() * 520, s = 20 + R() * 60;
    const h = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat({ color: [0x6ea85a, 0x7fb069, 0x5f9a50][i % 3] })); h.scale.set(1.6, 0.45, 1.2); h.position.set(x, -0.5, z); g.add(h);
  }
  for (let i = 0; i < 70; i++) {
    const x = (R() - 0.5) * 360, z = 4 - R() * 220; if (Math.abs(x) < 20 && z > -20) continue;
    const t = new THREE.Group(); const s = 0.9 + R() * 0.8;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.7 * s, 4 * s, 5), mat({ color: 0x7a5233 })); tr.position.y = 2 * s; t.add(tr);
    const cr = new THREE.Mesh(new THREE.ConeGeometry(3.2 * s, 11 * s, 7), mat({ color: 0x3f7d4a })); cr.position.y = 9 * s; cr.castShadow = true; addOutline(cr, cr.geometry, 0.12 * s); t.add(cr);
    t.position.set(x, 0, z); g.add(t);
  }
  return g;
}

// ------------------------------------------------------------------ the turbine
export function buildTurbine() {
  const root = new THREE.Group();
  const white = mat({ color: PAL.white, transparent: true }), whiteSolid = mat({ color: PAL.white });
  // tower (can fade to show the cable inside)
  const towerGeo = new THREE.CylinderGeometry(1.5, 2.2, TOWER_H, 28, 1, true);
  const towerMat = mat({ color: PAL.white, transparent: true, side: THREE.DoubleSide, opacity: 1 });
  const tower = new THREE.Mesh(towerGeo, towerMat); tower.position.y = TOWER_H / 2; tower.castShadow = true; tower.receiveShadow = true; root.add(tower);
  const towerOl = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, TOWER_H, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0x17120d, side: THREE.BackSide })); towerOl.position.y = TOWER_H / 2; towerOl.scale.set(1.025, 1, 1.025); root.add(towerOl);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 2.0, 0.6, 28), basic(PAL.red)); band.position.y = 3.0; root.add(band);   // red warning band at the base
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.1), basic(0x20262c)); door.position.set(0, 1.0, 2.15); root.add(door);
  // sign with the channel name (in-world, once)
  const sigTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#1b2340'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#8fd3ff'; g.font = '700 58px Pop'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('@kodlumasal1', 256, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const board = new THREE.Group(); const bp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), mat({ color: 0x7a5233 })); bp.position.y = 0.8; board.add(bp);
  const bf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 0.08), [mat({ color: 0x1b2340 }), mat({ color: 0x1b2340 }), mat({ color: 0x1b2340 }), mat({ color: 0x1b2340 }), new THREE.MeshToonMaterial({ map: sigTex }), mat({ color: 0x1b2340 })]); bf.position.y = 1.7; bf.castShadow = true; board.add(bf);
  board.position.set(-5.5, 0, 6.5); board.rotation.y = 0.35; root.add(board);

  // ---- nacelle (side facing +x is open: cut-away)
  const N = new THREE.Group(); N.position.set(0, HUB_Y, 0); root.add(N);
  const hs = mat({ color: PAL.white }), inner = mat({ color: 0x59636e }), floorM = mat({ color: 0x6d7782 });
  const addBox = (w, h, d, x, y, z, m, ow = 0.1) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (ow) addOutline(b, b.geometry, ow); N.add(b); return b; };
  addBox(4.4, 0.25, 16, 0, 2.3, -1, hs); addBox(0.25, 4.6, 16, -2.1, 0, -1, hs);          // roof, -x wall
  addBox(4.4, 0.35, 16, 0, -2.3, -1, floorM, 0.08);                                         // floor
  addBox(4.4, 4.6, 0.25, 0, 0, -9, hs); addBox(0.25, 4.6, 1.2, 2.1, 0, -8.4, hs, 0.08);       // back wall (+ small +x post)
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.5, 20), inner); flange.rotation.x = Math.PI / 2; flange.position.set(0, 0, 7.0); N.add(flange);
  // main (low-speed) shaft + bearing
  const lsMat = mat({ color: PAL.steel, emissive: 0x000000 });
  const lsShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 8.4, 14), lsMat); lsShaft.rotation.x = Math.PI / 2; lsShaft.position.set(0, 0.5, 3.0); lsShaft.castShadow = true; addOutline(lsShaft, lsShaft.geometry, 0.07); N.add(lsShaft);
  const lsStripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 8.0, 0.16), basic(0x20262c)); lsStripe.position.set(0.56, 0, 0); lsShaft.add(lsStripe);
  const bearing = addBox(1.5, 1.6, 1.4, 0, -0.2, 4.6, inner, 0.06);
  // gearbox housing frame (open side) + gears
  const gbMat = mat({ color: 0x3a444e, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const gbBox = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.7, 6.4), gbMat); gbBox.position.set(-0.1, 0.0, -0.9); N.add(gbBox);
  const gears = [];
  const gearMats = [];
  const GY = 0.2;
  const G = [   // [N teeth, radius, z, y, x(depth), name]
    [60, 1.2, 1.4, GY, 1.0], [20, 0.4, -0.2, GY, 1.0],
    [54, 0.9, -0.2, GY, 0.45], [18, 0.3, -1.3, GY, 0.45],
    [33, 0.55, -1.3, GY, -0.1], [10, 0.165, -1.95, GY, -0.1],
  ];
  // consistent meshing: pairs (A,B), (C,D), (E,F) with centre distance = r1 + r2 (z only)
  G[1][2] = G[0][2] - (G[0][1] + G[1][1]); G[2][2] = G[1][2]; G[3][2] = G[2][2] - (G[2][1] + G[3][1]); G[4][2] = G[3][2]; G[5][2] = G[4][2] - (G[4][1] + G[5][1]);
  const ratios = [1, -3, -3, 9, 9, -29.7];       // angular velocity relative to the rotor
  G.forEach(([n, r, z, y, x], i) => {
    const gm = mat({ color: i % 2 ? 0x9aa6b2 : 0xb8c2cc, emissive: 0x000000 }); gearMats.push(gm);
    const m = new THREE.Mesh(gearGeo(n, r, 0.34), gm); m.position.set(x, y, z); m.castShadow = true; addOutline(m, m.geometry, 0.04); N.add(m);
    m.userData = { n, ratio: ratios[i], phase: (i % 2 ? Math.PI / n : 0) }; gears.push(m);
  });
  const hsMat = mat({ color: 0xd9dee3, emissive: 0x000000 });
  const hsShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 4.2, 10), hsMat); hsShaft.rotation.x = Math.PI / 2; hsShaft.position.set(-0.1, GY, -4.1); addOutline(hsShaft, hsShaft.geometry, 0.04); N.add(hsShaft);
  const hsStripe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 4.0, 0.09), basic(0x20262c)); hsStripe.position.set(0.2, 0, 0); hsShaft.add(hsStripe);
  // brake disc + caliper
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 20), mat({ color: 0x7c868f })); disc.rotation.x = Math.PI / 2; disc.position.set(-0.1, GY, -3.4); N.add(disc); addOutline(disc, disc.geometry, 0.04);
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.4), mat({ color: PAL.red })); caliper.position.set(-0.1, GY + 0.8, -3.4); N.add(caliper);
  // generator
  const genMat = mat({ color: 0x6c7a88, emissive: 0x000000 });
  const gen = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 3.4, 22), genMat); gen.rotation.x = Math.PI / 2; gen.position.set(-0.1, GY, -7.0); gen.castShadow = true; addOutline(gen, gen.geometry, 0.06); N.add(gen);
  const coilMat = mat({ color: 0xc87533, emissive: 0x000000 }); const coils = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, c = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.9), coilMat); c.position.set(-0.1 + Math.cos(a) * 1.18, GY + Math.sin(a) * 1.18, -7.0); c.rotation.z = a; N.add(c); coils.push(c); }
  const rotorBar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.9, 14), mat({ color: 0xd9dee3 })); rotorBar.rotation.x = Math.PI / 2; rotorBar.position.set(1.05, GY, -7.0); N.add(rotorBar);   // magnet rotor (visible through the open side)
  const magnets = [];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const mg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.6, 0.3), mat({ color: i % 2 ? PAL.red : 0x4f8fe8 })); mg.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55); rotorBar.add(mg); magnets.push(mg); }
  // yaw ring
  const yaw = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.4, 24), inner); yaw.position.set(0, -2.7, 0); N.add(yaw);

  // ---- rotor
  const rotor = new THREE.Group(); rotor.position.set(0, HUB_Y, HUB_Z); root.add(rotor);
  const hubMat = mat({ color: PAL.white });
  const hub = new THREE.Mesh(new THREE.SphereGeometry(2.1, 18, 12), hubMat); hub.castShadow = true; addOutline(hub, hub.geometry, 0.1); rotor.add(hub);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.2, 16), hubMat); spinner.rotation.x = Math.PI / 2; spinner.position.z = 2.5; rotor.add(spinner);
  const sh = new THREE.Shape(); sh.moveTo(-1.6, 1.8); sh.lineTo(-2.1, 9); sh.lineTo(-0.9, 28); sh.lineTo(-0.35, BLADE_L); sh.lineTo(0.3, BLADE_L); sh.lineTo(0.9, 28); sh.lineTo(2.2, 9); sh.lineTo(1.6, 1.8); sh.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false }); bladeGeo.translate(0, 0, -0.35);
  const blades = [], bladeMats = [];
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI * 2) / 3; rotor.add(arm);
    const pitch = new THREE.Group(); arm.add(pitch);
    const bm = mat({ color: PAL.white, emissive: 0x000000 }); bladeMats.push(bm);
    const b = new THREE.Mesh(bladeGeo, bm); b.castShadow = true; addOutline(b, bladeGeo, 0.09); pitch.add(b);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.6, 0.8), basic(PAL.red)); tip.position.set(0, BLADE_L - 1.8, 0); pitch.add(tip);
    blades.push(pitch);
  }
  // ---- cable inside the tower + current dots
  const cablePts = [[0.5, 88.5, -1.6], [0.5, 87, -0.8], [0.7, 60, 0.1], [0.7, 20, 0.1], [0.7, 3, 0.1], [0.7, 0.4, 0.5], [-2.6, 0.4, 3.4]].map((p) => new THREE.Vector3(...p));
  const cableCurve = new THREE.CatmullRomCurve3(cablePts);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 80, 0.12, 6, false), basic(PAL.yel)); cable.visible = false; root.add(cable);
  const dots = []; for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), basic(0xffffff)); d.visible = false; root.add(d); dots.push(d); }
  // transformer + street lamp + lamp glow
  const trans = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 2.0), mat({ color: 0x7e8a96 })); trans.position.set(-4.4, 1.2, 3.8); trans.castShadow = true; addOutline(trans, trans.geometry, 0.08); root.add(trans);
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.4, 6), mat({ color: 0x3a444e })); lampPole.position.set(6.8, 2.2, 7.4); root.add(lampPole);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), basic(0x666b70)); lampBulb.position.set(6.8, 4.6, 7.4); root.add(lampBulb);
  const lampHalo = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), basic(0xffe36b, { transparent: true, opacity: 0.0 })); lampHalo.position.copy(lampBulb.position); root.add(lampHalo);
  // sparks on the generator (yellow)
  const sparks = []; for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), basic(0xffe66b)); s.visible = false; N.add(s); sparks.push(s); }
  // arrows used for the pitch hint: arc with arrow head (turquoise), parented to the hub plane
  const arc = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.16, 6, 20, Math.PI * 1.1), basic(PAL.turq)); arc.visible = false; rotor.add(arc);
  const arcHead = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 8), basic(PAL.turq)); arcHead.visible = false; rotor.add(arcHead);
  return { root, tower, towerMat, towerOl, N, rotor, blades, bladeMats, gears, gearMats, lsShaft, lsMat, hsShaft, hsMat, gen, genMat, coils, coilMat, magnets, rotorBar, cable, cableCurve, dots, lampBulb, lampHalo, sparks, arc, arcHead, caliper, disc, hub, bearing, board };
}
