// Galata tower film. Every frame is a pure function of t (window.__renderAt / __recordFrame).
// Per step: Teyfik DOES the job (narration) -> ZOOM into a cut-away part -> TEST -> BAD result -> REPLY line.
import * as THREE from 'three';
import { createEnvironment, PRESETS, U } from './env.js';
import { Teyfik } from '/pisa/karakter/teyfik.js';
import { part, toon, track, exprAt, mixExpr, talkAt, blinkAmount, clamp, smooth, inOut, outBack, EXPR } from '/pisa/karakter/rig.js';
import { buildRealTower, buildMaquette, buildPlaza, MQ, FLOORS, TABLE_Y, H1, RI, R, PAL } from './world.js';

const W = 1080, H = 1920, END_CARD = 58.5, D2R = Math.PI / 180;
const LINES = await (await fetch('/galata/timeline_lines.json')).json();
await document.fonts.load('700 96px Pop');
const WN = LINES.filter((l) => l.sp === 'N').flatMap((l) => l.words), WT = LINES.filter((l) => l.sp === 'T').flatMap((l) => l.words);
const HOOK = { ns: LINES[0].start, ne: LINES[0].end };
const S = [null].concat([1, 2, 3, 4, 5, 6, 7].map((k) => ({ ns: LINES[2 * k - 1].start, ne: LINES[2 * k - 1].end, ts: LINES[2 * k].start, te: LINES[2 * k].end })));
const TURQ = '#2ee6d6', RED = '#ff5a5a', YEL = '#ffd23f';

