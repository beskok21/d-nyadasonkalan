// "Her hapşırık öncekinden 100 kat güçlü": every frame is a pure function of t (window.__renderAt).
// The picture follows "world time" wt; during the final rewind wt runs backwards through the whole film.
import * as THREE from 'three';
import { createEnvironment, U } from './env.js';
import { Teyfik } from '../karakter/teyfik.js';
import { part, toon, exprAt, talkAt, blinkAmount, clamp, smooth, inOut, outBack } from '../karakter/rig.js';
import { buildWorld, updateWorld, buildShatterBall, rnd } from './world.js';

const W_ = 1080, H_ = 1920, END_CARD = 73.9, REW0 = 70.0, REW1 = 73.6, TOTAL = 75.3;
const LINES = await (await fetch('/hapsirik/timeline_lines.json')).json();
const S = (i) => LINES[i].start, E = (i) => LINES[i].end;
const SN = [S(1), S(2), S(3), S(4), S(5), S(6), S(7)];        // sneeze start times (line starts)
const WT = LINES.flatMap((l) => l.words.map((w) => ({ ...w, i: l.i })));
await document.fonts.load('700 96px Pop');
const SX = 30000;
const wtOf = (t) => (t < REW0 ? t : t < REW1 ? 64 - 63.4 * inOut((t - REW0) / (REW1 - REW0)) : 0.6);

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W_ / H_, 0.05, 8000);
  const env = createEnvironment(renderer, scene, { preset: 'golden', scale: 150 });
  const W = buildWorld(scene, env);
  const fogC0 = scene.fog.color.clone(); W.sea.material.uniforms.uFog.value.copy(fogC0);

  // ---------------------------------------------------------------- characters
  const tey = new Teyfik(); scene.add(tey.group);
  const hank = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16, 3, 3), new THREE.MeshToonMaterial({ color: 0xffffff, side: THREE.DoubleSide })); hank.position.set(0, -0.2, 0.06); hank.rotation.x = 0.4; hank.visible = false; tey.rig.elbowL.add(hank);
  const cat = new THREE.Group();
  { const bd = part(new THREE.BoxGeometry(0.2, 0.17, 0.38), 0xf0933a, { ow: 0.008 }); bd.position.y = 0.17; cat.add(bd);
    const hd = part(new THREE.IcosahedronGeometry(0.1, 0), 0xf0933a, { ow: 0.008 }); hd.position.set(0, 0.28, 0.22); cat.add(hd); cat.userData.head = hd;
    const ears = []; for (const s of [1, -1]) { const ear = part(new THREE.ConeGeometry(0.035, 0.07, 4), 0xf0933a, { outline: false }); ear.position.set(0.06 * s, 0.37, 0.22); cat.add(ear); ears.push(ear); } cat.userData.ears = ears;
    for (const s of [1, -1]) { const eye = new THREE.Mesh(new THREE.CircleGeometry(0.018, 8), new THREE.MeshBasicMaterial({ color: 0x1a1a1a })); eye.position.set(0.045 * s, 0.3, 0.318); cat.add(eye); }
    const tail = part(new THREE.CylinderGeometry(0.02, 0.03, 0.34, 5), 0xf0933a, { outline: false }); tail.position.set(0, 0.3, -0.26); tail.rotation.x = -0.9; cat.add(tail); cat.userData.tail = tail; }
  scene.add(cat);
  // signature board (once, in the world) on the lawn
  const sigTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#2a2230'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#8fd3ff'; g.font = '700 64px Pop'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('@kodlumasal1', 256, 86); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const board = new THREE.Group(); { const bp = part(new THREE.BoxGeometry(0.08, 1.2, 0.08), 0x8a5a2e, { ow: 0.006 }); bp.position.y = 0.6; board.add(bp);
    const bf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.06), [toon(0x2a2230), toon(0x2a2230), toon(0x2a2230), toon(0x2a2230), new THREE.MeshToonMaterial({ map: sigTex }), toon(0x2a2230)]); bf.position.y = 1.3; bf.castShadow = true; board.add(bf); }
  board.position.set(-4.4, 0, 6.5); board.rotation.y = 0.3; scene.add(board);

  // ---------------------------------------------------------------- space scene
  const space = new THREE.Group(); space.position.set(SX, 0, 0); scene.add(space);
  const planetCol = (n, c) => { const v = Math.sin(n.x * 5.1 + 1.3) + Math.sin(n.y * 6.7 + 0.4) + Math.sin(n.z * 4.3 + 2.1) + 0.6 * Math.sin((n.x + n.z) * 11); if (Math.abs(n.y) > 0.9) c.set(0xf2f7fa); else if (v > 0.55) c.set(v > 1.4 ? 0x8a9a6a : 0x5fae5a); else c.set(v < -1.1 ? 0x1d6fa8 : 0x2f8fd0); };
  const planet = buildShatterBall(1000, 3, planetCol, 11); planet.position.set(-500, -350, -3500); space.add(planet);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff8a3a })); core.position.copy(planet.position); core.visible = false; space.add(core);
  const moon = buildShatterBall(240, 2, (n, c) => c.set(0xbab6ae).offsetHSL(0, 0, (Math.sin(n.x * 15) * Math.sin(n.y * 13)) * 0.06), 5); moon.position.set(900, 380, -2300); space.add(moon);
  const stars = (() => { const n = 1100, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const th = rnd() * 6.283, ph = Math.acos(2 * rnd() - 1); a[i * 3] = Math.sin(ph) * Math.cos(th) * 7000; a[i * 3 + 1] = Math.cos(ph) * 7000; a[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * 7000; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 26, sizeAttenuation: true, fog: false })); p.frustumCulled = false; return p; })(); space.add(stars);
  const debris = []; for (let i = 0; i < 260; i++) debris.push({ dir: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), sp: 90 + rnd() * 300, s: 2 + rnd() * 9, sp2: rnd() * 3 });
  const debG = new THREE.TetrahedronGeometry(1, 0); const debMesh = new THREE.InstancedMesh(debG, new THREE.MeshToonMaterial({ color: 0xb8a98c }), debris.length); debMesh.frustumCulled = false; space.add(debMesh);
  const eShell = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), W.shellMat.clone()); eShell.position.copy(planet.position); eShell.visible = false; space.add(eShell);

  // ---------------------------------------------------------------- shock-wave schedule (radius from the house)
  const SH = [[0, 4], [1, 9], [2, 40], [3, 260], [4, 900], [5, 2700]];
  const DUR = { 3: 2.2, 4: 2.6, 5: 4.0 }, dOf = (k) => DUR[k] ?? 1.1;
  const RK = [[0, 0]]; let prevR = 0;
  for (const [k, r] of SH) { RK.push([SN[k] + 0.1, prevR]); RK.push([SN[k] + 0.1 + dOf(k), r]); prevR = r; }
  const Rat = (t) => { if (t < RK[0][0]) return 0; for (let k = 0; k < RK.length - 1; k++) { const a = RK[k], b = RK[k + 1]; if (t >= a[0] && t < b[0]) { if (a[1] === b[1]) return a[1]; const p = clamp((t - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * (1 - Math.pow(1 - p, 2)); } } return RK[RK.length - 1][1]; };
  const shellAt = (t) => { let o = 0, rad = 0; SH.forEach(([k, r]) => { const a = SN[k] + 0.1, b = SN[k] + 0.1 + dOf(k) + 0.8; if (t >= a && t < b) { const q = (t - a) / (b - a); o = Math.sin(Math.PI * Math.min(1, q * 1.3)) ** 0.7; rad = Math.max(Rat(t), 1) * (1 + 0.04 * q); if (r < 30) o *= 0.5; } }); return { o, rad }; };
  const shakeAmp = (t) => { let a = 0; SN.forEach((ts, k) => { const d = t - ts; if (d >= -0.1 && d < 1.6) a = Math.max(a, Math.exp(-Math.max(0, d) * 2.4) * (0.3 + k * 0.13)); }); return a; };
  const sneezeK = (t) => { let k = -1; SN.forEach((ts, i) => { if (t >= ts - 0.5) k = i; }); return k; };

  // ---------------------------------------------------------------- camera shots (world time)
  const V = (x, y, z) => [x, y, z], SP = (x, y, z) => [SX + x, y, z];
  const [a1, a2, a3, a4, a5, a6, a7] = SN;
  const SHOTS = [
    [0.0, a1 - 0.1,   V(-1.15, 3.9, 2.6), V(0.9, 3.75, -1.0), 33, V(-0.7, 3.85, 2.0), V(0.9, 3.75, -1.0), 30],
    [a1 - 0.1, a1 + 3.4, V(2.5, 3.95, 2.2), V(1.25, 3.55, -0.9), 36, V(2.1, 3.9, 1.8), V(1.2, 3.55, -0.9), 33, 'cut'],
    [a1 + 3.4, a2 - 0.1, V(0.4, 3.75, 5.0), V(0.1, 3.7, -1.2), 40, V(0.5, 3.75, 4.5), V(0.1, 3.7, -1.2), 40],
    [a2 - 0.1, a2 + 2.8, V(0.4, 3.85, 1.4), V(0.0, 4.1, -2.3), 46, V(0.2, 3.95, 0.9), V(0.0, 4.15, -2.3), 44, 'cut'],
    [a2 + 2.8, a3 - 0.1, V(0.0, 3.95, 0.2), V(0.0, 3.4, -80), 46, V(0.0, 4.05, -0.7), V(0.0, 3.3, -80), 44],
    [a3 - 0.1, a3 + 3.4, V(-7.5, 3.4, 13.0), V(0.0, 4.2, -0.8), 42, V(-5.5, 5.8, 11.0), V(0.0, 4.4, -0.8), 42, 'cut'],
    [a3 + 3.4, a4 - 0.1, V(-15, 14, 27), V(0.0, 9, 0), 46, V(-17, 24, 31), V(0.0, 10, 0), 46],
    [a4 - 0.1, a4 + 3.9, V(60, 70, 95), V(0, 0, 10), 52, V(38, 96, 125), V(0, 0, 10), 52, 'cut'],
    [a4 + 3.9, a5 - 0.1, V(0, 3.0, 62), V(0, 6, 0), 46, V(0, 3.4, 56), V(0, 7, 0), 48],
    [a5 - 0.1, a5 + 4.0, V(40, 85, 330), V(0, 70, 900), 50, V(42, 112, 385), V(0, 80, 900), 50, 'cut'],
    [a5 + 4.0, a6 - 0.1, V(-70, 28, 470), V(0, 14, 560), 42, V(-52, 32, 480), V(0, 12, 560), 42],
    [a6 - 0.1, a6 + 4.4, V(0, 70, -30), V(0, -30, -1500), 58, V(0, 58, -62), V(0, -30, -1500), 58, 'cut'],
    [a6 + 4.4, a7 - 0.3, V(0, -22, -150), V(0, 30, -1200), 56, V(0, -8, -480), V(0, 30, -1200), 56, 'cut'],
    [a7 - 0.3, a7 + 3.4, SP(0.2, 1.5, 11), SP(-220, -120, -3000), 48, SP(0.4, 1.9, 7), SP(-240, -150, -3000), 46, 'cut'],
    [a7 + 3.4, a7 + 6.6, SP(-120, 160, -1500), SP(-500, -350, -3500), 52, SP(-300, 230, -2100), SP(-500, -350, -3500), 52, 'cut'],
    [a7 + 6.6, 58.4, SP(0, 900, 2600), SP(-300, -150, -3200), 54, SP(0, 1100, 3300), SP(-300, -150, -3200), 54, 'cut'],
    [58.4, 63.9, SP(1.8, 1.4, 12.5), SP(0, 0, 0), 36, SP(1.1, 0.9, 9.0), SP(0, 0, 0), 34, 'cut'],
    [63.9, 99, SP(0.5, 0.35, 2.4), SP(0, 0.15, 0), 32, SP(0.35, 0.3, 1.8), SP(0, 0.15, 0), 30, 'cut'],
  ];
  const lerp3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  function camAt(t) {
    let i = SHOTS.findIndex((s, k) => !(SHOTS[k + 1] && t >= SHOTS[k + 1][0])); if (i < 0) i = SHOTS.length - 1;
    const sh = SHOTS[i], nx = SHOTS[i + 1];
    const k = clamp((t - sh[0]) / Math.max(sh[1] - sh[0], 1e-3)), e = inOut(k) * 0.5 + k * 0.5;
    let P = lerp3(sh[2], sh[5], e), T = lerp3(sh[3], sh[6], e), F = sh[4] + (sh[7] - sh[4]) * k;
    if (nx && nx[8] !== 'cut' && t > sh[1] - 0.55 && t < sh[1]) { const f = smooth((t - (sh[1] - 0.55)) / 0.55); P = lerp3(P, nx[2], f); T = lerp3(T, nx[3], f); F = F + (nx[4] - F) * f; }
    return { P, T, F };
  }
  const inSpace = (t) => t >= a7 - 0.3 && t < 70.5;

  // ---------------------------------------------------------------- Teyfik / cat / props per frame
  const TE = [[0, 'curious'], [a1 - 0.5, 'troubled'], [a1 + 0.3, 'surprised'], [a1 + 1.8, 'curious'], [a2 - 0.5, 'troubled'], [a2 + 0.3, 'surprised'], [a3 - 0.5, 'troubled'], [a3 + 0.3, 'horror'], [a4 - 0.5, 'troubled'], [a4 + 0.3, 'horror'], [a5 - 0.5, 'troubled'], [a5 + 0.3, 'horror'], [a6 - 0.5, 'troubled'], [a6 + 0.3, 'horror'], [a7 - 0.5, 'troubled'], [a7 + 0.3, 'horror'], [a7 + 3.0, 'surprised'], [S(8) - 0.8, 'understood'], [S(8) + 2.0, 'happy']];
  const lerpA = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  const SEAT = [0.8, 2.7, -1.0];
  function sneezeEnv(t) {   // anticipation (head back, squint) -> snap forward -> settle
    let ant = 0, snap = 0, amp = 0;
    SN.forEach((ts, k) => { const a = clamp((t - (ts - 0.55)) / 0.5); const s = clamp((t - ts) / 0.22), rel = clamp((t - ts - 0.22) / 0.9); if (t >= ts - 0.55 && t < ts + 1.2) { ant = Math.max(ant, a * (1 - smooth(s))); snap = Math.max(snap, smooth(s) * (1 - smooth(rel))); amp = Math.max(amp, 0.55 + 0.07 * k); } });
    // line 0: two small "hap..." nods
    const hp = Math.max(0, Math.sin(clamp((t - 0.7) / 0.6) * Math.PI)) * (t < 1.4 ? 1 : 0) * 0.6 + Math.max(0, Math.sin(clamp((t - 1.5) / 0.6) * Math.PI)) * (t >= 1.5 && t < 2.2 ? 1 : 0) * 0.8;
    return { ant: Math.max(ant, hp), snap, amp: amp || 0.55 };
  }
  function stepChars(t, wt) {
    const R = Rat(t);
    const env_ = sneezeEnv(t), spc = inSpace(t);
    const tt = talkAt(WT, wt < REW0 ? wt : -9);
    const typing = 0;
    const calm = smooth((t - (S(8) - 0.3)) / 0.5) * (1 - smooth((t - REW0 + 0.2) / 0.3));
    let armL = [0.35, 0.18, 0.5], armR = [0.4, 0.18, 0.5];
    // at the desk: hands on the table; when sneezing: hand to nose / flung out
    armL = lerpA(armL, [1.5, 0.25, 1.1], 0.7); armR = lerpA(armR, [1.4, 0.25, 1.1], 0.7);
    armR = lerpA(armR, [1.0, 0.2, 2.2], env_.ant * 0.8);
    armL = lerpA(armL, [0.4, 1.2, 0.5], env_.snap * 0.9); armR = lerpA(armR, [0.4, 1.2, 0.5], env_.snap * 0.9);
    const nod = -0.34 * env_.ant + 0.55 * env_.snap * env_.amp, lean = -0.12 * env_.ant + 0.22 * env_.snap * env_.amp;
    const blink = Math.max(env_.snap > 0.2 ? 1 : 0, 0.5 * env_.ant, blinkAmount(t, 3));
    const shout = Math.max(0, Math.min(1, (SN.reduce((m, ts) => Math.max(m, smooth((t - ts + 0.05) / 0.1) * (1 - smooth((t - ts - 0.9) / 0.5))), 0))));
    if (!spc) {
      tey.group.rotation.x = 0; tey.group.rotation.z = 0;
      tey.setPose({ t, pos: SEAT, rotY: 0.95 - 0.35 * env_.snap, sit: 1, expr: exprAt(TE, wt), talk: tt, blink, armL, armR, look: [-0.3 + 0.2 * env_.snap, 0], lean, nod, sway: 0.008 * Math.sin(t * 1.3) });
    } else {
      // floating in space: slow tumble, limbs loose; at the end a handkerchief wipe
      const f = t - (a7 - 0.3), wipe = smooth((t - 64.6) / 0.5) * (1 - smooth((t - 69.2) / 0.5));
      const spin = 0.3 * Math.sin(f * 0.5);
      tey.setPose({ t, pos: [SX, 0.0 + 0.08 * Math.sin(f * 0.8) - 0.55, 0], rotY: 0.5 * Math.sin(f * 0.35) - 0.2 * calm, walkAmt: 0, expr: exprAt(TE, wt), talk: tt, blink: blinkAmount(t, 3),
        legL: [0.5, 0.6], legR: [0.2, 0.5], armL: lerpA([0.7, 0.9, 0.5], [1.85, 0.35, 2.45 + 0.12 * Math.sin(t * 9)], wipe), armR: [0.6, 0.8, 0.4], look: [0, 0], nod: 0.05, sway: 0.03 * Math.sin(f * 0.7) });
      tey.group.rotation.x = 0.35 * spin * (1 - wipe) + 0.1; tey.group.rotation.z = 0.25 * Math.sin(f * 0.4 + 1) * (1 - wipe);
      hank.visible = t > 64.4 && t < 69.8;
    }
    if (!spc) hank.visible = false;
    // ---- cat reacts to each sneeze, gets flung at the third
    const k = sneezeK(t);
    let hop = 0; SN.forEach((ts, i) => { const d = t - ts; if (d >= 0 && d < 0.7) hop = Math.max(hop, Math.sin((d / 0.7) * Math.PI) * (0.12 + 0.03 * i)); });
    const fp = clamp((t - (a3 + 0.45)) / 3.2);
    const flung = fp > 0;
    cat.position.set(-0.9 - 9 * fp, 2.72 + hop * (flung ? 0 : 1) + 24 * Math.sin(Math.PI * fp) ** 0.8 * (fp < 1 ? 1 : 0), -0.1 + 16 * fp);
    cat.rotation.set(flung ? fp * 9 : 0, flung ? fp * 6 : 0.7, flung ? fp * 11 : 0);
    cat.visible = !(t > a3 + 0.45 + 3.2) && !(t > a4 + 0.5) && !spc;
    const squash = 1 + (flung ? 0 : 0.0); cat.scale.set(1, flung ? 1 : 1 - 0.0, 1);
    const earsDown = clamp((k >= 0 ? 1 : 0) * (1 - smooth((t - (k >= 0 ? SN[k] : 0) - 0.9) / 0.5)) * (k >= 0 && t - SN[k] > -0.2 ? 1 : 0));
    cat.userData.ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * (0.2 + 1.0 * earsDown); }); cat.userData.tail.rotation.z = 0.35 * Math.sin(t * 3) * (1 - earsDown);
    cat.userData.head.rotation.y = 0.4 * Math.sin(t * 0.8) * (1 - earsDown);
    // ---- house parts
    const am = shakeAmp(t) * (t < a5 + 0.4 ? 1 : 0.1);
    W.house.position.set(0.012 * am * Math.sin(t * 61), 0.01 * am * Math.sin(t * 47), 0);
    const rp = clamp((t - (a3 + 0.3)) / 1.9);
    W.roof.visible = rp < 1; W.ceil.visible = rp < 1; W.roof.position.set(11 * rp, 5.2 + 40 * rp * rp, -0.8 - 8 * rp); W.roof.rotation.set(1.1 * rp, 0.4 * rp, 2.4 * rp);
    W.tiles.forEach((tl, i) => { const u = tl.userData, s = t - (a3 + 0.25 + (i % 8) * 0.04); if (s > 0 && s < 4) { tl.visible = true; const x = Math.cos(u.a) * (u.r + u.v * s * 0.6), z = -0.8 + Math.sin(u.a) * (u.r * 0.6 + u.v * s * 0.5) ; tl.position.set(x, 5.2 + u.up * s - 5.5 * s * s, z); tl.rotation.set(s * 4 + u.sp, s * 3, s * 5); } else tl.visible = false; });
    const pp = clamp((t - (a2 + 0.1)) / 0.7);
    W.poster.position.set(-1.75 + 0.2 * pp, t > a2 + 0.1 ? 4.2 - 1.3 * pp * pp : 4.2, -2.17 + 0.2 * pp); W.poster.rotation.z = 1.1 * pp;
    const wf = clamp((t - (a4 + 0.5)) / 1.2);
    W.walls.forEach((w) => { w.scale.y = Math.max(0.001, 1 - wf); w.visible = wf < 1; });
    // candle: lit until the first sneeze lands; smoke curls up afterwards
    const lit = t < a1 + 0.12; W.flame.visible = lit; W.flame2.visible = lit; W.candleLight.intensity = lit ? 3.2 * (0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 17)) * (1 - 0.8 * clamp((t - a1 + 0.5) / 0.6)) : 0;
    const flick = 1 + 0.18 * Math.sin(t * 25) + (t > a1 - 0.5 && t < a1 + 0.12 ? 0.5 * Math.sin(t * 40) : 0); W.flame.scale.set(1, flick, 1); W.flame.position.x = 0.01 * Math.sin(t * 13);
    W.smoke.forEach((s, i) => { const u = t - (a1 + 0.12) - i * 0.18; if (u > 0 && u < 5) { s.visible = true; const y = 0.28 + 0.26 * u, x = 0.07 * Math.sin(u * 3 + i) * (1 + u * 0.4); s.position.set(-0.1 + 1.75 + x, 2.7 + 0.78 + y, -1.0 + 0.2 + 0.05 * Math.cos(u * 2.6)); s.scale.setScalar(1 + u * 1.6); s.material.opacity = 0.35 * Math.min(1, u / 0.4) * (1 - u / 5); } else s.visible = false; });
    // curtains: gentle breeze, then stormy flutter, then torn off and flying out the window
    const storm = clamp(smooth((t - (a2 - 0.1)) / 0.4)), gone = clamp((t - (a2 + 0.9)) / 1.5);
    W.curtains.forEach((c) => {
      const u = c.userData, pa = c.geometry.attributes.position; const sd = u.sd;
      const amp = 0.04 + 0.5 * storm * (1 - gone * 0.3);
      for (let i = 0; i < pa.count; i++) { const bx = u.base[i * 3], by = u.base[i * 3 + 1]; const h = -by / 1.7; pa.setXYZ(i, bx + amp * 0.25 * h * Math.sin(t * 9 + h * 5 + sd), by + (storm > 0.01 ? 0.05 * Math.sin(t * 11 + bx * 6) * storm : 0), amp * h * (0.8 + Math.sin(t * 7 + h * 6 + bx * 9 + sd * 2) * 0.6)); }
      pa.needsUpdate = true; c.geometry.computeVertexNormals();
      const open = 0.55 + 0.0 * gone; // pulled to the sides
      c.position.set(sd * (0.95 - (0.0)) + sd * 0.0 + (sd > 0 ? 0.0 : 0.0) + gone * sd * 3.0 * (1.0), 4.88 + gone * 4.0 * (1.0 + 0.0 * sd), -2.12 - gone * 9 + gone * gone * 0);
      c.rotation.set(gone * 1.2 * sd, gone * 2.0 * sd, gone * 2.6 * sd); c.visible = gone < 1;
      if (gone <= 0) { c.position.set(sd * 0.95, 4.88, -2.12); c.rotation.set(0, 0, 0); }
    });
    W.shafts.forEach((s, i) => { s.material.opacity = (0.09 + 0.03 * Math.sin(t * 0.7 + i)) * (1 - smooth((t - a3) / 0.6)) * (t < a4 ? 1 : 0); s.visible = s.material.opacity > 0.003; });
    const dp = W.dust.geometry.attributes.position, b = W.dust.userData.base; for (let i = 0; i < dp.count; i++) { dp.setXYZ(i, b[i * 3] + 0.12 * Math.sin(t * 0.4 + i), b[i * 3 + 1] + 0.1 * Math.sin(t * 0.3 + i * 2.1), b[i * 3 + 2] + 0.1 * Math.cos(t * 0.35 + i)); } dp.needsUpdate = true; W.dust.visible = t < a3 + 0.6;
    W.screen && (W.screen.visible = false);
    return R;
  }

  // ---------------------------------------------------------------- overlay
  const $ = (id) => document.getElementById(id);
  const chipEl = $('chip'), subEl = $('sub'), flash = $('flash'), card = $('card'), canvas = $('gl'), sig = $('sig'), mulEl = $('mult'), pctEl = $('pct'), cap = $('cap');
  const RED = '#ff5a5a', YEL = '#ffd23f', BLU = '#6cc4ff';
  const MULT = ['×1', '×100', '×10.000', '×1 MİLYON', '×100 MİLYON', '×10 MİLYAR', '×1 TRİLYON'], PCT = [100, 99, 95, 80, 55, 25, 0];
  const CHIPS = [[0.1, 3.0, 'HER HAPŞIRIK ÖNCEKİNDEN<br>100 KAT GÜÇLÜ', YEL], [a1 + 0.35, a2 - 0.2, '×1 · MUM SÖNDÜ', YEL], [a2 + 0.35, a3 - 0.2, '×100 · PERDE GİTTİ', RED], [a3 + 0.35, a4 - 0.2, '×10.000 · ÇATI GİTTİ', RED], [a4 + 0.35, a5 - 0.2, '×1 MİLYON · MAHALLE GİTTİ', RED],
    [a5 + 0.35, a6 - 0.2, '×100 MİLYON · ŞEHİR GİTTİ', RED], [a6 + 0.35, a7 - 0.4, '×10 MİLYAR · OKYANUS İKİYE AYRILDI', RED], [a7 + 0.4, 58.3, '×1 TRİLYON · GEZEGEN GİTTİ', RED], [58.8, 63.6, 'UZAYDA SESSİZLİK', BLU], [REW0 + 0.1, REW1, 'ZAMAN GERİ SARILIYOR', BLU]];
  const FLASH_T = [a1 - 0.1, a2 - 0.1, a3 - 0.1, a4 - 0.1, a5 - 0.1, a6 - 0.1, a6 + 4.4, a7 - 0.3, a7 + 3.4, a7 + 6.6, 58.4, 63.9];
  const norm = (w) => w.toLowerCase().replace(/[^a-zçğıöşüâîû]/g, '');
  const chunks = [];
  for (const L of LINES) { let cur = []; L.words.forEach((w, i) => { cur.push(w); if (i === L.words.length - 1 || /[.,?!]$/.test(w.w) || cur.length >= 2) { chunks.push(Object.assign(cur, { sneeze: /ha[pç]/i.test(L.text) && L.i > 0 && L.i < 8 })); cur = []; } }); }
  chunks.forEach((c, k) => { c.start = c[0].s; const nx = chunks[k + 1]; c.end = Math.min(nx ? nx[0].s : 999, c[c.length - 1].e + 0.9); });
  function overlay(t, wt) {
    const sk = (() => { let k = 0; SN.forEach((ts, i) => { if (wt >= ts + 0.3) k = i + 1; }); return k; })();
    const mi = Math.max(0, sk - 1), pi = Math.max(0, sk - 1);
    const mtxt = MULT[mi]; if (mulEl.textContent !== mtxt) mulEl.textContent = mtxt;
    const since = sk > 1 ? wt - (SN[sk - 1] + 0.3) : 9; mulEl.style.setProperty('--s', 1 + 0.35 * (1 - smooth(since / 0.35)));
    mulEl.style.fontSize = mtxt.length > 8 ? '70px' : '96px';
    const pv = PCT[pi]; pctEl.textContent = '%' + pv; pctEl.style.color = pv < 60 ? '#ff4b4b' : pv < 99 ? '#ffb347' : '#59e08a';
    const ch = CHIPS.find((c) => t >= c[0] && t < c[1]);
    if (ch) { const a = clamp((t - ch[0]) / 0.18), bb = clamp((ch[1] - t) / 0.18); chipEl.innerHTML = ch[2]; chipEl.style.setProperty('--c', ch[3]); chipEl.style.setProperty('--o', Math.min(a, bb)); chipEl.style.setProperty('--s', 0.88 + 0.12 * outBack(a)); } else chipEl.style.setProperty('--o', 0);
    const rewinding = t >= REW0 && t < REW1;
    const fl = FLASH_T.reduce((m, f) => Math.max(m, 1 - Math.abs(wt - f) / 0.1), 0);
    const sneezeFlash = SN.reduce((m, ts) => Math.max(m, 0.55 * Math.max(0, 1 - Math.abs(t - (ts + 0.12)) / 0.09)), 0);
    flash.style.setProperty('--o', rewinding ? Math.min(0.5, fl) : Math.max(fl, sneezeFlash));
    const c = t < REW0 ? chunks.find((q) => t >= q.start - 0.02 && t < q.end) : null;
    if (c) { subEl.innerHTML = c.map((w) => { const act = t >= w.s; return `<span style="color:${c.sneeze ? YEL : '#fff'};opacity:${act ? 1 : 0.4};--s:${act ? (c.sneeze ? 1.12 : 1) : 0.92}">${w.w.replace(/[.,]$/, '').toLocaleUpperCase('tr')}</span>`; }).join(' '); } else subEl.innerHTML = '';
    subEl.style.fontSize = '96px'; if (subEl.scrollWidth > 900) subEl.style.fontSize = Math.floor(96 * 900 / subEl.scrollWidth) + 'px';
    sig.style.opacity = t < END_CARD ? 1 : 0;
  }

  // ---------------------------------------------------------------- frame
  const tmpT = new THREE.Vector3(), tmpC = new THREE.Color();
  function renderAt(tr) {
    const t0 = Math.max(0, Math.min(tr, TOTAL - 0.001)); const wt = wtOf(t0); const t = wt;
    if (t0 >= END_CARD) {
      card.style.display = 'block'; canvas.style.visibility = 'hidden'; chipEl.style.setProperty('--o', 0); subEl.innerHTML = ''; sig.style.opacity = 0; flash.style.setProperty('--o', 0); $('mw').style.display = 'none'; $('wd').style.display = 'none'; $('part').style.display = 'none';
      const a = clamp((t0 - END_CARD) / 0.3); $('b1').style.transform = `scale(${0.9 + 0.1 * outBack(a)})`; $('b2').style.transform = `scale(${0.9 + 0.1 * outBack(clamp((t0 - END_CARD - 0.12) / 0.3))})`; return;
    }
    card.style.display = 'none'; canvas.style.visibility = 'visible'; $('mw').style.display = ''; $('wd').style.display = ''; $('part').style.display = '';
    U.uTime.value = t;
    const R = stepChars(t, wt), sp = inSpace(t);
    const sneezeNow = t >= a6 + 0.1 ? clamp((R - 250) / 2400) : 0;
    updateWorld(W, R, t, { crowdN: 0, split: clamp((t - (a6 + 0.25)) / 1.8) * (t < a7 - 0.2 ? 1 : 1) });
    // fish: flung up by the water wall
    const fm = new THREE.Matrix4(), fq = new THREE.Quaternion(), fe = new THREE.Euler(), fp = new THREE.Vector3(), fs = new THREE.Vector3();
    W.fishData.forEach((f, i) => { const s = t - (a6 + 0.35 + (i % 20) * 0.07); const go = s > 0; const vy = 28 + (i % 7) * 7; const y = go ? Math.max(-88, -26 + vy * s - 12 * s * s) : -30; fp.set(f.x * (go ? 1 + 0.2 * s : 1), y, f.z + (go ? 8 * s : 0)); fe.set(go ? Math.cos(s * 3) * 1.2 : 0, f.ry, go ? s * 6 : 0); fq.setFromEuler(fe); fs.setScalar(go ? f.s : 0.001); fm.compose(fp, fq, fs); W.fish.setMatrixAt(i, fm); });
    W.fish.instanceMatrix.needsUpdate = true; if (W.fish.instanceColor) W.fish.instanceColor.needsUpdate = true;
    W.gullData.forEach((g, i) => { const ang = t * g.sp + g.ph; const fly = clamp((t - a2) / 4); fp.set(g.x + Math.sin(ang) * 60 + fly * g.x * 3, g.y + Math.sin(t * 2 + i) * 2 + fly * 90, g.z + Math.cos(ang) * 40 - fly * 200); fe.set(0, ang + 1.6, 0.3 * Math.sin(t * 6 + i)); fq.setFromEuler(fe); fs.setScalar(3 * (1 - (t > a5 ? 1 : 0))); fm.compose(fp, fq, fs); W.gulls.setMatrixAt(i, fm); }); W.gulls.instanceMatrix.needsUpdate = true;
    // bridge ripples when the wave passes z~560
    W.bridge.forEach((s, i) => { const pass = clamp((R - 540) / 120), amp = pass * (1 - smooth((R - 1200) / 200)); s.position.y = 1.4 + amp * 5 * Math.sin(t * 7 - i * 0.7); s.rotation.x = amp * 0.3 * Math.sin(t * 7 - i * 0.7 + 1); });
    // shell
    const sh = shellAt(t); W.shell.visible = sh.o > 0.01 && !sp; W.shellMat.uniforms.uO.value = sh.o; W.shell.scale.setScalar(Math.max(sh.rad, 0.01)); W.shell.position.set(0, 1.5, -0.8);
    // space: planet shatters from a7+0.3; moon follows; debris scatter
    const pp = clamp((t - (a7 + 0.3)) / 6.0), mp = clamp((t - (a7 + 1.6)) / 4.0);
    planet.material.uniforms.uP.value = pp; moon.material.uniforms.uP.value = mp; core.visible = pp > 0.02 && pp < 1; core.scale.setScalar(60 + 340 * Math.min(1, pp * 1.4)); core.material.transparent = true; core.material.opacity = 1 - smooth((pp - 0.45) / 0.45); core.material.color.setHex(pp > 0.5 ? 0xffd27a : 0xff8a3a);
    { const sRing = clamp((t - (a7 + 0.3)) / 3.5); eShell.visible = sRing > 0 && sRing < 1; eShell.material.uniforms.uO.value = Math.sin(Math.PI * sRing) ** 0.7; eShell.scale.setScalar(1000 * (1.0 + 5 * sRing)); }
    const dpm = new THREE.Matrix4(); debris.forEach((d, i) => { const s = Math.max(0, t - (a7 + 0.4)); fp.copy(d.dir).multiplyScalar(d.sp * s * (0.6 + 0.4 * Math.exp(-s * 0.2))).add(planet.position); fe.set(s * d.sp2, s * 0.7, 0); fq.setFromEuler(fe); fs.setScalar(s > 0 ? d.s : 0.001); dpm.compose(fp, fq, fs); debMesh.setMatrixAt(i, dpm); }); debMesh.instanceMatrix.needsUpdate = true;
    space.visible = sp; W.group.visible = !sp; tey.group.visible = true; cat.visible = cat.visible && !sp;
    const home = !sp; board.visible = home;
    // fog and sky
    scene.fog = sp ? null : (scene.fog || new THREE.FogExp2(fogC0, 0.001));
    const cam = camAt(t), wide = cam.P[1] > 25 || Math.abs(cam.P[2]) > 200 || cam.P[1] < -5;
    if (!sp) { scene.fog.density = wide ? 0.00013 : 0.0016; scene.fog.color.copy(fogC0); W.sea.material.uniforms.uFogD.value = wide ? 0.00018 : 0.0014; }
    renderer.setClearColor(sp ? 0x02030c : 0xf0c9a2, 1);
    // camera + shake
    const { P, T, F } = cam; const am = shakeAmp(t) * (sp ? 0 : 1);
    camera.position.set(P[0] + 0.035 * am * Math.sin(t * 53) + 0.012 * Math.sin(t * 0.7), P[1] + 0.035 * am * Math.cos(t * 47), P[2]);
    camera.fov = F; camera.updateProjectionMatrix(); camera.lookAt(T[0], T[1], T[2]);
    const focus = tmpT.set(T[0], Math.min(T[1], 4), T[2]); env.update(camera, sp ? tmpT.set(0, 0, 0) : focus);
    renderer.render(scene, camera);
    overlay(t0, wt);
  }
  window.__dbg = camAt; window.__renderAt = renderAt; window.__recordFrame = renderAt;
  const still = params.get('still'); renderAt(still !== null ? parseFloat(still) : 0);
  window.__ready = true;
}
