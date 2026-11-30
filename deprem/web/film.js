// "Depreme dayanıklı bina (taban izolatörü)": SIFIRDAN İNŞA ET, bölüm 1. Every frame is a pure function of t.
import * as THREE from 'three';
import { createEnvironment, U } from './env.js';
import { Teyfik } from '../karakter/teyfik.js';
import { part, toon, track, exprAt, talkAt, blinkAmount, clamp, smooth, inOut, outBack } from '../karakter/rig.js';

const W_ = 1080, H_ = 1920, END_CARD = 55.1;
const LINES = await (await fetch('/deprem/timeline_lines.json')).json();
const S = (i) => LINES[i].start, E = (i) => LINES[i].end, Wd = (i, k) => LINES[i].words[k].s;
const WN = LINES.filter((l) => l.sp === 'N').flatMap((l) => l.words), WT = LINES.filter((l) => l.sp === 'T').flatMap((l) => l.words);
await document.fonts.load('700 96px Pop');
const RED = '#ff5a5a', YEL = '#ffd23f', TQ = '#2ee6d6';
const rnd = (() => { let s = 4242; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })();

export function startFilm(renderer, params) {
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W_ / H_, 0.05, 2500);
  const env = createEnvironment(renderer, scene, { preset: 'morning', scale: 90 });
  const mat = (hex, o = {}) => Object.assign(toon(hex), o);

  // ================================================================ ground block (moves as one piece in a quake)
  const G = new THREE.Group(); scene.add(G);
  const strata = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 512; const g = c.getContext('2d');
    const bands = [[0, 30, '#6dbb4a'], [30, 110, '#8a5a34'], [110, 230, '#a8723f'], [230, 330, '#7a5a42'], [330, 420, '#8c8a86'], [420, 512, '#6a6864']];
    for (const [a, b, col] of bands) { g.fillStyle = col; g.fillRect(0, a, 64, b - a); }
    for (let i = 0; i < 220; i++) { g.fillStyle = ['#5e3f22', '#b88650', '#6f6a64', '#9c9a95'][i % 4]; g.fillRect(rnd() * 60, 36 + rnd() * 470, 3 + rnd() * 6, 2 + rnd() * 3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const grassTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#7fc457'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1200; i++) { g.fillStyle = ['#74b84e', '#8bd262', '#6aa947'][i % 3]; g.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 3, 5 + rnd() * 7); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const soilM = (w, h, yTop = 0) => { const t = strata.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(Math.max(1, w / 20), h / 16); t.offset.set(0, 1 + (yTop - h) / 16); return new THREE.MeshToonMaterial({ map: t }); };
  const soil = mat(0x8a5a34), conc = mat(0xb9b6ad), grass = new THREE.MeshToonMaterial({ map: grassTex });
  const box = (w, h, d, x, y, z, m, par = G, cast = false) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; par.add(b); return b; };
  const facing = (w, h, yTop = 0) => [soil, soil, grass, soil, soilM(w, h, yTop), soil];       // +x -x +y -y +z -z
  // main block: x[-60,8], z[-60,7]; pit (isolation level) x[-7.4,7.4], z[-6.8,7], y[-2.4,0] open to the front
  const Y0 = -16;
  box(68, 13.6, 67, -26, -2.4 - 6.8, -26.5, new THREE.MeshToonMaterial({ map: strata }));     // lower block y[-16,-2.4]
  { const lo = G.children[G.children.length - 1]; lo.material = facing(68, 13.6, -2.4); lo.material[2] = soil; }
  box(52.6, 2.4, 67, -33.7, -1.2, -26.5, facing(52.6, 2.4));                                  // left upper x[-60,-7.4]
  box(0.6, 2.4, 67, 7.7, -1.2, -26.5, facing(0.6, 2.4));                                      // pit wall right x[7.4,8]
  box(14.8, 2.4, 53.2, 0, -1.2, -33.4, facing(14.8, 2.4));                                    // behind the pit z[-60,-6.8]
  // grass skin on top
  const skinL = box(52.6, 0.06, 67, -33.7, 0.01, -26.5, grass); skinL.receiveShadow = true;
  box(0.6, 0.06, 67, 7.7, 0.01, -26.5, grass); box(14.8, 0.06, 53.2, 0, 0.01, -33.4, grass);
  // pit interior (concrete walls), base slab
  box(0.3, 2.4, 13.8, -7.55, -1.2, 0.1, conc); box(0.3, 2.4, 13.8, 7.55, -1.2, 0.1, conc); box(14.8, 2.4, 0.3, 0, -1.2, -6.9, conc);
  const slab = box(14.8, 0.4, 13.8, 0, -2.2, 0.1, mat(0xa9a69e)); slab.castShadow = true;
  // right chunk (neighbour's ground), slides away to open the trench
  const R = new THREE.Group(); scene.add(R);
  const rChunk = new THREE.Mesh(new THREE.BoxGeometry(50, 16, 67), facing(50, 16)); rChunk.position.set(33, -8, -26.5); rChunk.receiveShadow = true; rChunk.material[1] = soil; R.add(rChunk);
  rChunk.material[4] = soilM(50, 16, 0);
  rChunk.material[2] = grass;
  // trench walls (appear with the gap)
  const trenchWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, 16, 67), mat(0x6e5a44)); trenchWall.position.set(8.05, -8, -26.5); G.add(trenchWall);
  // neighbour building on R (x from 8.2)
  const nb = new THREE.Group(); R.add(nb);
  const facade = (floors, cols, wall, glass) => { const c = document.createElement('canvas'); c.width = 64 * cols; c.height = 64 * floors; const g = c.getContext('2d'); g.fillStyle = wall; g.fillRect(0, 0, c.width, c.height);
    for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) { g.fillStyle = '#6c7e88'; g.fillRect(k * 64 + 11, f * 64 + 13, 42, 38); g.fillStyle = glass; g.fillRect(k * 64 + 14, f * 64 + 16, 36, 32); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(k * 64 + 16, f * 64 + 18, 12, 28); g.fillStyle = wall; g.fillRect(k * 64 + 31, f * 64 + 16, 3, 32); }
    g.fillStyle = 'rgba(0,0,0,.12)'; for (let f = 1; f < floors; f++) g.fillRect(0, f * 64 - 2, c.width, 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  { const tex = facade(4, 5, '#e8d8b8', '#8fc4dc'); const m = new THREE.MeshToonMaterial({ map: tex }); const body = new THREE.Mesh(new THREE.BoxGeometry(9, 12, 12), [m, m, mat(0xb8a98c), mat(0x8a7a60), m, m]); body.position.set(8.2 + 4.5, 6, 0); body.castShadow = true; body.receiveShadow = true; nb.add(body); }

  // ================================================================ the building (above the pit)
  const B = new THREE.Group(); scene.add(B);
  const tex = facade(5, 5, '#f2e4c4', '#7fcfe4'); tex.repeat.set(1, 1);
  const bm = new THREE.MeshToonMaterial({ map: tex }), bm2 = new THREE.MeshToonMaterial({ map: facade(5, 4, '#f2e4c4', '#7fcfe4') });
  const bbase = new THREE.Mesh(new THREE.BoxGeometry(14, 0.5, 12.4), mat(0xa9a69e)); bbase.position.y = 0.25; bbase.castShadow = true; B.add(bbase);
  const body = new THREE.Mesh(new THREE.BoxGeometry(14, 16, 12), [bm2, bm2, mat(0xc9c2b4), mat(0xc9c2b4), bm, bm]); body.position.y = 0.5 + 8; body.castShadow = true; body.receiveShadow = true; B.add(body);
  { const roofSlab = part(new THREE.BoxGeometry(14.6, 0.5, 12.6), 0xb9b6ad, { ow: 0.04 }); roofSlab.position.y = 16.75; B.add(roofSlab);
    const ac = part(new THREE.BoxGeometry(2.2, 1.0, 1.4), 0xd8dde0, { ow: 0.03 }); ac.position.set(-3.5, 17.5, -1.5); B.add(ac);
    const tank = part(new THREE.CylinderGeometry(1.0, 1.0, 1.6, 10), 0x6fa3d8, { ow: 0.03 }); tank.position.set(3.2, 17.8, 1.0); B.add(tank); }

  // ---- isolators: 9 pads + the foundation block + the turquoise isolation layer
  const PADS = []; const padPos = []; for (const px of [-5.2, 0, 5.2]) for (const pz of [-4, 0.1, 4.4]) padPos.push([px, pz]);
  const HERO = padPos.findIndex(([x, z]) => x === 0 && z === 4.4);
  const heroClip = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 4.4)];
  function buildPad(hero) {
    const g = new THREE.Group(); const layers = { rubber: [], steel: [], lead: null, plates: [] };
    const clip = hero ? { clippingPlanes: heroClip } : {};
    const rubM = new THREE.MeshToonMaterial(Object.assign({ color: 0x383840 }, clip)), stM = new THREE.MeshToonMaterial(Object.assign({ color: 0xb5bcc6 }, clip));
    const leadM = new THREE.MeshToonMaterial(Object.assign({ color: 0x8e96b0, emissive: 0x000000 }, clip)), plM = new THREE.MeshToonMaterial(Object.assign({ color: 0x8a929c }, clip));
    const H = 2.0, n = 11, tr = 0.13, ts = 0.05, R0 = 0.95;
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.16, 20), plM); bot.position.y = 0.08; bot.castShadow = true; g.add(bot); layers.plates.push(bot);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.16, 20), plM); top.position.y = H - 0.08; top.castShadow = true; g.add(top); layers.plates.push(top);
    let y = 0.16; const span = (H - 0.32); const step = span / n;
    for (let i = 0; i < n; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, step - ts, 20), rubM); r.position.y = y + (step - ts) / 2; r.castShadow = true; g.add(r); layers.rubber.push(r);
      const s = new THREE.Mesh(new THREE.CylinderGeometry(R0 + 0.03, R0 + 0.03, ts, 20), stM); s.position.y = y + step - ts / 2; g.add(s); layers.steel.push(s); y += step; }
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, H - 0.32, 14), leadM); lead.position.y = H / 2; g.add(lead); layers.lead = lead; layers.leadM = leadM;
    if (hero) {   // cut face (z = 0 in pad space): rubber, steel lines, lead column, end plates
      const cm = (c) => new THREE.MeshToonMaterial({ color: c, side: THREE.DoubleSide });
      const rubC = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.68), cm(0x383840)); rubC.position.z = 0.003; g.add(rubC);
      const stC = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.68), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const q = c.getContext('2d'); q.clearRect(0, 0, 64, 256); q.fillStyle = '#c9d0da'; for (let i = 0; i < n; i++) q.fillRect(0, 256 * (i + 1) / n - 4, 64, 5); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true })); stC.position.z = 0.006; g.add(stC);
      const leadC = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.68), leadM.clone ? leadM : leadM); leadC.material = leadM; leadC.material.side = THREE.DoubleSide; leadC.position.z = 0.009; g.add(leadC);
      const p0 = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.16), cm(0x8a929c)); p0.position.set(0, 0.08, 0.004); g.add(p0);
      const p1 = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.16), cm(0x8a929c)); p1.position.set(0, H - 0.08, 0.004); g.add(p1);
      layers.caps = { rubC, stC, leadC, p0, p1 };
    }
    g.userData.layers = layers; return g;
  }
  padPos.forEach(([x, z], i) => { const p = buildPad(i === HERO); p.matrixAutoUpdate = false; G.add(p); p.userData.xz = [x, z]; PADS.push(p); });
  const found = new THREE.Mesh(new THREE.BoxGeometry(14, 2, 12.4), mat(0xc9c5bb)); found.position.set(0, -1, 0); found.castShadow = true; G.add(found);          // ordinary foundation
  const isoM = new THREE.MeshToonMaterial({ color: 0x2ee6d6, transparent: true, opacity: 0.0, depthWrite: false });
  const iso = new THREE.Mesh(new THREE.BoxGeometry(14, 2, 12.4), isoM); iso.matrixAutoUpdate = false; G.add(iso);

  { const pl = new THREE.PointLight(0xfff2dc, 16, 16, 1.4); pl.position.set(0, -1.0, 8.5); G.add(pl); const pl2 = new THREE.PointLight(0xfff2dc, 8, 14, 1.4); pl2.position.set(-3, 1.0, 5); G.add(pl2); }
  // ---- ground decoration: trees and rocks on the grass (static in G)
  const trees = new THREE.Group(); G.add(trees);
  for (let i = 0; i < 46; i++) { const x = -58 + rnd() * 50, z = -50 + rnd() * 52; if (Math.abs(x + 10) < 4 && z > 0) continue; const h = 2.4 + rnd() * 2.2;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.4, 5), mat(0x6b4a2e)); tr.position.set(x, 0.7, z); trees.add(tr);
    const lv = new THREE.Mesh(new THREE.ConeGeometry(1.3 + rnd() * 0.5, h, 6), mat([0x3f8a4c, 0x4c9a55, 0x5aa85a][i % 3])); lv.position.set(x, 1.4 + h / 2, z); lv.castShadow = true; trees.add(lv); }
  { const far = new THREE.Mesh(new THREE.CircleGeometry(1200, 32), mat(0x8dc468)); far.rotation.x = -Math.PI / 2; far.position.y = -16.05; scene.add(far); }

  // ---- Teyfik (always small next to the building)
  const tey = new Teyfik(); scene.add(tey.group);
  // signature board standing in the world once
  const sigTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#16303a'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#8fd3ff'; g.font = '700 64px Pop'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('@kodlumasal1', 256, 86); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const board = new THREE.Group(); { const bp = part(new THREE.BoxGeometry(0.1, 1.6, 0.1), 0x8a5a2e, { ow: 0.006 }); bp.position.y = 0.8; board.add(bp);
    const bf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.75, 0.08), [toon(0x16303a), toon(0x16303a), toon(0x16303a), toon(0x16303a), new THREE.MeshToonMaterial({ map: sigTex }), toon(0x16303a)]); bf.position.y = 1.8; bf.castShadow = true; board.add(bf); }
  board.position.set(-21, 0, 4); board.rotation.y = 0.25; G.add(board);
  // debris for the collision
  const debris = []; for (let i = 0; i < 16; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.3 + rnd() * 0.5, 0.3 + rnd() * 0.4, 0.3 + rnd() * 0.5), mat([0xe8d8b8, 0xc9c2b4, 0x9b948a][i % 3])); d.visible = false; d.userData = { a: rnd() * 6.28, v: 3 + rnd() * 5, up: 4 + rnd() * 7, z: (rnd() - 0.5) * 8 }; scene.add(d); debris.push(d); }
  // motion/force arrows for explanation (turquoise = helpful)
  const arrowM = new THREE.MeshBasicMaterial({ color: 0x2ee6d6, transparent: true, opacity: 0.0 });
  const quakeArrows = []; for (let i = 0; i < 2; i++) { const a = new THREE.Group(); const sh = new THREE.Mesh(new THREE.BoxGeometry(4, 0.45, 0.45), arrowM); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.4, 6), arrowM); hd.rotation.z = -Math.PI / 2 * (i ? -1 : 1); hd.position.x = (i ? -1 : 1) * 2.6; a.add(sh, hd); a.position.set(0, -3.6, 8.6); scene.add(a); quakeArrows.push(a); }

  // ================================================================ earthquake model
  const QK = [
    [0.3, 2.9, 0.5],                                  // hook (final design)
    [S(1) + 0.4, S(1) + 3.6, 0.55],                   // 1 rigid
    [Wd(2, 7) - 0.15, Wd(2, 7) + 2.6, 0.55],          // 2 decoupled
    [Wd(7, 0) + 0.1, Wd(7, 0) + 1.9, 0.55],           // 4 pads (ring)
    [S(9) + 0.25, S(9) + 2.1, 0.6],                   // 5 collision
    [S(10) - 0.2, S(11) + 0.9, 0.55],                 // 5 slide in the trench
  ];
  const qenv = (t, a, b) => smooth((t - a) / 0.5) * (1 - smooth((t - (b - 0.7)) / 0.7));
  const shake = (t) => Math.sin(2 * Math.PI * 1.7 * t) + 0.6 * Math.sin(2 * Math.PI * 3.1 * t + 1.1) + 0.35 * Math.sin(2 * Math.PI * 5.3 * t + 2.3);
  function gnd(t) { let g = 0, e = 0; for (const [a, b, A] of QK) { const k = qenv(t, a, b); if (k > 0) { g += A * k * shake(t) * 0.6; e = Math.max(e, k); } } return { g, e }; }
  // relative building displacement r (to the ground; + = toward the neighbour on the right)
  const tIso = Wd(2, 5);              // "izolatör" is spoken: layer appears
  const tPads = Wd(4, 7);             // "kauçuk yastık": pads grow
  const tLead = Wd(7, 6);             // "Kurşun çekirdek": lead core active
  const tHit = S(9) + 1.15;           // contact with the neighbour
  const tTrench0 = Wd(9, 5), tTrench1 = Wd(9, 7) + 0.7;  // gap opens
  const tBack0 = S(12) + 0.6, tBack1 = S(12) + 3.1;
  function stageOf(t) { return t < 3.0 ? 0 : t < tIso ? 1 : t < tPads ? 2 : t < Wd(9, 5) ? 4 : t < tBack0 ? 5 : 6; }
  function rel(t) {
    const { g } = gnd(t);
    if (t < 3.0) return -0.9 * g;                                           // final design, building nearly still
    if (t < tIso) return 0;                                                 // ordinary foundation: rigid
    if (t < S(7)) return -0.93 * g * smooth((t - tIso) / 0.4);
    if (t < S(9)) {                                                         // pads: building oscillates, lead core damps
      const q = Wd(7, 0) + 0.1; const abs = -0.7 * g;                       // slightly filtered
      const amp = 0.55, f = 0.8; const start = Math.max(0, t - (Wd(7, 0) + 1.1));
      const ring = t < Wd(7, 0) + 1.0 ? 0 : amp * Math.sin(2 * Math.PI * f * start) * (t < tLead ? 1 : Math.exp(-(t - tLead) / 0.8)) * smooth(start / 0.5);
      return abs + (t > q ? ring : 0) - g * 0 ;
    }
    if (t < tBack0) {                                                       // collision + trench + slide
      const hit = track([[S(9), 0], [S(9) + 0.45, 0.2, 'io'], [tHit, 1.15, 'io'], [tHit + 0.18, 0.15, 'io'], [tHit + 0.7, 0.35, 'io'], [S(9) + 2.4, 0.0, 'io'], [S(10) - 0.2, 0.0],
        [S(10) + 0.5, 0.9, 'io'], [S(10) + 1.2, 1.5, 'io'], [S(10) + 2.0, 0.8, 'io'], [S(11) + 0.2, 1.1, 'io'], [S(11) + 0.9, 0.85, 'io'], [tBack0, 0.9]], t);
      return hit - 0.5 * g;
    }
    return 0.9 * (1 - inOut((t - tBack0) / (tBack1 - tBack0)));            // time-lapse return
  }
  const tiltOf = (t, g) => (t < 3.0 ? 0.002 * g : t < tIso ? 0.05 * Math.sin(2 * Math.PI * 1.3 * t) * gnd(t).e : 0.004 * g);
  const trenchK = (t) => (t < 3.0 ? 1 : t < tTrench0 ? 0 : smooth((t - tTrench0) / (tTrench1 - tTrench0)));
  const padsK = (t) => (t < 3.0 ? 1 : t < tPads ? 0 : smooth((t - tPads) / 1.2));
  const isoK = (t) => (t < tIso ? 0 : t < tPads + 0.6 ? smooth((t - tIso) / 0.9) : 1 - smooth((t - tPads - 0.6) / 0.8));   // turquoise layer
  const foundK = (t) => (t < 3.0 ? 0 : t < tIso ? 1 : 1 - smooth((t - tIso) / 0.9));
  const heroLayers = (t) => (t < 3.0 ? 1 : t < S(5) - 0.2 ? 0 : t < S(5) + 3.0 ? clamp((t - (S(5) - 0.2)) / 3.0) : 1);   // reveal while the layers are named

  // ================================================================ camera shots
  const V = (x, y, z) => [x, y, z];
  const SHOTS = [
    [0.0, 3.05, V(38, 42, 62), V(0, 7, 0), 40, V(32, 36, 54), V(0, 7, 0), 40],
    [3.05, tIso - 0.2, V(-3, 10, 58), V(-2, 7, 0), 40, V(-1, 9, 52), V(-2, 7, 0), 40, 'cut'],
    [tIso - 0.2, S(4) - 0.1, V(0, -1.2, 36), V(0, -1.0, 0), 40, V(0.5, -1.0, 30), V(0, -1.0, 0), 40, 'cut'],
    [S(4) - 0.1, tPads, V(0, 1.0, 34), V(0, 3, 0), 42, V(0, 0.2, 31), V(0, 1.5, 0), 42],
    [tPads, S(5) - 0.1, V(1, -1.5, 17), V(0, -1.0, 4.4), 34, V(0.8, 0.2, 15), V(0, 0.5, 4.4), 34],
    [S(5) - 0.1, S(7) - 0.1, V(0.5, -0.8, 13), V(-0.2, -1.0, 4.4), 36, V(0.2, -0.8, 12.4), V(-0.4, -1.0, 4.4), 34],
    [S(7) - 0.1, S(9) - 0.1, V(0, 0.2, 38), V(0, 4, 0), 40, V(-2, 1.2, 34), V(0, 3.2, 0), 38],
    [S(9) - 0.1, tTrench0, V(18, 7, 44), V(4, 4, 0), 38, V(16, 6, 40), V(5, 4, 0), 38, 'cut'],
    [tTrench0, S(11) + 0.2, V(30, 22, 38), V(8.5, 1, 0), 42, V(24, 18, 34), V(8.5, 1, 0), 42],
    [S(11) + 0.2, S(12) - 0.1, V(0, 5, 52), V(2, 6, 0), 44, V(0, 5, 48), V(2, 6, 0), 44],
    [S(12) - 0.1, tBack1 + 0.4, V(-3, 5, 46), V(3, 7, 0), 42, V(-1, 6, 44), V(1, 7, 0), 42],
    [tBack1 + 0.4, END_CARD, V(-14, 6, 52), V(-2, 7, 0), 40, V(-12, 6, 48), V(-2, 7, 0), 40],
  ];
  const lerp3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  function camAt(t) {
    let i = SHOTS.findIndex((s, k) => !(SHOTS[k + 1] && t >= SHOTS[k + 1][0])); if (i < 0) i = SHOTS.length - 1;
    const sh = SHOTS[i], nx = SHOTS[i + 1];
    const k = clamp((t - sh[0]) / Math.max(sh[1] - sh[0], 1e-3)), e = inOut(k) * 0.5 + k * 0.5;
    let P = lerp3(sh[2], sh[5], e), T = lerp3(sh[3], sh[6], e), F = sh[4] + (sh[7] - sh[4]) * k;
    if (nx && nx[8] !== 'cut' && t > sh[1] - 0.6 && t < sh[1]) { const f = smooth((t - (sh[1] - 0.6)) / 0.6); P = lerp3(P, nx[2], f); T = lerp3(T, nx[3], f); F += (nx[4] - F) * f; }
    return { P, T, F };
  }

  // ================================================================ Teyfik
  const TE = [[0, 'curious'], [S(1) + 0.6, 'surprised'], [Wd(2, 5), 'curious'], [S(3) - 0.2, 'surprised'], [E(3) + 0.1, 'curious'], [S(4), 'suspicious'], [S(6), 'happy'], [E(6) + 0.2, 'neutral'], [Wd(7, 0), 'troubled'], [tLead + 0.3, 'understood'], [S(9), 'surprised'], [tHit + 0.6, 'troubled'], [Wd(9, 7), 'curious'], [S(11), 'suspicious'], [tBack1, 'happy'], [S(14), 'happy']];
  const during = (t, a, b, f = 0.25) => smooth((t - a) / f) * (1 - smooth((t - b) / f));
  const lerpA = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  function stepTey(t) {
    const { g, e } = gnd(t);
    const inPit = t >= tIso - 0.2 && t < S(7) - 0.1;                       // Teyfik next to the pads in the isolation level
    const pos = inPit ? [-1.75, -2.0, 5.0] : [-10, 0, 4.2];
    const tt = talkAt(WT, t), tw = during(t, S(3), E(3) + 0.2) + during(t, S(6), E(6) + 0.2);
    let armL = [0.1, 0.12, 0.3], armR = [0.1, 0.12, 0.3], look = [0, 0], lean = 0, hop = 0, nod = 0;
    if (t < 3.0) { look = [0.2, 0.55]; armL = [0.15, 0.2, 0.4]; }                                  // looking up at the building
    armL = lerpA(armL, [1.65, 0.45, 0.2], during(t, tIso + 0.2, tIso + 2.6));                           // pointing at the layer
    armL = lerpA(armL, [1.25, 0.3, 0.15], during(t, S(3), E(3) + 0.3));                                 // "Havada mı duruyor?"
    armL = lerpA(armL, [1.5, 0.3, 0.9], during(t, S(6) - 0.1, E(6) + 0.6, 0.15)); lean += 0.12 * during(t, S(6) - 0.1, E(6) + 0.5);    // presses the pad
    armR = lerpA(armR, [0.5, 1.15, 1.5], during(t, S(9) + 2.6, S(9) + 4.2) * (t > S(9) ? 1 : 0));        // shrug at the trench edge
    armL = lerpA(armL, [0.5, 1.15, 1.5], during(t, S(9) + 2.6, S(9) + 4.2) * (t > S(9) ? 1 : 0));
    const cheer = during(t, S(14) - 0.1, END_CARD, 0.3); armL = lerpA(armL, [2.7, 0.35, 0.2], cheer); armR = lerpA(armR, [2.7, 0.35, 0.2], cheer); hop += 0.12 * Math.abs(Math.sin(clamp((t - S(14)) / 0.6) * Math.PI)) * cheer;
    const flinch = e * 0.6; lean -= 0.04 * flinch;
    tey.setPose({ t, pos: [pos[0] + (inPit ? 0 : g), pos[1], pos[2]], rotY: inPit ? 0.9 : 0.35, walk: 0, walkAmt: 0, expr: exprAt(TE, t), talk: tt, blink: blinkAmount(t, 3), armL, armR, look, lean, hop, nod, sway: 0.01 * Math.sin(t * 1.2) + 0.02 * flinch * shake(t) });
    if (inPit) tey.group.position.x = pos[0] + g;
  }

  // ================================================================ per-frame scene state
  const shearM = new THREE.Matrix4();
  function placePad(p, gx, bx, y0, H, sx, sz) { shearM.set(1, (bx - gx) / H, 0, gx + sx, 0, 1, 0, y0, 0, 0, 1, sz, 0, 0, 0, 1); p.matrix.copy(shearM); p.matrixWorldNeedsUpdate = true; }
  function step(t) {
    const { g, e } = gnd(t); const r = rel(t), bx = g + r;
    G.position.x = g; R.position.x = g + 2.6 * trenchK(t);
    B.position.set(bx, 0, 0); B.rotation.set(0, 0, tiltOf(t, g));
    stepTey(t);
    // pads, foundation block, turquoise isolation layer
    const pk = padsK(t), hl = heroLayers(t), lead = t < tLead ? 0 : smooth((t - tLead) / 0.4) * (1 - smooth((t - (S(9) - 0.3)) / 0.8)) * 0.9;
    PADS.forEach((p, i) => { const [x, z] = p.userData.xz; const sc = i === HERO ? 1 : 1; const grow = i === HERO ? smooth((t - tPads) / 0.9) : smooth((t - tPads - 0.12 * (i % 4)) / 0.9); const ph = t < 3.0 ? 1 : grow;
      p.visible = ph > 0.01; shearM.set(1, ((bx - g) + (x - x)) / 2.0 * 1, 0, g + x - 0.0 * 0, 0, Math.max(ph, 0.001), 0, -2.0, 0, 0, 1, z, 0, 0, 0, 1);
      // shear x-offset of the top relative to the bottom: top displaced by r over the pad height (2.0 scaled by ph)
      shearM.elements[4] = r / 2.0; shearM.elements[12] = g + x; shearM.elements[13] = -2.0; shearM.elements[14] = z; p.matrix.copy(shearM); p.matrixWorldNeedsUpdate = true;
      const L = p.userData.layers;
      if (i === HERO) { const k = hl; const full = t < S(5) - 0.2; const fR = full ? 1 : clamp(k * 3), fS = full ? 1 : clamp(k * 3 - 1.0), fL = full ? 1 : clamp(k * 3 - 1.5, 0, 1), pl = full || k > 0.66 ? 1 : 0;
        L.rubber.forEach((m, j) => { m.visible = full || j < Math.ceil(fR * L.rubber.length); }); L.steel.forEach((m, j) => { m.visible = full || j < Math.floor(fS * L.steel.length); });
        L.plates.forEach((m) => { m.visible = pl > 0; }); L.lead.visible = fL > 0.01; L.lead.scale.y = Math.max(0.001, fL); L.lead.position.y = 0.16 + 0.84 * L.lead.scale.y;
        const C = L.caps; C.rubC.visible = fR > 0.01; C.rubC.scale.y = Math.max(0.001, fR); C.rubC.position.y = 0.16 + 0.84 * C.rubC.scale.y; C.stC.visible = fS > 0.01; C.stC.scale.y = Math.max(0.001, fS); C.stC.position.y = 0.16 + 0.84 * C.stC.scale.y;
        C.leadC.visible = fL > 0.01; C.leadC.scale.y = Math.max(0.001, fL); C.leadC.position.y = 0.16 + 0.84 * C.leadC.scale.y; C.p0.visible = C.p1.visible = pl > 0; }
      L.leadM.emissive.setRGB(0.1 * lead, 0.9 * lead, 0.8 * lead); });
    found.visible = foundK(t) > 0.01; found.scale.y = Math.max(0.001, foundK(t)); found.position.y = -2 + foundK(t);
    // rigid foundation moves with the ground; the building sits on it (no shear)
    const isk = isoK(t); iso.visible = isk > 0.01; isoM.opacity = 0.42 * isk;
    iso.matrix.compose(new THREE.Vector3(g, -1.0, 0), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)); iso.matrix.multiply(new THREE.Matrix4().set(1, r / 2.0, 0, r / 2.0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)); iso.matrixWorldNeedsUpdate = true;
    // trench: walls + visible gap shadow
    trenchWall.visible = trenchK(t) > 0.05; trenchWall.position.x = 8.05 + 0.0; trenchWall.scale.y = 1;
    // neighbour reaction to the hit
    const hitK = clamp(1 - Math.abs(t - tHit) / 0.25);
    nb.rotation.z = -0.03 * hitK * Math.sin(t * 40); nb.position.x = 0.18 * hitK;
    debris.forEach((d, i) => { const s = t - (tHit + 0.02); if (s > 0 && s < 1.5) { d.visible = true; d.position.set(8 + g + 0.4 + Math.cos(d.userData.a) * d.userData.v * s * 0.6, 7 + d.userData.up * s - 9 * s * s, d.userData.z * Math.min(1, s * 2)); d.rotation.set(s * 4, s * 3, s * 5); if (d.position.y < 0.2) d.position.y = 0.2; } else d.visible = false; });
    // arrows showing the ground sliding under the isolated building
    quakeArrows.forEach((a, i) => { const on = (t > Wd(2, 7) - 0.1 && t < Wd(2, 7) + 2.5) ? 1 : 0; arrowM.opacity = 0.0; a.visible = false; });
  }

  // ================================================================ overlay
  const $ = (id) => document.getElementById(id);
  const chipEl = $('chip'), subEl = $('sub'), flash = $('flash'), card = $('card'), canvas = $('gl'), sig = $('sig'), stepEl = $('step'), badge = $('badge');
  const CHIPS = [[0.3, 2.9, 'BİNA NEDEN SALLANMIYOR?', YEL], [S(1) + 0.3, S(2) - 0.2, '! SORUN: ZEMİN = BİNA', RED], [Wd(2, 3), S(4) - 0.2, 'AYRIŞMA', TQ], [Wd(4, 1), Wd(4, 5) - 0.1, '! SORUN: BİNA AĞIR', RED], [Wd(4, 5), S(7) - 0.3, 'KAUÇUK YASTIK', TQ],
    [S(7), tLead - 0.1, '! SORUN: SALINIM SÜRER', RED], [tLead, S(9) - 0.3, 'KURŞUN ÇEKİRDEK', TQ], [S(9), Wd(9, 5) - 0.1, '! SORUN: KOMŞUYA ÇARPAR', RED], [Wd(9, 5), S(11) - 0.2, 'BOŞLUK (HENDEK)', TQ],
    [S(11), S(12) - 0.1, '! SORUN: BİNA KAYMIŞ KALIR', RED], [S(12), S(13) - 0.3, 'GERİ DÖNÜŞ', TQ], [S(14) - 0.05, END_CARD, 'TEBRİKLER!', YEL]];
  const FLASH_T = [3.05, tIso - 0.2, S(4) - 0.1, tPads, S(5) - 0.1, S(7) - 0.1, S(9) - 0.1, tTrench0, S(11) + 0.2, S(12) - 0.1, tBack1 + 0.4, END_CARD - 0.02].filter((x, i) => [0, 1, 2, 5, 6, 8, 11].includes(i));
  const RED_W = new Set(['sallanır', 'çarpabilir', 'kaymış', 'ağır', 'sürer', 'kaymaz', 'garantili', 'değil']);
  const YEL_W = new Set(['izolatör', 'izolatörlü', 'kauçuk', 'kurşun', 'çekirdek', 'çekirdekli', 'yastık', 'hendek', 'boşluk', 'çelik', 'enerjiyi', 'tebrikler', 'icat', 'söner']);
  const norm = (w) => w.toLowerCase().replace(/[^a-zçğıöşüâîû]/g, '');
  const chunks = [];
  for (const Ln of LINES) { let cur = []; Ln.words.forEach((w, i) => { if (cur.length && cur.map((x) => x.w).concat(w.w).join(' ').length > 15) { chunks.push(Object.assign(cur, { sp: Ln.sp })); cur = []; } cur.push(w); const last = i === Ln.words.length - 1, pu = /[.,?!]$/.test(w.w); if (last || pu || cur.length >= 3) { chunks.push(Object.assign(cur, { sp: Ln.sp })); cur = []; } }); }
  chunks.forEach((c, k) => { c.start = c[0].s; const nx = chunks[k + 1]; c.end = Math.min(nx ? nx[0].s : 99, c[c.length - 1].e + 0.35); });
  function overlay(t) {
    const stg = t < 3.05 ? 0 : t < tIso - 0.2 ? 1 : t < S(4) - 0.1 ? 2 : t < S(7) - 0.1 ? 3 : t < S(9) - 0.1 ? 4 : t < Wd(9, 5) ? 5 : 5; stepEl.textContent = stg === 0 ? 'ÖZET' : 'ADIM ' + Math.min(5, [0, 1, 2, 3, 4, 5][stg]) + '/5';
    const ch = CHIPS.find((c) => t >= c[0] && t < c[1]);
    if (ch) { const a = clamp((t - ch[0]) / 0.18), b = clamp((ch[1] - t) / 0.18); chipEl.textContent = ch[2]; chipEl.style.setProperty('--c', ch[3]); chipEl.style.setProperty('--o', Math.min(a, b)); chipEl.style.setProperty('--s', 0.88 + 0.12 * outBack(a)); } else chipEl.style.setProperty('--o', 0);
    badge.style.setProperty('--o', t > S(12) + 0.3 && t < S(12) + 3.3 ? 1 : 0);
    const fl = FLASH_T.reduce((m, f) => Math.max(m, 1 - Math.abs(t - f) / 0.1), 0); flash.style.setProperty('--o', Math.max(0, fl));
    const c = chunks.find((q) => t >= q.start - 0.02 && t < q.end);
    if (c) { subEl.innerHTML = c.map((w) => { const n = norm(w.w); const col = RED_W.has(n) ? RED : YEL_W.has(n) ? YEL : c.sp === 'T' ? '#bff5ff' : '#fff'; const act = t >= w.s; return `<span style="color:${col};opacity:${act ? 1 : 0.4};--s:${act ? 1 : 0.92}">${w.w.replace(/[.,]$/, '').toLocaleUpperCase('tr')}</span>`; }).join(' '); } else subEl.innerHTML = '';
    subEl.style.fontSize = '92px'; if (subEl.scrollWidth > 900) subEl.style.fontSize = Math.floor(92 * 900 / subEl.scrollWidth) + 'px';
    sig.style.opacity = t < END_CARD ? 1 : 0;
  }

  const tmpT = new THREE.Vector3();
  function renderAt(tr) {
    const t = Math.max(0, Math.min(tr, 59.999));
    if (t >= END_CARD) {
      card.style.display = 'block'; canvas.style.visibility = 'hidden'; chipEl.style.setProperty('--o', 0); flash.style.setProperty('--o', 0); sig.style.opacity = 0; badge.style.setProperty('--o', 0); $('hud').style.display = 'none'; stepEl.style.display = 'none';
      const pul = 1 + 0.025 * Math.sin((t - END_CARD) * 5); $('cuser').style.transform = `scale(${pul})`; $('card').querySelector('.follow').style.transform = `translateY(${6 * Math.sin((t - END_CARD) * 3)}px)`;
      const a = clamp((t - END_CARD) / 0.3); $('b1').style.transform = `scale(${(0.9 + 0.1 * outBack(a)) * (1 + 0.02 * Math.sin((t - END_CARD) * 4))})`; $('b2').style.transform = `scale(${(0.9 + 0.1 * outBack(clamp((t - END_CARD - 0.12) / 0.3))) * (1 + 0.02 * Math.sin((t - END_CARD) * 4 + 1.5))})`;
      return;
    }
    card.style.display = 'none'; canvas.style.visibility = 'visible'; $('hud').style.display = ''; stepEl.style.display = '';
    U.uTime.value = t; step(t);
    const { P, T, F } = camAt(t); const { e } = gnd(t);
    camera.position.set(P[0] + 0.03 * e * Math.sin(t * 51), P[1] + 0.03 * e * Math.cos(t * 43), P[2]); camera.fov = F; camera.updateProjectionMatrix(); camera.lookAt(T[0], T[1], T[2]);
    scene.fog.density = 0.0009;
    env.update(camera, tmpT.set(T[0], Math.min(Math.max(T[1], -2), 4), T[2]));
    renderer.render(scene, camera); overlay(t);
  }
  window.__dbg = { camAt, rel, gnd }; window.__renderAt = renderAt; window.__recordFrame = renderAt;
  const still = params.get('still'); renderAt(still !== null ? parseFloat(still) : 0);
  window.__ready = true;
}