PRESETS.istanbul = { skyEl: 22, el: 14, az: 232, sunI: 3.2, sunC: '#ffd0a0', hemiS: '#c6dcff', hemiG: '#8a7a64', hemiI: 1.0, envI: 0.9,
  turb: 2.2, ray: 1.5, mie: 0.004, mieG: 0.8, fogC: '#d8e4f2', fogD: 0.0020, exp: 0.72, night: 0, cloudLit: '#ffffff', cloudShade: '#bccadc', cloudA: 0.45 };

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 3000);
  const env = createEnvironment(renderer, scene, { preset: 'istanbul', scale: 120 });
  scene.add(buildPlaza());
  const real = buildRealTower(); real.position.set(-32, 0, -70); scene.add(real);

  const MQP = new THREE.Vector3(0.15, 0, -0.8);
  const mq = buildMaquette(); mq.group.position.copy(MQP); scene.add(mq.group);
  const M = (x, y, z) => new THREE.Vector3(MQP.x + x * MQ, TABLE_Y + y * MQ, MQP.z + z * MQ);   // model -> world

  const tey = new Teyfik(); scene.add(tey.group);
  const TPOS = new THREE.Vector3(0.66, 0, -1.0);          // Teyfik's working place: right of the table, left hand to the camera
  const T_FACE = -1.5;

  // ---------------------------------------------------------------- props
  const bucket = new THREE.Group();
  { const b = part(new THREE.CylinderGeometry(0.075, 0.055, 0.12, 8, 1, true), 0x6b7a8c, { ow: 0.004 }); b.material.side = THREE.DoubleSide; bucket.add(b);
    const bot = part(new THREE.CylinderGeometry(0.055, 0.055, 0.01, 8), 0x55626f, { outline: false }); bot.position.y = -0.06; bucket.add(bot);
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.01, 8), new THREE.MeshToonMaterial({ color: PAL.conc })); fill.position.y = 0.03; bucket.add(fill); bucket.userData.fill = fill; }
  bucket.visible = false; scene.add(bucket);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 6), new THREE.MeshBasicMaterial({ color: 0xc3ced9 })); stream.visible = false; scene.add(stream);
  const hammer = new THREE.Group();
  { const h = part(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), 0x8a5a2e, { ow: 0.003 }); h.position.y = 0.05; hammer.add(h);
    const hd = part(new THREE.BoxGeometry(0.14, 0.07, 0.07), 0x555a62, { ow: 0.004 }); hd.position.y = 0.2; hammer.add(hd); }
  hammer.visible = false; scene.add(hammer);
  const crate = part(new THREE.BoxGeometry(0.46, 0.6, 0.46), 0xb98149, { ow: 0.008 }); crate.position.set(TPOS.x, 0.3, TPOS.z); crate.visible = false; scene.add(crate);
  const pile = new THREE.Group(); scene.add(pile);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, rr = 0.16 + 0.07 * (i % 3), l = part(new THREE.IcosahedronGeometry(0.11 + 0.03 * (i % 4), 0), i % 2 ? PAL.conc : PAL.concD, { ow: 0.006 }); l.position.set(TPOS.x + Math.cos(a) * rr, 0.07, TPOS.z + Math.sin(a) * rr); l.userData = { i, rr, a }; pile.add(l); }
  pile.visible = false;
  const swBox = part(new THREE.BoxGeometry(0.07, 0.05, 0.07), 0x59606b, { ow: 0.004 }); swBox.position.set(0.36, TABLE_Y + 0.025, -0.75); scene.add(swBox);
  const swBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 8), new THREE.MeshToonMaterial({ color: PAL.red })); swBtn.position.set(0.36, TABLE_Y + 0.06, -0.75); scene.add(swBtn);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe36b, transparent: true, opacity: 0.35 })); halo.visible = false; scene.add(halo);
  const windLines = []; for (let i = 0; i < 14; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.006, 0.006), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); w.visible = false; scene.add(w); windLines.push(w); }
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 3), 3)), new THREE.PointsMaterial({ color: 0xfff3d6, size: 0.03, transparent: true, opacity: 0.5 })); dust.userData.noAO = true; scene.add(dust);

  // ---------------------------------------------------------------- helpers
  const lerp3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  const during = (t, a, b, f = 0.22) => smooth((t - a) / f) * (1 - smooth((t - b) / f));
  const pulse = (t, a, d) => Math.sin(clamp((t - a) / d) * Math.PI);
  const wob = (t, f) => Math.sin(t * f * 2 * Math.PI);
  const bump = (words, t) => { let v = 0; for (const w of words) { const d = t - (w.s - 0.06); if (d >= 0 && d < 0.4) v = Math.max(v, Math.sin((d / 0.4) * Math.PI)); } return v; };
  const TURQC = new THREE.Color(0x2ee6d6);

  // ---------------------------------------------------------------- camera
  const A = [[0.15, 1.0, 4.9], [0.12, 1.02, -0.8]];
  const HK = [[0.55, 0.8, 5.6], [-24, 14, -70]];
  const HK2 = [[0.5, 0.95, 5.9], [-26, 22, -70]];
  const BASE = [
    [0, HK], [HOOK.ne - 0.2, HK2], [HOOK.ne + 1.4, A], [S[7].ns + 0.6, A], [S[7].ns + 2.4, A], [57.3, HK], [58.5, HK],
  ];
  const baseCam = (t) => {
    const P = track(BASE.map(([tt, c]) => [tt, c[0], 'io']), t), G = track(BASE.map(([tt, c]) => [tt, c[1], 'io']), t);
    return { P, G };
  };
  // zoom targets (model coordinates) per step
  const ZOOM = [null,
    { t0: S[1].ne - 0.1, t1: S[1].ts + 0.3, at: [0.5, FLOORS[5] + 0.5, -1.0], d: 0.95 },
    { t0: S[2].ne - 0.1, t1: S[2].ts + 0.3, at: [1.0, FLOORS[3], -0.5], d: 0.95 },
    { t0: S[3].ne - 0.1, t1: S[3].ts + 0.3, at: [0, H1 + 10, 0], d: 1.1 },
    { t0: S[4].ne - 0.1, t1: S[4].ts + 0.3, at: [0.6, FLOORS[2] + 1.5, -1.0], d: 0.95 },
    { t0: S[5].ne - 0.1, t1: S[5].ts + 0.3, at: [3.4, FLOORS[4] + 0.5, -1.0], d: 0.9 },
    { t0: S[6].ne - 0.1, t1: S[6].ts + 0.3, at: [3.2, FLOORS[3] + 2.0, -1.0], d: 0.9 },
  ];

  // ---------------------------------------------------------------- Teyfik expression keys (names) per step
  const TEXPR = [[0, 'curious'], [HOOK.ne - 0.6, 'surprised'], [HOOK.ne + 0.6, 'neutral']];
  TEXPR.push([S[1].ns + 0.2, 'curious'], [S[1].ns + 1.4, 'horror'], [S[1].ne - 0.2, 'suspicious'], [S[1].ts - 0.3, 'troubled']);
  TEXPR.push([S[1].te + 0.2, 'neutral'], [S[2].ns + 0.3, 'happy'], [S[2].ts - 0.5, 'curious'], [S[2].ts, 'happy']);
  TEXPR.push([S[2].te + 0.2, 'neutral'], [S[3].ns + 0.2, 'curious'], [S[3].ns + 1.9, 'horror'], [S[3].ns + 3.2, 'suspicious'], [S[3].ts - 0.3, 'troubled']);
  TEXPR.push([S[3].te + 0.2, 'neutral'], [S[4].ns + 0.3, 'curious'], [S[4].ns + 2.2, 'troubled'], [S[4].ts - 0.5, 'horror'], [S[4].ts, 'troubled']);
  TEXPR.push([S[4].te + 0.2, 'neutral'], [S[5].ns + 0.2, 'suspicious'], [S[5].ns + 1.5, 'happy'], [S[5].ts - 0.6, 'surprised'], [S[5].ts, 'horror']);
  TEXPR.push([S[5].te + 0.3, 'neutral'], [S[6].ns + 0.3, 'curious'], [S[6].ne, 'suspicious'], [S[6].ts - 0.5, 'understood'], [S[6].ts, 'happy']);
  TEXPR.push([S[6].te + 0.3, 'neutral'], [S[7].ns + 0.4, 'curious'], [S[7].ts - 0.2, 'troubled'], [S[7].ts + 0.3, 'happy']);
  TEXPR.sort((a, b) => a[0] - b[0]);
  const SQUEEZE = mixExpr([['troubled', 0.55], ['horror', 0.45]]);

  // ---------------------------------------------------------------- Teyfik per frame
  function stepTey(t) {
    const s1 = S[1], s2 = S[2], s3 = S[3], s4 = S[4], s5 = S[5], s6 = S[6], s7 = S[7];
    // position: hook spot -> walk to the table -> (crate in step 3) -> back for the loop
    const WALK0 = HOOK.ne - 0.2, WALK1 = HOOK.ne + 1.5, BACK0 = s7.ns + 0.3, BACK1 = s7.ns + 2.4;
    const HOOKP = new THREE.Vector3(-0.9, 0, 0.1), MID = new THREE.Vector3(-0.05, 0, 0.22);
    let pos = new THREE.Vector3().copy(TPOS), face = T_FACE, walk = 0, wph = 0;
    if (t < WALK1) {
      const u = clamp((t - WALK0) / (WALK1 - WALK0)); const k = inOut(u);
      pos = u < 0.5 ? HOOKP.clone().lerp(MID, k * 2 > 1 ? 1 : k * 2) : MID.clone().lerp(TPOS, (u - 0.5) * 2);
      if (u <= 0) pos.copy(HOOKP);
      face = u <= 0 ? 0.25 : (u < 0.5 ? 1.2 : T_FACE + (1 - (u - 0.5) * 2) * 0.0 - 0.0);
      if (u > 0 && u < 1) { walk = 1; wph = u * 20; face = u < 0.5 ? 1.5 : -0.8 - 0.5 * (u - 0.5) * 2; }
    }
    if (t > BACK0) {
      const u = clamp((t - BACK0) / (BACK1 - BACK0)); const k = inOut(u);
      pos = u < 0.5 ? TPOS.clone().lerp(MID, k * 2) : MID.clone().lerp(HOOKP, (u - 0.5) * 2);
      if (u > 0 && u < 1) { walk = 1; wph = 30 + u * 20; face = u < 0.5 ? 1.6 : 2.4 - 1.9 * (u - 0.5) * 2 * 0.0 - 0.0; face = u < 0.5 ? 1.9 : 0.25 + (1 - (u - 0.5) * 2) * 1.0; }
      if (u >= 1) face = 0.25;
    }
    let armL = [0.05, 0.12, 0.25], armR = [0.05, 0.12, 0.25];
    let lean = 0, hop = 0, squash = 0, nod = 0, sway = 0.012 * wob(t, 0.3), look = [0, 0], yoff = 0;
    const tb = bump(WT, t), nb = bump(WN, t);
    // ---- hook: scratches his head
    const sc = during(t, 0.5, HOOK.ne - 0.2, 0.3); armL = lerp3(armL, [2.55, 0.55, 2.05 + 0.18 * wob(t, 3)], sc);
    look = [look[0] + 0.0, look[1] - 0.15 * sc];
    // ---- walking sway
    // ---- step 1: fire -> alarm, poke the beam, yank back, shrug
    const alarm = during(t, s1.ns + 1.3, s1.ne + 0.1);
    armL = lerp3(armL, [1.0, 0.75, 0.5], alarm); armR = lerp3(armR, [1.0, 0.75, 0.5], alarm); lean -= 0.14 * alarm;
    const poke = during(t, ZOOM[1].t0 + 0.1, ZOOM[1].t0 + 0.95, 0.15); armL = lerp3(armL, [1.62, 0.2, 0.05], poke * (1 - alarm * 0.0));
    const yank = pulse(t, ZOOM[1].t0 + 0.95, 0.5); hop += 0.1 * yank; lean -= 0.2 * during(t, ZOOM[1].t0 + 0.95, ZOOM[1].t0 + 1.5, 0.1);
    armL = lerp3(armL, [0.5, 1.0, 1.0], during(t, ZOOM[1].t0 + 0.95, ZOOM[1].t0 + 1.4, 0.1));
    const shrug = (a, b) => { armL = lerp3(armL, [0.3, 1.05, 1.65], during(t, a, b)); armR = lerp3(armR, [0.3, 1.05, 1.65], during(t, a, b)); look = [look[0] + 0.12 * wob(t, 2.0) * during(t, a, b), look[1]]; };
    shrug(s1.ts, s1.te);
    // ---- step 2: pour concrete (bucket), knock, thumbs-up
    const pour2 = during(t, s2.ns + 0.35, s2.ne + 0.05);
    const raise2 = clamp((t - (s2.ns + 0.5)) / (s2.ne - s2.ns - 0.4));
    armL = lerp3(armL, [1.5 + 0.55 * raise2, 0.1, 0.04], pour2); armR = lerp3(armR, [0.4, 0.5, 0.7], pour2);
    const knock = during(t, ZOOM[2].t0 + 0.15, ZOOM[2].t0 + 1.2, 0.15);
    armR = lerp3(armR, [1.5, 0.12, 0.28 + 0.16 * Math.max(0, wob(t, 3.4))], knock); armL = lerp3(armL, [0.06, 0.12, 0.3], knock);
    const cele = during(t, s2.ts, s2.te); armL = lerp3(armL, [1.0, 0.55, 1.95], cele); hop += 0.07 * Math.abs(Math.sin(clamp((t - s2.ts) / 0.45) * Math.PI)) * cele;
    // ---- step 3: storm, jump for the roof, climb the crate, pour on the roof, tap it
    const windy = during(t, s3.ns + 0.2, s3.ns + 2.0); lean -= 0.18 * windy; sway += 0.06 * wob(t, 2.2) * windy;
    armL = lerp3(armL, [1.9, 0.3, 2.0], windy); armR = lerp3(armR, [1.9, 0.3, 2.0], windy);
    const jump = pulse(t, s3.ns + 2.05, 0.6); hop += 0.16 * jump; armL = lerp3(armL, [2.7, 0.3, 0.15], jump); armR = lerp3(armR, [2.7, 0.3, 0.15], jump);
    const onCrate = smooth((t - (s3.ns + 2.9)) / 0.35) * (1 - smooth((t - (s3.te + 0.3)) / 0.35)); yoff = 0.6 * onCrate;
    hop += 0.12 * pulse(t, s3.ns + 2.55, 0.4);
    const pour3 = during(t, s3.ns + 3.3, s3.ne + 0.05);
    armL = lerp3(armL, [2.45, 0.12, 0.3], pour3); armR = lerp3(armR, [0.4, 0.5, 0.7], pour3);
    const tap3 = during(t, ZOOM[3].t0 + 0.2, ZOOM[3].t0 + 1.2, 0.15);
    armL = lerp3(armL, [0.1, 0.12, 0.3], tap3); armR = lerp3(armR, [2.5, 0.12, 0.35 + 0.18 * Math.max(0, wob(t, 3.2))], tap3);
    shrug(s3.ts, s3.te);
    // ---- step 4: concrete pile around his legs, pressing, breathless
    const press = during(t, s4.ns + 1.6, s4.te); armL = lerp3(armL, [0.65, 0.55, 1.85], press); armR = lerp3(armR, [0.65, 0.55, 1.85], press);
    squash += (0.035 + 0.025 * wob(t, 1.4)) * press * (t > s4.ns + 2 ? 1 : 0.4); look = [look[0] + 0.15 * wob(t, 1.2) * press, look[1] - 0.12 * press];
    const struggle = during(t, s4.ts - 0.5, s4.te, 0.2); sway += 0.07 * wob(t, 2.6) * struggle; hop += 0.03 * Math.abs(wob(t, 2.6)) * struggle;
    // ---- step 5: hammer swings, chunk falls, he jumps back
    const hit = during(t, s5.ns + 0.4, ZOOM[5].t0 + 1.3, 0.2); const swing = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 1.35);
    armL = lerp3(armL, [1.15 + 1.1 * swing, 0.1, 0.4 - 0.3 * swing], hit); armR = lerp3(armR, [0.5, 0.45, 0.6], hit); lean += 0.1 * (1 - swing) * hit;
    const dodgeT = ZOOM[5].t0 + 1.35; const dodge = during(t, dodgeT, s5.te + 0.1, 0.12);
    armL = lerp3(armL, [1.6, 0.9, 0.4], dodge); armR = lerp3(armR, [1.6, 0.9, 0.4], dodge); lean -= 0.18 * dodge; hop += 0.12 * pulse(t, dodgeT, 0.45);
    const back5 = smooth((t - dodgeT) / 0.3) * (1 - smooth((t - (s5.te + 0.5)) / 0.5)); pos.x += 0.2 * back5;
    // ---- step 6: pull the new cable, press the switch, relax
    const cab = during(t, s6.ns + 1.3, ZOOM[6].t0 + 0.4); armL = lerp3(armL, [1.2, 0.2, 0.6], cab); armR = lerp3(armR, [1.45 + 0.1 * wob(t, 1.5), 0.15, 0.35], cab);
    const swp = during(t, ZOOM[6].t0 + 0.5, ZOOM[6].t0 + 1.35, 0.15); armL = lerp3(armL, [1.42, 0.1, 0.12], swp); armR = lerp3(armR, [0.06, 0.12, 0.3], swp);
    const rel = during(t, s6.ts, s6.te); look = [look[0], look[1] - 0.08 * rel]; nod += 0.12 * pulse(t, s6.ts + 0.1, 0.5);
    // ---- step 7: closing: arms shrug at the end
    shrug(s7.ts, s7.te);
    nod += 0.05 * tb;
    // expression
    let expr = exprAt(TEXPR, t);
    if (t > s4.ns + 1.9 && t < s4.te + 0.1) { const k = smooth((t - (s4.ns + 1.9)) / 0.3) * (1 - smooth((t - (s4.te - 0.05)) / 0.2)); expr = mixExpr([[0, 0]].length ? [['neutral', 1 - k]].concat([]) : []); const base = exprAt(TEXPR, t); for (const kk of Object.keys(base)) expr[kk] = base[kk] * (1 - k) + SQUEEZE[kk] * k; }
    // reactions: a quick "eyes wide" burst on key narrator words (meme zoom handled by camera)
    tey.setPose({ t, pos: [pos.x, pos.y + yoff, pos.z], rotY: face, walk: wph, walkAmt: walk, expr, talk: talkAt(WT, t), blink: blinkAmount(t, 3),
      armL, armR, look, lean, hop, squash, nod, sway });
    return { yoff };
  }

  // hand/world helpers
  const wp = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
  const UP = new THREE.Vector3(0, 1, 0);

  // ---------------------------------------------------------------- maquette / props per frame
  function stepWorld(t) {
    const s1 = S[1], s2 = S[2], s3 = S[3], s4 = S[4], s5 = S[5], s6 = S[6], s7 = S[7];
    // pop in / out + door
    const pin = outBack(clamp((t - (HOOK.ne - 0.5)) / 0.75), 1.3), pout = 1 - smooth((t - (s7.ns + 1.2)) / 0.9);
    const sc = Math.max(0.0001, pin * pout); mq.group.scale.setScalar(sc); mq.group.visible = t > HOOK.ne - 0.55 && sc > 0.002;
    mq.group.position.set(MQP.x, MQP.y, MQP.z); mq.group.position.y = (1 - sc) * 0.0;
    const open = inOut((t - (s1.ns + 0.2)) / 1.0) * (1 - inOut((t - (s7.ns + 0.2)) / 0.8));
    mq.doorPivot.rotation.y = open * 1.95;
    // step 1: fire
    const fireOn = smooth((t - (s1.ns + 1.0)) / 1.2) * (1 - smooth((t - (s1.ts + 0.3)) / 0.9));
    const burn = (k) => smooth((t - (s1.ns + 1.1 + (8 - k) * 0.12)) / 0.9);
    mq.flames.forEach((f, i) => { const k = f.userData.k, on = fireOn * smooth((fireOn * 9 - (8 - k) * 0.9)); f.visible = on > 0.02; const fl = 0.7 + 0.3 * Math.sin(t * 14 + f.userData.ph) + 0.15 * Math.sin(t * 23 + i); f.scale.set(0.55 + 0.2 * fl, (0.5 + 0.7 * fl) * on, 0.55 + 0.2 * fl); f.position.y = FLOORS[Math.min(8, k)] + 0.5; });
    const smokeOn = smooth((t - (s1.ns + 1.5)) / 1.0) * (1 - smooth((t - (s1.ts + 1.3)) / 1.2));
    mq.smoke.forEach((m, i) => { m.visible = smokeOn > 0.02; const u = ((t * 0.35 + m.userData.ph) % 1); m.position.set(m.userData.x * 0.8 + Math.sin(t * 2 + i) * 1.5, H1 + 8 + u * 30, -1 + 4 * Math.sin(i)); m.scale.setScalar((0.6 + u * 1.6) * smokeOn); });
    // concrete conversion per floor (step 2), removal (step 5)
    const convT = (k) => s2.ns + 0.5 + k * ((s2.ne - s2.ns - 0.5) / 8.6);
    const c = (k) => smooth((t - convT(k)) / 0.45);
    const restored = (k) => smooth((t - (s5.ns + 0.5 + (8 - k) * 0.22)) / 0.5);       // demolished -> cleaned
    mq.floors.forEach((f, k) => {
      const b = burn(k) * (1 - c(k)); const cc = c(k) * (1 - restored(k)), rr = restored(k);
      f.slabMat.color.copy(new THREE.Color(0xffffff).lerp(new THREE.Color(PAL.char), b * (k >= 2 ? 1 : 0.2)));
      f.edgeMat.color.copy(new THREE.Color(PAL.wood).lerp(new THREE.Color(PAL.char), b));
      const showConc = cc > 0.5 || rr > 0.5;
      f.cslab.visible = f.cedge.visible = showConc; f.slab.visible = f.edge.visible = !showConc;
      const th = 1 + 1.4 * smooth((t - (s4.ns + 0.5 + k * 0.1)) / 1.2) * (1 - restored(k)) * c(k);   // slabs thicken in step 4
      f.cslab.scale.y = th; f.cedge.scale.y = th; f.cslab.position.y = f.cedge.position.y = -0.2 + 0.5 * (th - 1);
      const flash = Math.max(pulse(t, convT(k), 0.9), pulse(t, s5.ns + 0.5 + (8 - k) * 0.22 + 0.3, 0.9) * (rr > 0.2 ? 1 : 0), pulse(t, s3.ne - 0.1, 0.0001) * 0);
      const base = new THREE.Color(rr > 0.5 ? 0xd9d2c0 : PAL.conc); const col = base.clone().lerp(TURQC, flash * 0.85);
      f.cslab.material.color.copy(col); f.cedge.material.color.copy(col);
      const woodVis = (1 - c(k) * 1.0) > 0.01 && !showConc;
      f.beams.forEach((bm) => { bm.visible = woodVis; bm.material.color.copy(new THREE.Color(PAL.woodD).lerp(new THREE.Color(PAL.char), b)); });
      f.posts.forEach((p) => { p.visible = woodVis && k < 8; p.material.color.copy(new THREE.Color(PAL.woodD).lerp(new THREE.Color(PAL.char), b)); });
    });
    // the burnt beam of floor 5 snaps after the poke
    { const bm = mq.floors[5].beams[0], sag = smooth((t - (ZOOM[1].t0 + 0.95)) / 0.35) * (1 - c(5)); bm.rotation.z = -0.55 * sag; bm.position.y = -0.85 - 1.6 * sag; bm.position.x = 0.8 * sag; }
    // concrete lining (inner wall), thickness grows in step 4, removed in step 5
    const th4 = smooth((t - (s4.ns + 0.5)) / (s4.ne - s4.ns)), rem = smooth((t - (s5.ns + 0.5)) / (ZOOM[5].t0 - s5.ns + 0.8));
    const lth = 2.4 * th4 * (1 - rem), ls = Math.max(0.01, (RI - lth) / RI);
    mq.lining.visible = lth > 0.05; mq.lining.scale.set(ls, 1, ls);
    mq.liningMat.color.copy(new THREE.Color(PAL.conc).lerp(TURQC, pulse(t, s5.ns + 0.5, 0.0001) * 0));
    // props (cafe / office) appear in step 4, disappear in step 5
    mq.props.visible = t > s4.ns + 2.0 && t < s5.ns + 0.5;
    // step 3: storm blows the roof away, concrete cone returns
    const wind = during(t, s3.ns + 0.15, s3.ns + 2.4, 0.3);
    windLines.forEach((w, i) => { w.visible = wind > 0.02; const u = ((t * 0.9 + i * 0.17) % 1); const y = M(0, H1 + 2 + (i % 7) * 4, 0).y; w.position.set(-0.55 + u * 1.7, y, MQP.z + 0.3 + (i % 3) * 0.1); w.scale.x = 0.6 + (i % 3) * 0.3; w.material.opacity = 0.7 * wind; });
    const fly = clamp((t - (s3.ns + 1.9)) / 1.0);
    const sway = 0.1 * Math.sin(t * 9) * wind * (1 - fly);
    const newCone = smooth((t - (s3.ne - 1.9)) / 1.6);
    const coneGone = t > s3.ns + 1.9;
    if (!coneGone) { mq.roof.visible = true; mq.roof.position.set(0, H1 + 0.7, 0); mq.roof.rotation.set(0, 0, sway); mq.coneMat.color.setHex(PAL.wood); }
    else if (fly < 1) { mq.roof.visible = true; mq.roof.position.set(-fly * 60, H1 + 0.7 + 30 * fly - 70 * fly * fly, 0); mq.roof.rotation.set(0, 0, fly * 4.5); mq.coneMat.color.setHex(PAL.wood); }
    else { mq.roof.visible = true; mq.roof.position.set(0, H1 + 0.7, 0); mq.roof.rotation.set(0, 0, 0); mq.coneMat.color.copy(new THREE.Color(PAL.conc).lerp(TURQC, pulse(t, s3.ne - 0.3, 1.0) * 0.8)); }
    if (fly >= 1) { mq.roof.scale.set(1, 0.1 + 0.9 * newCone, 1); mq.roof.children.forEach((ch, i) => { if (i === 0) ch.visible = true; }); } else mq.roof.scale.set(1, 1, 1);
    if (fly >= 1) mq.roof.visible = newCone > 0.02;
    // step 5: debris
    mq.debris.forEach((d, i) => {
      const t0 = s5.ns + 0.55 + i * 0.12, s = t - t0; const live = s > 0 && s < 2.4 && t < s5.te + 0.4; d.visible = live; if (!live) return;
      const big = i === 17; const x0 = 3 + (i % 4) * 1.1, y0 = FLOORS[2 + (i % 4)] + 1, z0 = -1.5 + (i % 3) * 1.2;
      const vx = big ? 26 : 7 + (i % 5) * 3, g = 520, vy = 28;
      d.position.set(x0 + vx * s * 1.6, Math.max(-24, y0 + vy * s - g * s * s * 0.5), z0 + (big ? 18 : 6 + i % 3) * s);
      d.rotation.set(s * 3 + i, s * 2, s * 4); d.scale.setScalar(big ? 1.9 : 0.9 + (i % 3) * 0.2);
      if (d.position.y <= -24) { d.position.y = -24; d.rotation.set(0.3, i, 0.2); }
    });
    // step 4 pile around Teyfik (hidden again in step 5)
    const pileK = smooth((t - (s4.ns + 0.9)) / (s4.ts - s4.ns)) * (1 - smooth((t - (s5.ns + 0.2)) / 0.7));
    pile.visible = pileK > 0.01;
    pile.children.forEach((l) => { const u = l.userData; l.position.y = 0.05 + 0.34 * pileK * (0.5 + 0.5 * Math.cos(u.i * 1.3)) + 0.02; l.scale.setScalar(0.4 + 0.9 * pileK); });
    // step 6: cables + sparks + lamp
    const oldOn = t > s6.ns + 0.15 && t < s6.ns + 2.9; mq.oldCable.visible = oldOn;
    mq.sparks.forEach((sp, i) => { sp.visible = oldOn && Math.sin(t * 30 + i * 2) > 0.2; const k = sp.userData.k; sp.position.set(4.6 + Math.sin(t * 9 + i) * 0.5, FLOORS[k] + 1.5 * Math.sin(t * 20 + i), -1.4 + Math.sin(i)); });
    const newK = clamp((t - (s6.ns + 2.7)) / 1.7); mq.newCable.visible = newK > 0; { const cnt = mq.newCable.geometry.index.count; mq.newCable.geometry.setDrawRange(0, Math.floor(cnt * newK / 6) * 6); }
    const lampOn = t > ZOOM[6].t0 + 1.0 ? 1 : 0; mq.lamp.material.color.setHex(lampOn ? 0xffe36b : 0x6a6a6a);
    halo.visible = !!lampOn && mq.group.visible; halo.position.copy(M(3.4, FLOORS[3] + 3.2, -1.2)); halo.scale.setScalar(0.5 + 0.5 * mq.group.scale.x);
    const btnDown = pulse(t, ZOOM[6].t0 + 0.95, 0.4); swBtn.position.y = TABLE_Y + 0.06 - 0.012 * btnDown;
    // lamp x/cable x on the right wall side (near Teyfik)
    // props held by Teyfik
    tey.group.updateMatrixWorld(true);
    const hL = wp(tey.rig.handL), eL = wp(tey.rig.elbowL);
    const pour2 = during(t, s2.ns + 0.35, s2.ne + 0.05), pour3 = during(t, s3.ns + 3.3, s3.ne + 0.05);
    const pouring = Math.max(pour2, pour3);
    bucket.visible = pouring > 0.02; stream.visible = false;
    if (bucket.visible) {
      bucket.position.copy(hL).add(new THREE.Vector3(0, -0.04, 0.0)); const tilt = 1.55 * smooth((pouring - 0.35) / 0.4);
      bucket.rotation.set(0, 0, tilt); const lip = bucket.position.clone().add(new THREE.Vector3(-0.07 * Math.cos(tilt), 0.06 * Math.cos(tilt) + 0.07 * Math.sin(tilt) * 0, 0));
      lip.x = bucket.position.x - 0.075 * Math.cos(tilt) - 0.06 * Math.sin(tilt) * 0; lip.y = bucket.position.y + 0.06 * Math.cos(tilt) - 0.075 * Math.sin(tilt);
      if (pouring > 0.45) {
        const tgtY = pour2 > pour3 ? (FLOORS.map((y) => M(0, y + 0.5, 0).y).filter((y) => y < lip.y - 0.015).pop() ?? M(0, FLOORS[0] + 0.5, 0).y) : M(0, H1 + 11.8, 0).y;
        const h = Math.max(0.02, lip.y - tgtY); stream.visible = h > 0.03; stream.scale.set(1.5, h, 1.5); stream.position.set(Math.min(MQP.x + 0.05, lip.x), tgtY + h / 2, lip.z);
        stream.quaternion.identity();
      }
    }
    const hamOn = during(t, s5.ns + 0.3, ZOOM[5].t0 + 1.6, 0.2); hammer.visible = hamOn > 0.02;
    if (hammer.visible) { const d = hL.clone().sub(eL).normalize(); hammer.position.copy(hL).addScaledVector(d, 0.04); hammer.quaternion.setFromUnitVectors(UP, d); hammer.scale.setScalar(Math.min(1, hamOn * 1.5)); }
    const onCrate = smooth((t - (s3.ns + 2.9)) / 0.35) * (1 - smooth((t - (s3.te + 0.3)) / 0.35)); crate.visible = onCrate > 0.01 || (t > s3.ns + 2.4 && t < s3.te + 0.7);
    crate.scale.y = clamp((t - (s3.ns + 2.4)) / 0.25) * (1 - smooth((t - (s3.te + 0.35)) / 0.3)) + 0.0001; crate.position.y = 0.3 * crate.scale.y;
    mq.table.visible = true;
  }

  // ---------------------------------------------------------------- chips and subtitles
  const CHIPS = [[0.35, HOOK.ne + 0.7, 'AHŞAP → BETON?', YEL],
    [S[1].ns + 0.3, S[1].te, '1831 YANGIN', RED], [S[2].ns + 0.3, S[2].te, 'AHŞAP YERİNE BETON', TURQ],
    [S[3].ns + 0.2, S[3].te, '1875 FIRTINA', RED], [S[4].ns + 0.3, S[4].te, 'BETON YIĞINI', RED],
    [S[5].ns + 0.3, S[5].te, '1000 TON BETON SÖKÜLDÜ', TURQ], [S[6].ns + 0.3, S[6].te, 'ELEKTRİK YENİLENDİ', TURQ],
    [S[7].ns + 0.2, S[7].te, 'ESKİSİ Mİ? GÜVENLİ Mİ?', YEL]];
  const $ = (id) => document.getElementById(id);
  const chip = $('chip'), sub = $('sub'), flash = $('flash'), card = $('card'), canvas = $('gl'), sig = $('sig');
  const RED_W = new Set(['yangın', 'yanar', 'çıktı', 'fırtına', 'devirdi', 'tehlike', 'yangındı', 'nefes', 'söküldü', 'dur']);
  const YEL_W = new Set(['beton', 'ahşap', 'ahşaptı', 'ahşabın', 'külahı', 'kafe', 'ofis', 'bin', 'ton', 'elektrik', 'tesisatı', 'yenilendi', 'bakana', 'güvenli', 'eskisi', 'kule', 'yığınına', 'tamir']);
  const norm = (w) => w.toLowerCase().replace(/[^a-zçğıöşüâîû]/g, '');
  const chunks = [];
  for (const Ln of LINES) {
    let cur = [];
    Ln.words.forEach((w, i) => {
      if (cur.length && cur.map((x) => x.w).concat(w.w).join(' ').length > 15) { chunks.push(cur); cur = []; }
      cur.push(w);
      if (i === Ln.words.length - 1 || /[.,?!]$/.test(w.w) || cur.length >= 3) { chunks.push(cur); cur = []; }
    });
  }
  chunks.forEach((c, k) => { c.start = c[0].s; const nx = chunks[k + 1]; c.end = Math.min(nx ? nx[0].s : 99, c[c.length - 1].e + 0.35); });
  const FLASH_AT = [];
  function overlay(t) {
    const ch = CHIPS.find((c) => t >= c[0] && t < c[1]);
    if (ch) { const a = clamp((t - ch[0]) / 0.18), b = clamp((ch[1] - t) / 0.18); chip.textContent = ch[2]; chip.style.setProperty('--c', ch[3]); chip.style.setProperty('--o', Math.min(a, b)); chip.style.setProperty('--s', 0.88 + 0.12 * outBack(a)); }
    else chip.style.setProperty('--o', 0);
    const fl = FLASH_AT.reduce((m, f) => Math.max(m, 1 - Math.abs(t - f) / 0.1), 0); flash.style.setProperty('--o', Math.max(0, fl));
    const c = chunks.find((q) => t >= q.start - 0.02 && t < q.end);
    if (c) sub.innerHTML = c.map((w) => { const n = norm(w.w); const col = RED_W.has(n) ? RED : YEL_W.has(n) ? YEL : '#fff'; const act = t >= w.s; return `<span style="color:${col};opacity:${act ? 1 : 0.38};--s:${act ? 1 : 0.92}">${w.w.replace(/[.,]$/, '').toLocaleUpperCase('tr')}</span>`; }).join(' ');
    else sub.innerHTML = '';
    sub.style.fontSize = '84px'; if (sub.scrollWidth > 880) sub.style.fontSize = Math.floor(84 * 880 / sub.scrollWidth) + 'px';
    sig.style.opacity = t < END_CARD ? 1 : 0;
  }

  // ---------------------------------------------------------------- frame
  const tmp = new THREE.Vector3();
  function renderAt(t) {
    t = Math.max(0, Math.min(t, 59.999));
    if (t >= END_CARD) {
      card.style.display = 'block'; canvas.style.visibility = 'hidden'; chip.style.setProperty('--o', 0); sub.innerHTML = ''; sig.style.opacity = 0; flash.style.setProperty('--o', 0);
      const a = clamp((t - END_CARD) / 0.3); $('b1').style.transform = `scale(${0.9 + 0.1 * outBack(a)})`; $('b2').style.transform = `scale(${0.9 + 0.1 * outBack(clamp((t - END_CARD - 0.12) / 0.3))})`;
      return;
    }
    card.style.display = 'none'; canvas.style.visibility = 'visible';
    U.uTime.value = t;
    stepTey(t); stepWorld(t);
    // camera: base shot + zoom into the step's cut-away part
    const { P, G } = baseCam(t);
    let pos = new THREE.Vector3(...P), tgt = new THREE.Vector3(...G), fov = 38;
    for (let k = 1; k <= 6; k++) {
      const z = ZOOM[k], w = smooth((t - z.t0) / 0.4) * (1 - smooth((t - z.t1) / 0.45)); if (w <= 0.001) continue;
      const at = M(...z.at); const zp = new THREE.Vector3(at.x + 0.09, at.y + 0.04, at.z + z.d), zt = at;
      pos.lerp(zp, w); tgt.lerp(zt, w);
    }
    // meme-style quick zoom on the reply lines (4-8 frames in, then back)
    for (const Ln of LINES) { if (Ln.sp !== 'T') continue; const w = pulse(t, Ln.start, 0.22) * (t < Ln.start + 0.22 ? 1 : 0) + (t >= Ln.start + 0.22 && t < Ln.start + 0.5 ? 1 - smooth((t - Ln.start - 0.22) / 0.28) : 0); fov -= 3.0 * w; }
    camera.position.set(pos.x + 0.015 * Math.sin(t * 0.7), pos.y + 0.01 * Math.sin(t * 0.9 + 1), pos.z); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(tgt);
    const dp = dust.geometry.attributes.position; for (let i = 0; i < 60; i++) { dp.array[i * 3] = camera.position.x - 2 + ((Math.sin(i * 12.98) * 43758.5 % 1 + 1) % 1) * 4 + Math.sin(t * 0.5 + i) * 0.1; dp.array[i * 3 + 1] = 0.3 + (((Math.sin(i * 7.3) * 9 % 1 + 1) % 1) * 2 + t * 0.1 * (1 + i % 3 * 0.3)) % 2.2; dp.array[i * 3 + 2] = camera.position.z - 4 + ((Math.sin(i * 3.1) * 5 % 1 + 1) % 1) * 3; } dp.needsUpdate = true;
    tmp.set(0.2, 0.8, -0.8); env.update(camera, tmp);
    renderer.render(scene, camera);
    overlay(t);
  }
  window.__dbg = { stream, bucket, tey, mq, camera, scene, hammer, crate };
  window.__renderAt = renderAt; window.__recordFrame = renderAt;
  const still = params.get('still'); renderAt(still !== null ? parseFloat(still) : 0);
  window.__ready = true;
}
