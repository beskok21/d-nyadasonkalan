// Pisa tower film: every frame is a pure function of t (window.__renderAt / __recordFrame).
import * as THREE from 'three';
import { createEnvironment, PRESETS, U } from './env.js';
import { Teyfik } from '../karakter/teyfik.js';
import { Engineer } from '../karakter/engineer.js';
import { part, toon, track, exprAt, talkAt, blinkAmount, clamp, smooth, inOut, outBack, antic, EXPR, mixExpr } from '../karakter/rig.js';
import { buildPiazza, buildTower, buildMaquette, MQ, FLOOR_H } from './world.js';

const W = 1080, H = 1920, END_CARD = 58.5;
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- timing data
const LINES = await (await fetch('/pisa/timeline_lines.json')).json();
const OLD_SLOTS = await (await fetch('/pisa/old_slots.json')).json();
const WARP = LINES.map((l, i) => [l.start, OLD_SLOTS[i]]);
WARP.push([LINES[LINES.length - 1].end, 58.244]);
// new speech time -> time in which the visual timeline was designed (anchors: line starts); slope 1 outside
const warp = (t) => { if (t <= WARP[0][0]) return t - WARP[0][0] + WARP[0][1]; for (let i = 1; i < WARP.length; i++) { if (t <= WARP[i][0]) { const [a0, v0] = WARP[i - 1], [a1, v1] = WARP[i]; return v0 + (v1 - v0) * (t - a0) / Math.max(a1 - a0, 1e-6); } } const l = WARP[WARP.length - 1]; return l[1] + (t - l[0]); };
const wordsOf = (sp) => LINES.filter((l) => l.sp === sp).flatMap((l) => l.words);
const WT = wordsOf('T'), WM = wordsOf('M');
const lineT = (i) => LINES[i];
await document.fonts.load('700 96px Pop');

