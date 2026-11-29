// Pisa world: piazza, cathedral silhouette, the (stylised) tower, and the cut-away maquette
// with soil layers, foundation decal, lead ring, boreholes, barrier and measuring marks.
// Units: metres. Tower is built at real scale (56 m); the maquette scales it by MQ.
import * as THREE from 'three';
import { canvasTex, rng } from './kit.js';
import { addOutline, part, toon, TOON_RAMP, clamp, smooth, outBack } from '../karakter/rig.js';

export const MQ = 0.019;            // maquette scale
export const FLOOR_H = 6.2;         // storey height (m)
export const TOWER_R = 7.4;         // shaft radius (m)
const MARBLE = 0xefe6d2, MARBLE_D = 0xcdbf9e, TERRA = 0xc8643a, GRASS = 0x86b86a, SILT = 0xd9b86a, CLAY = 0x7d93b5, SAND = 0xe28b3c;

const mat = (o) => new THREE.MeshToonMaterial({ gradientMap: TOON_RAMP, ...o });

function arcadeTex() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h);
    const n = 8, cw = w / n;
    for (let i = 0; i < n; i++) {                 // dark openings with round arches, light columns between
      const x = i * cw + cw * 0.14, ww = cw * 0.72;
      g.fillStyle = '#4a3b30'; g.beginPath(); g.moveTo(x, h * 0.9); g.lineTo(x, h * 0.34); g.arc(x + ww / 2, h * 0.34, ww / 2, Math.PI, 0); g.lineTo(x + ww, h * 0.9); g.closePath(); g.fill();
      g.fillStyle = '#e1d4b6'; g.fillRect(x + ww * 0.42, h * 0.5, ww * 0.16, h * 0.4);
    }
    g.fillStyle = '#cdbf9e'; g.fillRect(0, 0, w, h * 0.12); g.fillRect(0, h * 0.9, w, h * 0.1);
  }, { repeat: [1, 1], aniso: 4 });
}
function soilTex(kind) {
  const R = rng(kind === 'silt' ? 3 : kind === 'clay' ? 7 : 11);
  return canvasTex(256, 256, (g, w, h) => {
    const base = { silt: '#dcbb6e', clay: '#6d92cf', sand: '#e58f3f' }[kind], dark = { silt: '#c09a52', clay: '#5479b6', sand: '#c9742a' }[kind];
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.strokeStyle = dark; g.lineWidth = 5; g.lineCap = 'round';
    if (kind === 'clay') for (let i = 0; i < 9; i++) { const y = (i + 0.5) * h / 9; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 6); g.stroke(); }
    else for (let i = 0; i < 70; i++) { g.fillStyle = dark; g.beginPath(); g.arc(R() * w, R() * h, 2 + R() * 4, 0, 7); g.fill(); }
  }, { repeat: [1, 1], aniso: 4 });
}

export function buildTower(detail = true, ow = 0.16) {
  const root = new THREE.Group();
  const aTex = arcadeTex(); aTex.wrapS = aTex.wrapT = THREE.RepeatWrapping; aTex.repeat.set(2, 1);
  const wall = mat({ map: aTex }), solid = mat({ color: MARBLE }), dark = mat({ color: MARBLE_D });
  const floors = [];
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group();
    const isBelfry = i === 7;
    const r = isBelfry ? TOWER_R * 0.68 : TOWER_R, h = isBelfry ? FLOOR_H * 0.7 : FLOOR_H;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h - 0.5, 20, 1, false), i === 0 ? mat({ color: MARBLE }) : wall);
    shaft.position.y = (h - 0.5) / 2 + 0.5; shaft.castShadow = shaft.receiveShadow = true;
    addOutline(shaft, new THREE.CylinderGeometry(r, r, h - 0.5, 20), ow); g.add(shaft);
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.8, r + 0.8, 0.5, 20), solid);
    slab.position.y = 0.25; slab.castShadow = slab.receiveShadow = true; addOutline(slab, slab.geometry, ow * 0.8); g.add(slab);
    if (i === 0) {       // ground floor: shorter, blind arches look
      shaft.material = mat({ map: arcadeTex() }); shaft.material.map.wrapS = THREE.RepeatWrapping; shaft.material.map.repeat.set(2, 1);
    }
    if (isBelfry) {
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.4, r + 0.5, 0.6, 20), dark); roof.position.y = h + 0.1; roof.castShadow = true; addOutline(roof, roof.geometry, ow * 0.8); g.add(roof);
      const top = new THREE.Mesh(new THREE.ConeGeometry(r * 0.78, 2.6, 12), mat({ color: TERRA })); top.position.y = h + 1.7; top.castShadow = true; addOutline(top, top.geometry, ow * 0.8); g.add(top);
    }
    g.position.y = i * FLOOR_H;
    root.add(g); floors.push(g);
  }
  return { root, floors };
}

