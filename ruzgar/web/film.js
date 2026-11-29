// Wind turbine film. Every frame is a pure function of t (window.__renderAt / __recordFrame).
import * as THREE from 'three';
import { createEnvironment, PRESETS, U } from './env.js';
import { Teyfik } from '/pisa/karakter/teyfik.js';
import { part, track, exprAt, mixExpr, talkAt, blinkAmount, clamp, smooth, inOut, outBack, EXPR } from '/pisa/karakter/rig.js';
import { buildGround, buildTurbine, HUB_Y, HUB_Z, PAL } from './world.js';

const W = 1080, H = 1920, END_CARD = 58.5, D2R = Math.PI / 180;
const LINES = await (await fetch('/ruzgar/timeline_lines.json')).json();
await document.fonts.load('700 96px Pop');
const WN = LINES.flatMap((l) => l.words);
const B = LINES.map((l) => ({ ns: l.start, ne: l.end }));            // 9 beats
const RED = '#ff5a5a', YEL = '#ffd23f', TURQ = '#2ee6d6';

PRESETS.wind = { skyEl: 24, el: 24, az: 215, sunI: 3.4, sunC: '#fff1dc', hemiS: '#cfe3ff', hemiG: '#7a8a66', hemiI: 1.0, envI: 0.9,
  turb: 2.2, ray: 1.5, mie: 0.004, mieG: 0.8, fogC: '#d3e4f5', fogD: 0.0009, exp: 0.72, night: 0, cloudLit: '#ffffff', cloudShade: '#bccadc', cloudA: 0.5 };

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 6000);
  const env = createEnvironment(renderer, scene, { preset: 'wind', scale: 120 });
  const sky = scene.children.find((o) => o.material && o.material.uniforms && o.material.uniforms.turbidity);
  scene.add(buildGround());
  const T = buildTurbine(); scene.add(T.root);
  const tey = new Teyfik(); scene.add(tey.group);
  const NACELLE_FLOOR = HUB_Y - 2.3 + 0.175;

  // ---------------------------------------------------------------- wind streaks, rain, storm clouds
  const R_ = (i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
  const streaks = []; const sMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0 });
  for (let i = 0; i < 150; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 7), sMat); m.userData = { x: (R_(i) - 0.5) * 150, y: 4 + R_(i + 100) * 112, z0: R_(i + 200) * 260, sp: 0.8 + R_(i + 300) * 0.6 }; m.visible = false; scene.add(m); streaks.push(m); }
  const rain = []; const rMat = new THREE.MeshBasicMaterial({ color: 0xbfd0e0, transparent: true, opacity: 0 });
  for (let i = 0; i < 260; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.6, 0.06), rMat); m.userData = { x: (R_(i + 400) - 0.5) * 90, y0: R_(i + 500) * 60, z: (R_(i + 600) - 0.5) * 90 }; m.visible = false; scene.add(m); rain.push(m); }
  const clouds = new THREE.Group(); const cMat = new THREE.MeshToonMaterial({ color: 0x4a5059, transparent: true, opacity: 0 });
  for (let i = 0; i < 26; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(26 + R_(i + 700) * 22, 1), cMat); c.position.set((R_(i + 800) - 0.5) * 420, 150 + R_(i + 900) * 40, -80 + (R_(i + 950) - 0.5) * 300); c.scale.y = 0.55; clouds.add(c); }
  clouds.visible = false; scene.add(clouds);
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 3), 3)), new THREE.PointsMaterial({ color: 0xfff3d6, size: 0.08, transparent: true, opacity: 0.4 })); dust.userData.noAO = true; scene.add(dust);

  // ---------------------------------------------------------------- state curves (pure functions of t)
  const K = B; const storm = (t) => smooth((t - (K[5].ns - 0.2)) / 1.8) * (1 - smooth((t - (K[7].ns + 0.8)) / 3.0));
  const wKeys = [[0, 0.35], [K[1].ns, 0.35], [K[1].ns + 3.0, 0.8], [K[5].ns, 0.8], [K[5].ns + 3.8, 2.7], [K[6].ns + 0.4, 2.7], [K[6].ns + 4.2, 0.55], [K[7].ns + 3.0, 0.32], [K[8].ne + 0.5, 0.35], [60, 0.35]];
  const omegaAt = (t) => track(wKeys.map(([a, v]) => [a, v, 'io']), t);
  const THETA = new Float64Array(60 * 240 + 2); { let th = 0; for (let i = 1; i < THETA.length; i++) { th += omegaAt((i - 0.5) / 240) / 240; THETA[i] = th; } }
  const thetaAt = (t) => { const x = Math.max(0, Math.min(t, 59.99)) * 240, i = Math.floor(x); return THETA[i] + (THETA[i + 1] - THETA[i]) * (x - i); };
  const pitchAt = (t) => { const up = smooth((t - (K[6].ns + 0.7)) / 2.7), down = smooth((t - (K[8].ns + 0.2)) / 1.6); return 78 * up * (1 - down); };
  const elecAt = (t) => smooth((t - (K[4].ns + 1.2)) / 0.8);

  // ---------------------------------------------------------------- Teyfik placement per beat
  const BASEP = new THREE.Vector3(5, 0, 6);
  const NAC = { b2: [1.3, NACELLE_FLOOR, 3.2], b3: [1.3, NACELLE_FLOOR, 2.7], b4: [1.3, NACELLE_FLOOR, -3.4] };
  const DOOR = new THREE.Vector3(0, 0, 3.3);
  function teyPose(t) {
    let pos = BASEP.clone(), face = 2.9, vis = true, walk = 0, wph = 0, expr = null; let look = [0, -0.35]; let armL = [0.05, 0.12, 0.25], armR = [0.05, 0.12, 0.25]; let hop = 0, lean = 0, squash = 0, nod = 0;
    const b1 = K[1], b2 = K[2], b3 = K[3], b4 = K[4], b5 = K[5];
    if (t < b1.ne - 1.6) { /* base: watches the blades */ face = 2.9; look = [0, -0.55 + 0.1 * Math.sin(t * 0.8)]; }
    if (t >= b1.ne - 1.6 && t < b1.ne - 0.2) { const u = (t - (b1.ne - 1.6)) / 1.4; pos = BASEP.clone().lerp(DOOR, inOut(u)); face = Math.PI * 0.95 + 0.0; walk = 1; wph = u * 14; if (u > 0.92) vis = false; }
    else if (t >= b1.ne - 0.2 && t < b2.ns - 0.1) vis = false;
    if (t >= b2.ns - 0.1 && t < b4.ne - 1.7) {            // inside the nacelle
      vis = true; const tt = t - b2.ns;
      let z = NAC.b2[2]; if (t > b3.ns - 0.8) z = NAC.b2[2] + (NAC.b3[2] - NAC.b2[2]) * inOut((t - (b3.ns - 0.8)) / 1.0);
      if (t > b4.ns - 0.5) z = NAC.b3[2] + (NAC.b4[2] - NAC.b3[2]) * inOut((t - (b4.ns - 0.5)) / 1.6);
      const moving = (t > b3.ns - 0.8 && t < b3.ns + 0.2) || (t > b4.ns - 0.5 && t < b4.ns + 1.1);
      pos.set(1.3, NACELLE_FLOOR, z); walk = moving ? 1 : 0; wph = z * 6; face = moving ? (z > NAC.b3[2] ? -1.9 : 1.6) : 0.9;
      look = [0.2 * Math.sin(t * 0.7), -0.05];
      // beat gestures: B2 points at the slow shaft, B3 follows the gears, B4 reacts to the spark
      const g2 = during(t, b2.ns + 0.6, b2.ne, 0.3); armL = lerp3(armL, [1.5, 0.1, 0.3], g2); face += 0.5 * g2;
      const g3 = during(t, b3.ns + 1.0, b3.ne, 0.3); armL = lerp3(armL, [1.3, 0.3, 0.5], g3); armR = lerp3(armR, [1.3, 0.3, 0.5], g3);
      const g4 = during(t, b4.ns + 1.0, b4.ne - 1.0, 0.3); armL = lerp3(armL, [0.6, 0.9, 1.4], g4); armR = lerp3(armR, [0.6, 0.9, 1.4], g4); hop += 0.08 * Math.abs(Math.sin((t - b4.ns - 1.2) * 5)) * g4;
    }
    if (t >= b4.ne - 1.7 && t < b5.ns - 0.3) vis = false;      // rides the lift down with the current
    if (t >= b5.ns - 0.3 && t < b5.ns + 1.4) { const u = clamp((t - (b5.ns - 0.3)) / 1.7); pos = DOOR.clone().lerp(BASEP, inOut(u)); walk = u < 1 ? 1 : 0; wph = 30 + u * 14; face = 0.3 + 2.2 * u; vis = u > 0.05; }
    if (t >= b5.ns + 1.4) {                                  // at the base for storm / pitch / calm / loop
      pos = BASEP.clone(); face = 2.9; look = [0, -0.55];
      const sf = storm(t); look = [0.1 * Math.sin(t * 9) * sf, -0.55 + 0.1 * sf];
      armL = lerp3(armL, [0.6, 0.9, 1.4], sf); armR = lerp3(armR, [0.6, 0.9, 1.4], sf); lean -= 0.08 * sf; hop += 0.02 * Math.abs(Math.sin(t * 11)) * sf;
      const g6 = during(t, K[6].ns + 0.6, K[6].ne, 0.3); armL = lerp3(armL, [1.9, 0.3, 0.3], g6);
    }
    expr = exprAt(TE, t);
    if (!vis) return { vis: false };
    tey.setPose({ t, pos: [pos.x, pos.y, pos.z], rotY: face, walk: wph, walkAmt: walk, expr, talk: 0, blink: blinkAmount(t, 3), armL, armR, look, lean, hop, squash, nod, sway: 0.01 * Math.sin(t * 1.2) });
    return { vis: true };
  }
  const lerp3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  const during = (t, a, b, f = 0.25) => smooth((t - a) / f) * (1 - smooth((t - b) / f));
  const TE = [[0, 'curious'], [K[0].ne - 0.5, 'curious'], [K[1].ns + 0.8, 'neutral'], [K[2].ns, 'curious'], [K[2].ns + 3.5, 'troubled'], [K[3].ns + 3.0, 'surprised'], [K[3].ne, 'understood'], [K[4].ns + 1.2, 'surprised'], [K[4].ns + 2.6, 'happy'], [K[5].ns + 0.4, 'horror'], [K[5].ne, 'troubled'], [K[6].ns + 1.5, 'curious'], [K[6].ne, 'understood'], [K[7].ns + 2.0, 'happy'], [K[8].ns, 'happy'], [K[8].ne, 'curious']];

  // ---------------------------------------------------------------- cameras (position, target) per beat; consecutive beats never share a framing
  const NACX = 22;
  const CAM = [
    [0.0, [70, 12, 150], [0, 48, 0]], [K[0].ne + 0.4, [64, 11, 140], [0, 50, 0]],
    [K[1].ns + 0.3, [-105, 14, 100], [0, 50, 0]], [K[1].ne - 0.4, [-112, 16, 92], [0, 52, 0]],
    [K[1].ne + 1.0, [14, 42, 22], [0, 72, 0]], [K[2].ns + 0.2, [NACX + 1, 91.8, 43], [0, 90.2, -1]], [K[2].ne + 0.2, [NACX, 91.5, 42], [0, 90.2, -1]],
    [K[3].ns + 0.5, [19, 90.6, -0.8], [0, 90.5, -0.8]], [K[3].ne, [18.5, 90.6, -0.9], [0, 90.5, -0.9]],
    [K[4].ns + 0.4, [22, 89.9, -6.2], [0, 90.0, -6.2]], [K[4].ne - 2.4, [21, 90.0, -6.0], [0, 90.0, -6.0]],
    [K[4].ne - 0.6, [18, 66, 24], [0, 56, 0]], [K[5].ns + 0.3, [-90, 6, 100], [0, 42, 0]], [K[5].ne, [-94, 6, 96], [0, 46, 0]],
    [K[6].ns + 0.2, [-40, 82, 168], [0, 88, 0]], [K[6].ne, [-34, 84, 160], [0, 88, 0]],
    [K[7].ns + 0.3, [110, 40, -90], [0, 62, 0]], [K[7].ne, [105, 44, -86], [0, 62, 0]],
    [K[8].ns + 0.4, [70, 70, 100], [0, 60, 0]], [K[8].ne + 0.3, [70, 12, 150], [0, 48, 0]], [60, [70, 12, 150], [0, 48, 0]],
  ];
  const camAt = (t) => ({ P: track(CAM.map(([tt, p]) => [tt, p, 'io']), t), G: track(CAM.map(([tt, , g]) => [tt, g, 'io']), t) });

  // ---------------------------------------------------------------- chips and subtitles
  const CHIPS = [[0.2, K[0].ne + 1.0, 'ELEKTRİK NASIL?', YEL], [K[1].ns, K[1].ne + 1.4, 'RÜZGÂR', YEL], [K[2].ns, K[2].ne + 1.2, '30-60 RPM', RED], [K[3].ns, K[3].ne + 1.2, '1000-1800 RPM', TURQ],
    [K[4].ns, K[4].ne + 0.8, 'ELEKTRİK', YEL], [K[5].ns, K[5].ne + 1.0, 'FIRTINA', RED], [K[6].ns, K[6].ne + 1.0, 'AÇI DEĞİŞİR', TURQ], [K[7].ns, K[7].ne + 0.8, 'GÜVENDE', TURQ]];
  const $ = (id) => document.getElementById(id);
  const chip = $('chip'), sub = $('sub'), flash = $('flash'), card = $('card'), canvas = $('gl'), sig = $('sig');
  const RED_W = new Set(['yavaş', 'fırtınaya', 'zarar', 'hızlı', 'çıkmaz', 'gereğinden']);
  const YEL_W = new Set(['elektrik', 'jeneratör', 'jeneratöre', 'dişli', 'rüzgâr', 'rüzgâra', 'kanat', 'kanadı', 'türbinini', 'mil', 'açısı', 'güvende', 'kat', 'kutusu', 'mıknatıs', 'kablolar']);
  const norm = (w) => w.toLowerCase().replace(/[^a-zçğıöşüâîû]/g, '');
  const chunks = [];
  for (const Ln of LINES) {
    let cur = [];
    Ln.words.forEach((w, i) => {
      if (cur.length && cur.map((x) => x.w).concat(w.w).join(' ').length > 15) { chunks.push(cur); cur = []; }
      cur.push(w);
      if (i === Ln.words.length - 1 || /[.,?!:]$/.test(w.w) || cur.length >= 3) { chunks.push(cur); cur = []; }
    });
  }
  chunks.forEach((c, k) => { c.start = c[0].s; const nx = chunks[k + 1]; c.end = Math.min(nx ? nx[0].s : 99, c[c.length - 1].e + 0.35); });
  function overlay(t) {
    const ch = CHIPS.find((c) => t >= c[0] && t < c[1]);
    if (ch) { const a = clamp((t - ch[0]) / 0.18), b = clamp((ch[1] - t) / 0.18); chip.textContent = ch[2]; chip.style.setProperty('--c', ch[3]); chip.style.setProperty('--o', Math.min(a, b)); chip.style.setProperty('--s', 0.88 + 0.12 * outBack(a)); }
    else chip.style.setProperty('--o', 0);
    const c = chunks.find((q) => t >= q.start - 0.02 && t < q.end);
    if (c) sub.innerHTML = c.map((w) => { const n = norm(w.w); const col = RED_W.has(n) ? RED : YEL_W.has(n) ? YEL : '#fff'; const act = t >= w.s; return `<span style="color:${col};opacity:${act ? 1 : 0.38};--s:${act ? 1 : 0.92}">${w.w.replace(/[.,:]$/, '').toLocaleUpperCase('tr')}</span>`; }).join(' ');
    else sub.innerHTML = '';
    sub.style.fontSize = '84px'; if (sub.scrollWidth > 880) sub.style.fontSize = Math.floor(84 * 880 / sub.scrollWidth) + 'px';
    sig.style.opacity = t < END_CARD ? 1 : 0; flash.style.setProperty('--o', 0);
  }

  // ---------------------------------------------------------------- world state per frame
  const sunBase = env.sun.intensity, STORMC = new THREE.Color('#4a525c'), CALMC = new THREE.Color('#d3e4f5');
  const tmp = new THREE.Vector3();
  function stepWorld(t) {
    const th = thetaAt(t), om = omegaAt(t), st = storm(t), pit = pitchAt(t) * D2R, el = elecAt(t);
    // rotor + blades
    T.rotor.rotation.z = th; T.blades.forEach((b) => { b.rotation.y = pit; });
    const overspeed = smooth((om - 1.2) / 1.4) * (pit < 0.2 ? 1 : 0);
    T.bladeMats.forEach((m) => m.emissive.setRGB(0.55 * overspeed, 0.05 * overspeed, 0.05 * overspeed));
    // shafts and gears (angular speed ratios)
    T.lsShaft.rotation.set(Math.PI / 2, th, 0);
    T.gears.forEach((g) => { g.rotation.x = th * g.userData.ratio + g.userData.phase; });
    T.hsShaft.rotation.set(Math.PI / 2, th * 29.7, 0);
    T.rotorBar.rotation.set(Math.PI / 2, th * 29.7, 0);
    // highlight logic: B2 slow shaft red, B3 gears turquoise, B4 generator yellow
    const h2 = during(t, K[2].ns + 0.8, K[2].ne + 0.5, 0.3), h3 = during(t, K[3].ns + 0.6, K[3].ne + 0.8, 0.3), h4 = el * (1 - during(t, 999, 999, 1));
    T.lsMat.emissive.setRGB(0.7 * h2, 0.08 * h2, 0.08 * h2);
    T.gearMats.forEach((m) => m.emissive.setRGB(0.05 * h3, 0.75 * h3, 0.68 * h3));
    T.hsMat.emissive.setRGB(0.05 * h3, 0.75 * h3, 0.68 * h3);
    const glow = 0.5 + 0.5 * Math.sin(t * 13);
    T.genMat.emissive.setRGB(0.55 * el * (0.7 + 0.3 * glow), 0.42 * el * (0.7 + 0.3 * glow), 0.02 * el);
    T.coilMat.emissive.setRGB(0.8 * el * (0.6 + 0.4 * glow), 0.55 * el * (0.6 + 0.4 * glow), 0.0);
    T.sparks.forEach((s, i) => { const on = el > 0.5 && Math.sin(t * 17 + i * 2.1) > 0.35; s.visible = on; s.position.set(0.6 + Math.sin(t * 9 + i) * 0.9, 0.2 + Math.sin(t * 7 + i * 1.7) * 1.2, -7 + Math.cos(t * 11 + i) * 1.6); });
    // tower fades to show the cable when the current goes down
    const see = smooth((t - (K[4].ns + 3.4)) / 0.7) * (1 - smooth((t - (K[5].ns + 0.2)) / 0.8));
    T.towerMat.opacity = 1 - 0.85 * see; T.towerOl.visible = see < 0.04; T.cable.visible = see > 0.02 || (el > 0.5 && t < K[5].ns + 0.8);
    T.cable.visible = el > 0.5 && see > 0.02 || (t > K[4].ns + 3.4 && t < K[5].ns + 1.0);
    const cv = T.cable.visible;
    T.dots.forEach((d, i) => { d.visible = cv; const u = ((t * 0.28 + i / T.dots.length) % 1); const p = T.cableCurve.getPoint(u); d.position.copy(p); d.scale.setScalar(0.8 + 0.4 * Math.sin(t * 8 + i)); });
    const lampOn = t > K[4].ne - 0.4 && t < K[8].ns + 1.8 ? 1 : 0; T.lampBulb.material.color.setHex(lampOn ? 0xffe36b : 0x666b70); T.lampHalo.material.opacity = lampOn * (0.3 + 0.06 * Math.sin(t * 6));
    // pitch hint (turquoise arc) while the blades turn
    const hint = during(t, K[6].ns + 0.4, K[6].ns + 4.0, 0.3); T.arc.visible = T.arcHead.visible = hint > 0.02; T.arc.scale.setScalar(2.6 * (0.6 + 0.4 * hint)); T.arc.position.z = 3.2; T.arcHead.position.set(-Math.cos(0.1) * 7.3, 0, 3.2);
    T.arc.rotation.z = -0.2; T.arcHead.visible = false;
    // tower sway + nacelle shake in the storm
    const sway = 0.0035 * st * (Math.sin(t * 5.3) + 0.6 * Math.sin(t * 8.9)); T.root.rotation.z = 0; T.tower.rotation.z = 0;
    T.N.position.x = 0.12 * st * Math.sin(t * 17) * overspeed; T.N.position.y = HUB_Y + 0.08 * st * Math.sin(t * 23) * overspeed;
    // wind streaks: left-to-right when seen from +x; red-tinged in the storm
    const wv = 0.55 + 1.4 * st + (t > K[1].ns ? 0.0 : 0);
    const wOn = Math.max(smooth((t - K[1].ns + 0.2) / 0.6) * (1 - smooth((t - K[1].ne - 1.2) / 1.2)), st, 0.12 * smooth((t - K[7].ns) / 1.0));
    sMat.opacity = 0.65 * wOn; sMat.color.setRGB(1, 1 - 0.5 * st, 1 - 0.55 * st);
    streaks.forEach((m, i) => { m.visible = wOn > 0.02; const u = m.userData; const z = 130 - ((u.z0 + t * 60 * wv * u.sp) % 260); m.position.set(u.x, u.y, z); });
    // rain + storm sky
    rMat.opacity = 0.55 * st; rain.forEach((m) => { m.visible = st > 0.05; const u = m.userData; m.position.set(camera.position.x + u.x, camera.position.y + 32 - ((u.y0 + t * 55) % 60), camera.position.z + u.z); m.rotation.z = 0.25; });
    clouds.visible = st > 0.02; cMat.opacity = 0.9 * st;
    if (sky) { const u = sky.material.uniforms; u.turbidity.value = 2.2 + 17 * st; u.rayleigh.value = 1.5 - 0.9 * st; u.mieCoefficient.value = 0.004 + 0.026 * st; }
    scene.fog.color.copy(CALMC).lerp(STORMC, st); scene.fog.density = 0.0009 * (1 + 2.4 * st);
    env.sun.intensity = sunBase * (1 - 0.72 * st) + 0.0; env.hemi.intensity = 1.0 - 0.45 * st; scene.environmentIntensity = 0.9 - 0.4 * st;
    renderer.toneMappingExposure = 0.72 - 0.06 * st;
    return { st };
  }

  // ---------------------------------------------------------------- frame
  function renderAt(t) {
    t = Math.max(0, Math.min(t, 59.999));
    if (t >= END_CARD) { card.style.display = 'block'; canvas.style.visibility = 'hidden'; chip.style.setProperty('--o', 0); sub.innerHTML = ''; sig.style.opacity = 0; const a = clamp((t - END_CARD) / 0.3); $('qa').style.transform = `scale(${0.9 + 0.1 * outBack(a)})`; return; }
    card.style.display = 'none'; canvas.style.visibility = 'visible';
    U.uTime.value = t;
    const tp = teyPose(t); tey.group.visible = tp.vis;
    const { P, G } = camAt(t);
    camera.position.set(P[0] + 0.05 * Math.sin(t * 0.7), P[1] + 0.03 * Math.sin(t * 0.9 + 1), P[2]); camera.lookAt(G[0], G[1], G[2]);
    camera.updateMatrixWorld();
    stepWorld(t);
    const dp = dust.geometry.attributes.position; for (let i = 0; i < 60; i++) { dp.array[i * 3] = camera.position.x - 6 + R_(i) * 12; dp.array[i * 3 + 1] = camera.position.y - 3 + ((R_(i + 40) * 8 + t * 0.2) % 8); dp.array[i * 3 + 2] = camera.position.z - 14 + R_(i + 80) * 10; } dp.needsUpdate = true;
    tmp.set(0, Math.min(G[1], 70), 0); env.update(camera, tmp);
    renderer.render(scene, camera);
    overlay(t);
  }
  window.__dbg = { scene, camera, tey, T, K };
  window.__renderAt = renderAt; window.__recordFrame = renderAt;
  const still = params.get('still'); renderAt(still !== null ? parseFloat(still) : 0);
  window.__ready = true;
}
