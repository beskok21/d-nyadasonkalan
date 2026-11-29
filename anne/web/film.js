// "Her ANNE öncekinden 100 kat yüksek": every frame is a pure function of t (window.__renderAt).
import * as THREE from 'three';
import { createEnvironment, PRESETS, U } from './env.js';
import { Teyfik } from '../karakter/teyfik.js';
import { Mannequin } from '../karakter/mannequin.js';
import { part, toon, track, exprAt, talkAt, blinkAmount, clamp, smooth, inOut, outBack } from '../karakter/rig.js';
import { buildWorld, updateWorld } from './world.js';

const W_ = 1080, H_ = 1920, END_CARD = 65.6;
const LINES = await (await fetch('/anne/timeline_lines.json')).json();
const S = (i) => LINES[i].start, E = (i) => LINES[i].end;
const wordsOf = (sp) => LINES.filter((l) => l.sp === sp).flatMap((l) => l.words);
const WT = wordsOf('T'), WA = wordsOf('A'), WW = wordsOf('W'), WM = wordsOf('M'), WP = wordsOf('P'), WS = wordsOf('S');
await document.fonts.load('700 96px Pop');
const SX = 30000;           // the space scene lives far away from the town

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W_ / H_, 0.05, 7500);
  const env = createEnvironment(renderer, scene, { preset: 'morning', scale: 150 });
  const W = buildWorld(scene);
  const fogC0 = scene.fog.color.clone();

  // ---------------------------------------------------------------- characters
  const tey = new Teyfik(); scene.add(tey.group);
  {   // gamer headset
    const h = tey.rig.head, red = 0xe8453c, dk = 0x1d1f26;
    const band = part(new THREE.TorusGeometry(0.19, 0.012, 6, 18, Math.PI), dk, { outline: false }); band.position.set(0, 0.15, 0); h.add(band);
    for (const sd of [1, -1]) { const cup = part(new THREE.BoxGeometry(0.05, 0.11, 0.1), red, { ow: 0.006 }); cup.position.set(0.19 * sd, 0.14, 0.0); h.add(cup); }
    const boom = part(new THREE.CylinderGeometry(0.006, 0.006, 0.19, 5), dk, { outline: false }); boom.position.set(0.14, 0.04, 0.09); boom.rotation.set(0.9, 0.0, 0.7); h.add(boom);
    const mic = part(new THREE.IcosahedronGeometry(0.018, 0), dk, { outline: false }); mic.position.set(0.075, -0.045, 0.165); h.add(mic);
  }
  const anne = new Mannequin({ skin: 0xf0cfa8, shirt: 0xb9a4d8, pants: 0x4f5670, hair: 0x3a261a, hairStyle: 'bun', earbuds: true }); scene.add(anne.group);
  const neiW = new Mannequin({ skin: 0x8a5a3b, shirt: 0xf08a24, pants: 0x3a3d48, hair: 0x1f140e, hairStyle: 'cardi' }); scene.add(neiW.group);
  const neiM = new Mannequin({ skin: 0x6a4630, shirt: 0x9a9fa8, pants: 0x34405a, hair: 0x1f140e, hairStyle: 'short' }); scene.add(neiM.group);
  // vacuum cleaner (red)
  const vac = new THREE.Group();
  { const b = part(new THREE.BoxGeometry(0.34, 0.2, 0.5), 0xe5413a, { ow: 0.01 }); b.position.y = 0.16; vac.add(b);
    const hd = part(new THREE.BoxGeometry(0.3, 0.05, 0.14), 0x2a2d35, { ow: 0.008 }); hd.position.set(0, 0.04, 0.34); vac.add(hd);
    const pole = part(new THREE.CylinderGeometry(0.018, 0.018, 0.95, 5), 0xcfd3da, { outline: false }); pole.position.set(0, 0.52, -0.38); pole.rotation.x = -0.55; vac.add(pole); }
  scene.add(vac);
  // cat
  const cat = new THREE.Group();
  { const bd = part(new THREE.BoxGeometry(0.2, 0.17, 0.38), 0xf0933a, { ow: 0.008 }); bd.position.y = 0.17; cat.add(bd);
    const hd = part(new THREE.IcosahedronGeometry(0.1, 0), 0xf0933a, { ow: 0.008 }); hd.position.set(0, 0.28, 0.22); cat.add(hd);
    for (const s of [1, -1]) { const ear = part(new THREE.ConeGeometry(0.035, 0.07, 4), 0xf0933a, { outline: false }); ear.position.set(0.06 * s, 0.37, 0.22); cat.add(ear); }
    const tail = part(new THREE.CylinderGeometry(0.02, 0.03, 0.34, 5), 0xf0933a, { outline: false }); tail.position.set(0, 0.3, -0.26); tail.rotation.x = -0.9; cat.add(tail); cat.userData.tail = tail; }
  scene.add(cat);
  // police helicopter
  const heli = new THREE.Group();
  { const bd = part(new THREE.SphereGeometry(1.4, 10, 8), 0x2a4a8a, { ow: 0.04 }); bd.scale.set(1, 0.8, 1.7); heli.add(bd);
    const tl = part(new THREE.BoxGeometry(0.25, 0.25, 3.2), 0x2a4a8a, { ow: 0.03 }); tl.position.set(0, 0.2, -3.2); heli.add(tl);
    const rot = new THREE.Group(); const bl = part(new THREE.BoxGeometry(7.5, 0.06, 0.28), 0x222222, { outline: false }); rot.add(bl); const b2 = bl.clone(); b2.rotation.y = Math.PI / 2; rot.add(b2); rot.position.y = 1.35; heli.add(rot); heli.userData.rot = rot;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.5, 40, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })); cone.geometry.translate(0, -20, 0); cone.position.set(0, -0.8, 1.6); cone.rotation.x = 0.0; heli.add(cone); heli.userData.cone = cone; }
  scene.add(heli);
  // signature board (once, in the world)
  const sigTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#2a1f2e'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#8fd3ff'; g.font = '700 64px Pop'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('@kodlumasal1', 256, 86); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const board = new THREE.Group(); { const bp = part(new THREE.BoxGeometry(0.08, 1.2, 0.08), 0x8a5a2e, { ow: 0.006 }); bp.position.y = 0.6; board.add(bp);
    const bf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.06), [toon(0x2a1f2e), toon(0x2a1f2e), toon(0x2a1f2e), toon(0x2a1f2e), new THREE.MeshToonMaterial({ map: sigTex }), toon(0x2a1f2e)]); bf.position.y = 1.3; bf.castShadow = true; board.add(bf); }
  board.position.set(-4.2, 0, 7.5); board.rotation.y = 0.35; scene.add(board);

  // ---------------------------------------------------------------- space scene
  const space = new THREE.Group(); space.position.set(SX, 0, 0); scene.add(space);
  const earthTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#2f8fd0'; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = '#5fae5a'; const blobs = [[250, 200, 130, 80], [520, 260, 90, 120], [760, 190, 150, 70], [830, 340, 70, 50], [380, 380, 80, 40], [120, 330, 60, 40]];
    for (const [x, y, rx, ry] of blobs) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, 7); g.fill(); }
    g.fillStyle = '#e8f1f7'; g.fillRect(0, 0, 1024, 36); g.fillRect(0, 478, 1024, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 32), new THREE.MeshToonMaterial({ map: earthTex })); earth.position.set(0, -420, -3600); earth.rotation.set(0.35, 1.2, 0); space.add(earth);
  const stars = (() => { const n = 900, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1); a[i * 3] = Math.sin(ph) * Math.cos(th) * 6500; a[i * 3 + 1] = Math.cos(ph) * 6500; a[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * 6500; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 22, sizeAttenuation: true, fog: false })); p.frustumCulled = false; return p; })(); space.add(stars);
  const astro = new Mannequin({ skin: 0xe0b994, shirt: 0xf1f1f1, pants: 0xeaeaea, shoe: 0xc9c9c9, hair: 0x2a1d14, hairStyle: 'short', helmet: true }); astro.group.position.set(0, 0, 0); space.add(astro.group);
  const eShell = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), W.shellMat.clone()); eShell.position.copy(earth.position); eShell.visible = false; space.add(eShell);

  // ---------------------------------------------------------------- shock-wave schedule
  const SH = [[1, 5], [2, 9], [3, 16], [5, 22], [8, 34], [10, 90], [12, 330], [13, 4600], [14, 6500], [19, 9000]];
  const DUR = { 12: 1.8, 13: 3.4 }, dOf = (i) => DUR[i] ?? 1.03;
  const RK = [[0, 0]]; let prevR = 0;
  for (const [i, r] of SH) { RK.push([S(i) + 0.12, prevR]); RK.push([S(i) + 0.12 + dOf(i), r]); prevR = r; }
  const Rat = (t) => { if (t < RK[0][0]) return 0; for (let k = 0; k < RK.length - 1; k++) { const a = RK[k], b = RK[k + 1]; if (t >= a[0] && t < b[0]) { if (a[1] === b[1]) return a[1]; const p = clamp((t - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * (1 - Math.pow(1 - p, 2)); } } return RK[RK.length - 1][1]; };
  const shellAt = (t) => { let o = 0, rad = 0; for (const [i, r] of SH) { const a = S(i) + 0.12, b = S(i) + 0.12 + dOf(i) + 0.8; if (t >= a && t < b) { const k = (t - a) / (b - a); o = Math.sin(Math.PI * Math.min(1, k * 1.3)) ** 0.7; const rr = Rat(t); rad = Math.max(rr, 1) * (1 + 0.04 * k); if (r < 20) o *= 0.5; } } return { o, rad }; };
  const SHOUT_T = [1, 2, 3, 5, 8, 10, 12, 13, 14, 17, 19].map((i) => S(i));
  const shakeAmp = (t) => { let a = 0; SHOUT_T.forEach((ts, k) => { const d = t - ts; if (d >= 0 && d < 1.2) a = Math.max(a, Math.exp(-d * 3.2) * Math.min(1, 0.25 + k * 0.1)); }); return a; };

  // ---------------------------------------------------------------- camera shots
  const V = (x, y, z) => [x, y, z];
  const SP = (x, y, z) => [SX + x, y, z];
  // [startTime, endTime, P0, T0, fov0, P1, T1, fov1, cut]
  const SHOTS = [
    [0.0,        S(0) + 2.0,   V(0.1, 3.95, 2.7), V(0.9, 3.7, -1.0), 38, V(0.35, 3.9, 2.3), V(0.9, 3.7, -1.0), 36],
    [S(0) + 2.0, S(1) - 0.2,   V(0.1, 1.45, 4.0),  V(0.2, 1.0, -0.4), 42, V(0.0, 1.45, 3.6), V(0.2, 1.0, -0.4), 40],
    [S(1) - 0.2, S(1) + 1.2,   V(-1.3, 3.55, 2.2), V(0.8, 3.5, -1.0), 38, V(-1.1, 3.6, 2.0), V(0.8, 3.55, -1.0), 36, 'cut'],
    [S(1) + 1.2, S(2) - 0.15,  V(0.0, 3.2, 10.8), V(0.0, 2.6, -0.8), 40, V(0.0, 3.3, 10.0), V(0.0, 2.6, -0.8), 40],
    [S(2) - 0.15, S(2) + 1.5,  V(0.55, 3.85, 1.7), V(0.9, 3.75, -1.0), 34, V(0.45, 3.85, 1.9), V(0.9, 3.75, -1.0), 32],
    [S(2) + 1.5, S(3) + 1.4,   V(0.0, 1.5, 6.5),  V(0.0, 2.8, 38), 46, V(0.0, 1.6, 8.5), V(0.0, 3.0, 40), 46],
    [S(3) + 1.4, S(5) - 0.15,  V(1.5, 1.6, 12.0), V(-3.5, 1.4, 20.0), 34, V(1.3, 1.6, 11.0), V(-3.4, 1.5, 20.0), 34],
    [S(5) - 0.15, S(6) - 0.1,  V(0.0, 20.0, -14), V(0.0, 4.0, 60), 50, V(0.0, 17, -10), V(0.0, 4.0, 58), 50],
    [S(6) - 0.1, S(8) - 0.2,   V(0.0, 1.55, 11.5), V(0.0, 1.45, 21), 38, V(0.2, 1.6, 11.0), V(0.0, 1.45, 21), 36],
    [S(8) - 0.2, S(9) - 0.1,   V(3.5, 1.2, 12.5), V(0.0, 3.0, 0.0), 42, V(3.0, 1.3, 11.5), V(0.0, 3.0, 0.0), 42],
    [S(9) - 0.1, S(10) - 0.3,  V(0.8, 1.7, 5.0), V(0.9, 1.5, 9.0), 34, V(0.8, 1.7, 4.6), V(0.9, 1.5, 9.0), 33],
    [S(10) - 0.3, S(11) - 0.4, V(-6.0, 2.0, 13.0), V(0.0, 4.5, 0.0), 44, V(-5.0, 2.8, 12.0), V(0.0, 5.5, 0.0), 46],
    [S(11) - 0.4, S(12) - 0.2, V(-4.0, 4.0, 14.0), V(4.0, 15.0, 46.0), 38, V(-3.0, 5.0, 16.0), V(4.0, 15.0, 46.0), 36],
    [S(12) - 0.2, S(13) - 0.1, V(0.0, 45.0, 175.0), V(0.0, 40.0, -420.0), 50, V(0.0, 60.0, 190.0), V(0.0, 40.0, -420.0), 50],
    [S(13) - 0.1, S(13) + 1.1, V(700, 260, 0), V(0, 40, 0), 42, V(660, 250, 40), V(0, 40, 0), 42],
    [S(13) + 1.1, S(13) + 2.2, V(0, 300, 0), V(0, 80, -1600), 46, V(0, 340, 0), V(0, 120, -1700), 46],
    [S(13) + 2.2, S(13) + 3.2, V(0, 950, 300), V(0, 300, -2600), 46, V(0, 1000, 320), V(0, 280, -2700), 46],
    [S(13) + 3.2, S(14) - 0.3, V(0, 520, 1500), V(0, 100, 3600), 46, V(0, 560, 1520), V(0, 100, 3600), 46],
    [S(14) - 0.3, S(14) + 1.7, V(-1.0, 3.85, 2.0), V(0.9, 3.7, -1.0), 34, V(-0.9, 3.85, 1.7), V(0.9, 3.7, -1.0), 32],
    [S(14) + 1.7, S(15) + 1.0, SP(0.3, 1.3, 2.9), SP(0, 1.15, 0), 36, SP(0.2, 1.3, 2.4), SP(0, 1.15, 0), 34, 'cut'],
    [S(15) + 1.0, S(16) - 0.15, SP(0, 500, 500), SP(0, -300, -3600), 46, SP(0, 460, 300), SP(0, -300, -3600), 50],
    [S(16) - 0.15, S(17) - 0.1, V(0.2, 3.7, 3.0), V(0.2, 3.6, -1.4), 38, V(0.3, 3.7, 2.7), V(0.2, 3.6, -1.4), 37, 'cut'],
    [S(17) - 0.1, S(19) - 0.25, V(0.3, 3.6, 5.8), V(0.1, 3.4, -1.1), 40, V(0.3, 3.6, 5.2), V(0.1, 3.4, -1.1), 40],
    [S(19) - 0.25, S(19) + 0.5, V(0.3, 3.95, 2.6), V(0.9, 3.8, -1.0), 32, V(0.35, 3.95, 2.1), V(0.9, 3.8, -1.0), 30],
    [S(19) + 1.5, S(21) - 0.2, V(0.0, 3.4, 15.0), V(0.2, 3.0, -1.0), 38, V(0.0, 3.4, 13.5), V(0.2, 3.0, -1.0), 38, 'cut'],
    [S(21) - 0.2, 99, V(0.3, 3.85, 3.2), V(0.9, 3.7, -1.0), 36, V(0.55, 3.85, 2.2), V(0.9, 3.7, -1.0), 33],
  ];
  const lerp3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  function camAt(t) {
    let i = SHOTS.findIndex((s, k) => t < SHOTS[k + 1]?.[0] ?? 1e9); if (i < 0) i = SHOTS.length - 1;
    const sh = SHOTS[i], nx = SHOTS[i + 1];
    const k = clamp((t - sh[0]) / Math.max(sh[1] - sh[0], 1e-3));
    let P = lerp3(sh[2], sh[5], inOut(k) * 0.5 + k * 0.5), T = lerp3(sh[3], sh[6], inOut(k) * 0.5 + k * 0.5), F = sh[4] + (sh[7] - sh[4]) * k;
    // flight into the next vantage during the last 0.55 s of this shot (never across a cut)
    if (nx && nx[8] !== 'cut' && sh[8] !== 'cut' && t > sh[1] - 0.55 && t < sh[1]) {
      const f = smooth((t - (sh[1] - 0.55)) / 0.55); P = lerp3(P, nx[2], f); T = lerp3(T, nx[3], f); F = F + (nx[4] - F) * f;
    }
    return { P, T, F };
  }
  const inSpace = (t) => t >= S(14) + 1.7 && t < S(16) - 0.15;

  // ---------------------------------------------------------------- characters per frame
  const TE = [[0, 'curious'], [S(1), 'surprised'], [S(3), 'suspicious'], [S(5), 'surprised'], [S(8), 'troubled'], [S(10), 'surprised'], [S(12), 'horror'], [S(14), 'horror'], [S(15), 'surprised'], [S(17), 'curious'], [S(19), 'horror'], [S(20), 'neutral'], [S(21), 'troubled']];
  const AE = [[0, 'happy'], [S(16), 'surprised'], [S(18), 'happy'], [S(20), 'curious']];
  const WE = [[0, 'curious'], [S(4), 'surprised'], [S(6), 'curious']], ME = [[0, 'suspicious'], [S(7), 'troubled'], [S(9), 'suspicious']];
  const bump = (words, t) => { let v = 0; for (const w of words) { const d = t - (w.s - 0.05); if (d >= 0 && d < 0.35) v = Math.max(v, Math.sin((d / 0.35) * Math.PI)); } return v; };
  const during = (t, a, b, f = 0.2) => smooth((t - a) / f) * (1 - smooth((t - b) / f));
  const lerpA = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);

  const SEAT = [0.8, 2.7, -1.0];
  function stepChars(t) {
    const R = Rat(t);
    // ---- Teyfik: sits at the desk, facing the monitor (+x); screams toward the camera
    const tb = bump(WT, t), tt = talkAt(WT, t);
    const shout = clamp(Math.max(...[1, 2, 3, 5, 8, 10, 12, 13, 14, 17, 19].map((i) => during(t, S(i) - 0.05, E(i) + 0.2, 0.08))));
    const typing = 0.06 * Math.sin(t * 17);
    let armL = [1.05 + typing, 0.15, 1.0], armR = [1.0 - typing, 0.15, 1.05];
    armL = lerpA(armL, [0.6, 0.9, 0.5], shout * 0.8); armR = lerpA(armR, [0.6, 0.9, 0.5], shout * 0.8);
    const faceYaw = 0.95 - 0.55 * shout - 0.35 * during(t, S(21), 99, 0.5);
    const calm = during(t, S(21) - 0.2, E(21) + 3, 0.4);
    tey.setPose({ t, pos: SEAT, rotY: faceYaw, sit: 1, expr: exprAt(TE, t), talk: tt, blink: blinkAmount(t, 3), armL: lerpA(armL, [0.3, 0.2, 0.4], calm), armR: lerpA(armR, [0.3, 0.2, 0.4], calm),
      look: [-0.35 * (1 - shout), 0.0], lean: -0.1 * shout + 0.05 * tb, nod: -0.12 * shout + 0.05 * tb, sway: 0.01 * Math.sin(t * 1.3) });
    // ---- Anne: vacuuming dance on the ground floor, then upstairs after she hears
    const hear = t >= S(16) - 0.15;
    if (!hear) {
      const ph = t * 0.9, ax = 1.15 * Math.sin(ph), dir = Math.cos(ph) >= 0 ? 1 : -1;
      const turn = 1;
      anne.setPose({ t, pos: [ax, 0.1, -0.4], rotY: dir * Math.PI / 2 * 0.92 + 0.0, walk: ph * 6.0, walkAmt: 0.9, expr: exprAt(AE, t), talk: 0, blink: blinkAmount(t, 7),
        armL: [1.0, 0.1, 0.55], armR: [0.95, 0.1, 0.5], look: [0.0, 0.0], sway: 0.05 * Math.sin(t * 5.2) });
      vac.visible = true; vac.position.set(ax + dir * 0.62, 0.1, -0.4); vac.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      vac.visible = false;
      const toEar = during(t, S(16) - 0.1, S(16) + 1.2, 0.25);
      anne.setPose({ t, pos: [-0.35, 2.7, -1.65], rotY: 0.15, walkAmt: 0, expr: exprAt(AE, t), talk: talkAt(WA, t), blink: blinkAmount(t, 7),
        armL: lerpA([0.05, 0.12, 0.3], [0.1, 1.35, 2.4], toEar), armR: lerpA([0.05, 0.12, 0.3], [0.3, 0.2, 0.6], during(t, S(18), 99, 0.3)), look: [0.1, 0], nod: 0.04 * bump(WA, t), sway: 0.01 * Math.sin(t * 1.3) });
    }
    // ---- neighbours on the street (they face the house = -z)
    const wIn = clamp((t - (S(4) - 0.6)) / 1.1);
    const wP = [-8 + 4.8 * smooth(wIn), 0, 20.0];
    neiW.group.visible = t > S(4) - 0.7 && R < 24;
    neiW.setPose({ t, pos: wP, rotY: Math.PI + (wIn < 1 ? -0.9 : 0.15), walk: wIn * 14, walkAmt: wIn < 1 && wIn > 0 ? 1 : 0, expr: exprAt(WE, t), talk: talkAt(WW, t), blink: blinkAmount(t, 11), armL: [0.2, 0.3, 0.5], armR: lerpA([0.1, 0.15, 0.3], [1.2, 0.5, 1.0], during(t, S(6), E(6) + 0.3)), sway: 0.01 });
    const mIn = clamp((t - (S(6) - 0.4)) / 1.0), mRun = clamp((t - (S(8) - 0.2)) / 1.0);
    const mP = [8 - 5.5 * smooth(mIn) + 0.0, 0, 20 - 12 * smooth(mRun)];
    neiM.group.visible = t > S(6) - 0.5 && R < 26;
    neiM.setPose({ t, pos: mP, rotY: Math.PI + (mIn < 1 ? 0.9 : -0.15) + 0.2 * mRun, walk: (mIn + mRun) * 16, walkAmt: (mIn > 0 && mIn < 1) || (mRun > 0 && mRun < 1) ? 1 : 0, expr: exprAt(ME, t), talk: talkAt(WM, t),
      blink: blinkAmount(t, 13), armL: lerpA([0.2, 0.3, 0.5], [1.4, 0.7, 0.9], during(t, S(7), E(7) + 0.3)), armR: lerpA([0.1, 0.15, 0.3], [1.5, 0.3, 0.6], during(t, S(9), E(9) + 0.4)), sway: 0.01 });
    // ---- cat: sits, bolts off the ledge at the first shout
    const cs = clamp((t - (S(1) + 0.05)) / 0.5), cf = clamp((t - (S(1) + 0.55)) / 0.7);
    cat.position.set(-1.5 - 5.0 * cf, 2.7 * (1 - Math.min(1, cf * 3)) + 0.0, -1.4 + 2.1 * cs + 1.6 * cf);
    cat.rotation.y = cf > 0 ? -0.9 : 0; cat.visible = R < 8 && t < S(3);
    cat.userData.tail.rotation.z = 0.3 * Math.sin(t * 3);
    // ---- helicopter
    const hv = t > S(11) - 1.3 && R < 160;
    heli.visible = hv; const hp = clamp((t - (S(11) - 1.3)) / 1.5);
    heli.position.set(14 - 8 * smooth(hp), 15 + 0.4 * Math.sin(t * 2), 46 - 6 * smooth(hp)); heli.rotation.y = Math.PI + 0.3; heli.userData.rot.rotation.y = t * 30;
    heli.userData.cone.rotation.set(0.0, 0.0, 0.0); heli.userData.cone.lookAt(new THREE.Vector3(0, 4, 0));
    // ---- space: astronaut floats and answers
    astro.setPose({ t, pos: [0, 0.0 + 0.12 * Math.sin(t * 1.1), 0], rotY: 0.25 * Math.sin(t * 0.6), walkAmt: 0, expr: exprAt([[0, 'curious'], [S(15), 'surprised']], t), talk: talkAt(WS, t), blink: blinkAmount(t, 17),
      armL: [0.5, 0.8, 0.3], armR: [0.4, 0.7, 0.3], sway: 0.06 * Math.sin(t * 0.9) });
    // officer: the voice is only a loudspeaker; no model (voice-over from the helicopter)
    // ---- shake + roof + poster + walls
    const am = shakeAmp(t) * (t < S(13) + 0.4 ? 1 : 0.15);
    W.house.position.set(0.02 * am * Math.sin(t * 61), 0.015 * am * Math.sin(t * 47), 0);
    const rp = clamp((t - (S(10) + 0.25)) / 1.7);
    W.roof.visible = rp < 1; W.roof.position.set(14 * rp, 5.2 + 46 * rp * rp, -0.8 - 6 * rp); W.roof.rotation.set(1.2 * rp, 0, 2.6 * rp);
    const pp = clamp((t - (S(2) + 0.1)) / 0.7), pf = t > S(2) + 0.1;
    W.poster.position.set(-0.6 + 0.2 * pp, pf ? 4.0 - 1.5 * pp * pp - 0.0 : 4.0, -2.17 + 0.2 * pp); W.poster.rotation.z = 1.1 * pp;
    const wf = clamp((t - (S(13) + 0.35)) / 1.0);
    W.walls.forEach((w, k) => { w.scale.y = Math.max(0.001, 1 - wf); w.position.y = 2.6 * (1 - wf) + (k ? 0.0 : 0.0) + 0.1 * wf; w.visible = wf < 1; });
    W.screen.material.color.setHex(R > 12 ? 0x3a1f2a : 0x59d4ff);
    return R;
  }

  // ---------------------------------------------------------------- overlay
  const $ = (id) => document.getElementById(id);
  const chipEl = $('chip'), subEl = $('sub'), flash = $('flash'), card = $('card'), canvas = $('gl'), sig = $('sig'), dbEl = $('db'), ansEl = $('ans');
  const RED = '#ff5a5a', YEL = '#ffd23f', GRN = '#59e08a', BLU = '#6cc4ff';
  const DB = [[0, 40], [S(0) + 1.3, 60], [S(1), 80], [S(2) - 0.5, 100], [S(2) + 0.2, 120], [S(3), 140], [S(5), 160], [S(7), 180], [S(8), 200], [S(10), 220], [S(10) + 0.9, 240], [S(11) + 1.2, 260], [S(12), 280], [S(12) + 0.9, 300],
    [S(13), 320], [S(13) + 0.8, 340], [S(13) + 1.6, 360], [S(13) + 2.4, 380], [S(13) + 3.2, 400], [S(14), 420], [S(15) + 1.0, 440], [S(16) - 0.15, 460], [S(17), 480], [S(19), 500]];
  const CHIPS = [[0.1, 3.0, 'HER "ANNE" ÖNCEKİNDEN<br>100 KAT YÜKSEK', YEL], [S(0) + 2.0, S(1) - 0.1, 'ANNE · KULAKLIK TAKILI', YEL], [S(1), S(2) - 0.3, '80 dB · KEDİ GİTTİ', YEL], [S(2), S(3) - 0.2, '120 dB · MOBİLYA KAYDI', RED], [S(3), S(5) - 0.2, '140 dB · TÜM SOKAK DUYDU', RED],
    [S(5), S(7) - 0.1, '160 dB · TÜM CAMLAR', RED], [S(7), S(8) - 0.1, '180 dB · YETER ARTIK', RED], [S(8), S(10) - 0.15, '200 dB · KALABALIK TOPLANDI', YEL], [S(10), S(10) + 0.9, '220 dB · PENCEREDE KİMSE YOK', YEL], [S(10) + 0.9, S(11) - 0.2, '240 dB · ÇATI', RED],
    [S(11), S(12) - 0.1, '260 dB · HELİKOPTER', RED], [S(12), S(12) + 0.9, '280 dB · SOKAK GİTTİ', RED], [S(12) + 0.9, S(13) - 0.1, '300 dB · KASABA DA', RED], [S(13), S(13) + 0.8, '320 dB · TÜM KULELER', RED], [S(13) + 0.8, S(13) + 1.6, '340 dB · TÜM ORMAN', RED],
    [S(13) + 1.6, S(13) + 2.4, '360 dB · DAĞLAR KARSIZ', RED], [S(13) + 2.4, S(13) + 3.2, '380 dB · DENİZ ÇEKİLDİ', RED], [S(13) + 3.2, S(14) - 0.1, '400 dB · TÜM BULUTLAR', RED], [S(14), S(15) - 0.2, '420 dB · YANLIŞ İSİM', YEL],
    [S(15), S(15) + 1.0, 'YÖRÜNGEDEKİ MEHMET', YEL], [S(15) + 1.0, S(16) - 0.2, '440 dB · TÜM KITA', RED], [S(16), S(17) - 0.1, 'ANNE DUYDU', GRN], [S(17), S(19) - 0.1, '480 dB · OTOMATİK PİLOT', YEL], [S(19), S(19) + 1.5, '500 dB · HER ŞEY', RED], [S(19) + 1.6, S(21) - 0.2, 'HER ŞEY. ANNE HARİÇ', YEL]];
  const FLASHES = [S(14) + 1.65, S(16) - 0.2, S(19) + 0.5, S(19) + 1.5, END_CARD - 0.05];
  const SHOUT_I = new Set([1, 2, 3, 5, 8, 10, 12, 13, 14, 17, 19]);
  const norm = (w) => w.toLowerCase().replace(/[^a-zçğıöşüâîû]/g, '');
  const chunks = [];
  for (const L of LINES) { let cur = []; L.words.forEach((w, i) => { cur.push(w); if (i === L.words.length - 1 || /[.,?!]$/.test(w.w) || cur.length >= 3) { chunks.push(Object.assign(cur, { sp: L.sp, shout: SHOUT_I.has(L.i) })); cur = []; } }); }
  chunks.forEach((c, k) => { c.start = c[0].s; const nx = chunks[k + 1]; c.end = Math.min(nx ? nx[0].s : 999, c[c.length - 1].e + 0.45); });
  const dbAt = (t) => { let v = 40, ts = 0; for (const [tt, vv] of DB) if (t >= tt) { v = vv; ts = tt; } return { v, ts }; };
  function overlay(t) {
    const { v, ts } = dbAt(t); dbEl.textContent = v; const b = clamp((t - ts) / 0.25); dbEl.style.setProperty('--s', 1 + 0.35 * (1 - smooth(b)));
    const heard = t >= S(16) - 0.1 && t < S(19) + 0.2 || t >= S(20) - 1; ansEl.textContent = t >= S(16) - 0.1 ? 'EVET' : 'HAYIR'; ansEl.style.color = t >= S(16) - 0.1 ? '#59e08a' : '#ff4b4b';
    ansEl.style.setProperty('--s', t >= S(16) - 0.1 && t < S(16) + 0.4 ? 1 + 0.3 * (1 - smooth((t - S(16) + 0.1) / 0.4)) : 1);
    const ch = CHIPS.find((c) => t >= c[0] && t < c[1]);
    if (ch) { const a = clamp((t - ch[0]) / 0.18), bb = clamp((ch[1] - t) / 0.18); chipEl.innerHTML = ch[2]; chipEl.style.setProperty('--c', ch[3]); chipEl.style.setProperty('--o', Math.min(a, bb)); chipEl.style.setProperty('--s', 0.88 + 0.12 * outBack(a)); } else chipEl.style.setProperty('--o', 0);
    const fl = FLASHES.reduce((m, f) => Math.max(m, 1 - Math.abs(t - f) / 0.1), 0);
    const wipe = t > S(19) + 0.4 && t < S(19) + 1.9 ? clamp(Math.min((t - (S(19) + 0.4)) / 0.25, (S(19) + 1.9 - t) / 0.45)) : 0;
    flash.style.setProperty('--o', Math.max(fl, wipe));
    const c = chunks.find((q) => t >= q.start - 0.02 && t < q.end);
    if (c) { subEl.innerHTML = c.map((w) => { const act = t >= w.s; const col = c.shout ? YEL : '#fff'; return `<span style="color:${col};opacity:${act ? 1 : 0.4};--s:${act ? (c.shout ? 1.12 : 1) : 0.92}">${w.w.replace(/[.,]$/, '').toLocaleUpperCase('tr')}</span>`; }).join(' '); } else subEl.innerHTML = '';
    subEl.style.fontSize = '92px'; if (subEl.scrollWidth > 900) subEl.style.fontSize = Math.floor(92 * 900 / subEl.scrollWidth) + 'px';
    sig.style.opacity = t < END_CARD ? 1 : 0;
  }

  // ---------------------------------------------------------------- frame
  const tmpT = new THREE.Vector3();
  function renderAt(tr) {
    const t = Math.max(0, Math.min(tr, 67.599));
    if (t >= END_CARD) {
      card.style.display = 'block'; canvas.style.visibility = 'hidden'; $('chip').style.setProperty('--o', 0); subEl.innerHTML = ''; sig.style.opacity = 0; flash.style.setProperty('--o', 0); $('dbw').style.display = 'none'; $('hear').style.display = 'none';
      const a = clamp((t - END_CARD) / 0.3); $('b1').style.transform = `scale(${0.9 + 0.1 * outBack(a)})`; $('b2').style.transform = `scale(${0.9 + 0.1 * outBack(clamp((t - END_CARD - 0.12) / 0.3))})`; return;
    }
    card.style.display = 'none'; canvas.style.visibility = 'visible'; $('dbw').style.display = ''; $('hear').style.display = '';
    U.uTime.value = t;
    const R = stepChars(t);
    const sp = inSpace(t);
    updateWorld(W, R, t, { crowdN: Math.floor(1400 * smooth((t - S(4)) / (S(9) - S(4)))) });
    // clouds are flung away once the wave passes (3-D distance ~ horizontal here)
    W.clouds.update(R * 0.65);
    // shell
    const sh = shellAt(t); W.shell.visible = sh.o > 0.01 && !sp; W.shellMat.uniforms.uO.value = sh.o; W.shell.scale.setScalar(Math.max(sh.rad, 0.01)); W.shell.position.set(0, 1.5, -0.8);
    const spaceShell = t >= S(15) + 1.0 && t < S(16) - 0.1; eShell.visible = spaceShell; if (spaceShell) { const k = clamp((t - (S(15) + 1.0)) / 1.2); eShell.material.uniforms.uO.value = Math.sin(Math.PI * k) ** 0.7; eShell.scale.setScalar(1500 * (1.02 + 0.9 * k)); }
    space.visible = sp; W.group.visible = !sp;
    // fog: thin in wide shots, white fade at the very end
    const wide = camAt(t).P[1] > 25 || Math.abs(camAt(t).P[2]) > 200 ? 1 : 0;
    const fogWhite = smooth((t - (S(19) + 0.9)) / 0.8);
    scene.fog = sp ? null : scene.fog || new THREE.FogExp2(fogC0, 0.001);
    if (!sp) { scene.fog.density = (wide ? 0.00011 : 0.0016) * (1 - fogWhite) + 0.0075 * fogWhite; scene.fog.color.copy(fogC0).lerp(new THREE.Color(1, 1, 1), fogWhite); }
    renderer.setClearColor(sp ? 0x02030a : 0x9fc8ee, 1);
    // camera
    const { P, T, F } = camAt(t); const am = shakeAmp(t) * (sp ? 0 : 1);
    camera.position.set(P[0] + 0.03 * am * Math.sin(t * 53) + 0.01 * Math.sin(t * 0.7), P[1] + 0.03 * am * Math.cos(t * 47), P[2]);
    camera.fov = F; camera.updateProjectionMatrix(); camera.lookAt(T[0], T[1], T[2]);
    const focus = tmpT.set(T[0], Math.min(T[1], 4), T[2]); env.update(camera, sp ? tmpT.set(0, 0, 0) : focus);
    scene.fog && (scene.fog.near = 0);
    renderer.render(scene, camera);
    overlay(t);
  }
  window.__dbg = camAt; window.__renderAt = renderAt; window.__recordFrame = renderAt;
  const still = params.get('still'); renderAt(still !== null ? parseFloat(still) : 0);
  window.__ready = true;
}
