// "Yürüyen merdivenin basamakları nereye gidiyor?" — Teyfik (soran) + Bekir (AVM güvenlikçisi, bilen). Her kare t'nin saf fonksiyonu: window.__renderAt(t)
import * as THREE from 'three';
import { Teyfik } from '../../pagoda/karakter/teyfik.js';
import { ANIMS } from '../../pagoda/karakter/anim.js';
import { Bekir } from '../karakter/bekir.js';
import { buildWorld, ESC, DIY, diyUpdate, PAL } from './world.js';
import { speedKeys, buildPhase } from './speed.js';
import { track, exprAt, talkAt, blinkAmount, clamp, smooth, inOut, outBack, EXPR, mixExpr, toon } from '../../pagoda/karakter/rig.js';

const W_ = 1080, H_ = 1920;
const LINES = await (await fetch('/merdiven/timeline_lines.json')).json();
const S = (i) => LINES[i].start, E = (i) => LINES[i].end;
const WORDS = { T: LINES.filter((l) => l.sp === 'T').flatMap((l) => l.words), B: LINES.filter((l) => l.sp === 'B').flatMap((l) => l.words) };
const END_CARD = Math.ceil((E(10) + 0.25) * 10) / 10, TOTAL = 38.0, LOOP_FADE = 0.55;
await document.fonts.load('700 96px Pop');
const PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;
const lerpV = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const phaseAt = buildPhase(speedKeys(S, E));
const fk = (...a) => ({ fk: a });
const IK = (x, y, z, pole, wrist) => ({ ik: [x, y, z], pole, wrist });
const X = (n, w = 1) => (w === 1 ? EXPR[n] : mixExpr([[n, w], ['neutral', 1 - w]]));
const T_FALL = S(2) + 0.0;