// stylised slab section: layers are extruded shapes with a "bowl" under the tower
export function buildMaquette() {
  const group = new THREE.Group();
  const inner = new THREE.Group(); group.add(inner);
  inner.scale.setScalar(MQ);
  const HW = 26, D = 22;
  const mats = { silt: mat({ map: soilTex('silt') }), clay: mat({ map: soilTex('clay') }), sand: mat({ map: soilTex('sand') }) };
  for (const m of Object.values(mats)) { m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(1 / 9, 1 / 9); }
  const layerMeshes = {};
  const bowl = (x, dip) => dip * Math.exp(-Math.pow(x / 11, 2)) * (x > 0 ? 1.18 : 0.88);
  function layerGeo(top, bot, dip, which) {
    const sh = new THREE.Shape(); const pts = [];
    const yTop = (x) => (which === 'silt' ? 0 : which === 'clay' ? -10 - bowl(x, dip) : -50);
    const yBot = (x) => (which === 'silt' ? -10 - bowl(x, dip) : which === 'clay' ? -50 : -62);
    const xs = []; for (let x = -HW; x <= HW + 0.01; x += 2) xs.push(x);
    sh.moveTo(-HW, yTop(-HW)); for (const x of xs) sh.lineTo(x, yTop(x));
    for (const x of xs.slice().reverse()) sh.lineTo(x, yBot(x));
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false, steps: 1 });
    g.translate(0, 0, -D / 2);
    return g;
  }
  const mk = (name, dip) => {
    const old = layerMeshes[name]; const g = layerGeo(0, 0, dip, name);
    if (old) { old.geometry.dispose(); old.geometry = g; return; }
    const m = new THREE.Mesh(g, mats[name]); m.castShadow = m.receiveShadow = true; inner.add(m); layerMeshes[name] = m;
  };
  let curDip = -1;
  const setDip = (d) => { d = Math.round(d * 20) / 20; if (d === curDip) return; curDip = d; mk('silt', d); mk('clay', d); if (!layerMeshes.sand) mk('sand', 0); };
  setDip(0);
  // outline slab box around everything (thin dark frame lines on the front face)
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(HW * 2, 62, D)), new THREE.LineBasicMaterial({ color: 0x17120d }));
  frame.position.y = -31; inner.add(frame);
  // foundation decal on the front face
  const found = new THREE.Mesh(new THREE.BoxGeometry(19.6, 3.2, 0.3), mat({ color: 0xb8b2a6 }));
  found.position.set(0, -1.6, D / 2 + 0.16); inner.add(found);
  const found2 = new THREE.Mesh(new THREE.BoxGeometry(19.6, 3.2, D * 0.62), mat({ color: 0xb8b2a6 })); found2.position.set(0, -1.6, 0); inner.add(found2);
  // tower on top
  const T = buildTower(false, 0.5);
  const pivot = new THREE.Group(); pivot.position.set(0, 0, 0); inner.add(pivot); pivot.add(T.root);
  // tower sits on the foundation; lean pivot at its base
  // plinth (display stand) under the slab
  const plinth = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 6, 3, D + 6), mat({ color: TERRA })); top.position.y = -63.5; top.castShadow = top.receiveShadow = true; addOutline(top, top.geometry, 0.35); plinth.add(top);
  for (const x of [-HW + 1, HW - 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(4, 34, D * 0.5), mat({ color: 0x9c4a2a })); leg.position.set(x, -81, 0); leg.castShadow = true; addOutline(leg, leg.geometry, 0.35); plinth.add(leg); }
  inner.add(plinth);
  // front cover (lifts away at the reveal)
  const cover = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 0.6, 62.6, 1.2), mat({ color: TERRA }));
  cover.position.set(0, -31, D / 2 + 1.4); cover.castShadow = true; addOutline(cover, cover.geometry, 0.35); inner.add(cover);
  // markers & effects --------------------------------------------------------
  const red = mat({ color: 0xff4b4b, emissive: 0x6a0f0f }), blue = mat({ color: 0x4fb3ff, emissive: 0x0b3a66 }), yel = mat({ color: 0xffd23f, emissive: 0x6a4d00 });
  function arrow(material, len = 14, r = 1.3) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), material); shaft.position.y = len / 2; g.add(shaft);
    const head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.4, r * 4, 8), material); head.position.y = len + r * 1.6; g.add(head);
    g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    return g;
  }
  const loadArrow = arrow(red, 14, 1.4); loadArrow.rotation.z = Math.PI; loadArrow.position.set(0, 18, D / 2 + 3); inner.add(loadArrow); loadArrow.visible = false;
  const squeeze = [];
  for (const sx of [-1, 1]) { const a = arrow(blue, 8, 1.0); a.rotation.z = sx > 0 ? Math.PI / 2 : -Math.PI / 2; a.position.set(sx * 23, -30, D / 2 + 1); a.visible = false; inner.add(a); squeeze.push(a); }
  // lead ring + blocks
  const ring = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.9, 6, 20), mat({ color: 0x8b95a3 })); ring.rotation.x = Math.PI / 2; ring.position.y = 1.2; ring.visible = false; ring.castShadow = true; inner.add(ring);
  const leads = [];
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 3.2), mat({ color: 0x4a5160 })); b.castShadow = true; addOutline(b, b.geometry, 0.28);
    const ang = Math.PI * (0.55 + 0.9 * i / 6); b.userData.rest = [-Math.sin(ang) * 10.4 * 0.0 - 8.8 + 0 * i, 2.5 + (i % 2) * 2.2, Math.cos(ang) * 8.5];
    const colx = -9.4 - (i % 3) * 3.3;
    b.userData.rest = [colx + 0.0, 1.2 + Math.floor(i / 3) * 2.3 + 1.1, (i % 3 === 1 ? 4 : i % 3 === 2 ? -4 : 0)];
    b.visible = false; inner.add(b); leads.push(b);
  }
  // boreholes
  const holes = [];
  const hm = new THREE.MeshBasicMaterial({ color: 0x1a120c }); const hg = new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10); hg.rotateX(Math.PI / 2);
  let n = 0;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7 && n < 41; c++, n++) {
    const h = new THREE.Mesh(hg, hm); h.position.set(-9.4 + c * 1.45, -4.6 - r * 1.15 - (c % 2) * 0.5, D / 2 + 0.25); h.visible = false; h.userData.i = n; inner.add(h); holes.push(h);
  }
  // soil crumbs coming out at the left edge
  const crumbN = 40, crumbs = [];
  for (let i = 0; i < crumbN; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), mat({ color: CLAY })); m.visible = false; inner.add(m); crumbs.push(m); }
  // barrier (1990)
  const barrier = new THREE.Group();
  const post = new THREE.BoxGeometry(0.7, 4, 0.7);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2; const p = new THREE.Mesh(post, mat({ color: 0xff4b4b })); p.position.set(Math.cos(a) * 13, 2, Math.sin(a) * 13 * 0.8); barrier.add(p);
  }
  const tape = new THREE.Mesh(new THREE.TorusGeometry(13, 0.3, 4, 24), mat({ color: 0xffd23f })); tape.rotation.x = Math.PI / 2; tape.scale.set(1, 0.8, 1); tape.position.y = 3.2; barrier.add(tape);
  const signTex = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#ff4b4b'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 96px Pop, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KAPALI', w / 2, h / 2 + 6); });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(11, 5.5, 0.6), [mat({ color: 0xff4b4b }), mat({ color: 0xff4b4b }), mat({ color: 0xff4b4b }), mat({ color: 0xff4b4b }), mat({ map: signTex }), mat({ color: 0xff4b4b })]);
  sign.position.set(14, 6.4, 15); sign.rotation.y = -0.25; sign.castShadow = true; barrier.add(sign);
  const stake = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7, 0.7), mat({ color: 0x8a5a2e })); stake.position.set(14, 3.5, 15); barrier.add(stake);
  barrier.position.y = 0; barrier.visible = false; inner.add(barrier);
  // measuring marks (reference plumb line at old top, tick marks on a ruler)
  const refMat = new THREE.MeshBasicMaterial({ color: 0x8fe3ff });
  const refLine = new THREE.Mesh(new THREE.BoxGeometry(0.35, 56, 0.35), refMat); refLine.visible = false; inner.add(refLine);
  const gap = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd23f })); gap.visible = false; inner.add(gap);
  return { group, inner, pivot, tower: T, setDip, cover, loadArrow, squeeze, ring, leads, holes, crumbs, barrier, refLine, gap, layerMeshes, mats, D, HW };
}

