// "Fermuar nasıl kilitleniyor?" — Teyfik (soran) + Terzi Şükran (bilen). Her kare t'nin saf fonksiyonu: window.__renderAt(t)
import * as THREE from 'three';
import { Teyfik } from '../../pagoda/karakter/teyfik.js';
import { ANIMS } from '../../pagoda/karakter/anim.js';
import { Sukran } from '../karakter/sukran.js';
import { buildWorld, buildPliers, buildMont, Zipper, toothGeo, PAL } from './world.js';
import { track, blinkAmount, clamp, smooth, outBack, EXPR, mixExpr, exprAt, talkAt, part, toon } from '../../pagoda/karakter/rig.js';

const W_ = 1080, H_ = 1920;
const LINES = await (await fetch('/fermuar/timeline_lines.json')).json();
const S = (i) => LINES[i].start, E = (i) => LINES[i].end, WS = (i, k) => LINES[i].words[k].s, WE = (i, k) => LINES[i].words[k].e;
const WORDS = { T: LINES.filter((l) => l.sp === 'T').flatMap((l) => l.words), S: LINES.filter((l) => l.sp === 'S').flatMap((l) => l.words) };
const END_CARD = Math.ceil((E(8) + 1.6) * 10) / 10, TOTAL = 36.0, LOOP_FADE = 0.55;
await document.fonts.load('700 96px Pop');
const PI = Math.PI, V3 = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, k) => a + (b - a) * k;
const ease = (a, b, t) => smooth((t - a) / (b - a));
const fk = (...a) => ({ fk: a }); const IK = (x, y, z, pole, wrist) => ({ ik: [x, y, z], pole, wrist });
const X = (n, w = 1) => (w === 1 ? EXPR[n] : mixExpr([[n, w], ['neutral', 1 - w]]));
const wToL = (rotY, pos, wp) => { const d = [wp[0] - pos[0], wp[1] - pos[1], wp[2] - pos[2]]; const c = Math.cos(-rotY), s = Math.sin(-rotY); return [d[0] * c + d[2] * s, d[1], -d[0] * s + d[2] * c]; };
const lToW = (rotY, pos, l) => { const c = Math.cos(rotY), s = Math.sin(rotY); return [pos[0] + l[0] * c + l[2] * s, pos[1] + l[1], pos[2] - l[0] * s + l[2] * c]; };
const gaze = (rotY, pos, wp, hy = 0.95) => { const l = wToL(rotY, pos, [wp[0], wp[1] - hy + pos[1], wp[2]]); return [clamp(Math.atan2(l[0], l[2]), -0.85, 0.85), clamp(-Math.atan2(l[1], Math.hypot(l[0], l[2])), -0.4, 0.4)]; };
const listen = (t, seed) => ({ blink: blinkAmount(t, seed), nod: 0.04 * Math.sin(t * 3.1 + seed) });
const MAC = [40, 0, 0];