// ---------------------------------------------------------------- scene
PRESETS.tuscan = { skyEl: 20, el: 13, az: 238, sunI: 3.3, sunC: '#ffc890', hemiS: '#bcd4ff', hemiG: '#7a6a52', hemiI: 1.0, envI: 0.9,
  turb: 2.4, ray: 1.5, mie: 0.004, mieG: 0.8, fogC: '#d3e1f1', fogD: 0.0022, exp: 0.72, night: 0, cloudLit: '#ffffff', cloudShade: '#b9c6d9', cloudA: 0.5 };

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 3000);
  const env = createEnvironment(renderer, scene, { preset: 'tuscan', scale: 120 });
  scene.add(buildPiazza());

  // real-scale tower in the distance
  const real = buildTower(true, 0.22);
  const realPivot = new THREE.Group(); realPivot.position.set(-30, 0, -65); realPivot.rotation.z = -5.2 * D2R; realPivot.add(real.root); scene.add(realPivot);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 11, 1.4, 24), new THREE.MeshToonMaterial({ color: 0xd9ceb4 })); foot.position.set(-30, -0.5, -65); foot.receiveShadow = true; scene.add(foot);

  // maquette
  const mq = buildMaquette(); scene.add(mq.group);
  const MQ_POS = new THREE.Vector3(0.0, 98 * MQ, -1.0); mq.group.position.copy(MQ_POS);

  // characters
  const tey = new Teyfik(); const eng = new Engineer(); scene.add(tey.group, eng.group);

  // boxes for the "rule" demo
  const boxes = [];
  for (let k = 0; k < 5; k++) { const b = part(new THREE.BoxGeometry(0.26, 0.26, 0.26), [0xe98a3d, 0x6fb7e8, 0xf2c230, 0xd96a6a, 0x7ac27a][k], { ow: 0.007 }); b.visible = false; scene.add(b); boxes.push(b); }

  // info board with the signature, once, in the world
  const sigTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#1b2340'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#8fd3ff'; g.font = '700 64px Pop'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('@kodlumasal1', 256, 86); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const board = new THREE.Group();
  const bp = part(new THREE.BoxGeometry(0.05, 0.7, 0.05), 0x8a5a2e, { ow: 0.005 }); bp.position.y = 0.35; board.add(bp);
  const bf = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.04), [toon(0x1b2340), toon(0x1b2340), toon(0x1b2340), toon(0x1b2340), new THREE.MeshToonMaterial({ map: sigTex }), toon(0x1b2340)]); bf.position.y = 0.72; bf.castShadow = true; board.add(bf);
  board.position.set(2.0, 0, 0.35); board.rotation.y = -0.5; scene.add(board);

  // dust motes
  const dustN = 90, dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { dp[i * 3] = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 8; dp[i * 3 + 1] = Math.abs(Math.sin(i * 7.3) * 4); dp[i * 3 + 2] = (Math.sin(i * 3.1) * 15) - 2; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xfff3d6, size: 0.035, transparent: true, opacity: 0.55 })); dust.userData.noAO = true; scene.add(dust);

  // ------------------------------------------------------------ camera shots (t, pos, target, fov)
  const REAL = [-22, 10, -65];
  const SHOTS = [
    [0.0,  [0.55, 0.80, 5.6], REAL, 38],
    [3.3,  [0.45, 0.95, 6.0], [-24, 16, -65], 38],
    [4.9,  [0.00, 1.70, 8.2], [0.0, 1.55, -1.0], 38],
    [6.0,  [0.00, 1.20, 5.4], [0.0, 0.90, 0.3], 38],
    [8.8,  [0.10, 1.10, 5.0], [0.1, 0.85, 0.4], 38],
    [11.6, [0.00, 1.70, 8.2], [0.0, 1.55, -1.0], 38],
    [12.4, [0.60, 1.70, 8.0], [0.0, 1.60, -1.0], 38],
    [18.5, [-0.50, 1.80, 7.4], [0.0, 1.50, -1.0], 38],
    [22.2, [0.00, 2.00, 6.4], [0.0, 2.00, -1.0], 38],
    [26.0, [0.10, 2.10, 6.9], [0.0, 2.05, -1.0], 38],
    [34.0, [0.20, 2.10, 6.9], [0.0, 2.00, -1.0], 38],
    [40.0, [0.50, 1.90, 6.2], [0.1, 2.00, -1.0], 38],
    [42.4, [-0.20, 1.70, 4.8], [-0.15, 1.90, -1.0], 38],
    [47.0, [-0.45, 1.70, 4.2], [-0.30, 1.75, -1.0], 38],
    [51.8, [0.10, 2.40, 5.4], [0.05, 2.55, -1.0], 38],
    [54.4, [0.30, 2.30, 7.0], [0.0, 2.30, -1.0], 38],
    [57.4, [0.55, 0.80, 5.6], REAL, 38],
    [58.5, [0.55, 0.80, 5.6], REAL, 38],
  ];
  const CAM_EASE = SHOTS.map(() => 'io');
  const camAt = (t) => {
    const P = track(SHOTS.map(([tt, p]) => [tt, p, 'io']), t);
    const T = track(SHOTS.map(([tt, , g]) => [tt, g, 'io']), t);
    const F = track(SHOTS.map(([tt, , , f]) => [tt, f, 'io']), t);
    return { P, T, F };
  };

  // ------------------------------------------------------------ expressions
  const TEXPR = [[0, 'curious'], [1.5, 'surprised'], [3.0, 'neutral'], [3.9, 'suspicious'], [6.1, 'happy'], [9.5, 'horror'], [10.6, 'troubled'], [11.9, 'curious'], [15.0, 'understood'], [19.2, 'surprised'], [22.0, 'curious'], [27.0, 'suspicious'], [29.2, 'curious'], [33.0, 'understood'], [38.5, 'surprised'], [41.5, 'troubled'], [46.9, 'suspicious'], [49.5, 'surprised'], [51.6, 'understood'], [53.4, 'horror'], [54.2, 'happy'], [58.0, 'neutral']];
  const MEXPR = [[0, 'neutral'], [3.7, 'neutral'], [6.0, 'suspicious'], [8.9, 'happy'], [11.8, 'neutral'], [15.0, 'happy'], [19.0, 'neutral'], [22.6, 'happy'], [27.0, 'neutral'], [29.4, 'happy'], [38.6, 'neutral'], [42.6, 'troubled'], [47.0, 'neutral'], [49.7, 'happy'], [54.0, 'neutral']];

  // ------------------------------------------------------------ helpers for gestures
  const bump = (words, t, lag = 0) => { // stress pulse on each word start
    let v = 0; for (const w of words) { const d = t - (w.s - 0.06) - lag; if (d >= 0 && d < 0.4) v = Math.max(v, Math.sin((d / 0.4) * Math.PI)); } return v;
  };
  const during = (t, a, b, f = 0.25) => smooth((t - a) / f) * (1 - smooth((t - b) / f));
  const lerp3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);

  // ------------------------------------------------------------ state per frame
  function stepChars(t, tr = t) {
    // ---- walking paths
    const TX0 = -0.95, MX = 0.95;
    // Teyfik: stands, takes a step toward the boxes at 6.0, returns at 11.4
    const tx = track([[0, TX0], [5.8, TX0], [6.5, -0.62, 'io'], [11.2, -0.62], [12.0, TX0, 'io']], t);
    const tz = track([[0, 0], [5.8, 0], [6.5, 0.45, 'io'], [11.2, 0.45], [12.0, 0, 'io']], t);
    const twalk = (Math.abs(tx - TX0) > 0.001 && (t < 6.6 || (t > 11.1 && t < 12.1))) ? 1 : 0;
    const tdist = track([[0, 0], [6.5, 1.0], [11.2, 1.0], [12.0, 2.0]], t);
    // Muhendis: enters from the right at 2.9-4.2, leaves at 55.0-56.8
    const enter = clamp((t - 2.9) / 1.4), leave = clamp((t - 55.1) / 1.7);
    const mx = leave > 0 ? MX + 3.6 * smooth(leave) : MX + 3.8 * (1 - smooth(enter));
    const mwalk = (enter > 0 && enter < 1) || (leave > 0 && leave < 1) ? 1 : 0;
    const mdist = (enter > 0 && enter < 1 ? enter : 0) * 3.8 + (leave > 0 ? leave * 3.6 : 0);
    // ---- facing
    const tFace = track([[0, 0.12], [3.0, 0.12], [3.9, 0.55], [6.0, 0.35], [9.0, 0.2], [12.0, 0.5], [54.0, 0.5], [55.5, 0.12]], t);
    const mFace = leave > 0 ? 1.45 : (enter < 1 ? -1.2 : track([[4.2, -0.7], [6.0, -0.4], [9.0, -0.3], [12.0, -0.5], [54.0, -0.5]], t));
    const phT = tdist * 4.6, phM = mdist * 4.6;
    // ---- Teyfik
    const tTalk = talkAt(WT, tr);
    const tb = bump(WT, tr);
    const sp = (l) => LINES[l];
    let armL = [0.05 + 0.1 * tb, 0.12, 0.25], armR = [0.05, 0.12, 0.25];
    const look = [0, 0];
    let lean = 0, hop = 0, squash = 0, nod = 0;
    // 0: points at the tower while saying "düşecek"
    const p0 = during(t, 0.55, 2.4); armL = lerp3(armL, [1.65, 0.55, 0.0], p0 * (1 - during(t, 2.8, 3.0)));
    // look at camera at start, at engineer when he talks
    const yawToM = track([[0, 0], [3.7, 0], [4.3, 0.55], [12, 0.55], [54, 0.55], [55.5, 0]], t);
    look[0] = yawToM * 0.8 * (1 - during(t, 0.0, 3.4, 0.2)) + 0.0;
    // boxes: arms build
    const stack = during(t, 6.4, 8.7, 0.2);
    armR = lerp3(armR, [0.9 + 0.5 * Math.sin(t * 6), 0.3, 1.0], stack);
    // line-specific
    armL = lerp3(armL, [1.5, 0.25, 0.1], during(t, 12.1, 13.6));                   // points at maquette
    armL = lerp3(armL, [1.5, 0.25, 0.1], during(t, 19.2, 21.0));                   // "on dört bin beş yüz ton" point
    armL = lerp3(armL, [0.4, 1.0, 1.7], during(t, 27.0, 28.9));                    // shrug-ish question
    armR = lerp3(armR, [0.4, 1.0, 1.7], during(t, 27.0, 28.9));
    armL = lerp3(armL, [1.5, 0.3, 0.1], during(t, 38.7, 40.4));
    armL = lerp3(armL, [1.3, 0.3, 0.2], during(t, 47.0, 48.6));
    armL = lerp3(armL, [0.3, 1.5, 0.2], during(t, 53.5, 54.1)); armR = lerp3(armR, [0.3, 1.5, 0.2], during(t, 53.5, 54.1)); // vay be
    armL = lerp3(armL, [0.5, 0.8, 1.5], during(t, 55.3, 58.1)); armR = lerp3(armR, [0.2, 0.6, 1.2], during(t, 55.5, 58.1)); // final shrug
    hop = 0.16 * Math.sin(clamp((t - 53.5) / 0.5) * Math.PI) * (t > 53.4 && t < 54.1 ? 1 : 0);
    squash = hop > 0 ? -0.05 * Math.sin(clamp((t - 53.5) / 0.5) * Math.PI) : 0;
    // box collapse reaction: step back & flinch
    const flinch = during(t, 9.7, 10.7, 0.12); lean -= 0.14 * flinch; armR = lerp3(armR, [0.5, 1.2, 0.5], flinch); armL = lerp3(armL, [0.5, 1.2, 0.5], flinch);
    nod += 0.12 * Math.sin(clamp((t - 33.0) / 0.6) * Math.PI) * (t > 33 && t < 33.7 ? 1 : 0);   // "anladım" nod
    tey.setPose({ t, pos: [tx, 0, tz], rotY: tFace, walk: phT, walkAmt: twalk, expr: exprAt(TEXPR, t), talk: tTalk, blink: blinkAmount(t, 3),
      armL, armR, look, lean, hop, squash, nod: nod + 0.05 * tb, sway: 0.012 * Math.sin(t * 1.3) });

    // ---- Muhendis
    const mTalk = talkAt(WM, tr), mb = bump(WM, tr);
    let mArmL = [0.05 + 0.08 * mb, 0.12, 0.3], mArmR = [0.25, 0.1, 0.5];
    const mLook = [track([[0, 0], [4.2, 0.0], [4.8, -0.5], [54, -0.5]], t), 0];
    const lvlUp = Math.max(during(t, 3.9, 5.9), during(t, 8.8, 11.6), during(t, 12.2, 13.3));
    mArmR = lerp3(mArmR, [1.35 + 0.06 * Math.sin(t * 3), 0.1, 0.4], lvlUp);
    mArmR = lerp3(mArmR, [1.4, 0.2, 0.25], during(t, 15.0, 19.0));                  // points level at the layers
    mArmL = lerp3(mArmL, [0.7, 0.5, 1.2], during(t, 15.6, 17.0));
    mArmR = lerp3(mArmR, [1.3, 0.2, 0.3], during(t, 22.5, 26.5));
    mArmR = lerp3(mArmR, [1.35, 0.2, 0.3], during(t, 31.0, 36.8));
    mArmL = lerp3(mArmL, [1.3, 0.35, 0.3], during(t, 42.6, 46.6));
    mArmL = lerp3(mArmL, [1.5, 0.25, 0.2], during(t, 49.7, 51.2));
    mArmR = lerp3(mArmR, [1.35, 0.25, 0.25], during(t, 51.6, 53.3));
    const mWalkAmt = mwalk;
    eng.setPose({ t, pos: [mx, 0, 0], rotY: mFace, walk: phM, walkAmt: mWalkAmt, expr: exprAt(MEXPR, t), talk: mTalk, blink: blinkAmount(t, 5),
      armL: mArmL, armR: mArmR, look: mLook, nod: 0.05 * mb, sway: 0.01 * Math.sin(t * 1.1 + 1) });
  }

  // boxes
  function stepBoxes(t) {
    const base = [0.2, 0.13, 0.78];
    boxes.forEach((b, k) => {
      const tIn = 6.5 + k * 0.42, tf = 9.75 + 0.07 * (4 - k);
      if (t < tIn) { b.visible = false; return; }
      b.visible = true;
      const a = clamp((t - tIn) / 0.35);
      const drop = (1 - outBack(a, 1.2)) * 1.1;
      let x = base[0] + 0.045 * k, y = base[1] + 0.26 * k + drop, z = base[2], rz = -0.1 * 0.0 - 5.5 * D2R;
      let ry = 0.05 * k;
      if (t > tf) {
        const s = t - tf; const vx = 0.7 + 0.12 * k; x += vx * s * Math.min(1, s * 1.5 + 0.2);
        const yy = Math.max(0.13, base[1] + 0.26 * k - 4.9 * s * s); y = yy; rz = -5.5 * D2R - Math.min(s * 3.2, 1.6 + 0.12 * k);
        if (yy <= 0.13) { const bounce = Math.max(0, 0.08 * Math.exp(-(s - 0.6 - 0.05 * k) * 5) * Math.abs(Math.sin((s - 0.6) * 12))); y += s > 0.6 ? bounce : 0; }
        z += 0.12 * k * s * 0.2; ry += s * 1.2 * (k % 2 ? 1 : -1) * Math.exp(-s);
      }
      b.position.set(x, y, z); b.rotation.set(0, ry, rz);
      b.scale.set(1 + (a < 1 ? 0.12 * (1 - a) : 0), 1 - (a < 1 ? 0.14 * (1 - a) : 0), 1 + (a < 1 ? 0.12 * (1 - a) : 0));
    });
  }

  // maquette / tower animation ------------------------------------------------
  function yearAt(t) {
    if (t < 22.2) return 1173;
    if (t < 26.0) return Math.round(1173 + 5 * inOut((t - 22.8) / 3.0));
    if (t < 27.4) return 1178;
    if (t < 30.6) return Math.round(1178 + 94 * Math.pow(clamp((t - 27.4) / 3.2), 1.6));
    if (t < 34.8) return 1272;
    if (t < 36.8) return Math.round(1272 + 6 * inOut((t - 34.8) / 2.0));
    if (t < 38.7) return 1278;
    if (t < 41.0) return Math.round(1278 + 712 * Math.pow(clamp((t - 38.7) / 2.3), 1.8));
    return 1990;
  }
  function stepMaquette(t) {
    // pop-in at 4.4, vanish at 55.3
    const pin = outBack(clamp((t - 4.4) / 0.7), 1.3), pout = 1 - smooth((t - 55.1) / 0.8);
    const s = Math.max(0.0001, pin * pout);
    mq.group.scale.setScalar(s); mq.group.visible = t >= 4.3 && t < 55.95;
    mq.group.position.set(MQ_POS.x, MQ_POS.y * Math.max(s, 0.001) , MQ_POS.z);
    // cover lifts 12.3 -> 14.4
    const lift = inOut((t - 12.3) / 1.9);
    mq.cover.position.y = -31 + 78 * lift; mq.cover.visible = lift < 0.999; mq.cover.rotation.z = -0.08 * lift;
    // bowl dip: grows when load arrow appears (19.2 -> 22), relaxes a bit after the clay strengthens
    const dip = 2.6 * smooth((t - 19.6) / 2.2) - 0.7 * smooth((t - 31.0) / 2.0);
    mq.setDip(Math.max(0, dip));
    mq.loadArrow.visible = t > 20.0 && t < 22.9;
    const ap = clamp((t - 20.0) / 0.5); mq.loadArrow.scale.setScalar(Math.max(0.01, outBack(ap) * (1 + 0.05 * Math.sin(t * 8))));
    // tower: reset at 22.4, build floors
    const FL = mq.tower.floors;
    const lean = (() => {
      if (t < 22.4) return 5.2;
      return track([[22.4, 5.2], [22.9, 0.0], [26.0, 1.2], [34.6, 1.2], [37.0, 3.4], [41.0, 3.6], [41.2, 5.5], [51.0, 5.5], [54.0, 4.4]], t);
    })();
    mq.pivot.rotation.z = -lean * D2R;
    const count = (() => {
      if (t < 22.3) return 8;
      if (t < 22.9) return 8 * (1 - smooth((t - 22.3) / 0.5));
      if (t < 26.0) return 1 + 3 * clamp((t - 22.9) / 2.9);
      if (t < 34.6) return 4;
      if (t < 37.0) return 4 + 3 * clamp((t - 34.8) / 2.0);
      if (t < 41.1) return 7;
      return 8;
    })();
    FL.forEach((f, i) => { const k = clamp(count - i); f.visible = k > 0.001; f.scale.set(1, Math.max(k, 0.001), 1); f.position.y = i * FLOOR_H; });
    // belfry pop is part of the 1990 jump (hidden by the flash)
    // squeeze arrows (blue = strengthening) while clay consolidates 31.0 - 34.0
    mq.squeeze.forEach((a, i) => { const on = t > 31.0 && t < 34.4; a.visible = on; const p = 0.5 + 0.5 * Math.sin(t * 6 + i * 3); a.position.x = (i ? 1 : -1) * (24 - 3 * p); });
    mq.mats.clay.emissive.setRGB(0, 0.28 * during(t, 31.0, 34.4, 0.3) * (0.7 + 0.3 * Math.sin(t * 5)), 0.2 * during(t, 31.0, 34.4, 0.3));
    // barrier (1990)
    const bIn = outBack(clamp((t - 41.4) / 0.5)); mq.barrier.visible = t > 41.3 && t < 55.5; mq.barrier.scale.setScalar(Math.max(0.01, bIn));
    // lead ring + blocks 43.0 -> 46.4
    mq.ring.visible = t > 42.8; mq.ring.scale.setScalar(Math.max(0.01, outBack(clamp((t - 42.8) / 0.4))));
    mq.leads.forEach((b, i) => { const t0 = 43.4 + i * 0.5, a = clamp((t - t0) / 0.4); b.visible = t > t0 && t < 55.5;
      const [x, y, z] = b.userData.rest; b.position.set(x, y + (1 - outBack(a, 1.0)) * 26, z);
      b.scale.set(1 + 0.2 * (1 - a), 1 - 0.3 * (1 - a), 1 + 0.2 * (1 - a)); });
    // boreholes 47.4 -> 51.4, soil crumbs out at the left edge
    mq.holes.forEach((h, i) => { h.visible = t > 47.3 + i * 0.09 && t < 55.5; h.scale.setScalar(0.3 + 0.7 * outBack(clamp((t - (47.3 + i * 0.09)) / 0.2))); });
    mq.crumbs.forEach((c, i) => { const t0 = 47.5 + i * 0.1, s = t - t0; const live = s > 0 && s < 1.6 && t < 52.5; c.visible = live; if (!live) return;
      c.position.set(-26.5 - 4 * s * (0.7 + (i % 3) * 0.25), -6 + 9 * s - 7 * s * s + (i % 4) * 0.8, 6 - (i % 5) * 3); c.rotation.set(s * 3, s * 2, 0); c.scale.setScalar(1 - 0.5 * s); });
    // measuring marks 52.0 -> 55.0
    const topOld = Math.sin(5.5 * D2R) * 56, mark = t > 51.8 && t < 55.4;
    const topNew = Math.sin(lean * D2R) * 56;
    mq.refLine.visible = mark; mq.refLine.position.set(topOld, 28 + 0, mq.D / 2 + 3);
    mq.gap.visible = mark; const gw = Math.max(0.3, topOld - topNew); mq.gap.scale.x = gw; mq.gap.position.set(topNew + gw / 2, 54, mq.D / 2 + 3);
    return { yr: yearAt(t) };
  }

  // ---------------------------------------------------------------- overlay DOM
  const $ = (id) => document.getElementById(id);
  const chip = $('chip'), yearEl = $('year'), badge = $('badge'), sub = $('sub'), flash = $('flash'), card = $('card'), canvas = $('gl'), sig = $('sig');
  const RED = '#ff5a5a', YEL = '#ffd23f', BLU = '#6cc4ff';
  const CHIPS = [[0.35, 3.5, '800 YIL EĞİK', YEL], [3.9, 6.1, 'EĞİK KULE DÜŞER', RED], [9.9, 12.0, 'KUTULAR YIKILDI', RED], [12.3, 15.8, 'ALTINDA NE VAR?', YEL],
    [16.2, 19.9, '10 M SİLT · 40 M KİL', YEL], [20.0, 22.6, 'YAKLAŞIK 14.500 TON', RED], [27.7, 30.9, 'YAKLAŞIK 94 YIL', YEL], [31.1, 34.3, 'KİL GÜÇLENDİ', BLU],
    [43.0, 47.0, '600 TON KURŞUN', RED], [47.5, 52.3, '41 DELİK', YEL], [52.4, 57.0, 'YARIM DERECE · 44 CM', BLU]];
  const BADGES = [[27.3, 30.9], [38.5, 41.4]];
  const FLASHES = [30.7, 41.1];       // place/time jumps: six-frame white flash
  const RED_W = new Set(['düşecek', 'düşmedi', 'düşer', 'tehlikeye', 'yumuşak', 'yıkıldı', 'dikleşmesine']);
  const YEL_W = new Set(['kule', 'kil', 'silt', 'ton', 'kurşun', 'delikten', 'dikleşti', 'sıkıştı', 'güçlendi', 'başladılar', 'durdular', 'yıldır', 'yarım', 'derece', 'kapattılar', 'doksanda', 'yetmiş', 'üçte', 'kırk', 'bin', 'kuzeye', 'kuzeyin', 'toprak', 'kutuları', 'yedinci', 'dördüncü']);
  const norm = (w) => w.toLowerCase().replace(/[^a-zçğıöşüâîû]/g, '');
  const chunks = [];
  for (const L of LINES) {
    let cur = [];
    L.words.forEach((w, i) => {
      if (cur.length && cur.map((x) => x.w).concat(w.w).join(' ').length > 15) { chunks.push(cur); cur = []; }
      cur.push(w);
      const last = i === L.words.length - 1, punct = /[.,?!]$/.test(w.w);
      if (last || punct || cur.length >= 3) { chunks.push(cur); cur = []; }
    });
  }
  chunks.forEach((c, k) => { c.start = c[0].s; const nx = chunks[k + 1]; c.end = Math.min(nx ? nx[0].s : 99, c[c.length - 1].e + 0.35); });
  function overlay(t, yr, tr = t) {
    let ch = CHIPS.find((c) => t >= c[0] && t < c[1]);
    if (ch) { const a = clamp((t - ch[0]) / 0.18), b = clamp((ch[1] - t) / 0.18); chip.textContent = ch[2]; chip.style.setProperty('--c', ch[3]); chip.style.setProperty('--o', Math.min(a, b)); chip.style.setProperty('--s', 0.88 + 0.12 * outBack(a)); }
    else chip.style.setProperty('--o', 0);
    const ya = t > 22.3 && t < 43.6;
    yearEl.style.setProperty('--o', ya ? Math.min(clamp((t - 22.3) / 0.3), clamp((43.6 - t) / 0.3)) : 0);
    if (ya) { const tick = (t > 27.2 && t < 30.7) || (t > 38.7 && t < 41.0); yearEl.textContent = yr; yearEl.style.color = tick ? '#ffd23f' : '#ffffff'; yearEl.style.setProperty('--s', 1 + (tick ? 0.04 * Math.sin(t * 20) : 0)); }
    const bd = BADGES.some(([a, b]) => t >= a && t < b); badge.style.setProperty('--o', bd ? 1 : 0);
    const fl = FLASHES.reduce((m, f) => Math.max(m, 1 - Math.abs(t - f) / 0.1), 0); flash.style.setProperty('--o', Math.max(0, fl));
    const c = chunks.find((q) => tr >= q.start - 0.02 && tr < q.end);
    if (c) {
      sub.innerHTML = c.map((w) => { const n = norm(w.w); const col = RED_W.has(n) ? RED : YEL_W.has(n) ? YEL : '#fff'; const act = tr >= w.s; return `<span style="color:${col};opacity:${act ? 1 : 0.38};--s:${act ? 1 : 0.92}">${w.w.replace(/[.,]$/, '').toLocaleUpperCase('tr')}</span>`; }).join(' ');
    } else sub.innerHTML = '';
    sub.style.fontSize = '84px'; if (sub.scrollWidth > 880) sub.style.fontSize = Math.floor(84 * 880 / sub.scrollWidth) + 'px';
    sig.style.opacity = tr < END_CARD ? 1 : 0;
  }

  // ---------------------------------------------------------------- frame
  const tmpT = new THREE.Vector3(), tmpF = new THREE.Vector3();
  function renderAt(tReal) {
    tReal = Math.max(0, Math.min(tReal, 59.999)); const t = tReal < END_CARD ? Math.min(warp(tReal), 58.4) : tReal;
    if (tReal >= END_CARD) {
      card.style.display = 'block'; canvas.style.visibility = 'hidden'; $('chip').style.setProperty('--o', 0); yearEl.style.setProperty('--o', 0); badge.style.setProperty('--o', 0); sub.innerHTML = ''; sig.style.opacity = 0; flash.style.setProperty('--o', 0);
      const a = clamp((tReal - END_CARD) / 0.3); $('b1').style.transform = `scale(${0.9 + 0.1 * outBack(a)})`; $('b2').style.transform = `scale(${0.9 + 0.1 * outBack(clamp((tReal - END_CARD - 0.12) / 0.3))})`;
      return;
    }
    card.style.display = 'none'; canvas.style.visibility = 'visible';
    U.uTime.value = t;
    stepChars(t, tReal); stepBoxes(t); const { yr } = stepMaquette(t);
    const { P, T, F } = camAt(t);
    // subtle handheld drift
    camera.position.set(P[0] + 0.02 * Math.sin(t * 0.7), P[1] + 0.015 * Math.sin(t * 0.9 + 1), P[2]);
    camera.fov = F; camera.updateProjectionMatrix(); camera.lookAt(T[0], T[1], T[2]);
    dust.position.set(camera.position.x - 3, 0, camera.position.z - 6); dust.rotation.y = 0; dust.material.opacity = 0.45;
    const pos = dust.geometry.attributes.position;
    for (let i = 0; i < dustN; i++) { pos.array[i * 3 + 1] = (0.2 + (Math.abs(Math.sin(i * 7.3)) * 4 + t * 0.12 * (1 + (i % 3) * 0.3)) % 4.2); pos.array[i * 3] = ((Math.sin(i * 12.9898) * 43758.5453 % 1) + 1) % 1 * 8 + Math.sin(t * 0.5 + i) * 0.2; }
    pos.needsUpdate = true;
    // shadow focus: where the action is
    const focus = t < 4.4 ? tmpF.set(0, 0.6, 0) : tmpF.set(T[0], Math.min(T[1], 3), T[2] + 0.5);
    env.update(camera, focus);
    renderer.render(scene, camera);
    overlay(t, yr, tReal);
  }
  window.__renderAt = renderAt; window.__recordFrame = renderAt;
  const still = params.get('still');
  renderAt(still !== null ? parseFloat(still) : 0);
  window.__ready = true;
}
