// "Japon pagodaları depremde neden yıkılmıyor?" — Teyfik monolog + arka plan halayı. Her kare t'nin saf fonksiyonu: window.__renderAt(t)
import * as THREE from 'three';
import { Teyfik, torsoR } from '../karakter/teyfik.js';
import { buildHalay } from '../karakter/halay.js';
import { buildWorld, PAL, TOWER_H } from './world.js';
import { track, exprAt, talkAt, blinkAmount, clamp, smooth, inOut, outBack, EXPR, mixExpr, toon } from '../karakter/rig.js';

const W_ = 1080, H_ = 1920;
const LINES = await (await fetch('/pagoda/timeline_lines.json')).json();
const S = (i) => LINES[i].start, E = (i) => LINES[i].end;
const WORDS = LINES.flatMap((l) => l.words);
const END_CARD = 36.9, TOTAL = 40.0, LOOP_FADE = 0.55;
await document.fonts.load('700 96px Pop');
const DEG = Math.PI / 180, PI = Math.PI;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;
const lerpV = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const hh = (a, b = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
const OM = 2 * PI * 0.85;                       // deprem salınım frekansı (rad/s)
const T_FLASH1 = S(7) + 0.0, T_FLASH2 = E(7) + 0.0;       // Skytree: 24.43 → 27.47
const T_THROW = 34.85;

// ------------------------------------------------------------ deprem şiddeti (0..1)
const QK = [[0, 1], [4.4, 1], [5.0, 0.25], [7.5, 0.25], [7.9, 1], [11, 1], [11.4, 0.4], [15.8, 0.4], [16.1, 1], [19.0, 1], [19.4, 0.7], [21.2, 0.7], [21.5, 0.15], [24.3, 0.15], [27.5, 0.1], [27.8, 1], [31.0, 1], [31.4, 0.35], [33.3, 0.35], [33.6, 0.8], [40, 0.8]];
const Qf = (t) => track(QK, t, 'io');

// ------------------------------------------------------------ kamera planları: [t, konum, hedef]
const SHOTS = [
  { a: 0, b: S(1) - 0.05, pos: [[0, [1.5, 0.85, 25]], [4.6, [1.0, 0.95, 24.0]]], tgt: [[0, [-1.2, 1.3, 0]], [4.6, [-1.2, 1.4, 0]]], dd: 5.4, fy: 0.72, sx: 0.5 },                  // A kanca
  { a: S(1) - 0.05, b: S(2) - 0.05, pos: [[4.6, [2.2, 1.0, 12.5]], [7.7, [1.7, 1.1, 12.0]]], tgt: [[4.6, [-2, 1.3, 4]], [7.7, [-2, 1.4, 4]]], dd: 5.2, fy: 0.72, sx: 0.5 },       // B kaseler
  { a: S(2) - 0.05, b: S(3) - 0.05, pos: [[7.75, [11.5, 1.6, 24]], [11.1, [10.2, 1.65, 22.6]]], tgt: [[7.75, [-2.2, 4.4, 0]], [11.1, [-2.2, 4.8, 0]]], dd: 7.0, fy: 0.74, sx: 0.28 },   // C katlar kayar
  { a: S(3) - 0.05, b: S(4) - 0.05, pos: [[11.1, [6.0, 4.4, 14]], [13.4, [3.4, 4.2, 11.4]], [15.9, [2.2, 4.0, 10.4]]], tgt: [[11.1, [-2.2, 4.4, 0]], [13.4, [-2.2, 4.3, 0]], [15.9, [-2.0, 4.2, 0]]], fixed: [-0.6, 1.05, 3.5], fy: 0.76, sx: 0.5 },   // D sütun
  { a: S(4) - 0.05, b: S(5) - 0.05, pos: [[15.95, [-2.2, 1.0, 31]], [19.1, [-2.2, 1.05, 30.2]]], tgt: [[15.95, [-2.2, 1.2, 0]], [19.1, [-2.2, 1.2, 0]]], dd: 7.0, fy: 0.72, sx: 0.5 },       // E zıt yön
  { a: S(5) - 0.05, b: S(6) - 0.05, pos: [[19.2, [4.0, 1.0, 15.5]], [21.2, [3.6, 1.05, 14.6]]], tgt: [[19.2, [-1.2, 1.3, 0]], [21.2, [-1.5, 1.4, 0]]], dd: 5.4, fy: 0.72, sx: 0.5 },          // F sarkaç
  { a: S(6) - 0.05, b: S(7) - 0.05, pos: [[21.2, [1.0, 1.0, 13.2]], [24.4, [1.5, 1.0, 12.6]]], tgt: [[21.2, [-0.3, 1.2, 4]], [24.4, [-0.3, 1.2, 4]]], dd: 4.9, fy: 0.72, sx: 0.5 },   // G omuz silkme
  { a: S(7) - 0.05, b: E(7) + 0.05, skytree: true },
  { a: E(7) + 0.05, b: S(9) - 0.05, halay: true, dd: 4.6, fy: 0.72, sx: 0.32, noOff: true },
  { a: S(9) - 0.05, b: S(10) - 0.05, pos: [[31.2, [2.4, 1.2, 12.0]], [33.4, [1.4, 1.4, 13.6]]], tgt: [[31.2, [0.6, 1.2, 4]], [33.4, [0.4, 1.2, 4]]], dd: 5.2, fy: 0.72, sx: 0.5 },     // J başparmak
  { a: S(10) - 0.05, b: 99, pos: [[33.4, [-1.8, 1.2, 21.5]], [36.9, [-0.9, 1.25, 20.4]]], tgt: [[33.4, [-1.0, 1.3, 0]], [36.9, [-0.5, 1.3, 0]]], dd: 6.5, fy: 0.72, sx: 0.5 },                   // K final
];
const COVER_SHOT = { a: 0, b: 99, pos: [[0, [2.5, 2.0, 36]], [9, [2.5, 2.0, 36]]], tgt: [[0, [3.0, 4.2, -8]], [9, [3.0, 4.2, -8]]], dd: 7.5, fy: 0.8, sx: 0.28 };
const shotOf = (t) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W_ / H_, 0.1, 9000);
  const world = buildWorld(scene);
  const P = world.pagoda;
  const tey = new Teyfik(); scene.add(tey.group);
  const hal = buildHalay(1.7); scene.add(hal.group);
  hal.group.position.copy(world.platTop).add(V3(0.3, 0, 0.6));
  const cloth = hal.cloth;
  const fill = new THREE.DirectionalLight(0xfff1e6, 1.25); scene.add(fill, fill.target);
  // Teyfik'in ayağı altı temas gölgesi (yumuşak) ve diorama ayak diski
  const cs = new THREE.Mesh(new THREE.CircleGeometry(0.34, 16), new THREE.MeshBasicMaterial({ color: 0x14102a, transparent: true, opacity: 0.38, depthWrite: false })); cs.rotation.x = -PI / 2; scene.add(cs);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.5, 14), toon(0x8c8479)); scene.add(disc); disc.castShadow = true; disc.receiveShadow = true;

  // kaseler (kase gibi üst üste) ve iki küçük kaide
  const bowlGeo = new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.12, 0.025], [0.165, 0.075], [0.18, 0.12], [0.168, 0.12], [0.152, 0.078], [0.112, 0.035], [0.06, 0.012], [0, 0.012]].map(([r, y]) => new THREE.Vector2(r, y)), 14);
  const bowls = [];
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(bowlGeo, new THREE.MeshToonMaterial({ color: i % 2 ? 0xa23d2b : 0xd28b3a, gradientMap: toon(0).gradientMap, side: THREE.DoubleSide })); b.castShadow = true; b.scale.setScalar(0.72); scene.add(b); bowls.push(b); }
  const mkPed = () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.34), toon(0x9a9183)); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
  const pedPile = mkPed(), pedStack = mkPed();

  // dünya konumundan karakter uzayı
  const toLocal = (pos, rotY, w) => { const x = w[0] - pos[0], y = w[1] - pos[1], z = w[2] - pos[2], c = Math.cos(-rotY), s = Math.sin(-rotY); return [x * c + z * s, y, -x * s + z * c]; };
  const fromLocal = (pos, rotY, l) => { const c = Math.cos(rotY), s = Math.sin(rotY); return [pos[0] + l[0] * c + l[2] * s, pos[1] + l[1], pos[2] - l[0] * s + l[2] * c]; };
  const camPos = V3(0, 0, 0), camTgt = V3(0, 0, 0);

  // ------------------------------------------------------------ Teyfik: konum + poz (segment başına)
  const TX = { x: -0.5, z: 14.4 };
  const speechWords = (t) => talkAt(WORDS, t);
  const EXK = [[0, 'surprised'], [1.2, 'curious'], [S(0) + 3.0, 'happy'], [S(1) - 0.15, 'curious'], [S(1) + 2.6, 'happy'], [S(2) - 0.15, 'understood'], [S(2) + 1.2, 'curious'], [S(3) - 0.15, 'surprised'], [S(3) + 3.2, 'happy'], [S(4) - 0.15, 'curious'], [S(4) + 1.6, 'surprised'], [S(5) - 0.15, 'understood'], [S(5) + 0.3, 'curious'], [S(6) - 0.1, 'suspicious'], [S(6) + 1.4, 'happy'], [S(7) - 0.1, 'surprised'], [S(7) + 1.6, 'horror'], [S(8) - 0.1, 'curious'], [E(8) - 0.8, 'happy'], [S(9) - 0.1, 'understood'], [S(9) + 1.2, 'happy'], [S(10) - 0.1, 'happy'], [S(10) + 1.4, 'understood'], [E(10) - 0.4, 'happy']];
  const fk = (a, b, c, d = 0, e = 0, f = 0) => ({ fk: [a, b, c, d, e, f] });
  const REST = fk(0, 0.22, 0.25);
  const ik = (w, pos, rotY, pole = [0.8, -0.5, -0.5], wrist) => ({ ik: toLocal(pos, rotY, w), pole, wrist });
  const pose = { pos: [0, 0, 0], rotY: 0 };

  function teyfik(t, Q, base) {
    const sw = Q * Math.sin(OM * t * 1.0);
    let pos = base ? base.slice() : [TX.x, 0, TX.z], rotY = 0, o = {};
    const toCam = (p, r) => { const l = toLocal(p, r, [camPos.x, camPos.y, camPos.z]); return [clamp(Math.atan2(l[0], l[2]), -0.8, 0.8), clamp(-Math.atan2(l[1] - 1.0, Math.hypot(l[0], l[2])), -0.6, 0.6)]; };
    const ptW = [-2.2, 6.0, 0];
    if (t < S(1) - 0.1) {                                                          // A: deprem, kameraya döner, kuleyi gösterir
      pos = base ? base.slice() : [-0.5, 0, 14.4];
      const k = outBack(clamp((t - 0.55) / 0.6), 1.5); rotY = PI * (1 - k) + 0.12 * k;
      const lk = toCam(pos, rotY), up = [(-2.2 - pos[0]) * 0.02, -0.45];
      const kk = smooth(clamp((t - 0.9) / 0.4));
      o = { sway: 0.07 * sw, lean: 0.04 * Math.sin(OM * t * 2.1) * Q, hop: 0.008 * Math.abs(Math.sin(OM * t * 3)) * Q, look: [lerp(up[0], lk[0], kk), lerp(up[1], lk[1], kk)],
        armL: kk > 0.01 ? ik(ptW, pos, rotY, [0.8, -0.6, -0.5]) : fk(0.2 * sw, 0.5 + 0.15 * sw, 0.6), armR: fk(0.35 * sw + 0.5 * smooth(clamp((t - 2.2) / 0.4)), 0.35 + 0.8 * smooth(clamp((t - 2.2) / 0.4)), 0.7), handL: { a: 'open', b: 'point', k: kk }, handR: 'open' };
    } else if (t < S(2) - 0.1) {                                                    // B: kaseleri hızla dizer
      pos = base ? base.slice() : [-0.45, 0, 7.6]; rotY = -0.08;
      const cur = Math.min(4, Math.max(0, Math.floor((t - 4.85) / 0.5))), lt = t - (4.85 + cur * 0.5);
      const pile = [-0.36, 0.58, 0.36], stack = (i) => [0.0, 0.62 + 0.075 * i, 0.47];
      let hand; const ph = clamp(lt / 0.5);
      if (t < 4.85) hand = lerpV([-0.2, 0.3, 0.1], pile, smooth((t - 4.69) / 0.16));
      else if (ph < 0.3) hand = lerpV(stack(Math.max(0, cur - 1)), pile, smooth(ph / 0.3));
      else hand = lerpV(pile, stack(cur), inOut((ph - 0.3) / 0.7)), hand[1] += 0.12 * Math.sin(Math.PI * (ph - 0.3) / 0.7);
      if (t > 7.4) hand = lerpV(stack(4), [0.12, 0.62, 0.2], smooth((t - 7.4) / 0.25));
      o = { sway: 0.015 * Math.sin(OM * t) * Q, lean: 0.06 + 0.04 * Math.sin(Math.PI * clamp((ph - 0.15) / 0.5)), look: [0.0, 0.25], nod: 0.05,
        armR: { ik: hand, pole: [-0.5, -0.4, -1] }, armL: fk(0.35 + 0.1 * Math.sin(t * 9), 0.3, 0.7), handR: ph < 0.3 && t >= 4.85 ? 'open' : 'grip', handL: 'relaxed', twist: -0.1 };
      o._bowlHand = hand; o._cur = cur; o._ph = ph;
    } else if (t < S(3) - 0.1) {                                                    // C: elleriyle kayma gösterir (ellerle zıt yatay hareket)
      pos = base ? base.slice() : [6.3, 0, 12.2]; rotY = 0.35;
      const w = Math.sin((t - S(2)) * 6.4), lk = toCam(pos, rotY);
      o = { sway: 0.03 * w, twist: 0.12 * w, lean: 0.02, look: lk, nod: -0.05, armL: ik(fromLocal(pos, rotY, [0.22 + 0.2 * w, 0.62, 0.38]), pos, rotY, [1, 0, -0.5]), armR: ik(fromLocal(pos, rotY, [-0.22 + 0.2 * w * -1 * -1 + -0.36 * 0 - 0.2 * 2 * w * 0.5, 0.52, 0.34]), pos, rotY, [-1, 0, -0.5]), handL: 'open', handR: 'open', expr: null };
    } else if (t < S(4) - 0.1) {                                                    // D: sütun, kollar iki yana
      pos = base ? base.slice() : [-0.4, 1.05, 3.6]; rotY = 0.15 - 0.5 * smooth(clamp((t - S(3)) / 1.2)) * 0;
      const lt = t - S(3), k = outBack(clamp((lt - 2.5) / 0.7), 1.6), lk = toCam(pos, rotY);
      o = { sway: 0.025 * sw, look: [lerp(0.3, lk[0], smooth(lt / 0.8)), lerp(-0.4, 0.05, smooth(lt / 0.8))], armL: fk(0.35 * k + 0.2, lerp(0.4, 1.35, k), 0.15), armR: fk(0.35 * k + 0.2, lerp(0.4, 1.35, k), 0.15), handL: 'open', handR: 'open', crouch: 0.0 };
      o.armL = fk(0.0, 0.9 + 0.5 * k, 0.1); o.armR = fk(0.0, 0.9 + 0.5 * k, 0.1);
      o.armL = lt < 2.4 ? { ik: toLocal(pos, rotY, [-2.2 + 0.6, 4.2, 0.2]), pole: [1, 0, -0.5] } : o.armL;
      o.handL = lt < 2.4 ? 'point' : 'open';
    } else if (t < S(5) - 0.1) {                                                    // E: iki kolla zıt yönde sallanır
      pos = base ? base.slice() : [1.9, 0.0, 9.6]; rotY = -0.2;
      const s = Math.sin(OM * t), lk = toCam(pos, rotY);
      o = { sway: 0.06 * s * Q, twist: 0.14 * s, look: lk, armL: fk(0.2, 1.3 + 0.35 * s, 0.15, 0, 0, 0.1 * s), armR: fk(0.2, 1.3 - 0.35 * s, 0.15), handL: 'open', handR: 'open' };
    } else if (t < S(6) - 0.1) {                                                    // F: avuç yukarı
      pos = base ? base.slice() : [1.0, 0.0, 9.2]; rotY = 0.1;
      const k = outBack(clamp((t - S(5) - 0.1) / 0.5), 1.4), lk = toCam(pos, rotY);
      o = { sway: 0.02 * sw, look: lk, nod: -0.1 * k, armL: fk(0.9 * k, 0.5 * k + 0.22 * (1 - k), 1.5 * k + 0.25 * (1 - k)), armR: fk(0.9 * k, 0.5 * k + 0.22 * (1 - k), 1.5 * k + 0.25 * (1 - k)), handL: { a: 'relaxed', b: 'palmUp', k }, handR: { a: 'relaxed', b: 'palmUp', k } };
    } else if (t < S(7) - 0.1) {                                                    // G: omuz silkme, parmak sallama
      pos = base ? base.slice() : [-0.3, 0, 8.7]; rotY = 0.05;
      const lt = t - S(6), lk = toCam(pos, rotY);
      const shrug = track([[0, 0], [0.2, -0.1], [0.55, 1, 'back'], [1.4, 1], [1.9, 0, 'io']], lt);
      const wag = smooth(clamp((lt - 1.8) / 0.3)) * (1 - smooth(clamp((lt - 2.9) / 0.2)));
      const wagX = Math.sin(lt * 17) * 0.06 * wag;
      o = { sway: 0.04 * shrug * Math.sin(lt * 5), look: lk, nod: 0.06 * shrug, squash: -0.02 * Math.max(shrug, 0), crouch: 0.0,
        armL: wag > 0.02 ? { ik: [0.24 + wagX, 0.82, 0.3], pole: [1, -0.2, -0.6] } : fk(0.25 * Math.max(shrug, 0), 0.22 + 0.55 * Math.max(shrug, 0), 1.4 * Math.max(shrug, 0)), armR: fk(0.3 * Math.max(shrug, 0), 0.22 + 0.55 * Math.max(shrug, 0), 1.4 * Math.max(shrug, 0)), handL: wag > 0.02 ? 'point' : { a: 'relaxed', b: 'palmUp', k: Math.max(shrug, 0) }, handR: { a: 'relaxed', b: 'palmUp', k: Math.max(shrug, 0) } };
    } else if (t < E(7) + 0.1) {                                                    // H: Skytree (diorama), ellerle büyüklük
      const lt = t - S(7), k = outBack(clamp((lt - 1.9) / 0.6), 1.5);
      o = { sway: 0.015, look: [0.35, -0.5 + 0.5 * smooth(clamp((lt - 1.5) / 1))], nod: 0, armL: lt < 1.9 ? fk(1.2, 0.5, 0.2) : fk(0.5 * k, 1.35 * k, 0.2), armR: lt < 1.9 ? fk(0.2, 0.3, 0.4) : fk(0.5 * k, 1.35 * k, 0.2), handL: lt < 1.9 ? 'point' : 'open', handR: 'open' };
      pos = base ? base.slice() : [0, 0, 0];
    } else if (t < S(9) - 0.1) {                                                    // I: arkaya döner (omuz üstü), halaycılara bakar
      pos = base ? base.slice() : [3.2, 0, 9.0];
      const k = outBack(clamp((t - S(8) - 0.0) / 0.55), 1.5); rotY = lerp(0.15, PI * 0.88, k);
      const target = [world.platTop.x + 0.3, 5.0, world.platTop.z];
      const lk = (() => { const l = toLocal(pos, rotY, target); return [clamp(Math.atan2(l[0], l[2]), -0.8, 0.8), clamp(-Math.atan2(l[1] - 1.0, Math.hypot(l[0], l[2])), -0.6, 0.6)]; })();
      const lt = t - S(8);
      o = { sway: 0.02 * sw, look: lk, armL: k > 0.5 ? ik(target, pos, rotY, [0.8, -0.5, -0.5]) : fk(0.2, 0.3, 0.3), armR: fk(0.15 + 0.2 * Math.sin(lt * 5), 0.3, 0.4), handL: { a: 'relaxed', b: 'point', k: smooth(clamp((lt - 0.2) / 0.3)) }, handR: 'relaxed' };
    } else if (t < S(10) - 0.1) {                                                   // J: başparmak
      pos = base ? base.slice() : [0.4, 0, 9.4]; rotY = 0.0;
      const lt = t - S(9), k = outBack(clamp((lt - 0.15) / 0.5), 1.7), lk = toCam(pos, rotY);
      o = { sway: 0.02 * sw, look: lk, hop: 0.03 * Math.sin(Math.PI * clamp((lt - 0.2) / 0.5)), armR: { ik: lerpV([-0.2, 0.4, 0.05], [-0.28, 1.02, 0.34], k), pole: [-0.8, -0.2, -0.6], wrist: [0, 0] }, armL: fk(0.1, 0.25, 0.3), handR: { a: 'relaxed', b: 'thumbsUp', k: smooth(clamp(lt / 0.4)) }, handL: 'relaxed' };
    } else {                                                                         // K: sallanan pagodanın önünde dengede
      pos = base ? base.slice() : [1.2, 0, 9.8]; rotY = 0.1;
      const s = Math.sin(OM * t), lk = toCam(pos, rotY), lt = t - S(10);
      o = { sway: 0.07 * s * Q, twist: 0.08 * s * Q, look: lk, lean: 0.015, armL: fk(0.2, 0.85 + 0.3 * s * Q + 0.06 * Math.sin(lt * 6), 0.35), armR: fk(0.2, 0.85 - 0.3 * s * Q - 0.06 * Math.sin(lt * 6), 0.35), handL: 'open', handR: 'open', hop: 0.0 + (lt > 2.5 ? 0.02 * Math.abs(Math.sin(lt * 8)) * 0 : 0) };
    }
    return { pos, rotY, o };
  }

  // ------------------------------------------------------------ dünya: pagoda salınımı
  function updatePagoda(t, Q) {
    const sl = smooth(clamp((t - S(2) + 0.2) / 0.5)) * (1 - smooth(clamp((t - S(3) - 0.2) / 0.5)));      // C bölümünde fazladan kayma
    const gapK = smooth(clamp((t - 4.6) / 0.6)) * (1 - smooth(clamp((t - 7.8) / 0.6))) * 0.6 + smooth(clamp((t - 7.8) / 0.6)) * (1 - smooth(clamp((t - 11.0) / 0.6))) * 1.0;
    const cut = smooth(clamp((t - 4.6) / 0.5)) * (1 - smooth(clamp((t - 21.3) / 0.5))) + smooth(clamp((t - 33.0) / 0.5)) * 0.0;
    let dxs = [];
    P.tiers.forEach((tg, i) => {
      const hf = (i + 1) / 5;
      const dx = Q * 0.8 * Math.pow(hf, 1.4) * Math.sin(OM * t - 0.35 * hf) + sl * 0.55 * Math.sin(OM * 1.3 * t + i * 1.2) * (1 - 0.5 * hf);
      tg.position.x = dx; dxs.push(dx);
      tg.position.y = 1.05 + i * 2.0 + gapK * 0.5 * i * 0.45;
      tg.rotation.z = -Q * 0.012 * Math.cos(OM * t - 0.35 * hf);
    });
    P.spire.position.x = dxs[4]; P.spire.position.y = 1.05 + 5 * 2.0 + 0.55 + gapK * 0.5 * 4 * 0.45;
    const pth = -Q * 0.036 * Math.sin(OM * t - 0.2);
    P.pillar.rotation.z = pth;
    for (const m of P.frontMats) m.opacity = 1 - 0.97 * cut;
    P.front.forEach((f) => (f.visible = cut < 0.985));
    const glow = smooth(clamp((t - S(3) + 0.1) / 0.5)) * (1 - 0.35 * smooth(clamp((t - S(6)) / 0.6)));
    P.pillarMat.emissiveIntensity = 0.15 + 0.9 * glow * (0.85 + 0.15 * Math.sin(t * 6));
    // sarkaç
    const pv = smooth(clamp((t - S(5) + 0.1) / 0.3)) * (1 - smooth(clamp((t - S(6) + 0.1) / 0.3)));
    P.pend.visible = pv > 0.02; P.pend.position.x = dxs[3]; P.pend.position.y = 1.05 + 3 * 2.0 + gapK * 0.5 * 3 * 0.45 + 2.0 - 0.15;
    P.pend.rotation.z = -Q * 0.55 * Math.sin(OM * t - 0.1) * 1.0;
    // oklar
    const av = smooth(clamp((t - S(4) + 0.0) / 0.3)) * (1 - smooth(clamp((t - S(5) + 0.1) / 0.3)));
    P.arrowA.visible = P.arrowB.visible = av > 0.02;
    const dirT = Math.tanh(4 * Math.cos(OM * t - 0.35)), dirP = -dirT;
    P.arrowA.scale.set(1.6 * dirT, 1.6, 1.6); P.arrowB.scale.set(1.6 * dirP, 1.6, 1.6);
    P.arrowA.position.x = dxs[3] + 0.0; P.arrowB.position.x = 0 + pth * 5;
    return { dxs };
  }

  // ------------------------------------------------------------ yazı katmanı
  const chip = document.getElementById('chip'), sub = document.getElementById('sub'), flash = document.getElementById('flash'), card = document.getElementById('card'), sig = document.getElementById('sig');
  sig.style.display = 'none';
  const LABELS = [[0.2, 4.45, 'NEDEN YIKILMIYOR?', '#ffd23f'], [S(1), E(1) + 0.05, 'KATLAR SABİT DEĞİL', '#ff8fab'], [S(2), E(2) + 0.05, 'KATLAR KAYAR', '#7ee7ff'], [S(3), E(3) + 0.1, 'ŞİNBAŞİRA', '#ffd23f'],
    [S(4), E(4) + 0.05, 'ZIT YÖNE SALLANIR', '#ff8fab'], [S(5), E(5) + 0.05, 'İÇİNDE SARKAÇ', '#7ee7ff'], [S(7) + 0.35, E(7) + 0.0, '634 M', '#ffd23f'], [S(8), E(8) + 0.1, 'RİTİMDELER', '#ff8fab'], [S(10), E(10) + 0.3, 'SAĞLAM = ESNEK', '#ffd23f']];
  // altyazı grupları: en çok 3 kelime
  const GROUPS = [];
  for (const l of LINES) for (let i = 0; i < l.words.length; i += (l.words.length % 3 === 1 && i >= l.words.length - 4 ? 2 : 3)) { const ws = l.words.slice(i, i + ((l.words.length % 3 === 1 && i >= l.words.length - 4) ? 2 : 3)); GROUPS.push(ws); }
  const clean = (w) => w.replace(/[.,!?:;]/g, '').toLocaleUpperCase('tr');
  function setSub(t) {
    let g = null;
    for (let i = 0; i < GROUPS.length; i++) { const a = GROUPS[i][0].s - 0.04, b = i + 1 < GROUPS.length ? Math.max(GROUPS[i + 1][0].s - 0.04, a + 0.1) : GROUPS[i][GROUPS[i].length - 1].e + 0.2; if (t >= a && t < b) { g = GROUPS[i]; break; } }
    if (!g || t >= END_CARD) { sub.innerHTML = ''; sub.dataset.k = ''; return; }
    const key = GROUPS.indexOf(g) + ':' + g.map((w) => (t >= w.s - 0.02 ? 1 : 0)).join('');
    if (sub.dataset.k !== key) {
      sub.dataset.k = key;
      sub.innerHTML = g.map((w) => { const on = t >= w.s - 0.02 && t < w.e + 0.1; return `<span style="color:${on ? '#ffd23f' : '#fff'};--s:${on ? 1.06 : 1}">${clean(w.w)}</span>`; }).join('');
      sub.style.fontSize = '88px'; const wd = [...sub.children].reduce((a, c) => a + c.offsetWidth, 0) + 20 * sub.children.length; if (wd > 960) sub.style.fontSize = Math.floor(88 * 960 / wd) + 'px';
    }
  }
  const TOP = 1262;   // alt %25 altyazı bölgesi
  sub.style.top = TOP + 'px'; sub.style.left = '0'; sub.style.width = '1080px'; sub.style.whiteSpace = 'nowrap'; sub.style.display = 'flex'; sub.style.justifyContent = 'center'; sub.style.alignItems = 'baseline'; sub.style.gap = '22px';

  // ------------------------------------------------------------ ana kare
  const cam0 = new THREE.PerspectiveCamera(40, W_ / H_, 0.1, 9000);
  function camFor(t, shot) {
    if (shot.skytree) {
      const lt = (t - S(7)) / (E(7) - S(7)), dz = -2600;
      return [lerpV([-60, 25, dz + 430], [-34, 262, dz + 955], inOut(lt)), lerpV([55, 200, dz], [28, 305, dz], inOut(lt))];
    }
    if (shot.halay) {
      const lt = clamp((t - S(8)) / (S(9) - S(8))), pt = hal.group.position;
      const k = inOut(clamp(lt * 1.2));
      return [lerpV([6.0, 0.8, 17.0], [pt.x + 2.0, pt.y + 1.0, pt.z + 10.5], k), lerpV([8.5, 0.8, -14], [pt.x - 0.1, pt.y + 1.7, pt.z], k)];
    }
    return [track(shot.pos.map(([a, v]) => [a, v, 'io']), t), track(shot.tgt.map(([a, v]) => [a, v, 'io']), t)];
  }
  const clock = new THREE.Clock();
  function renderAt(t) {
    const tReal = Math.min(Math.max(t, 0), TOTAL);
    const inCard = tReal >= END_CARD; t = inCard ? 0 : tReal;
    const COVER = params.get('cover') === '1';
    const Q = Qf(t), shot = COVER ? COVER_SHOT : shotOf(t);
    const sky = !!shot.skytree;
    world.root.visible = !sky; world.dio.visible = sky; world.dioSun.visible = sky; world.sun.visible = !sky; world.sky.visible = true;
    scene.fog.far = sky ? 1e6 : 330; scene.fog.near = sky ? 1e5 : 70;
    const { dxs } = updatePagoda(t, Q);
    void dxs;
    world.updateRings(t, Q);
    world.trees.forEach((tr, i) => { tr.rotation.z = Math.sin(t * 1.3 + i) * 0.01 + Q * 0.01 * Math.sin(t * 9 + i); });
    world.lanterns.forEach((l, i) => { l.position.x += 0; l.rotation.z = Q * 0.006 * Math.sin(t * 13 + i); });

    // halaycılar
    hal.group.scale.setScalar(params.get('cover') === '1' ? 2.6 : 1);
    const arm = hal.chars.cat.rig.armR.c;
    if (cloth.parent !== arm && t < T_THROW) { arm.add(cloth); }
    hal.pose(t, { sway: Q * 0.18 * Math.sin(OM * t) });
    if (t >= T_THROW) {
      const stPos = V3(0, 0, 0); hal.pose(T_THROW, { sway: Q * 0.18 * Math.sin(OM * T_THROW) }); hal.group.updateMatrixWorld(true); arm.getWorldPosition(stPos);
      hal.pose(t, { sway: Q * 0.18 * Math.sin(OM * t) }); hal.group.updateMatrixWorld(true);
      if (cloth.parent !== scene) scene.add(cloth);
      const k = clamp((t - T_THROW) / (E(10) + 0.45 - T_THROW)), dir = V3().subVectors(camPos, stPos), tgt = V3().copy(camPos).addScaledVector(dir.clone().normalize(), -1.2);
      const arc = Math.sin(Math.PI * k) * 3.0 * (1 - k * 0.5);
      cloth.position.copy(stPos).lerp(tgt, smooth(k) * 0.97 + 0.03 * k).add(V3(0, arc, 0));
      cloth.scale.setScalar(1 + 5 * k * k);
      cloth.rotation.set(t * 5, t * 7, t * 3);
    } else cloth.scale.setScalar(1);

    { const c = camFor(t, shot); camPos.set(...c[0]); camTgt.set(...c[1]); }
    // sarsıntı (kamera): şiddete bağlı
    const sh = Q * (sky ? 0 : 1) * 0.9;
    camPos.x += Math.sin(t * 61) * 0.025 * sh + Math.sin(t * 37 + 1) * 0.02 * sh;
    camPos.y += Math.sin(t * 53 + 2) * 0.025 * sh;
    camera.position.copy(camPos); camera.lookAt(camTgt);
    camera.rotation.z += Math.sin(t * 43) * 0.004 * sh;
    fill.position.set(camPos.x + 3, camPos.y + 4, camPos.z + 3); fill.target.position.copy(camTgt); fill.target.updateMatrixWorld(); fill.visible = !sky;
    if (sky) { camera.clearViewOffset(); camera.setViewOffset(W_, H_, 0, Math.round(0.1 * H_), W_, H_); camera.updateProjectionMatrix(); }
    world.trees.forEach((tr) => { const ax = camPos.x, az = camPos.z, bx = camTgt.x, bz = camTgt.z, px = tr.position.x, pz = tr.position.z; const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz + 1e-6, u = clamp(((px - ax) * dx + (pz - az) * dz) / L2, 0, 1); const d = Math.hypot(px - (ax + dx * u), pz - (az + dz * u)); tr.visible = !(d < 9 && u < 0.97) && Math.hypot(px - ax, pz - az) > 7; });

    const wasSky = sky;
    let base = null;
    if (!sky) {
      const [p0, t0] = camFor(Math.max(shot.a, 0), shot);
      cam0.position.set(...p0); cam0.lookAt(...t0); cam0.updateMatrixWorld(); cam0.clearViewOffset(); cam0.updateProjectionMatrix();
      const gy = shot.gy ?? 0, sx = shot.sx ?? 0.5, fy = shot.fy ?? 0.72, dd = shot.dd ?? 5;
      const fwd = V3(t0[0] - p0[0], 0, t0[2] - p0[2]).normalize(), right = V3(-fwd.z, 0, fwd.x).multiplyScalar(-1);
      const lat = (2 * sx - 1) * 0.2047 * dd;
      base = shot.fixed ? shot.fixed.slice() : [p0[0] + fwd.x * dd + right.x * lat, gy, p0[2] + fwd.z * dd + right.z * lat];
      const y0 = (1 - V3(base[0], base[1], base[2]).project(cam0).y) / 2;
      const off = shot.noOff ? 0 : y0 - fy;
      camera.clearViewOffset(); camera.setViewOffset(W_, H_, 0, Math.round(off * H_), W_, H_); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    }
    const tz = teyfik(t, Q, base);
    let pos = tz.pos, rotY = tz.rotY;
    world.updatePetals(t, Q, { x: camPos.x, z: camPos.z - 18 });
    // Teyfik: diorama içinde kameraya bağlı sahne
    if (wasSky) {
      const fwd = V3().subVectors(camTgt, camPos).normalize(), right = V3().crossVectors(fwd, V3(0, 1, 0)).normalize(), up = V3().crossVectors(right, fwd).normalize();
      const p = camPos.clone().addScaledVector(fwd, 8).addScaledVector(right, -0.85).addScaledVector(up, -2.1);
      pos = [p.x, p.y, p.z];
      rotY = Math.atan2(camPos.x - p.x, camPos.z - p.z) - 0.25;
      disc.position.set(p.x, p.y - 0.25, p.z);
    }
    disc.visible = wasSky;
    window.__tp = { pos };
    const lk0 = tz.o.look;
    const spec = { t, pos, rotY, ...tz.o, look: lk0 ?? [0, 0] };
    spec.expr = COVER ? 'surprised' : exprAt(EXK, t);
    spec.talk = speechWords(t); spec.blink = blinkAmount(t, 5);
    if (spec.armL === undefined) spec.armL = REST; if (spec.armR === undefined) spec.armR = REST;
    // yumuşak göz kontağı: baş bakışını diorama dışında tut
    tey.setPose(spec);
    cs.position.set(pos[0], pos[1] + 0.012, pos[2]); cs.visible = !wasSky;
    tey.group.visible = true;

    // kaseler ve kaideler
    const bs = t >= S(1) - 0.1 && t < S(2) + 0.6;
    pedPile.visible = pedStack.visible = bs; bowls.forEach((b) => (b.visible = bs));
    if (bs) {
      const bpos = pos, bry = rotY, w = (l) => fromLocal(bpos, bry, l);
      const pp = w([-0.4, 0.25, 0.36]), sp = w([0.0, 0.25, 0.47]);
      pedPile.position.set(pp[0], 0.25, pp[2]); pedStack.position.set(sp[0], 0.25, sp[2]);
      bowls.forEach((b, i) => {
        const t0 = 4.85 + i * 0.5, ph = clamp((t - t0) / 0.5);
        const st = w([0.0, 0.5 + 0.075 * i, 0.47]), pl = w([-0.4, 0.5 + 0.03 * i, 0.36 + 0.0]);
        let p;
        if (t < t0) p = pl; else if (ph < 0.3) p = pl; else if (ph < 1) { const k = inOut((ph - 0.3) / 0.7); p = [lerp(pl[0], st[0], k), lerp(pl[1], st[1], k) + 0.12 * Math.sin(Math.PI * k), lerp(pl[2], st[2], k)]; } else p = st;
        b.position.set(p[0], p[1], p[2]);
        // çarpma sönümlemesi
        b.rotation.x = ph > 0.3 && ph < 1 ? 0.2 * Math.sin(ph * 14) * (1 - ph) : 0;
      });
    }

    // diorama: Skytree sütun parlaması
    if (sky) {
      const u = world.skytree.userData, g = smooth(clamp((t - S(7) - 0.9) / 0.6));
      u.colMat.emissiveIntensity = 0.1 + 0.9 * g; u.shellMat.opacity = 0.62 - 0.25 * g;
      world.sky.position.copy(camPos);
    } else world.sky.position.copy(camPos);
    world.sun.target.position.set(camTgt.x, 0, Math.min(camTgt.z, 10)); world.sun.position.copy(world.sun.target.position).add(V3(-26, 22, 18));
    world.sun.target.updateMatrixWorld();

    // ---- 2B katman
    let lab = null; if (COVER) lab = [0, 9, 'YIKILMIYOR?', '#ffd23f', 1, 1];
    if (!COVER) for (const [a, b, txt, col] of LABELS) if (t >= a && t < b) lab = [a, b, txt, col, t - a, b - t];
    if (lab) {
      let txt = lab[2];
      if (txt === '634 M') { const k = inOut(clamp((t - S(7) - 0.4) / 1.5)); txt = Math.round(634 * k) + ' M'; }
      const pop = outBack(clamp(lab[4] / 0.22), 1.7), fade = clamp(lab[5] / 0.15);
      chip.textContent = txt; chip.style.setProperty('--c', lab[3]); chip.style.setProperty('--s', (0.6 + 0.4 * pop).toFixed(3)); chip.style.setProperty('--o', Math.min(1, clamp(lab[4] / 0.1) * fade).toFixed(3));
    } else chip.style.setProperty('--o', 0);
    if (COVER) { sub.innerHTML = ''; chip.style.fontSize = '104px'; chip.style.top = '300px'; } else setSub(t);
    // flaş: Skytree geçişi (6 kare = 0.2 sn, tepe geçiş anında)
    const fl = (c) => { const d = Math.abs(t - c); return d < 0.1 ? 1 - d / 0.1 : 0; };
    flash.style.setProperty('--o', Math.max(fl(T_FLASH1), fl(T_FLASH2)).toFixed(3));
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
  window.__probe = (t) => { renderAt(t); camera.updateMatrixWorld(); const p = window.__tp.pos; const f = (y) => { const v = V3(p[0], p[1] + y, p[2]).project(camera); return +((1 - v.y) / 2).toFixed(3); }; return { feet: f(0), head: f(1.12), x: +((V3(p[0], 0, p[2]).project(camera).x + 1) / 2).toFixed(3) }; };
  window.__conn = () => {          // filmdeki gerçek kareler için bağlantı testi (kare 0 ve her 5. kare)
    const P = (o) => V3(0, 0, 0).setFromMatrixPosition(o.matrixWorld); const viol = []; let frames = 0, checks = 0;
    for (let f = 0; f < 36.9 * 30; f += 5) {
      renderAt(f / 30); tey.group.updateMatrixWorld(true); frames++;
      for (const [n, l] of Object.entries({ armL: tey.rig.armL, armR: tey.rig.armR, legL: tey.rig.legL, legR: tey.rig.legR })) {
        const A = P(l.a), B = P(l.b), C = P(l.c);
        const s1 = { c: A.clone().add(B).multiplyScalar(0.5), r: A.distanceTo(B) / 2 + l.r1 }, s2 = { c: B.clone().add(C).multiplyScalar(0.5), r: B.distanceTo(C) / 2 + l.r2 };
        checks++; if (!(s1.c.distanceTo(s2.c) < s1.r + s2.r)) viol.push(`kare ${f}: ${n} kesişmiyor`);
        checks++; if (Math.abs(A.distanceTo(B) / l.L1 - 1) > 0.07 || Math.abs(B.distanceTo(C) / l.L2 - 1) > 0.07) viol.push(`kare ${f}: ${n} segment boyu değişti`);
        if (n.startsWith('arm')) { const ch = tey.rig.chest, inv = new THREE.Matrix4().copy(ch.matrixWorld).invert(), p = A.clone().applyMatrix4(inv), sc = ch.scale.x, rad = Math.hypot(p.x, p.z), k0 = tey.k ?? 1, yPel = p.y + 0.12 * k0; const embed = (torsoR(yPel) * sc - rad) / (l.r0 * 1.15); checks++; if (embed < 0.4 - 1e-6) viol.push(`kare ${f}: ${n} omuz gömülmesi ${(embed * 100).toFixed(0)}%`); }
        if (n.startsWith('leg')) { const w = P(l.c).y - 0.062 * (tey.k ?? 1) - tey.group.position.y; checks++; if (w < -0.003) viol.push(`kare ${f}: ${n} ayak gömülü ${(w * 1000).toFixed(1)}mm`); }
      }
    }
    return { frames, checks, viol };
  };
  window.__renderAt = renderAt;
  window.__total = TOTAL;
  renderer.render(scene, camera);
  window.__ready = true;
  void params; void clock; void PAL; void TOWER_H; void mixExpr; void EXPR; void hh;
}