// Piazza: grass lawn, marble apron, low cathedral silhouette, scatter of trees
export function buildPiazza() {
  const g = new THREE.Group();
  const grassTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#86b86a'; c.fillRect(0, 0, w, h); c.fillStyle = '#7bae5f'; for (let i = 0; i < 16; i++) c.fillRect(0, i * 16, w, 8); }, { repeat: [60, 60], aniso: 4 });
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat({ map: grassTex })); lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true; g.add(lawn);
  const apron = new THREE.Mesh(new THREE.CircleGeometry(26, 40), mat({ color: 0xe9dfc6 })); apron.rotation.x = -Math.PI / 2; apron.position.set(-30, 0.03, -65); apron.receiveShadow = true; g.add(apron);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(9, 90), mat({ color: 0xe3d7ba })); path.rotation.x = -Math.PI / 2; path.position.set(-15, 0.025, -34); path.rotation.z = 0.3; path.receiveShadow = true; g.add(path);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(26, 22), mat({ color: 0xe3d7ba })); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.025, -0.5); plaza.receiveShadow = true; g.add(plaza);
  // cathedral
  const cath = new THREE.Group();
  const tex = arcadeTex(); tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(7, 1);
  const body = new THREE.Mesh(new THREE.BoxGeometry(62, 20, 22), mat({ color: MARBLE })); body.position.y = 10; body.castShadow = body.receiveShadow = true; addOutline(body, body.geometry, 0.2); cath.add(body);
  for (let k = 0; k < 4; k++) { const band = new THREE.Mesh(new THREE.BoxGeometry(62.4, 3.6, 22.4), mat({ map: tex })); band.position.y = 3 + k * 4.4; cath.add(band); }
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 11.8, 5.4, 4, 1), mat({ color: 0x8b4a31 })); roof.rotation.y = Math.PI / 4; roof.scale.set(2.7, 1, 1); roof.position.y = 22.5; roof.castShadow = true; cath.add(roof);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat({ color: 0x9aa7b8 })); dome.position.y = 20; dome.castShadow = true; addOutline(dome, dome.geometry, 0.2); cath.add(dome);
  cath.position.set(150, 0, -150); cath.rotation.y = -0.45; g.add(cath);
  // baptistery
  const bap = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 20, 14), mat({ color: MARBLE })); bap.position.set(205, 10, -150); bap.castShadow = true; addOutline(bap, bap.geometry, 0.2); g.add(bap);
  const bd = new THREE.Mesh(new THREE.SphereGeometry(9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat({ color: 0xb87d5a })); bd.position.set(205, 20, -150); bd.castShadow = true; g.add(bd);
  // trees
  const R = rng(5);
  for (let i = 0; i < 60; i++) {
    const x = (R() - 0.5) * 340, z = -20 - R() * 220; if (Math.abs(x) < 26 && z > -110) continue; if (Math.abs(x - 26) < 45 && z < -70 && z > -125) continue; if (Math.abs(x + 30) < 22 && z < -45 && z > -90) continue;
    const t = new THREE.Group(); const s = 0.8 + R() * 0.7;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.7 * s, 4 * s, 5), mat({ color: 0x7a5233 })); trunk.position.y = 2 * s; t.add(trunk);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(3.2 * s, 11 * s, 7), mat({ color: 0x3f7d4a })); crown.position.y = 9 * s; crown.castShadow = true; addOutline(crown, crown.geometry, 0.14 * s); t.add(crown);
    t.position.set(x, 0, z); g.add(t);
  }
  return g;
}