// ------------------------------------------------------------ kamera planları: [t, konum, hedef]
const SHOTS = [
  { a: 0, b: 1.5, pos: [[0, [6.2, 4.7, 10.0]], [1.5, [6.6, 4.4, 8.6]]], tgt: [[0, [6.9, 3.7, 0.4]], [1.5, [7.2, 3.6, 0.4]]] },                                      // A1 üst uç, basamak düzleşir, Teyfik bakar
  { a: 1.5, b: S(1) - 0.04, pos: [[1.5, [6.6, 4.4, 8.6]], [S(1) - 0.04, [6.7, 4.0, 6.4]]], tgt: [[1.5, [7.2, 3.6, 0.4]], [S(1) - 0.04, [7.6, 3.6, 0.6]]] },       // A2 dalış: tarağa yaklaş
  { a: S(1) - 0.04, b: S(3) - 0.05, pos: [[S(1), [-9.0, 1.8, 12.8]], [S(2) + 0.1, [-9.7, 1.7, 12.8]], [S(3) - 0.05, [-10.2, 1.5, 12.2]]], tgt: [[S(1), [-9.1, 1.4, 1.8]], [S(2) + 0.1, [-9.7, 1.3, 1.9]], [S(3) - 0.05, [-10.4, 1.0, 2.4]]], wipeIn: true },   // B+C kendi merdivenim, düşüş
  { a: S(3) - 0.05, b: S(4) - 0.05, pos: [[S(3), [-9.3, 1.6, 11.5]], [S(4) - 0.05, [-9.2, 1.5, 10.5]]], tgt: [[S(3), [-9.3, 1.2, 3.0]], [S(4) - 0.05, [-9.3, 1.25, 3.0]]] },                // D Bekir geliyor
  { a: S(4) - 0.05, b: S(5) - 0.05, pos: [[S(4), [-0.4, 2.3, 14.0]], [S(5) - 0.05, [1.2, 2.2, 13.0]]], tgt: [[S(4), [-0.4, 1.6, 0.8]], [S(5) - 0.05, [1.8, 1.5, 0.5]]] },                  // E iki ayrı ray
  { a: S(5) - 0.05, b: S(6) - 0.05, pos: [[S(5), [-3.0, 1.3, 7.2]], [S(6) - 0.05, [-2.6, 1.2, 6.5]]], tgt: [[S(5), [-1.6, 1.0, 1.0]], [S(6) - 0.05, [-1.2, 1.0, 1.0]]] },                   // F düşünme
  { a: S(6) - 0.05, b: S(7) - 0.05, pos: [[S(6), [6.2, 4.2, 11.0]], [E(6), [6.8, 4.2, 9.8]]], tgt: [[S(6), [7.0, 3.2, 0.4]], [E(6), [7.4, 3.4, 0.4]]] },                                // G raylar birleşir
  { a: S(7) - 0.05, b: S(8) - 0.05, pos: [[S(7), [9.8, 4.1, 4.8]], [E(7), [9.0, 3.9, 3.8]]], tgt: [[S(7), [7.9, 3.7, 0.0]], [E(7), [7.9, 3.7, 0.0]]] },                                  // H bağcık (profil)
  { a: S(8) - 0.05, b: S(9) - 0.05, pos: [[S(8), [9.4, 5.2, 3.4]], [E(8), [8.4, 4.8, 2.4]]], tgt: [[S(8), [7.2, 3.5, 0.1]], [E(8), [7.1, 3.5, 0.0]]] },                                  // I tarak makro
  { a: S(9) - 0.05, b: S(10) - 0.05, track: true },                                                                                                                                      // J zincir, POV
  { a: S(10) - 0.05, b: 99, pos: [[S(10), [11.6, 5.0, 9.8]], [END_CARD, [10.8, 4.9, 8.8]]], tgt: [[S(10), [8.4, 4.0, 0.6]], [END_CARD, [8.4, 4.1, 0.8]]] },                              // K final
];
const COVER_SHOT = { a: 0, b: 99, pos: [[0, [8.0, 4.6, 7.0]], [9, [8.0, 4.6, 7.0]]], tgt: [[0, [7.7, 3.9, 0.5]], [9, [7.7, 3.9, 0.5]]] };
const shotOf = (t) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];
const WIPES = [1.5 * 0 + S(1) - 0.04, S(4) - 0.05, S(5) - 0.05, S(6) - 0.05, S(7) - 0.05, S(8) - 0.05, S(9) - 0.05, S(10) - 0.05];

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, W_ / H_, 0.1, 400);
  const world = buildWorld(scene);
  const loop = world.loop, NS = world.NSTEP, PITCH = world.PITCH;
  const tey = new Teyfik(), bek = new Bekir();
  const teyW = new THREE.Group(); teyW.add(tey.group); scene.add(teyW); scene.add(bek.group);
  const fill = new THREE.DirectionalLight(0xfff4e6, 0.9); scene.add(fill, fill.target);
  const csT = new THREE.Mesh(new THREE.CircleGeometry(0.34, 16), new THREE.MeshBasicMaterial({ color: 0x3a3022, transparent: true, opacity: 0.3, depthWrite: false })); csT.rotation.x = -PI / 2; scene.add(csT);
  const csB = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), new THREE.MeshBasicMaterial({ color: 0x3a3022, transparent: true, opacity: 0.3, depthWrite: false })); csB.rotation.x = -PI / 2; scene.add(csB);
  // band rulosu (Teyfik'in elinde), bağcık, yıldızlar, çarpı işareti
  const tape = new THREE.Group(); { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.028, 6, 12), toon(0xe9d9a0)); const core = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 8), toon(0x9a8350)); core.rotation.x = PI / 2; tape.add(ring, core); tape.position.set(0, -0.08, 0.05); tape.rotation.y = PI / 2; tey.rig.armL.c.add(tape); }
  const lace = []; { let par = tey.rig.legR.c; const base = new THREE.Group(); base.position.set(0.0, -0.03, 0.12); par.add(base); par = base; for (let i = 0; i < 7; i++) { const seg = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 5), toon(0xf4f0e6)); m.rotation.x = PI / 2; m.position.z = 0.035; seg.add(m); seg.position.z = i === 0 ? 0 : 0.07; par.add(seg); par = seg; lace.push(seg); } const tip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 5, 4), toon(0xf4f0e6)); tip.position.z = 0.075; par.add(tip); }
  const stars = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: 0xffe14a })); stars.add(s); } tey.rig.head.add(stars); stars.visible = false;
  const xTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = '#e8261c'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(24, 24); g.lineTo(104, 104); g.moveTo(104, 24); g.lineTo(24, 104); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const xMat = new THREE.MeshBasicMaterial({ map: xTex, transparent: true, depthWrite: false });
  const xSide = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38), xMat); xSide.position.set(0.24, 0.17, 0.585); const xTop = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), xMat); xTop.rotation.x = -PI / 2; xTop.position.set(0.25, 0.318, 0);
  const xGrp = new THREE.Group(); xGrp.add(xSide, xTop); xGrp.visible = false;
  const arrowM = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 4), new THREE.MeshBasicMaterial({ color: 0xe8261c })); arrowM.rotation.x = PI; arrowM.position.set(0.25, 1.05, 0.6); xGrp.add(arrowM);
  // başlat düğmesi (kendi merdiven)
  const btn = new THREE.Group(); { const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.3), toon(0x3a3f4d)); base.position.y = 0.25; const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10), toon(0xe5483b)); cap.position.set(0, 0.54, 0); btn.add(base, cap); btn.userData.cap = cap; btn.position.set(-7.2, 0, 2.2); scene.add(btn); }
  // rayların yükseklik farkı gösterge çubukları (sarı): x konumlarında A-B ray farkı
  const gapBars = []; {
    const xsb = [2.4, 4.2, 5.4, 5.95, 6.5, 7.0]; const o = {};
    for (const xb of xsb) {
      let sA = 0; for (let m = 0; m < loop.M; m++) if (loop.X[m] >= xb && loop.Y[m] > -0.2) { sA = m * loop.L / loop.M; break; }
      loop.at(sA, o); const yA = o.y; let best = 9, yB = yA, bd = 9;
      for (let k = 0; k < 4000; k++) { const s = sA + (k - 2000) * 0.002; loop.at(s, o); const bx = o.x + Math.cos(o.phi) * ESC.WB, by = o.y + Math.sin(o.phi) * ESC.WB; const d = Math.abs(bx - xb); if (d < bd && by < 3.6 && by > -0.9) { bd = d; yB = by; } }
      void best; const gap = Math.max(0, yA - yB);
      const grp = new THREE.Group(); const bar = new THREE.Mesh(new THREE.BoxGeometry(0.035, Math.max(gap, 0.02), 0.035), new THREE.MeshBasicMaterial({ color: 0xffe14a })); bar.position.y = -gap / 2;
      const capT = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.026, 0.03), new THREE.MeshBasicMaterial({ color: 0xffe14a })); const capB = capT.clone(); capB.position.y = -gap;
      grp.add(bar, capT, capB); grp.position.set(xb, yA, 0.64); scene.add(grp); gapBars.push(grp);
    }
  }
  const markIdx = (() => { const sTop = (() => { for (let m = 0; m < loop.M; m++) if (loop.X[m] >= 7.15 && loop.Y[m] > 3) return m * loop.L / loop.M; return 0; })(); return ((Math.round((sTop - 0.55 - phaseAt(S(9))) / PITCH) % NS) + NS) % NS; })();
  world.steps[markIdx].add(xGrp);

  // ------------------------------------------------------------ yazı katmanı
  const ov = document.getElementById('ov');
  const chip = document.getElementById('chip'), sub = document.getElementById('sub'), card = document.getElementById('card'), sig = document.getElementById('sig');
  sig.style.display = 'none';
  const wipe = document.createElement('div'); wipe.style.cssText = 'position:absolute;top:0;left:0;width:1080px;height:1920px;background:linear-gradient(90deg,#ffb23f 0,#ffb23f 6%,#fff3d4 6%,#fff3d4 100%);opacity:0;'; ov.appendChild(wipe);
  const myth = document.createElement('canvas'); myth.width = 540; myth.height = 400; myth.style.cssText = 'position:absolute;left:270px;top:360px;width:540px;height:400px;opacity:0;'; ov.appendChild(myth); const mg = myth.getContext('2d');
  const CHIPCOL = { T: '#ffd23f', B: '#7ee7ff' };
  const LABELS = [[0.2, E(0) + 0.1, 'NEREYE GİDİYOR?', '#ffd23f'], [S(1) + 0.15, E(1) + 0.05, 'KENDİ MERDİVENİM', '#ff8fab'], [S(4) + 0.1, E(4) + 0.1, 'İKİ AYRI RAY', '#7ee7ff'], [S(6) + 0.3, E(6) + 0.15, 'RAYLAR BİRLEŞİR', '#ffd23f'], [S(8) + 0.1, E(8) + 0.1, 'TARAK PLAKASI', '#ff9f4a'], [S(10) + 0.05, E(10) + 0.2, 'GERİ DÖNÜYOR!', '#ffd23f']];
  const GROUPS = [];
  for (const l of LINES) for (let i = 0; i < l.words.length; i += (l.words.length % 3 === 1 && i >= l.words.length - 4 ? 2 : 3)) { const ws = l.words.slice(i, i + ((l.words.length % 3 === 1 && i >= l.words.length - 4) ? 2 : 3)); ws.forEach((w) => { w.sp = l.sp; }); GROUPS.push(ws); }
  const clean = (w) => w.replace(/[.,!?:;]/g, '').toLocaleUpperCase('tr');
  function setSub(t) {
    let g = null;
    for (let i = 0; i < GROUPS.length; i++) { const a = GROUPS[i][0].s - 0.04, b = i + 1 < GROUPS.length ? Math.max(GROUPS[i + 1][0].s - 0.04, a + 0.1) : GROUPS[i][GROUPS[i].length - 1].e + 0.2; if (t >= a && t < b) { g = GROUPS[i]; break; } }
    if (!g || t >= END_CARD) { sub.innerHTML = ''; sub.dataset.k = ''; return; }
    const key = GROUPS.indexOf(g) + ':' + g.map((w) => (t >= w.s - 0.02 ? 1 : 0)).join('');
    if (sub.dataset.k !== key) {
      sub.dataset.k = key;
      sub.innerHTML = g.map((w) => { const on = t >= w.s - 0.02 && t < w.e + 0.1; return `<span style="color:${on ? CHIPCOL[w.sp] : '#fff'};--s:${on ? 1.06 : 1}">${clean(w.w)}</span>`; }).join('');
      sub.style.fontSize = '88px'; const wd = [...sub.children].reduce((a, c) => a + c.offsetWidth, 0) + 20 * sub.children.length; if (wd > 960) sub.style.fontSize = Math.floor(88 * 960 / wd) + 'px';
    }
  }
  sub.style.top = '1262px'; sub.style.left = '0'; sub.style.width = '1080px'; sub.style.whiteSpace = 'nowrap'; sub.style.display = 'flex'; sub.style.justifyContent = 'center'; sub.style.alignItems = 'baseline'; sub.style.gap = '22px';

  // ------------------------------------------------------------ yardımcılar
  const wToL = (rotY, pos, wp) => { const d = V3(wp[0] - pos[0], wp[1] - pos[1], wp[2] - pos[2]); const c = Math.cos(-rotY), s = Math.sin(-rotY); return [d.x * c + d.z * s, d.y, -d.x * s + d.z * c]; };   // dünya noktası → karakter uzayı
  const gaze = (rotY, pos, wp, hy = 1.2) => { const l = wToL(rotY, pos, [wp[0], wp[1] - hy + pos[1], wp[2]]); return [clamp(Math.atan2(l[0], l[2]), -0.85, 0.85), clamp(-Math.atan2(l[1] + 0.0, Math.hypot(l[0], l[2])), -0.4, 0.4)]; };
  const listen = (t, seed) => ({ blink: blinkAmount(t, seed), nod: 0.04 * Math.sin(t * 3.1 + seed) });
  const TALK = (sp, t) => talkAt(WORDS[sp], t);
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), tmpP = {};
  const stepWorld = (idx, ph, out) => { loop.at(idx * PITCH + ph, tmpP); out.set(tmpP.x, tmpP.y, 0); return tmpP.phi; };
  const mkP = new THREE.Vector3();

  // ------------------------------------------------------------ Teyfik senaryosu
  function teyfikAt(t, ph) {
    const o = { wrap: { p: [0, 0, 0], rz: 0 }, vis: true, tape: false, stars: false, lace: 0, btn: 0 };
    const tk = TALK('T', t), base = { t, talk: tk, ...listen(t, 3) };
    if (t < S(1) - 0.04) {                                                       // A: üst uçta eğilmiş, tarağa bakıyor
      const lt = t, pk = ANIMS.peek.f(lt + 0.5, 1);
      o.pos = [8.2, 3.5, 1.0]; o.rotY = -1.05; o.pose = { ...pk, ...base, look: [lerp(0.5, -0.1, smooth((lt - 1.7) / 0.6)), lerp(-0.25, 0.05, smooth((lt - 1.7) / 0.6))], expr: exprAt([[0, 'curious'], [1.9, 'suspicious'], [2.2, 'curious']], t), lean: 0.42 * (1 - smooth((lt - 1.9) / 0.5)) + 0.05, blink: blinkAmount(t, 4) };
    } else if (t < S(2) - 0.02) {                                                // B: kendi merdivenini yapıyor (bantlıyor), son kelimede düğmeye basar
      const lt = t - S(1), w = lt * 7, press = smooth((t - (S(1) + 2.9)) / 0.25) * (1 - smooth((t - (S(1) + 3.3)) / 0.3));
      o.pos = [-8.0, 0, 2.7]; o.rotY = 0.3; o.tape = true;
      o.pose = { ...base, lean: 0.12, twist: -0.1 * Math.sin(lt * 1.5), look: [-0.15, 0.1], armL: IK(0.2 + 0.07 * Math.sin(w), 0.66, 0.36, [1, 0, -0.5]), armR: press > 0.01 ? IK(-0.15 + 0.1 * press, 0.62 - 0.1 * press, 0.36 + 0.25 * press, [-1, 0, -0.4]) : IK(-0.2, 0.62 + 0.05 * Math.sin(w * 2 + 1), 0.34, [-1, 0, -0.5]), handL: 'grip', handR: press > 0.01 ? 'fist' : 'open', expr: exprAt([[0, 'happy'], [3.0, 'happy']], lt), hop: 0.02 * Math.abs(Math.sin(lt * 7)) * (lt > 3 ? 0 : 1) };
      o.btn = press;
    } else if (t < S(3) - 0.0) {                                                 // C: bantın üstünde kayıp düşüyor
      const lt = t - S(2), N = DIY, sl = N.len;
      const sx = (s) => [N.x0 + Math.cos(N.ang) * s, N.y0 + Math.sin(N.ang) * s + 0.3];
      let s = 0.4, rz = 0, dz = 1.8, expr = 'surprised', flail = 0, sq = 0, onFloor = 0;
      if (lt < 0.5) { s = lerp(0.2, 1.4, smooth(lt / 0.5)); rz = 0.1 * smooth(lt / 0.5); }
      else if (lt < 1.2) { const k = smooth((lt - 0.5) / 0.7); s = lerp(1.4, 0.4, k); rz = lerp(0.1, 1.25, k); flail = 1; expr = 'horror'; }
      else { const k = clamp((lt - 1.2) / 0.5); s = 0.4; rz = lerp(1.25, 1.52, outBack(k, 1.5)); onFloor = smooth(k); sq = 0.08 * Math.sin(Math.PI * clamp((lt - 1.2) / 0.35)); expr = 'horror'; }
      const [bx, by] = sx(Math.max(s, 0));
      const landX = N.x0 - 0.35 - 0.9 * smooth((lt - 0.95) / 0.5), landY = lerp(by, 0.32, onFloor);
      const px = onFloor > 0 ? lerp(bx, landX, onFloor) : bx; o.pos = [0, 0, 0]; o.rotY = 0.35; o.wrap = { p: [px, landY - 0.02, dz + 0.5], rz: rz, pivotY: 0 };
      const wob = Math.sin(lt * 26) * flail;
      o.pose = { ...base, lean: -0.15 * flail, armL: fk(1.2 + 0.4 * wob, 1.5, 0.3, 0, 0, 0), armR: fk(1.2 - 0.4 * wob, 1.5, 0.3), handL: 'open', handR: 'open', expr: EXPR[expr], squash: sq, look: [0, 0.1], blink: 0, hop: 0, footL: [0.095, 0.2 + 0.1 * wob, 0.1], footR: [-0.095, 0.2 - 0.1 * wob, 0.05] };
      o.stars = lt > 1.6; o.tape = lt < 0.4;
    } else if (t < S(4) - 0.05) {                                                // D: yerde oturmuş, afallamış; Bekir'i dinliyor
      const lt = t - S(3);
      o.pos = [-10.6, 0, 3.0]; o.rotY = 0.7; o.stars = lt < 1.4;
      o.pose = { ...base, sit: 1, lean: 0.08, look: gaze(0.7, [-10.6, 0, 3.0], [-8.9, 1.5, 3.2], 0.8), armL: fk(0.4, 0.5, 0.5), armR: fk(0.2, 0.3, 0.8), handL: 'relaxed', handR: 'relaxed', expr: exprAt([[0, 'horror'], [0.9, 'suspicious'], [2.2, 'curious']], lt) };
    } else if (t < S(5) - 0.05) {                                                // E: ayakta, rayları izliyor
      const lt = t - S(4);
      o.pos = [0.6, 0, 3.6]; o.rotY = -0.55;
      o.pose = { ...base, lean: 0.06, look: gaze(-0.55, [0.6, 0, 3.6], [-0.6, 1.4, 0.5], 0.9), armL: fk(0.3, 0.3, 0.7), armR: fk(0.05, 0.25, 0.3), handL: 'relaxed', handR: 'relaxed', expr: exprAt([[0, 'curious'], [1.8, 'understood']], lt) };
    } else if (t < S(6) - 0.05) {                                                // F: "Rayların ne alakası var?" düşünme
      const lt = t - S(5), th = ANIMS.think.f(0.45 + lt * 0.9, 1);
      o.pos = [-2.0, 0, 1.5]; o.rotY = 0.45; o.pose = { ...th, ...base, look: [0.35, th.look?.[1] ?? 0], expr: exprAt([[0, 'curious']], lt) };
    } else if (t < S(7) - 0.05) {                                                // G: yukarıda Bekir'in yanında dinliyor
      const lt = t - S(6);
      o.pos = [9.6, 3.5, 1.4]; o.rotY = -0.85; o.pose = { ...base, lean: 0.04, look: gaze(-0.85, [9.6, 3.5, 1.4], [6.6, 3.8, 0.4], 1.2 + 3.5 - 3.5), armL: fk(0.2, 0.25, 0.4), armR: fk(0.1, 0.25, 0.4), handL: 'relaxed', handR: 'relaxed', expr: exprAt([[0, 'curious'], [1.6, 'understood'], [3.4, 'surprised']], lt) };
    } else if (t < S(8) - 0.05) {                                                // H: bağcık sarkıyor, geri sıçrar
      const lt = t - S(7), rec = ANIMS.recoil.f(clamp(lt - 1.7, 0, 2), 2), jump = smooth((lt - 1.75) / 0.25);
      o.pos = [lerp(7.46, 8.5, smooth((lt - 1.75) / 0.5)), 3.5, 0.0]; o.rotY = -PI / 2 + 0.2 * (1 - jump);
      o.pose = { ...base, ...(lt > 1.7 ? { ...rec, pos: undefined, walkAmt: 0 } : {}), t, talk: tk, lean: lt > 1.7 ? -0.25 : 0.35, look: [0, lt > 1.7 ? -0.1 : 0.3], expr: exprAt([[0, 'curious'], [1.7, 'horror']], lt), armL: lt > 1.7 ? fk(0.7, 0.8, 0.9) : fk(0.2, 0.3, 0.5), armR: lt > 1.7 ? fk(0.7, 0.8, 0.9) : fk(0.3, 0.25, 0.5), handL: 'open', handR: 'open', hop: 0.08 * Math.sin(Math.PI * clamp((lt - 1.75) / 0.5)) };
      o.lace = lt > 1.7 ? 1 : 0.15 + 0.6 * smooth(lt / 1.7);
    } else if (t < S(9) - 0.05) {                                                // I: tarak makro (Teyfik uzakta, geri çekilmiş)
      o.pos = [9.4, 3.5, 1.1]; o.rotY = -0.9; o.pose = { ...base, lean: -0.05, look: [-0.2, 0], armL: fk(0.2, 0.3, 0.5), armR: fk(0.2, 0.3, 0.5), handL: 'relaxed', handR: 'relaxed', expr: X('curious') };
    } else if (t < S(10) - 0.05) {                                               // J: uzaktan izliyor
      o.pos = [9.4, 3.5, 1.1]; o.rotY = -0.9; o.pose = { ...base, lean: 0.0, look: [-0.2, 0], armL: fk(0.3, 0.3, 0.5), armR: fk(0.2, 0.3, 0.5), handL: 'relaxed', handR: 'relaxed', expr: X('surprised', 0.6) };
    } else {                                                                     // K: başparmak, "anladı"
      const lt = t - S(10), up = smooth(lt / 0.3);
      o.pos = [8.6, 3.5, 1.1]; o.rotY = -0.55 + 0.4 * smooth(lt / 0.6);
      o.pose = { ...base, lean: 0.02, look: [lerp(0.2, 0.4, up), 0.0], armL: fk(1.1 * up, 0.5 + 0.2 * up, 1.6 * up + 0.2, 0), armR: fk(0.1, 0.25, 0.4), handL: { a: 'relaxed', b: 'thumbsUp', k: up }, handR: 'relaxed', expr: exprAt([[0, 'understood'], [0.4, 'happy']], lt), hop: 0.05 * Math.abs(Math.sin(lt * 5)) * up };
    }
    return o;
  }
  // ------------------------------------------------------------ Bekir senaryosu
  function bekirAt(t) {
    const o = { pos: [20, 0, 20], rotY: 0, pose: {}, vis: false }; const tk = TALK('B', t), base = { t: t + 1.3, talk: tk, ...listen(t, 7), lean: 0.16 };
    const T = tey.group.getWorldPosition(mkP);
    const restArms = { armL: fk(0.05, 0.16, 0.25), armR: fk(0.05, 0.16, 0.25), handL: 'relaxed', handR: 'relaxed' };
    const tired = (lt) => exprAt([[0, 'neutral'], [1.2, 'suspicious']], lt);
    if (t >= S(3) - 0.05 && t < S(4) - 0.05) {                                  // D: düdük çalarak geliyor, elini kaldırır
      const lt = t - (S(3) - 0.05), walk = 1 - smooth((lt - 0.9) / 0.4);
      const x = lerp(-7.2, -8.9, smooth(lt / 0.95)), z = 3.2;
      const whistle = smooth((lt - 0.05) / 0.12) * (1 - smooth((lt - 0.62) / 0.12));
      const raise = smooth((lt - 0.9) / 0.3);
      o.vis = true; o.pos = [x, 0, z]; o.rotY = -1.25 + 0.3 * smooth(lt / 0.9);
      o.pose = { ...base, walkAmt: walk, walkDist: lt * 1.0, rotY: undefined, ...restArms, armR: whistle > 0.05 ? IK(-0.04, 1.28, 0.2, [-0.4, 0, -0.5]) : (raise > 0.02 ? fk(1.5 * raise, 0.25 + 0.3 * raise, 0.15 + 0.2 * raise) : restArms.armR), handR: whistle > 0.05 ? 'fist' : 'open', armL: lt > 1.6 ? fk(0.3, 0.35, 1.5 * smooth((lt - 1.6) / 0.4)) : restArms.armL,
        look: gaze(-1.25, [x, 0, z], [-10.6, 0.7, 3.0], 1.7), expr: whistle > 0.05 ? X('surprised', 0.4) : tired(lt), talk: Math.max(tk, whistle * 0.6), nod: 0.15, whistleSwing: 0.3 * whistle };
    } else if (t >= S(4) - 0.05 && t < S(5) - 0.05) {                            // E: rayları gösteriyor
      const lt = t - S(4), pt = smooth((lt - 0.3) / 0.35);
      const P0 = [-1.7, 0, 3.6], ry = 0.85; o.vis = true; o.pos = P0; o.rotY = ry;
      const tgtA = [0.8 + lt * 0.2, 0.75 + lt * 0.12, 0.55], loc = wToL(ry, P0, tgtA);
      o.pose = { ...base, lean: 0.15, look: gaze(ry, P0, tgtA, 1.8), armL: IK(lerp(0.2, loc[0], pt), lerp(0.7, loc[1] - 0.05, pt), lerp(0.1, loc[2], pt), [0.4, -0.6, -0.4]), armR: fk(0.05, 0.16, 0.3), handL: pt > 0.05 ? { a: 'relaxed', b: 'point', k: pt } : 'relaxed', handR: 'relaxed', expr: tired(lt) };
    } else if (t >= S(5) - 0.05 && t < S(6) - 0.05) {                            // F: Teyfik düşünürken omuz silker
      const lt = t - S(5), sg = ANIMS.shrug.f(lt * 1.2 + 0.1, 1);
      o.vis = true; o.pos = [-3.4, 0, 1.6]; o.rotY = 0.9; o.pose = { ...base, ...sg, ...{ t: t + 1.3, talk: tk }, lean: 0.14, look: [0.3, 0.1], expr: X('suspicious', 0.8) };
    } else if (t >= S(6) - 0.05 && t < S(7) - 0.05) {                            // G: üst uçta raylar birleşir diye gösteriyor
      const lt = t - S(6), P0 = [8.1, 3.5, 1.2], ry = -0.65; o.vis = true; o.pos = P0; o.rotY = ry;
      const pt = smooth((lt - 0.3) / 0.4), tgtP = [lerp(3.0, 6.9, smooth(lt / 3.6)), lerp(0.9, 3.5, smooth(lt / 3.6)), 0.6], loc = wToL(ry, P0, [tgtP[0], tgtP[1] + 0.2, tgtP[2]]);
      o.pose = { ...base, look: gaze(ry, P0, tgtP, 5.1), armR: IK(lerp(-0.2, loc[0], pt), lerp(0.7, loc[1], pt), lerp(0.1, loc[2], pt), [-0.4, -0.6, -0.4]), armL: fk(0.05, 0.16, 0.25), handR: { a: 'relaxed', b: 'point', k: pt }, handL: 'relaxed', expr: tired(lt) };
    } else if (t >= S(7) - 0.05 && t < S(8) - 0.05) {                            // H: bağcığı izliyor
      const lt = t - S(7); o.vis = true; o.pos = [9.8, 3.5, 1.3]; o.rotY = -0.9; o.pose = { ...base, ...restArms, look: gaze(-0.9, [9.8, 3.5, 1.3], [7.4, 3.6, 0.0], 1.8), expr: exprAt([[0, 'neutral'], [1.8, 'surprised']], lt) };
    } else if (t >= S(8) - 0.05 && t < S(10) - 0.05) {                           // I,J: tarak açıklaması, zincir
      const lt = t - S(8); o.vis = true; o.pos = [9.9, 3.5, 1.2]; o.rotY = -0.75; const ps = lt > 1.3 ? ANIMS.shrug.f(0, 1) : {};
      void ps; o.pose = { ...base, ...restArms, armR: fk(0.9 * smooth((lt - 0.6) / 0.4) * (lt > 3.5 ? 1 - smooth((lt - 3.5) / 0.4) : 1), 0.35, 0.9, 0, 0, 0), handR: 'open', look: gaze(-0.75, [9.9, 3.5, 1.2], [6.8, 3.6, 0.1], 1.8), expr: tired(lt) };
    } else if (t >= S(10) - 0.05) {                                              // K: onaylar
      const lt = t - S(10); o.vis = true; o.pos = [10.2, 3.5, 1.5]; o.rotY = -0.7; o.pose = { ...base, ...restArms, nod: 0.12 * Math.sin(lt * 5), look: gaze(-0.7, [10.2, 3.5, 1.5], [8.6, 4.2, 1.1], 1.8), expr: exprAt([[0, 'neutral'], [0.5, 'understood']], lt) };
    }
    return o;
  }

  // ------------------------------------------------------------ kamera
  const cam0 = new THREE.PerspectiveCamera(40, W_ / H_, 0.1, 400);
  function camFor(t, shot, ph) {
    if (shot.track) {                                                            // J: yan kesit, işaretli basamağı yumuşakça izle (üstten girer, ters döner, altta geri gelir)
      const lt = (t - S(9)) / (E(9) - S(9)), sp = new THREE.Vector3(); stepWorld(markIdx, ph, sp);
      const k = smooth(lt / 0.35) * 0.55, z = lerp(15, 11, smooth(lt / 0.8));
      const cx = lerp(4.6, sp.x, k), cy = lerp(2.3, sp.y, k * 0.9);
      return { p: [cx, cy + 0.6, z], t: [cx, cy, 0], roll: 0 };
    }
    return { p: track(shot.pos.map(([a, v]) => [a, v, 'io']), t), t: track(shot.tgt.map(([a, v]) => [a, v, 'io']), t), roll: 0 };
  }
  const clock = new THREE.Clock();
  function renderAt(t) {
    const tReal = Math.min(Math.max(t, 0), TOTAL);
    const inCard = tReal >= END_CARD; t = inCard ? 0 : tReal;
    const COVER = params.get('cover') === '1';
    const ph = phaseAt(t), shot = COVER ? COVER_SHOT : shotOf(t);
    world.setPhase(ph);
    // kendi merdiven: bant S(1)+3.1'de çalışır (düğme), dönüşü sürekli
    const diyRun = t < S(1) + 2.95 ? 0 : (t - (S(1) + 2.95)) * 1.2;
    diyUpdate(world.diy, t, diyRun);
    // vurgular: raylar ve tekerlekler (E ve G sahnelerinde parlar)
    const glow = clamp(smooth((t - S(4) - 0.2) / 0.5)) * (1 - smooth((t - E(4) - 0.3) / 0.4)) * 0.9 + 0.6 * clamp(smooth((t - S(6) - 0.2) / 0.5)) * (1 - smooth((t - E(6) - 0.2) / 0.5));
    const pulse = 0.65 + 0.35 * Math.sin(t * 7);
    for (const m of [world.mRail1, world.mRail2, world.mWA, world.mWB]) m.emissiveIntensity = glow * pulse * 1.3;
    // yükseklik farkı çubukları (RAYLAR BİRLEŞİR)
    gapBars.forEach((g, i) => { const k = smooth((t - S(6) - 0.6 - i * 0.35) / 0.3) * (1 - smooth((t - E(6) - 0.3) / 0.3)); g.scale.set(k, k, k); g.visible = k > 0.01; });
    // işaretli basamak: çarpı (Teyfik bağcıktan sonra çizer)
    { const k = clamp((t - (E(7) - 0.1)) / 0.25); xGrp.visible = k > 0 && t < END_CARD; xGrp.scale.setScalar(outBack(k, 2.2)); xGrp.userData.k = k; arrowM.visible = t > S(9) - 0.1 && t < E(9); arrowM.position.y = 1.05 + 0.1 * Math.sin(t * 8); }
    // karakterler
    const tdo = teyfikAt(t, ph);
    teyW.position.set(...tdo.wrap.p); teyW.rotation.set(0, 0, tdo.wrap.rz); teyW.updateMatrixWorld(true);
    tey.setPose({ ...tdo.pose, pos: tdo.pos, rotY: tdo.rotY, t });
    tape.visible = tdo.tape; stars.visible = tdo.stars; btn.userData.cap.position.y = 0.54 - 0.05 * tdo.btn;
    stars.children.forEach((s, i) => { const a = t * 6 + i * 2.1; s.position.set(Math.cos(a) * 0.24, 0.5 + 0.03 * Math.sin(a * 2), Math.sin(a) * 0.24); s.rotation.set(a, a * 1.3, 0); });
    lace.forEach((seg, i) => { const L = tdo.lace, bend = -0.15 - 0.22 * i * (0.3 + 0.9 * L) - 0.9 * L * (i / 7) ** 2 + 0.05 * Math.sin(t * 6 + i); seg.rotation.x = bend; seg.rotation.y = 0.08 * Math.sin(t * 5 + i * 0.7); });
    const bko = bekirAt(t); bek.group.visible = bko.vis;
    bek.setPose({ ...bko.pose, pos: bko.pos, rotY: bko.rotY, t: t + 1.3 });
    // temas gölgeleri
    csT.position.set(tdo.wrap.p[0] + (tdo.pos[0] ?? 0), (tdo.wrap.p[1] ?? 0) + (tdo.pos[1] ?? 0) + 0.015, tdo.wrap.p[2] + (tdo.pos[2] ?? 0)); csT.visible = tdo.wrap.rz === 0;
    csB.position.set(bko.pos[0], bko.pos[1] + 0.015, bko.pos[2]); csB.visible = bko.vis;
    // kamera
    const c = camFor(t, shot, ph); camPos.set(...c.p); camTgt.set(...c.t);
    camera.position.copy(camPos); camera.up.set(0, 1, 0); camera.lookAt(camTgt); if (c.roll) camera.rotateZ(c.roll);
    camera.setViewOffset(W_, H_, 0, 150, W_, H_);
    fill.position.copy(camPos).add(V3(-3, 4, 3)); fill.target.position.copy(camTgt); fill.target.updateMatrixWorld();
    world.sun.target.position.set(camTgt.x, 0, Math.min(camTgt.z, 4)); world.sun.position.copy(world.sun.target.position).add(V3(-12, 18, 14)); world.sun.target.updateMatrixWorld();

    // ---- 2B katman
    let lab = null; if (COVER) lab = [0, 9, 'NEREYE GİDİYOR?', '#ffd23f', 1, 1];
    if (!COVER) for (const [a, b, txt, col] of LABELS) if (t >= a && t < b) lab = [a, b, txt, col, t - a, b - t];
    if (lab) {
      const pop = outBack(clamp(lab[4] / 0.22), 1.7), fade = clamp(lab[5] / 0.15);
      chip.textContent = lab[2]; chip.style.setProperty('--c', lab[3]); chip.style.setProperty('--s', (0.6 + 0.4 * pop).toFixed(3)); chip.style.setProperty('--o', Math.min(1, clamp(lab[4] / 0.1) * fade).toFixed(3));
    } else chip.style.setProperty('--o', 0);
    if (COVER) { sub.innerHTML = ''; chip.style.fontSize = '104px'; chip.style.top = '300px'; } else setSub(t);
    // efsane balonu: "yere girip katlanıyor" → çarpı
    { const a = S(3) + 0.25, b = E(3) + 0.1, k = clamp((t - a) / 0.25) * (1 - clamp((t - b) / 0.2)); myth.style.opacity = (COVER ? 0 : k).toFixed(3); myth.style.transform = `scale(${(0.7 + 0.3 * outBack(clamp((t - a) / 0.3), 1.6)).toFixed(3)})`;
      if (k > 0) { const u = clamp((t - a) / 1.7); mg.clearRect(0, 0, 540, 400); mg.fillStyle = 'rgba(255,255,255,.96)'; mg.strokeStyle = '#2b2a33'; mg.lineWidth = 8; mg.beginPath(); mg.roundRect(10, 10, 520, 300, 40); mg.fill(); mg.stroke();
        mg.beginPath(); mg.arc(120, 350, 18, 0, 7); mg.fill(); mg.stroke(); mg.beginPath(); mg.arc(70, 385, 10, 0, 7); mg.fill(); mg.stroke();
        mg.fillStyle = '#c8cdd4'; mg.fillRect(40, 220, 460, 14); mg.fillStyle = '#e4e7ec'; mg.fillRect(40, 234, 460, 60);   // zemin
        for (let i = 0; i < 4; i++) { const x = 70 + i * 100, sink = clamp(u * 1.6 - i * 0.28), y = 150 + 10 * i - 0 + 70 * smooth(sink), hgt = 54 - 40 * smooth(sink); mg.fillStyle = '#9aa3b2'; mg.strokeStyle = '#2b2a33'; mg.lineWidth = 5; mg.beginPath(); mg.rect(x, Math.min(y, 220) - 0, 90, Math.max(8, 70 - 62 * smooth(sink))); mg.fill(); mg.stroke(); void hgt; }
        mg.fillStyle = '#2b2a33'; mg.font = 'bold 34px Pop'; mg.textAlign = 'center'; mg.fillText('yere girip katlanıyor?', 270, 70);
        if (t > E(3) - 1.0) { const kk = outBack(clamp((t - (E(3) - 1.0)) / 0.25), 2); mg.save(); mg.translate(270, 170); mg.scale(kk, kk); mg.strokeStyle = '#e8261c'; mg.lineWidth = 30; mg.lineCap = 'round'; mg.beginPath(); mg.moveTo(-130, -90); mg.lineTo(130, 90); mg.moveTo(130, -90); mg.lineTo(-130, 90); mg.stroke(); mg.restore(); } } }
    // geçiş: kaydırma perdesi (sert kesme yok; yalnız son kart)
    { let wp = -1; for (const w of WIPES) { const k = (t - (w - 0.13)) / 0.26; if (k >= 0 && k <= 1) wp = k; } if (wp < 0 || COVER) wipe.style.opacity = 0; else { wipe.style.opacity = 1; wipe.style.transform = `translateX(${(-1080 + 2160 * wp).toFixed(1)}px)`; } }
    // son kart
    if (inCard) {
      card.style.display = 'block';
      const lt = tReal - END_CARD, a = clamp(lt / 0.18);
      const tl = TOTAL - 1 / 30 - tReal; card.style.opacity = tl < LOOP_FADE ? (clamp(tl / LOOP_FADE)).toFixed(3) : 1;
      const q = card.querySelector('.q'); q.style.transform = `scale(${0.85 + 0.15 * outBack(a, 1.5)})`;
      for (const id of ['b1', 'b2']) { const e = document.getElementById(id); const k = outBack(clamp((lt - (id === 'b1' ? 0.35 : 0.5)) / 0.3), 1.6); e.style.transform = `scale(${(k * (1 + 0.025 * Math.sin((lt - 0.8) * 5 + (id === 'b2' ? 1.6 : 0)) * clamp((lt - 0.8) / 0.3))).toFixed(3)})`; }
      document.getElementById('cuser').style.opacity = clamp((lt - 1.0) / 0.3); document.getElementById('cuser').style.transform = `translateY(${(Math.sin(lt * 4) * 6).toFixed(1)}px)`;
    } else card.style.display = 'none';
    renderer.render(scene, camera);
  }
  window.__renderAt = renderAt; window.__total = TOTAL; window.__END_CARD = END_CARD;
  window.__tp = tdo0();
  function tdo0() { return { pos: [0, 0, 0] }; }
  // bağlantı testi (filmdeki gerçek kareler): Teyfik ve Bekir
  window.__conn = () => {
    const viol = []; let frames = 0, checks = 0;
    const Pw = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    const frameList = []; for (let f = 0; f < END_CARD * 30; f += 5) frameList.push(f); frameList.push(0);
    for (const f of frameList) {
      renderAt(f / 30); frames++;
      for (const [who, c] of [['Teyfik', tey], ['Bekir', bek]]) {
        if (!c.group.visible) continue; c.group.updateMatrixWorld(true);
        for (const [n, l] of Object.entries({ armL: c.rig.armL, armR: c.rig.armR, legL: c.rig.legL, legR: c.rig.legR })) {
          const A = Pw(l.a), B = Pw(l.b), C = Pw(l.c);
          const s1 = { c: A.clone().add(B).multiplyScalar(0.5), r: A.distanceTo(B) / 2 + l.r1 }, s2 = { c: B.clone().add(C).multiplyScalar(0.5), r: B.distanceTo(C) / 2 + l.r2 };
          checks++; if (!(s1.c.distanceTo(s2.c) < s1.r + s2.r)) viol.push(`kare ${f} ${who}: ${n} kesişmiyor`);
          checks++; if (Math.abs(A.distanceTo(B) / l.L1 - 1) > 0.07 || Math.abs(B.distanceTo(C) / l.L2 - 1) > 0.07) viol.push(`kare ${f} ${who}: ${n} segment boyu değişti`);
          if (n.startsWith('arm')) { const ch = c.rig.chest, inv = new THREE.Matrix4().copy(ch.matrixWorld).invert(), p = A.clone().applyMatrix4(inv), sc = ch.scale.x, rad = Math.hypot(p.x, p.z), k0 = c.k ?? 1, yPel = p.y + 0.12 * k0; const tr = c.torsoR ?? ((y) => { const P = [[0.2, 0.0], [0.245, 0.06], [0.258, 0.16], [0.244, 0.27], [0.208, 0.36], [0.145, 0.42], [0.06, 0.452], [0, 0.456]]; for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const k = (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1]); return P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k; } return 0; }); const embed = (tr(yPel) * sc - rad) / (l.r0 * 1.15); checks++; if (embed < 0.4 - 1e-6) viol.push(`kare ${f} ${who}: ${n} omuz gömülmesi ${(embed * 100).toFixed(0)}%`); }
        }
        const neck = Pw(c.rig.neck).applyMatrix4(new THREE.Matrix4().copy(c.rig.chest.matrixWorld).invert()); checks++; if (Math.abs(neck.y - 0.2 * (c.k ?? 1)) > 0.02 || Math.hypot(neck.x, neck.z) > 0.02) viol.push(`kare ${f} ${who}: boyun tabanı kaymış`);
      }
    }
    return { frames, checks, viol };
  };
  renderer.render(scene, camera);
  window.__ready = true;
  void clock; void PAL; void cam0; void lerpV; void inOut;
}