// ------------------------------------------------------------ çekimler (kamera planları)
const T6 = (i, k) => WS(6, k);
const SHOTS = [
  { a: 0, b: S(1) - 0.05, pos: [[0, [-1.2, 1.05, 2.5]], [S(1), [-1.45, 1.0, 2.1]]], tgt: [[0, [-1.45, 0.88, 0.3]], [S(1), [-1.45, 0.9, 0.3]]] },                                  // A kanca: bel planı Teyfik + mont
  { a: S(1) - 0.05, b: S(2) - 0.05, pos: [[S(1), [0.0, 1.05, 3.9]], [S(2), [-0.02, 0.98, 3.4]]], tgt: [[S(1), [0.0, 0.75, 0.5]], [S(2), [-0.02, 0.78, 0.5]]] },                  // B Şükran girer, mont
  { a: S(2) - 0.05, b: S(3) - 0.05, pos: [[S(2), [-0.7, 1.3, 3.1]], [S(3), [-0.9, 1.2, 2.7]]], tgt: [[S(2), [-1.7, 0.7, 0.0]], [S(3), [-1.75, 0.72, 0.0]]] },                // C düz dişler (alçak, 3/4)
  { a: S(3) - 0.05, b: S(4) - 0.05, pos: [[S(3), [-0.9, 1.5, 3.2]], [S(4), [-0.8, 1.4, 2.9]]], tgt: [[S(3), [-1.7, 0.75, 0.0]], [S(4), [-1.7, 0.75, 0.0]]] },                 // D dağılma (üstten)
  { a: S(4) - 0.05, b: S(5) - 0.05, pos: [[S(4), [40.35, 0.05, 3.0]], [E(4), [40.2, -0.05, 2.5]]], tgt: [[S(4), [40, -0.12, 0]], [E(4), [40, -0.12, 0]]], macro: true },                    // E makro: tümsek-çukur
  { a: S(5) - 0.05, b: S(6) - 0.05, pos: [[S(5), [-1.1, 1.05, 1.9]], [S(6), [-1.2, 0.95, 1.6]]], tgt: [[S(5), [-1.7, 0.78, 0.0]], [S(6), [-1.7, 0.75, 0.0]]] },                // F "kaçıyor" yakın
  { a: S(6) - 0.05, b: S(7) - 0.05, track: 'slider' },                                                                                                                         // G makro x-ray sürgü
  { a: S(7) - 0.05, b: WS(7, 9) - 0.05, track: 'h1', macro: true },                                                                                                       // H1 makro pense
  { a: WS(7, 9) - 0.05, b: S(8) - 0.05, pos: [[WS(7, 9), [0.35, 1.0, 2.4]], [S(8), [0.3, 1.05, 2.1]]], tgt: [[WS(7, 9), [0.3, 0.9, 0.3]], [S(8), [0.3, 0.9, 0.3]]] },           // H2 Şükran mont (yakın)
  { a: S(8) - 0.05, b: 99, pos: [[S(8), [0.0, 1.05, 4.4]], [END_CARD, [-0.0, 1.0, 3.8]]], tgt: [[S(8), [0.0, 0.78, 0.5]], [END_CARD, [-0.05, 0.8, 0.5]]] },                  // I final
];
const shotOf = (t) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];
const WIPES = SHOTS.slice(1).map((s) => s.a);
const COVER_SHOT = { a: 0, b: 99, pos: [[0, [40, 0.9, 4.0]], [9, [40, 0.9, 4.0]]], tgt: [[0, [40, 0.85, 0]], [9, [40, 0.85, 0]]], macro: true };

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, W_ / H_, 0.1, 400);
  const world = buildWorld(scene), zip = world.zip;
  const tey = new Teyfik(), suk = new Sukran(); scene.add(tey.group, suk.group);
  const fill = new THREE.DirectionalLight(0xfff4e6, 0.8); scene.add(fill, fill.target);
  const csT = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), new THREE.MeshBasicMaterial({ color: 0x3a2a18, transparent: true, opacity: 0.28, depthWrite: false })); csT.rotation.x = -PI / 2; scene.add(csT);
  const csS = csT.clone(); scene.add(csS);
  // mont (elde) + küçük fermuarı
  const mont = buildMont(); mont.scale.setScalar(0.5); scene.add(mont); const mz = mont.userData.zip;
  // pense (elde) ve makro pense
  const pliersH = buildPliers(0.045); scene.add(pliersH); const pliersM = buildPliers(0.34); pliersM.position.set(MAC[0], 0, 0.3); scene.add(pliersM);
  // Teyfik'in düz dişli "fermuarı" (masada, z ekseni boyunca): iki bez şerit + 8'er düz diş + çekme kolu
  const diy = new THREE.Group(); scene.add(diy); const flat = []; const tableY = world.tableY, DX = -1.28, DZ0 = -0.45;
  const stripG = new THREE.BoxGeometry(0.22, 0.012, 1.0), flatG = new THREE.BoxGeometry(0.06, 0.05, 0.075);
  const strips = [1, -1].map((s) => { const m = part(stripG, PAL.lilac, { ow: 0.004, cast: false }); diy.add(m); return m; });
  for (let i = 0; i < 8; i++) for (const s of [1, -1]) { const m = part(flatG, PAL.steel, { ow: 0.004 }); diy.add(m); flat.push({ m, s, i, v: [(world.hh(i * 3 + (s > 0 ? 1 : 2)) - 0.5) * 1.6, 1.4 + world.hh(i + 7 * s) * 1.6, (world.hh(i * 5 + s) - 0.5) * 1.2], r: [world.hh(i + 1) * 6, world.hh(i + 2) * 6] }); }
  const tabD = part(new THREE.BoxGeometry(0.07, 0.03, 0.1), PAL.gold, { ow: 0.004 }); diy.add(tabD);
  // kaçak diş (F sahnesi)
  const runaway = new THREE.Group(); { const tg = toothGeo(0.12); const tm = part(tg, PAL.steel, { ow: 0.006 }); tm.rotation.x = -PI / 2; runaway.add(tm); } scene.add(runaway);
  // ter damlaları + yıldız
  const sweat = []; for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), new THREE.MeshBasicMaterial({ color: 0x8fd3ff })); d.scale.y = 1.4; tey.rig.head.add(d); sweat.push(d); }
  // çıt: kırık sürgü parçaları + kıvılcım
  const sparks = []; for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffe14a : 0xff8a3d })); scene.add(s); sparks.push(s); }
  // vurgu: tümsek (sarı) + çukur (turuncu halka) işaretleri (makro, seçili diş çifti)
  const PI_I = 16; const pair = { L: zip.teeth.find((t) => t.side > 0 && Math.abs(t.y - (PI_I - 16.5) * 0.3 - 0.0) < 1e-6) };
  const iL = zip.teeth.findIndex((t) => t.side > 0 && t.y === (PI_I - 16.5) * zip.p), iR = zip.teeth.findIndex((t) => t.side < 0 && t.y === (PI_I - 16.5) * zip.p + zip.p / 2);
  void pair;
  const hilite = { nub: null, notch: null };
  { const p = zip.p; const nub = new THREE.Mesh(new THREE.CircleGeometry(0.17 * p, 16), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0, depthTest: false })); nub.position.set(0.9 * p, 0.25 * p, 0.165 * p); nub.renderOrder = 5; zip.teeth[iL].g.add(nub); hilite.nub = nub;
    const notch = new THREE.Mesh(new THREE.RingGeometry(0.14 * p, 0.22 * p, 18), new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0, depthTest: false })); notch.position.set(0.9 * p, -0.25 * p, 0.165 * p); notch.renderOrder = 5; zip.teeth[iR].g.add(notch); hilite.notch = notch; }
  // makro oklar (sürgü kollarında içe, kamada dışa)
  const arrows = []; for (const s of [1, -1]) { const a = new THREE.Group(); const sh = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.03), new THREE.MeshBasicMaterial({ color: 0x7ee7ff })); sh.position.x = 0.0; const hd = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 3), new THREE.MeshBasicMaterial({ color: 0x7ee7ff })); hd.rotation.z = -PI / 2; hd.position.x = 0.38 * (s > 0 ? 1 : 1); a.add(sh, hd); a.visible = false; scene.add(a); arrows.push({ a, s }); }

  // ------------------------------------------------------------ yazı katmanı
  const ov = document.getElementById('ov'), chip = document.getElementById('chip'), sub = document.getElementById('sub'), card = document.getElementById('card'), sig = document.getElementById('sig'); sig.style.display = 'none';
  const wipe = document.createElement('div'); wipe.style.cssText = 'position:absolute;top:0;left:0;width:1080px;height:1920px;background:linear-gradient(90deg,#b99be8 0,#b99be8 6%,#fff3d4 6%,#fff3d4 100%);opacity:0;'; ov.appendChild(wipe);
  const CHIPCOL = { T: '#ffd23f', S: '#d9b8ff' };
  const LABELS = [[0.2, E(0) + 0.1, 'SORUN NEREDE?', '#ffd23f'], [S(2) + 0.2, E(2), 'DÜZ DİŞ', '#ff8fab'], [WS(4, 3) - 0.05, E(4) + 0.1, 'TÜMSEK + ÇUKUR', '#ffd23f'], [WS(6, 1) - 0.05, WS(6, 4), 'Y SÜRGÜ', '#7ee7ff'], [WS(6, 13) - 0.1, E(6) + 0.1, 'KAMA', '#ff8a7a'], [WS(7, 4) - 0.05, E(7) - 0.9, 'SÜRGÜ AÇILMIŞ', '#ffd23f'], [WS(8, 10) - 0.15, E(8) + 0.2, 'ÇIT!', '#ff6b5a']];
  const GROUPS = [];
  for (const l of LINES) for (let i = 0; i < l.words.length; i += (l.words.length % 3 === 1 && i >= l.words.length - 4 ? 2 : 3)) { const n = (l.words.length % 3 === 1 && i >= l.words.length - 4) ? 2 : 3; const ws = l.words.slice(i, i + n); ws.forEach((w) => { w.sp = l.sp; }); GROUPS.push(ws); }
  const clean = (w) => w.replace(/[.,!?:;…]/g, '').toLocaleUpperCase('tr');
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
  const TALK = (sp, t) => talkAt(WORDS[sp], t);

  // ------------------------------------------------------------ sahne durumları
  // mont: elden ele. state = {p:[x,y,z], ry, rz, zip:{sy, zone, loose}, vis}
  const TP = [-1.45, 0, 0.5], SP = [0.85, 0, 0.5];   // A: Teyfik burada; B-I: Şükran
  const T_A = { pos: [-1.45, 0, 0.5], rotY: 0 };
  const montHeldT = (t) => lToW(0, T_A.pos, [0.0, 0.66, 0.33]);
  function montState(t) {
    const m = { vis: true, p: [0, 0, 0], ry: 0, rz: 0, zip: { sy: 0.3, zone: Infinity, loose: 0, gap: 0.42 } };
    const zl = 0.36;                                   // fermuar yarı uzunluğu (mont birimi)
    if (t < S(1)) {                                    // A: Teyfik çeker, arkası açılır, çöpe atmaya yeltenir
      const pull = ease(S(0) + 0.15, S(0) + 1.1, t), wind = ease(WS(0, 5) - 0.1, WS(0, 5) + 0.35, t), shake = 0.03 * Math.sin(t * 40) * smooth((t - S(0) - 1.1) / 0.1) * (1 - wind);
      m.p = lToW(0, T_A.pos, [0.0 + 0.0 * wind, 0.66 + 0.3 * wind, 0.33 - 0.22 * wind]); m.p[0] += shake; m.ry = 0; m.rz = -0.35 * wind;
      m.zip = { sy: lerp(-0.22, 0.3, pull), zone: 0.07, loose: 0 };
    } else if (t < S(1) + 0.45) {                      // B: Şükran kapar
      const k = smooth((t - S(1)) / 0.4); const a = lToW(0, T_A.pos, [0.0, 1.06, 0.09]), b = sukHold(t);
      m.p = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 0.2 * Math.sin(PI * k), lerp(a[2], b[2], k)]; m.ry = lerp(0, sukPose(t).rotY, k); m.rz = lerp(-0.35, 0, k); m.zip = { sy: 0.3, zone: 0.07, loose: 0 };
    } else if (t < S(2) - 0.05 + 0.0) {                // B: Şükran tutuyor, fermuarı gösteriyor
      m.p = sukHold(t); m.ry = sukPose(t).rotY; m.zip = { sy: 0.3, zone: 0.07, loose: 0 };
    } else if (t < S(7)) { m.vis = false; }            // C-G: mont ortada yok
    else if (t < WS(7, 9) - 0.05) { m.vis = false; }
    else if (t < S(8)) {                               // H2: Şükran tutar, pense sıkar, Teyfik sürgüyü çeker; fermuar kapanır
      m.p = sukHoldH(t); m.ry = sukPose(t).rotY; const pull = ease(WS(7, 10), E(7) - 0.05, t); m.zip = { sy: lerp(-0.2, 0.3, pull), zone: Infinity, loose: 1 - ease(WS(7, 8) - 0.1, WS(7, 8) + 0.2, t) };
    } else {                                           // I: Teyfik tutar; "çıt" → sürgü kopar, fermuar açılır
      const k = t; const bk = ease(WE(8, 10) - 0.0, WE(8, 10) + 0.4, t);
      m.p = lToW(tPoseI(t).rotY, tPoseI(t).pos, [0.0, 0.66, 0.33]); m.ry = tPoseI(t).rotY;
      m.zip = { sy: lerp(0.3, 0.3, 0), zone: t > WS(8, 10) ? lerp(Infinity, 0.07, 1) : Infinity, loose: 0, gap: 0.42, broken: t > WS(8, 10) };
      void k; void bk;
    }
    return m;
  }
  // ---- Şükran
  function sukPose(t) {
    const tk = TALK('S', t), base = { t: t + 0.7, talk: tk, ...listen(t, 9), lean: 0.03 };
    const o = { pos: [20, 0, 20], rotY: 0, pose: {}, vis: false };
    const adv = ease(S(1) - 0.35, S(1) + 0.25, t);
    if (t >= S(1) - 0.35 && t < S(2) - 0.05) {                                // B: sağdan girer, "Atma!" parmak, mont gösterir
      const lt = t - S(1), x = lerp(2.0, 0.45, adv);
      o.vis = true; o.pos = [x, 0, 0.5]; o.rotY = -1.0;
      const held = sukHold(t), loc = wToL(o.rotY, o.pos, held), fing = ease(S(1) + 0.3, S(1) + 0.55, t) * (1 - ease(S(1) + 1.1, S(1) + 1.3, t)), show = ease(WS(1, 3), WS(1, 5), t);
      o.pose = { ...base, walkAmt: 1 - smooth((t - (S(1) - 0.35)) / 0.55), walkDist: t * 1.2, rotY: undefined, look: gaze(o.rotY, o.pos, [-0.8, 1.0, 0.5], 0.8),
        armR: IK(loc[0] + 0.0, loc[1] - 0.2 + 0.0, loc[2] - 0.04, [-1, -0.2, -0.5]), handR: 'grip',
        armL: IK(lerp(0.15, 0.22, show) + 0.03 * Math.sin(t * 9) * fing, lerp(0.68, 0.84, fing) - 0.1 * show, lerp(0.22, 0.34, fing + show), [1, -0.5, -0.6]), handL: { a: 'relaxed', b: 'point', k: Math.max(fing, show) },
        expr: exprAt([[0, 'curious'], [0.4, 'suspicious'], [1.2, 'curious'], [2.0, 'happy']], lt) };
    } else if (t >= S(4) - 0.05 && t < S(5) - 0.05) { o.vis = false; }
    else if (t >= WS(7, 9) - 0.05 && t < S(8)) {                               // H2
      const lt = t - (WS(7, 9) - 0.05), loc = wToL(0.0, [0.5, 0, 0.5], sukHoldH(t)), sq = ease(WS(7, 8) - 0.1, WS(7, 8) + 0.2, t);
      o.vis = true; o.pos = [0.5, 0, 0.5]; o.rotY = -0.1;
      const slW = lToW(-0.1, o.pos, [-0.0, 0.0, 0.0]);
      o.pose = { ...base, lean: 0.04, look: gaze(o.rotY, o.pos, sukHoldH(t), 0.8), armR: IK(-0.2, 0.84, 0.3, [-1, -0.4, -0.6]), handR: 'fist', armL: IK(loc[0] - 0.17, loc[1] - 0.12, loc[2] - 0.04, [1, -0.3, -0.5]), handL: 'grip', expr: exprAt([[0, 'happy']], lt) };
      void slW; void sq;
    } else if (t >= S(8) - 0.05) {                                             // I: yan yana, Teyfik'e bakar, gülümser
      const lt = t - S(8);
      o.vis = true; o.pos = [0.38, 0, 0.5]; o.rotY = -1.0;
      o.pose = { ...base, lean: 0.03, look: gaze(o.rotY, o.pos, [-0.7, 0.9, 0.5], 0.8), armL: fk(0.2, 0.3, 0.7), armR: fk(0.1, 0.25, 0.6), handL: 'relaxed', handR: 'relaxed', expr: exprAt([[0, 'happy'], [1.8, 'suspicious'], [2.3, 'surprised']], lt) };
    } else if (t >= S(5) - 0.05 && t < S(6) - 0.05) {                          // F'de görünmez
      o.vis = false;
    } else if (t >= S(2) - 0.05 && t < S(4) - 0.05) {                          // C, D: sağ tarafta izler (kadraj dışı)
      o.vis = true; o.pos = [1.5, 0, 0.4]; o.rotY = -0.9; o.pose = { ...base, look: [-0.3, 0], armL: fk(0.2, 0.3, 0.7), armR: fk(0.1, 0.25, 0.6), expr: X('suspicious', 0.8) };
    } else if (t >= S(6) - 0.05 && t < WS(7, 9) - 0.05) { o.vis = false; }
    return o;
  }
  function sukHold(t) { const o = [0.85, 0, 0.5]; return lToW(-1.0, [Math.max(0.45, lerp(2.0, 0.45, ease(S(1) - 0.35, S(1) + 0.25, t))), 0, 0.5], [-0.3, 0.9 - 0.25, 0.27]); }
  function sukHoldH(t) { return lToW(-0.1, [0.5, 0, 0.5], [-0.05, 0.62, 0.3]); }
  // ---- Teyfik (zaman çizelgesi)
  const tPoseI = (t) => ({ pos: [-0.42, 0, 0.5], rotY: 0.8 });
  function teyfikAt(t) {
    const o = { pos: [0, 0, 0], rotY: 0, pose: {}, vis: true, sweat: 0, lace: 0 };
    const tk = TALK('T', t), base = { t, talk: tk, ...listen(t, 3) };
    if (t < S(1) - 0.05) {                                                    // A: mont çeker, arkası açılır, atmaya yeltenir
      const lt = t - S(0), pull = ease(S(0) + 0.15, S(0) + 1.1, t), wind = ease(WS(0, 5) - 0.1, WS(0, 5) + 0.35, t), mp = montState(t).p;
      const ll = wToL(0, T_A.pos, mp), cz = zl(montState(t).zip.sy);
      o.pos = T_A.pos; o.rotY = 0;
      // sağ el: yaka; sol el: sürgü
      const slideW = lToW(0, T_A.pos, [0.0, 0.78 + 0.5 * (lerp(-0.22, 0.3, pull)), 0.31 + 0.05]);
      o.pose = { ...base, lean: -0.05 * wind, look: [0, lerp(0.15, -0.05, smooth(lt / 1.2))], armR: IK(ll[0] - 0.02 - 0.03, ll[1] + 0.14, ll[2] - 0.045, [-1, -0.2, -0.6]), handR: 'grip', armL: IK(ll[0] + 0.0 * pull, lerp(0.64, 0.84, pull) - 0.0, 0.37, [1, -0.5, -0.6]), handL: 'grip',
        expr: exprAt([[0, 'curious'], [1.2, 'suspicious'], [S(0) + 2.0, 'horror']], t), squash: 0 };
      void cz; void slideW;
    } else if (t < S(2) - 0.05) {                                              // B: Şükran kapınca şaşırır
      const lt = t - S(1), rc = ANIMS.recoil.f(clamp(lt, 0, 2), 2);
      o.pos = [-0.55, 0, 0.5]; o.rotY = 0.9; o.pose = { ...base, ...rc, t, talk: tk, pos: undefined, rotY: undefined, ...{ lean: -0.1 }, look: gaze(0.9, [-0.55, 0, 0.5], [0.45, 1.0, 0.5], 0.9), expr: exprAt([[0, 'surprised'], [1.0, 'suspicious'], [2.2, 'curious']], lt), blink: blinkAmount(t, 4) };
    } else if (t < S(3) - 0.05) {                                              // C: masanın ucunda düz dişleri dizer, sonra çeker
      const lt = t - S(2), place = ease(WS(2, 2), WS(2, 5), t), pull = ease(WS(2, 7), E(2), t);
      o.pos = [-2.15, 0, -0.1]; o.rotY = 1.25 + 0.0;
      const tgtZ = lerp(-0.4, 0.3, place), hand = lToW(0, [0, 0, 0], [DX, tableY + 0.1, tgtZ]), loc = wToL(o.rotY, o.pos, hand);
      const hand2 = [DX, tableY + 0.12 + 0.2 * pull, 0.2 + 0.4 * pull], loc2 = wToL(o.rotY, o.pos, hand2);
      o.pose = { ...base, lean: 0.35, bend: 0, look: gaze(o.rotY, o.pos, [DX, tableY, 0.1], 0.8), armL: IK(loc[0], loc[1] - 0.0, loc[2], [1, -0.3, -0.3]), handL: 'open', armR: IK(loc2[0], loc2[1], loc2[2], [-1, -0.2, -0.3]), handR: pull > 0.05 ? 'grip' : 'open', expr: exprAt([[0, 'happy'], [3.0, 'curious']], lt) };
    } else if (t < S(4) - 0.05) {                                              // D: hepsi dağılır, geri sıçrar
      const lt = t - S(3), rc = ANIMS.recoil.f(clamp(lt, 0, 2), 2);
      o.pos = [-2.15, 0, -0.1]; o.rotY = 1.25; o.pose = { ...base, ...rc, t, talk: tk, pos: undefined, rotY: undefined, lean: -0.15, look: gaze(1.25, [-2.15, 0, -0.1], [DX, tableY + 0.4, 0.1], 0.9), expr: exprAt([[0, 'horror'], [1.0, 'surprised']], lt) };
    } else if (t < S(5) - 0.05) { o.vis = false; }
    else if (t < S(6) - 0.05) {                                                // F: tek dişi elle bastırır, kaçar
      const lt = t - S(5), press = ease(WS(5, 3), WS(5, 5), t), esc = ease(WS(5, 5), WS(5, 5) + 0.5, t);
      o.pos = [-1.95, 0, 0.2]; o.rotY = 1.1; const tooth = [-1.6, tableY + 0.06, 0.25]; const loc = wToL(o.rotY, o.pos, [tooth[0], tooth[1] + 0.04 - 0.03 * Math.sin(press * 18), tooth[2]]);
      o.pose = { ...base, lean: 0.28, look: gaze(o.rotY, o.pos, tooth, 0.8), armL: IK(loc[0], loc[1], loc[2], [1, -0.3, -0.3]), handL: 'point', armR: fk(0.3, 0.3, 0.9), handR: 'fist', expr: exprAt([[0, 'curious'], [1.0, 'suspicious'], [1.8, 'horror']], lt), squash: 0 };
      o.sweat = ease(S(5) + 0.5, S(5) + 1.0, t);
    } else if (t < S(7) - 0.05 || t < WS(7, 9) - 0.05) { o.vis = false; }
    else if (t < S(8) - 0.05) {                                                // H2: yan yana izler, sürgüyü çeker
      const lt = t - WS(7, 9), pull = ease(WS(7, 10), E(7) - 0.05, t), pos = [-0.05, 0, 0.5], ry = 0.2;
      const hp = lToW(-0.1, [0.5, 0, 0.5], [-0.05, 0.62 + 0.45 * 0.5 * (lerp(-0.2, 0.3, pull)), 0.37]), loc = wToL(ry, pos, hp);
      o.pos = pos; o.rotY = ry; o.pose = { ...base, lean: 0.05, look: gaze(ry, pos, hp, 0.9), armL: IK(loc[0], loc[1], loc[2], [1, -0.4, -0.5]), handL: 'grip', armR: fk(0.2, 0.3, 0.6), handR: 'relaxed', expr: exprAt([[0, 'curious'], [1.5, 'understood']], lt) };
    } else {                                                                   // I: pensi alır, fazla sıkar → çıt
      const lt = t - S(8), pi = tPoseI(t); o.pos = pi.pos; o.rotY = pi.rotY;
      const mp = montState(t).p, ll = wToL(pi.rotY, pi.pos, mp), squ = ease(WS(8, 6), WS(8, 10) - 0.05, t), snap = ease(WS(8, 10), WS(8, 10) + 0.25, t);
      o.pose = { ...base, lean: 0.04 + 0.03 * squ, look: gaze(pi.rotY, pi.pos, mp, 0.9), armR: IK(ll[0] - 0.02, ll[1] + 0.14, ll[2] - 0.045, [-1, -0.2, -0.6]), handR: 'grip', armL: IK(ll[0] + 0.02, ll[1] - 0.05 - 0.03 * squ, 0.37, [1, -0.5, -0.6]), handL: 'fist',
        expr: exprAt([[0, 'happy'], [WS(8, 5) - S(8), 'suspicious'], [WS(8, 10) - S(8) - 0.05, 'horror'], [WE(8, 10) - S(8) + 0.5, 'surprised']], lt), squash: 0.06 * Math.sin(PI * snap) };
    }
    return o;
  }
  const zl = (sy) => sy;

  // ------------------------------------------------------------ kamera
  function camFor(t, shot) {
    if (shot.track === 'slider') {                                             // G: sürgüyü yavaşça izle
      const sy = sliderY(t), lt = (t - S(6)) / (E(6) - S(6)), cy = 0.55 * sy + 0.2, d = lerp(5.2, 4.4, smooth(lt)), ky = ease(WS(6, 13) - 0.3, WS(6, 13) + 0.3, t);
      return { p: [40, cy + 0.2 * ky, d - 0.5 * ky], t: [40 - 0.0, cy + 0.2 * ky, 0], roll: 0 };
    }
    if (shot.track === 'h1') { const up = ease(WS(7, 8) + 0.3, WS(7, 9) - 0.05, t), cy = lerp(0.5, 1.6, up) + 0.5; return { p: [40, cy, 4.5], t: [40, cy, 0], roll: 0 }; }
    return { p: track(shot.pos.map(([a, v]) => [a, v, 'io']), t), t: track(shot.tgt.map(([a, v]) => [a, v, 'io']), t), roll: 0 };
  }
  // G: sürgü hareketi (yavaş çekim): kapanma → açılma
  const sliderY = (t) => { const a = ease(S(6) + 0.25, WS(6, 11) - 0.05, t), b = ease(WS(6, 11) + 0.05, E(6), t); return lerp(lerp(-2.3, 1.6, a), -1.1, b); };

  function renderAt(tIn) {
    const tReal = Math.min(Math.max(tIn, 0), TOTAL), inCard = tReal >= END_CARD, t = inCard ? 0 : tReal, COVER = params.get('cover') === '1';
    const shot = COVER ? COVER_SHOT : shotOf(t);
    // ---- ortam: dikiş makinesi iğnesi ritimle (80 bpm), kasnak döner
    world.needle.position.y = 0.9 + 0.045 * Math.sin(t * 2 * PI * 3.2); world.wheel.rotation.z = -t * 12;
    // ---- makro fermuar durumu
    const inG = t >= S(6) - 0.05 && t < S(7) - 0.05, inH1 = t >= S(7) - 0.05 && t < WS(7, 9) - 0.05, inE = t >= S(4) - 0.05 && t < S(5) - 0.05;
    let zs = { sy: 12, zone: Infinity, loose: 0, gap: 0.42 }, explode = 0, sq = 1;
    if (inE) { const a = ease(WS(4, 7) - 0.3, WS(4, 7) + 0.9, t), b = ease(WS(4, 10) - 0.2, WS(4, 10) + 0.25, t); explode = a * (1 - b); zs.sy = 12; }
    if (inG) { zs.sy = sliderY(t); }
    if (inH1) { const sqz = ease(WS(7, 6) - 0.05, WS(7, 8) + 0.1, t), up = ease(WS(7, 8) + 0.3, WS(7, 9) - 0.05, t); zs.sy = lerp(0.5, 1.6, up); zs.loose = 1 - sqz; sq = 1 - 0.08 * sqz; pliersM.userData.set(sqz); }
    if (COVER) { zs.sy = 1.0; }
    zip.update({ ...zs, sliderScale: sq });
    { const p = zip.p; const L = zip.teeth[iL], R = zip.teeth[iR];
      if (explode > 0) { L.g.position.x += -0.9 * p * explode; L.g.position.z += 0.5 * p * explode; R.g.position.x += 0.9 * p * explode; R.g.position.z -= 0.0; }
      hilite.nub.material.opacity = smooth(explode * 3) * (0.6 + 0.4 * Math.sin(t * 9)); hilite.notch.material.opacity = smooth(explode * 3) * (0.6 + 0.4 * Math.sin(t * 9 + 1.5)); }
    pliersM.visible = inH1; if (inH1) { const kin = ease(S(7) + 0.0, WS(7, 6), t), kout = ease(WS(7, 8) + 0.2, WS(7, 9) - 0.05, t); pliersM.position.set(MAC[0] + lerp(2.6, 0.6, kin * (1 - kout)), zs.sy - 0.05, 0.3); pliersM.rotation.set(0, 0, 0); }
    // oklar: G'de kollara (içe) ve kamada (dışa)
    arrows.forEach(({ a, s }, i) => { a.visible = inG && t < WS(6, 11); if (a.visible) { const k = 0.5 + 0.5 * Math.sin(t * 6 + i); a.position.set(MAC[0] + s * (1.4 - 0.5 * k), zs.sy + 1.1, 0.55); a.rotation.z = s > 0 ? PI : 0; } });
    // ---- mont
    const ms = montState(t); if (COVER) ms.vis = false; mont.visible = ms.vis; if (ms.vis) { mont.position.set(...ms.p); mont.rotation.set(0, ms.ry, ms.rz); mz.update({ sy: ms.zip.sy, zone: ms.zip.zone ?? Infinity, loose: ms.zip.loose ?? 0, gap: ms.zip.gap ?? 0.42, opacity: 1 }); mz.slider.visible = !ms.zip.broken; }
    // ---- düz dişli bez: masada (C, D), D'de dağılır
    const showDiy = t >= S(2) - 0.05 && t < S(5) - 0.05; diy.visible = showDiy;
    if (showDiy) {
      const pl = ease(WS(2, 2), WS(2, 5), t), pull = ease(WS(2, 7), E(2) + 0.1, t), sep = 0.12 + 0.3 * pull, bt = Math.max(0, t - (S(3) + 0.05));
      strips.forEach((m, k) => { m.position.set(DX + (k ? 1 : -1) * (sep / 2 + 0.11) * (1), tableY + 0.01, DZ0 + 0.5); m.scale.z = 1; });
      tabD.position.set(DX, tableY + 0.03, DZ0 - 0.07 + 0.0); tabD.visible = t < S(3);
      for (const f of flat) {
        const shown = ease(WS(2, 2) + f.i * 0.1, WS(2, 2) + f.i * 0.1 + 0.15, t);
        const sx = DX + f.s * (sep / 2 + 0.01), sz = DZ0 + f.i * 0.11 + 0.03;
        let x = sx, y = tableY + 0.03 + 0.12 * (1 - shown), z = sz, rx = 0, rz = 0;
        if (bt > 0) { const g = 7.0, tau = bt; x = sx + f.v[0] * tau * 0.9; z = sz + f.v[2] * tau * 0.8; y = tableY + 0.03 + f.v[1] * tau - 0.5 * g * tau * tau; const floorY = tableY + 0.03; if (y < floorY) { const t2 = tau - (f.v[1] + Math.sqrt(f.v[1] * f.v[1])) / g; const b = Math.max(0, tau - 2 * f.v[1] / g); y = floorY + Math.max(0, 0.45 * f.v[1] * b - 0.5 * g * b * b); if (b > 2 * 0.45 * f.v[1] / g) y = floorY; void t2; } x = clamp(x, -1.7, 1.7); z = clamp(z, -0.65, 0.45); rx = f.r[0] * Math.min(tau, 0.8); rz = f.r[1] * Math.min(tau, 0.8); }
        f.m.position.set(x, y, z); f.m.rotation.set(rx, 0, rz); f.m.visible = shown > 0.01;
      }
    }
    // kaçak diş (F): masada durur, "kaçıyor" kelimesinde zıplayıp uzaklaşır
    { const on = t >= S(5) - 0.05 && t < S(6) - 0.05; runaway.visible = on; if (on) { const k = clamp((t - WS(5, 5)) / 0.7); const hop = 0.4 * Math.sin(PI * clamp(k * 1.4)) * (k < 0.72 ? 1 : 0); runaway.position.set(-1.6 + 1.2 * smooth(k), tableY + 0.01 + hop, 0.25 - 0.2 * k); runaway.rotation.set(0, 0.5 * k * 6, 0); } }
    // ---- karakterler
    const to = teyfikAt(t); if (COVER) { to.vis = true; to.pos = [39.62, 0, 1.3]; to.rotY = 0.0; to.pose = { t: 1.0, talk: 0.8, blink: 0, expr: EXPR.horror, lean: -0.05, look: [0, 0], armL: IK(0.2, 0.9, 0.2, [1, -0.3, -0.3]), armR: IK(-0.2, 0.9, 0.2, [-1, -0.3, -0.3]), handL: 'open', handR: 'open' }; }
    tey.group.visible = to.vis; tey.setPose({ ...to.pose, pos: to.pos, rotY: to.rotY, t });
    const so = sukPose(t); suk.group.visible = so.vis; suk.setPose({ ...so.pose, pos: so.pos, rotY: so.rotY, t: t + 0.7 });
    sweat.forEach((d, i) => { const k = (t * 1.3 + i / 3) % 1; d.visible = to.sweat > 0.01 && to.vis; d.position.set((i - 1) * 0.1 + 0.1, 0.38 - 0.3 * k, 0.12); d.scale.setScalar(to.sweat * (1 - k * 0.5)); });
    csT.position.set(to.pos[0], 0.012, to.pos[2]); csT.visible = to.vis; csS.position.set(so.pos[0], 0.012, so.pos[2]); csS.visible = so.vis;
    // ---- pense (H2 + I): Şükran'ın elinde (H2), Teyfik'te (I)
    pliersH.visible = (t >= WS(7, 9) - 0.05 && t < S(8)) || (t >= S(8) + 0.2 && t < WE(8, 10) + 0.35); if (pliersH.visible) { const hh = t < S(8) ? lToW(-0.1, [0.5, 0, 0.5], [-0.0, 0.58, 0.36]) : lToW(tPoseI(t).rotY, tPoseI(t).pos, [0.0, 0.72, 0.38]); pliersH.position.set(...hh); pliersH.rotation.set(0, t < S(8) ? 0.4 : -0.5, 0.0); pliersH.userData.set(t < S(8) ? ease(WS(7, 8) - 0.1, WS(7, 8) + 0.2, t) : ease(WS(8, 6), WS(8, 10) - 0.05, t)); }
    // çıt kıvılcımları
    { const k = (t - WS(8, 10)); sparks.forEach((s, i) => { s.visible = k > 0 && k < 0.7 && t >= S(8); if (s.visible) { const a = i * 0.785 + 0.3, r = 0.55 * k * (0.6 + 0.4 * (i % 3)); const base = lToW(tPoseI(t).rotY, tPoseI(t).pos, [0.0, 0.8, 0.4]); s.position.set(base[0] + Math.cos(a) * r, base[1] + Math.sin(a) * r - 0.3 * k * k, base[2] + 0.1); s.scale.setScalar(1 - k / 0.7); s.rotation.set(k * 8, k * 6, 0); } }); }
    // ---- kamera
    const c = camFor(t, shot); camera.position.set(...c.p); camera.up.set(0, 1, 0); camera.lookAt(...c.t); camera.setViewOffset(W_, H_, 0, 150, W_, H_);
    fill.position.set(c.p[0] - 2, c.p[1] + 3, c.p[2] + 2); fill.target.position.set(...c.t); fill.target.updateMatrixWorld();
    world.sun.target.position.set(Math.min(c.t[0], 4), 0, 0); world.sun.position.set(world.sun.target.position.x - 6, 12, 9); world.sun.target.updateMatrixWorld();
    world.macLight.visible = shot.macro === true || !!shot.track;

    // ---- 2B katman
    let lab = null; if (COVER) lab = [0, 9, 'NASIL KİLİTLENİYOR?', '#ffd23f', 1, 1];
    if (!COVER) for (const [a, b, txt, col] of LABELS) if (t >= a && t < b) lab = [a, b, txt, col, t - a, b - t];
    if (lab) { const pop = outBack(clamp(lab[4] / 0.22), 1.7), fade = clamp(lab[5] / 0.15); chip.textContent = lab[2]; chip.style.setProperty('--c', lab[3]); chip.style.setProperty('--s', (0.6 + 0.4 * pop).toFixed(3)); chip.style.setProperty('--o', Math.min(1, clamp(lab[4] / 0.1) * fade).toFixed(3)); } else chip.style.setProperty('--o', 0);
    if (COVER) { sub.innerHTML = ''; chip.style.fontSize = '80px'; chip.style.top = '260px'; } else setSub(t);
    { let wp = -1; for (const w of WIPES) { const k = (t - (w - 0.13)) / 0.26; if (k >= 0 && k <= 1) wp = k; } if (wp < 0 || COVER) wipe.style.opacity = 0; else { wipe.style.opacity = 1; wipe.style.transform = `translateX(${(-1080 + 2160 * wp).toFixed(1)}px)`; } }
    if (inCard) {
      card.style.display = 'block'; const lt = tReal - END_CARD, a = clamp(lt / 0.18); const tl = TOTAL - 1 / 30 - tReal; card.style.opacity = tl < LOOP_FADE ? (clamp(tl / LOOP_FADE)).toFixed(3) : 1;
      card.querySelector('.q').style.transform = `scale(${0.85 + 0.15 * outBack(a, 1.5)})`;
      for (const id of ['b1', 'b2']) { const e = document.getElementById(id); const k = outBack(clamp((lt - (id === 'b1' ? 0.35 : 0.5)) / 0.3), 1.6); e.style.transform = `scale(${(k * (1 + 0.025 * Math.sin((lt - 0.8) * 5 + (id === 'b2' ? 1.6 : 0)) * clamp((lt - 0.8) / 0.3))).toFixed(3)})`; }
      document.getElementById('cuser').style.opacity = clamp((lt - 1.0) / 0.3); document.getElementById('cuser').style.transform = `translateY(${(Math.sin(lt * 4) * 6).toFixed(1)}px)`;
    } else card.style.display = 'none';
    renderer.render(scene, camera);
  }
  window.__renderAt = renderAt; window.__total = TOTAL; window.__END_CARD = END_CARD;
  // bağlantı testi (filmdeki gerçek kareler): Teyfik ve Şükran
  window.__conn = () => {
    const viol = []; let frames = 0, checks = 0; const Pw = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    const fl = []; for (let f = 0; f < END_CARD * 30; f += 5) fl.push(f); fl.push(0);
    for (const f of fl) {
      renderAt(f / 30); frames++;
      for (const [who, c] of [['Teyfik', tey], ['Sukran', suk]]) {
        if (!c.group.visible) continue; c.group.updateMatrixWorld(true);
        for (const [n, l] of Object.entries({ armL: c.rig.armL, armR: c.rig.armR, legL: c.rig.legL, legR: c.rig.legR })) {
          const A = Pw(l.a), B = Pw(l.b), C = Pw(l.c);
          const s1 = { c: A.clone().add(B).multiplyScalar(0.5), r: A.distanceTo(B) / 2 + l.r1 }, s2 = { c: B.clone().add(C).multiplyScalar(0.5), r: B.distanceTo(C) / 2 + l.r2 };
          checks++; if (!(s1.c.distanceTo(s2.c) < s1.r + s2.r)) viol.push(`kare ${f} ${who}: ${n} kesişmiyor`);
          checks++; if (Math.abs(A.distanceTo(B) / l.L1 - 1) > 0.07 || Math.abs(B.distanceTo(C) / l.L2 - 1) > 0.07) viol.push(`kare ${f} ${who}: ${n} segment boyu değişti`);
          if (n.startsWith('arm')) { const ch = c.rig.chest, inv = new THREE.Matrix4().copy(ch.matrixWorld).invert(), p = A.clone().applyMatrix4(inv), sc = ch.scale.x, rad = Math.hypot(p.x, p.z), k0 = c.k ?? 1, yPel = p.y + 0.12 * k0;
            const tr = c.torsoR ?? ((y) => { const P = [[0.2, 0.0], [0.245, 0.06], [0.258, 0.16], [0.244, 0.27], [0.208, 0.36], [0.145, 0.42], [0.06, 0.452], [0, 0.456]]; for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const k = (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1]); return P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k; } return 0; });
            const embed = (tr(yPel) * sc - rad) / (l.r0 * 1.15); checks++; if (embed < 0.4 - 1e-6) viol.push(`kare ${f} ${who}: ${n} omuz gömülmesi ${(embed * 100).toFixed(0)}%`); }
        }
        const neck = Pw(c.rig.neck).applyMatrix4(new THREE.Matrix4().copy(c.rig.chest.matrixWorld).invert()); checks++; if (Math.abs(neck.y - 0.2 * (c.k ?? 1)) > 0.02 || Math.hypot(neck.x, neck.z) > 0.02) viol.push(`kare ${f} ${who}: boyun tabanı kaymış`);
      }
    }
    return { frames, checks, viol };
  };
  renderAt(0); window.__ready = true; void PAL; void exprAt; void zip;
}
