// "Mikrodalgada metal": gece mutfağı, Teyfik + Hasan Usta. Her kare t'nin saf fonksiyonu.
import * as THREE from 'three';
import { Teyfik } from '../karakter/teyfik.js';
import { Usta } from '../karakter/usta.js';
import { track, exprAt, talkAt, blinkAmount, clamp, smooth, inOut, outBack, EXPR } from '../karakter/rig.js';
import { buildWorld, TQ as TQH, YEL as YELH, RED as REDH } from './world.js';

const W_ = 1080, H_ = 1920;
const LINES = await (await fetch('/mikrodalga/timeline_lines.json')).json();
const S = (i) => LINES[i].start, E = (i) => LINES[i].end, Wd = (i, k) => LINES[i].words[k].s, WE = (i, k) => LINES[i].words[k].e;
const WT = LINES.filter((l) => l.sp === 'T').flatMap((l) => l.words);
const WU = LINES.filter((l) => l.sp === 'U').flatMap((l) => l.words);
const END_CARD = 57.0, FADE_LOOP = 59.4;
await document.fonts.load('700 96px Pop');
const RED = '#ff5a5a', YEL = '#ffd23f', TQ = '#2ee6d6';
const DEG = Math.PI / 180;
const hh = (a, b = 0, c = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return x - Math.floor(x); };
const lerpA = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const during = (t, a, b, f = 0.25) => smooth((t - a) / f) * (1 - smooth((t - b) / f));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------ olay zamanları
const T_OPEN1 = 7.6, T_CLOSE1 = 18.0, T_OPEN2 = 24.3, T_CLOSE2 = 27.0, T_START = 28.05;
const T_SPARK = S(7) + 0.05;                       // "Vay!"
const T_W1 = S(3) + 0.15, T_W1E = 24.0;            // dalga halkaları: pencere 1
const T_W2 = T_START + 0.3, T_W2E = S(10) + 0.2;   // pencere 2 (çalışan fırın)
const T_W3 = S(11) + 0.1, T_W3E = 52.7;            // pencere 3 (boş fırın)
const T_JUMP1 = S(10) - 0.15, T_JUMP2 = S(11) - 0.15;   // flash: yer atlaması
const T_FOIL = Wd(10, 1), T_GOLD = Wd(10, 3), T_BOWL = Wd(10, 7), T_BANG3 = Wd(10, 11);
const T_RED = Wd(12, 4), T_SMOKE = Wd(12, 6);
const T_SPOON = 52.2;

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W_ / H_, 0.1, 400);
  const Wr = buildWorld(scene);
  const MW = Wr.mw;
  const tey = new Teyfik(); scene.add(tey.group);
  const usta = new Usta(); scene.add(usta.group);
  usta.rig.torch.rotation.set(0, 0, 0);

  // el feneri ışık huzmesi (turkuaz değil, sıcak beyaz)
  const beamG = new THREE.ConeGeometry(1, 1, 18, 1, true); beamG.translate(0, -0.5, 0); beamG.rotateX(-Math.PI / 2);   // tepe origin'de, +Z'ye uzanır... düzelt:
  beamG.rotateX(Math.PI);
  const beam = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.frustumCulled = false; scene.add(beam);
  const torchLight = new THREE.PointLight(0xfff1c8, 0, 8, 1.8); scene.add(torchLight);

  // ------------------------------------------------------------ kapı, X-ray ve sahne durumu
  const doorKeys = [[0, 0], [T_OPEN1, 0], [T_OPEN1 + 0.9, 110 * DEG, 'back'], [T_CLOSE1, 110 * DEG], [T_CLOSE1 + 0.9, 0, 'io'], [T_OPEN2, 0], [T_OPEN2 + 0.9, 110 * DEG, 'back'], [T_CLOSE2, 110 * DEG], [T_CLOSE2 + 0.9, 0, 'io'], [99, 0]];
  const xrayKeys = [[0, 0], [8.8, 0], [9.5, 1], [19.0, 1], [19.7, 0], [30.9, 0], [31.4, 1], [36.6, 1], [37.1, 0.3], [39.6, 0.3], [39.9, 0], [46.4, 0], [46.8, 1], [52.7, 1], [53.2, 0], [99, 0]];
  const ST = (t) => ({ door: track(doorKeys, t), xray: track(xrayKeys, t) });
  const PC = V3(-0.46, 0.56, -1.7);

  // ------------------------------------------------------------ yürüyüş yolları
  function walker(WP, REST) {
    const P = WP.map(([a, p]) => [a, p, 'io']), R = REST.map(([a, v]) => [a, v, 'io']);
    return (t) => {
      const pos = track(P, t), p2 = track(P, t + 0.05);
      const vx = (p2[0] - pos[0]) / 0.05, vz = (p2[2] - pos[2]) / 0.05, spd = Math.hypot(vx, vz), mv = smooth(spd / 0.6);
      let dist = 0; for (let tt = 0; tt < t; tt += 0.1) { const a = track(P, tt), b = track(P, Math.min(tt + 0.1, t)); dist += Math.hypot(b[0] - a[0], b[2] - a[2]); }
      const head = Math.atan2(vx, vz), rest = track(R, t); let d = head - rest; d = Math.atan2(Math.sin(d), Math.cos(d));
      return { pos, rot: spd > 0.2 ? rest + d * mv : rest, walk: dist * 4.4, mv, spd };
    };
  }
  const PI = Math.PI;
  const teyW = walker(
    [[0, [-0.8, 0, 2.3]], [4.2, [-0.8, 0, 2.3]], [6.4, [0.2, 0, 4.0]], [18.4, [0.2, 0, 4.0]], [19.6, [0.3, 0, 3.8]], [24.0, [0.3, 0, 3.8]], [25.0, [-1.9, 0, 4.2]], [25.5, [-1.9, 0, 4.2]], [26.4, [-0.5, 0, 2.0]], [26.9, [-0.5, 0, 2.0]], [27.5, [1.1, 0, 3.0]], [28.0, [1.45, 0, 0.62]], [28.5, [1.45, 0, 0.62]], [29.4, [1.5, 0, 1.0]], [35.8, [1.5, 0, 1.0]], [36.7, [-1.3, 0, 3.3]], [39.0, [-1.3, 0, 3.3]], [40.0, [-5.4, 0, 4.4]], [47.0, [-5.4, 0, 4.4]], [48.0, [-1.8, 0, 4.2]], [51.0, [-1.8, 0, 4.2]], [52.0, [-0.8, 0, 3.5]], [60, [-0.75, 0, 3.3]]],
    [[0, 2.2], [4.0, 2.2], [5.2, PI], [24.0, PI], [24.8, -PI / 2 + 6.283], [25.0, PI * 1.5], [25.6, PI], [28.0, PI], [29.0, 4.4], [36.0, PI], [40, 3.9], [47, 3.9], [48.2, PI], [51.5, PI], [52.8, 0.9 + PI / 2 * 0 + 5.3 - 0.0], [60, 5.5]]);
  const ustaW = walker(
    [[0, [2.6, 0, 4.6]], [4.0, [2.6, 0, 4.7]], [5.2, [2.6, 0, 4.7]], [6.8, [1.9, 0, 1.0]], [26.0, [1.9, 0, 1.0]], [26.9, [3.1, 0, 1.9]], [39.5, [3.1, 0, 1.9]], [40.0, [5.4, 0, 4.4]], [47.0, [5.4, 0, 4.4]], [48.0, [3.0, 0, 3.0]], [51.8, [3.0, 0, 3.0]], [52.6, [0.75, 0, 3.3]], [60, [0.75, 0, 3.3]]],
    [[0, PI], [5.2, PI], [6.5, PI], [26, PI], [27, PI * 0.8], [39.5, PI * 0.8], [40, PI * 1.2], [47, PI * 1.2], [48, PI * 0.85], [52, PI * 0.85], [52.8, PI * 1.55], [60, PI * 1.55]]);

  // ------------------------------------------------------------ Teyfik jestleri
  const TE = [[0, 'curious'], [S(0) + 2.3, 'surprised'], [E(0) + 0.1, 'curious'], [5.6, 'surprised'], [8.0, 'curious'], [S(2) - 0.2, 'surprised'], [E(2), 'curious'], [S(3) + 1.5, 'understood'], [S(4) - 0.15, 'curious'], [E(4), 'neutral'], [S(5) + 2.0, 'understood'], [S(6) - 0.1, 'happy'], [26.4, 'neutral'], [T_START + 0.0, 'curious'], [S(7) - 0.1, 'horror'], [E(7), 'surprised'], [S(8) + 1.0, 'curious'], [S(9) - 0.15, 'curious'], [E(9), 'understood'], [S(10) + 4.0, 'surprised'], [S(11) - 0.15, 'surprised'], [E(11), 'horror'], [S(12) + 1.5, 'troubled'], [S(13) - 0.1, 'happy'], [E(13), 'happy'], [S(14) + 0.3, 'suspicious'], [E(14) + 0.1, 'neutral'], [S(15) - 0.15, 'troubled'], [E(15) + 0.3, 'neutral']];
  const UE = [[0, 'neutral'], [5.3, 'happy'], [S(1) + 1.4, 'neutral'], [S(3) - 0.1, 'understood'], [S(5) - 0.1, 'happy'], [S(8) - 0.1, 'neutral'], [S(10) - 0.1, 'understood'], [S(12) - 0.1, 'neutral'], [S(14) - 0.1, 'happy'], [E(14) + 0.2, 'suspicious']];

  // çatal durumu (tezgâh -> eller -> tabak) ve kaşık
  const FORK_LAY = V3(-2.6, 0.045, 3.55);   // sap ucu, dişler +x
  const tmp1 = V3(0, 0, 0), tmp2 = V3(0, 0, 0);
  const handMid = (c) => { c.rig.handL.getWorldPosition(tmp1); c.rig.handR.getWorldPosition(tmp2); return tmp1.clone().add(tmp2).multiplyScalar(0.5); };
  const plateFork = { pos: V3(-0.9, 0.27, 0.55), yaw: PI / 2 };   // turntable yerel koordinatı

  function stepFork(t, teyPose) {
    const f = Wr.heroFork;
    Wr.turn.rotation.y = t < T_START ? 0 : (t - T_START) * 0.16;
    if (t >= 46.4 && t < 53) { Wr.dish.visible = false; f.visible = false; Wr.turn.rotation.y = (t - T_W3) * 0.3; }
    else { Wr.dish.visible = true; f.visible = true; }
    MW.updateMatrixWorld(true);
    const lift = smooth((t - 25.0) / 0.45), toss = clamp((t - 26.45) / 0.65);
    if (t < 25.0) { f.position.copy(FORK_LAY); f.rotation.set(0, PI / 2, 0); return; }
    if (t < 26.45) {
      const hm = handMid(tey); const fwd = V3(Math.sin(teyPose.rotY), 0, Math.cos(teyPose.rotY));
      const held = hm.clone().addScaledVector(fwd, -0.55); held.y = hm.y;
      const lay = FORK_LAY.clone().add(V3(0.8, 0, 0)).addScaledVector(V3(1, 0, 0), -0.8);
      f.position.lerpVectors(FORK_LAY, held.clone().addScaledVector(V3(0, 0, 0), 0), lift); f.position.y += Math.sin(lift * PI) * 0.15;
      f.rotation.set(0, PI / 2 + (teyPose.rotY - PI / 2) * lift, 0); f.rotation.x = 0; return;
    }
    const hm = handMid(tey); const fwd = V3(Math.sin(teyPose.rotY), 0, Math.cos(teyPose.rotY));
    const heldPos = hm.clone().addScaledVector(fwd, -0.55); heldPos.y = hm.y;
    const plateW = Wr.turn.localToWorld(plateFork.pos.clone());
    const yawPlate = Wr.turn.rotation.y + plateFork.yaw;
    f.position.lerpVectors(heldPos, plateW, smooth(toss)); f.position.y += Math.sin(toss * PI) * 0.9;
    f.rotation.set(0, teyPose.rotY + ((yawPlate - teyPose.rotY + PI * 3) % (PI * 2) - PI) * smooth(toss), 0);
  }
  function stepSpoon(t, teyPose) {
    const sp = Wr.spoon; sp.visible = t >= 51.0;
    if (!sp.visible) return;
    const pickK = smooth((t - T_SPOON) / 0.5);
    const hand = tey.rig.handL.getWorldPosition(tmp1).clone();
    const lay = V3(-1.4, 0.04, 3.5);
    if (t < T_SPOON) { sp.position.copy(lay); sp.rotation.set(0, PI / 2, 0); return; }
    // el yukarı: kaşık dik tutulur, kâse yukarıda
    const p = hand.clone(); p.y -= 0.05;
    sp.position.lerpVectors(lay, p, pickK); sp.position.y += Math.sin(pickK * PI) * 0.1;
    sp.rotation.set(-PI / 2 * pickK, PI / 2 + (teyPose.rotY - PI / 2) * pickK, 0);
    sp.rotation.order = 'YXZ';
  }

  function stepTey(t) {
    const w = teyW(t), tt = talkAt(WT, t);
    let armL = [0.1, 0.12, 0.3], armR = [0.1, 0.12, 0.3], look = [0, 0], lean = 0, hop = 0, nod = 0;
    // 0-5: ızgaraya bakar, elini çenesine götürür
    look = [0.75 * (1 - smooth((t - 4.3) / 0.8)), 0.1];
    const chin = during(t, 1.2, 4.4, 0.4); armL = lerpA(armL, [1.9, 0.1, 2.0], chin);
    const askBob = during(t, 2.4, 4.4, 0.3); lean += 0.05 * askBob; hop += 0.02 * Math.abs(Math.sin(t * 7)) * askBob * 0;
    const startle = Math.max(0, 1 - Math.abs(t - 5.7) / 0.35); hop += 0.07 * startle; lean -= 0.12 * startle;
    // satır 2 (şaşkın, kollar açık)
    armL = lerpA(armL, [0.7, 1.0, 0.4], during(t, S(2) + 0.05, E(2) - 0.4, 0.2)); armR = lerpA(armR, [0.7, 1.0, 0.4], during(t, S(2) + 0.05, E(2) - 0.4, 0.2));
    // satır 4: "Yani metal kafes gibi mi?" parmaklarla kafes
    armL = lerpA(armL, [1.6, 0.35, 0.9], during(t, S(4) + 0.2, E(4) + 0.5, 0.2)); armR = lerpA(armR, [1.6, 0.35, 0.9], during(t, S(4) + 0.2, E(4) + 0.5, 0.2));
    // satır 6: çatalı alma/taşıma: iki el ileri
    const carry = during(t, 25.05, 26.6, 0.25);
    armL = lerpA(armL, [1.25, 0.0, 0.35], carry); armR = lerpA(armR, [1.25, 0.0, 0.35], carry);
    lean += 0.18 * during(t, 25.0, 25.5, 0.2) + 0.08 * carry;
    // düğmeye basma
    const press = during(t, 27.95, 28.5, 0.15); armL = lerpA(armL, [1.45, 0.0, 0.15], press); lean += 0.1 * press;
    // "Vay!": kollar yukarı, geri sıçrama
    const wow = during(t, S(7) + 0.1, E(7) + 0.4, 0.15); armL = lerpA(armL, [2.5, 0.5, 0.5], wow); armR = lerpA(armR, [2.5, 0.5, 0.5], wow);
    const jump = Math.max(0, 1 - Math.abs(t - (S(7) + 0.25)) / 0.3); hop += 0.1 * jump;
    // satır 9: işaret (sol el), sivri çatal dişleri
    armL = lerpA(armL, [1.65, 0.12, 0.2], during(t, S(9) + 0.15, E(9) + 0.7, 0.2));
    lean += 0.1 * during(t, S(9), E(9) + 0.5, 0.3);
    // satır 11: "Boş fırın çalışsa?" omuz silkme + el açık
    const shrug = during(t, S(11), E(11) + 0.4, 0.2); armL = lerpA(armL, [0.6, 1.0, 1.4], shrug); armR = lerpA(armR, [0.6, 1.0, 1.4], shrug);
    // satır 13: kaşık
    const spoonUp = during(t, T_SPOON + 0.3, E(13) + 0.6, 0.3); armL = lerpA(armL, [2.0, 0.35, 1.4], spoonUp);
    // satır 15: omuz silker, vazgeçer
    const giveUp = during(t, S(15) - 0.1, E(15) + 0.9, 0.3); armL = lerpA(armL, [0.4, 0.9, 1.3], giveUp); armR = lerpA(armR, [0.4, 0.9, 1.3], giveUp); nod += 0.12 * giveUp;
    // kafa: Usta'yı dinlerken ona bakar
    const ustaLook = [[S(1), S(1) + 2.8], [S(3), E(3)], [S(5), E(5)], [S(8), E(8)], [S(10), E(10)], [S(12), E(12)], [S(14), E(14)]];
    let ul = 0; for (const [a, b] of ustaLook) ul = Math.max(ul, during(t, a + 0.1, b + 0.1, 0.3));
    look = lerpA(look, [-0.45, 0.05], ul * (t > 28.5 ? 1 : 0.4));
    if (t > 38 && t < 39.8) look = [0, 0.15];
    tey.setPose({ t, pos: [w.pos[0], 0, w.pos[2]], rotY: w.rot, walk: w.walk, walkAmt: w.mv, expr: exprAt(TE, t), talk: tt, blink: blinkAmount(t, 3), armL: w.mv > 0.3 && !(carry > 0.3) ? undefined : armL, armR: w.mv > 0.3 && !(carry > 0.3) ? undefined : armR, look, lean, hop, nod, sway: 0.012 * Math.sin(t * 1.3) });
    return { rotY: w.rot };
  }
  function stepUsta(t) {
    const w = ustaW(t), tt = talkAt(WU, t);
    const climbK = clamp((t - 4.0) / 1.25);
    let y = t < 4.0 ? -3 : t < 5.3 ? -1.55 + 1.55 * smooth(climbK) : 0;
    let armL = [0.1, 0.14, 0.3], armR = [0.1, 0.14, 0.3], look = [0, 0.05], lean = 0, hop = 0, squash = 0;
    const climbing = t >= 4.0 && t < 5.3;
    if (climbing) { armL = [2.8, 0.2, 0.15]; armR = [2.8, 0.2, 0.15]; }
    const land = Math.max(0, 1 - Math.abs(t - 5.35) / 0.25); squash = 0.07 * land * (t > 5.3 ? 1 : 0); hop = (t > 5.3 ? 0.08 * Math.sin(clamp((t - 5.3) / 0.4) * PI) : 0);
    // el feneri: 6.3'te yanar, 17.8'e kadar iç açıklığa doğrulur
    const torchOn = t >= 6.3 && t < T_CLOSE1 + 0.2;
    const aim = during(t, 6.5, T_CLOSE1 - 0.2, 0.3);
    armR = lerpA(armR, [1.45, 0.15, 0.45], aim);
    // kapı tuşuna basma
    const press1 = Math.max(0, 1 - Math.abs(t - (T_OPEN1 - 0.1)) / 0.2), press2 = Math.max(0, 1 - Math.abs(t - (T_OPEN2 - 0.1)) / 0.2);
    armL = lerpA(armL, [2.0, 0.0, 0.5], Math.max(press1, press2));
    // anlatırken el işareti
    const sayings = [[S(1) + 0.6, E(1) + 0.3, 0], [S(3) + 0.2, E(3), 1], [S(5) + 0.2, E(5), 1], [S(8) + 0.3, E(8), 0], [S(10) + 0.2, E(10), 1], [S(12) + 0.1, E(12), 0], [S(14), E(14) + 0.3, 1]];
    for (const [a, b, k] of sayings) { const g = during(t, a, b, 0.25) * (t < 6.3 ? 0 : 1); if (k === 0) armL = lerpA(armL, [1.1, 0.5, 0.9 + 0.15 * Math.sin(t * 5)], g * (1 - aim * 0)); else armL = lerpA(armL, [0.8, 0.9, 1.1], g); }
    if (t > T_CLOSE1 + 0.3 && t < T_OPEN2 - 0.3) { /* anlatır */ }
    // Teyfik'e bakar
    look = lerpA(look, [0.45, 0.0], during(t, S(4) + 0.2, E(4) + 0.5, 0.3));
    const wowL = during(t, S(7), E(7) + 0.5, 0.2); look = lerpA(look, [0.5, 0.0], wowL);
    const deadpan = during(t, S(14) - 0.2, 56.6, 0.3); look = lerpA(look, [0.7, 0.05], deadpan);
    usta.rig.torch.visible = torchOn; usta.rig.torchLens.visible = true;
    usta.setPose({ t, pos: [w.pos[0], y, w.pos[2]], rotY: w.rot, walk: w.walk, walkAmt: climbing ? 0 : w.mv, expr: exprAt(UE, t), talk: tt, blink: blinkAmount(t + 1.3, 5), armL: w.mv > 0.3 && !climbing ? undefined : armL, armR: w.mv > 0.3 && !climbing ? undefined : armR, look, lean, hop, squash, sway: 0.01 * Math.sin(t * 1.1 + 1) });
  }

  // ------------------------------------------------------------ dalga halkaları
  const RB = Wr.ringBox;
  const fold = (u, a, b) => { const L = b - a, m = (((u - a) % (2 * L)) + 2 * L) % (2 * L); return m < L ? a + m : a + 2 * L - m; };
  function stepRings(t, xray) {
    const wins = [[T_W1, T_W1E], [T_W2, T_W2E], [T_W3, T_W3E]];
    const w = wins.find(([a, b]) => t >= a && t < b + 0.6);
    const v = 2.6;
    for (const r of Wr.rings) {
      if (!w) { r.visible = false; continue; }
      if (r.userData.ax === 'z' && t >= 19.9 && t < T_W1E) {
        const u = Math.abs(Math.sin(Math.PI * ((t - 19.9) / 1.5 + r.userData.i / 4))), z = RB.z1 - 1.5 * u; const flashF = 1 - smooth(u / 0.12);
        r.position.set(RB.xc, RB.yc, z); r.scale.setScalar(1 + 0.04 * flashF); r.material.opacity = (0.6 + 0.4 * flashF) * clamp((t - 19.9) / 0.4) * clamp((T_W1E + 0.5 - t) / 0.5); r.visible = true; continue;
      }
      const age = t - w[0] - r.userData.i * (r.userData.ax === 'x' ? 0.42 : 0.55) - (r.userData.ax === 'z' ? 0.25 : 0);
      if (age < 0) { r.visible = false; continue; }
      const out = clamp((w[1] + 0.5 - t) / 0.5), inn = clamp(age / 0.45);
      let pos, near;
      if (r.userData.ax === 'x') { const x = fold(RB.x1 - v * age, RB.x0, RB.x1); near = Math.min(x - RB.x0, RB.x1 - x); r.position.set(x, 0, RB.zc); }
      else { const z = fold(-1.2 - v * age, RB.z0, RB.z1); near = Math.min(z - RB.z0, RB.z1 - z); r.position.set(RB.xc, 0, z); }
      r.position.y = RB.yc; const flash = 1 - smooth(near / 0.18);
      r.scale.setScalar((0.25 + 0.75 * outBack(inn, 1.4)) * (1 + 0.03 * flash));
      r.material.opacity = (0.55 + 0.45 * flash) * inn * out; r.visible = r.material.opacity > 0.01;
      r.material.color.setHex(TQH);
    }
    for (const [k, rr] of Wr.redRings.entries()) {
      const a = t - T_RED - 0.1 - k * 0.5; if (a < 0 || t > 52.7) { rr.visible = false; continue; }
      const u = (a * 1.1) % 1;
      rr.position.set(1.0 + 0.95 * u, 1.9, -1.2); rr.scale.setScalar(0.5 + 0.5 * (1 - u)); rr.material.opacity = 0.9 * Math.sin(Math.PI * u); rr.visible = true;
    }
  }

  // ------------------------------------------------------------ kıvılcımlar
  const tips = () => Wr.heroFork.userData.tips.map((p) => Wr.heroFork.localToWorld(p.clone()));
  let sparkI = 0;
  function stepSparks(t) {
    Wr.beginSparks(); let sl = 0;
    // çatal (fırında)
    if (t >= T_SPARK && t < S(10) + 0.2 && Wr.heroFork.visible) {
      const I = t < 31.0 ? 1.0 : t < 36.9 ? 0.55 : 0.3;
      Wr.heroFork.updateMatrixWorld(true);
      const tp = tips(); const fr = Math.floor(t * 14);
      for (let i = 0; i < 3; i++) if (hh(i, fr, 1) < I) Wr.bolt(tp[i], tp[i + 1], 10 + i, t, { amp: 0.12, w: 0.045, n: 5 });
      for (let i = 0; i < 4; i++) if (hh(i, fr, 2) < I * 0.7) { const a = tp[i], b = a.clone().add(V3((hh(i, fr, 3) - 0.5) * 1.6, 0.6 + hh(i, fr, 4) * 0.9, (hh(i, fr, 5) - 0.5) * 1.0)); Wr.bolt(a, b, 20 + i, t, { amp: 0.16, w: 0.045, n: 6 }); }
      const mid = tp[1].clone().lerp(tp[2], 0.5); Wr.spark(mid, 1, t, T_SPARK, 18, 2.6, 0.6); for (const p of tp) Wr.orb(p, 0.16 + 0.08 * hh(Math.floor(t * 20), p.x * 10));
      sl = Math.max(sl, (0.5 + hh(fr, 9)) * I);
      // handikap: pencereden dışarı vuran ışık
    }
    // folyo / yaldız (sergi)
    const dp = Wr.demoPos;
    const gate = (a, b) => t >= a && t < b;
    if (gate(T_FOIL, T_GOLD)) { const fr = Math.floor(t * 14), c = V3(dp[0][0], 1.05, dp[0][1]);
      for (let i = 0; i < 4; i++) if (hh(i, fr, 7) < 0.8) { const dir0 = V3(hh(i, fr, 1) - 0.5, hh(i, fr, 2) * 0.8 + 0.1, hh(i, fr, 3) - 0.5).normalize(); const a = c.clone().addScaledVector(dir0, 0.62); const b = a.clone().addScaledVector(dir0.clone().add(V3(hh(i, fr, 4) - 0.5, 0.4, hh(i, fr, 6) - 0.5)).normalize(), 0.8 + hh(i, fr, 5) * 0.9); Wr.bolt(a, b, 30 + i, t, { amp: 0.16, w: 0.03, n: 6 }); }
      Wr.spark(c, 4, t, T_FOIL, 16, 2.8, 0.6); sl = Math.max(sl, 0.9); Wr.sparkLight.position.copy(c); }
    if (gate(T_GOLD, T_BOWL)) { const fr = Math.floor(t * 14), c = V3(dp[1][0], 0.7, dp[1][1]);
      for (let i = 0; i < 4; i++) if (hh(i, fr, 8) < 0.8) { const a1 = hh(i, fr, 1) * 6.28, a2 = a1 + 0.5 + hh(i, fr, 2) * 0.8; Wr.bolt(c.clone().add(V3(Math.cos(a1) * 0.78, 0.1, Math.sin(a1) * 0.78)), c.clone().add(V3(Math.cos(a2) * 0.78, 0.1, Math.sin(a2) * 0.78)), 40 + i, t, { amp: 0.12, w: 0.028, n: 5 }); }
      Wr.spark(c.clone().add(V3(0, 0.2, 0)), 6, t, T_GOLD, 16, 2.8, 0.6); sl = Math.max(sl, 0.9); Wr.sparkLight.position.copy(c); }
    Wr.endSparks();
    const focus = t < S(10) ? tips()[1] : null;
    if (focus && t < T_JUMP1 + 0.3) Wr.sparkLight.position.copy(focus).add(V3(0, 0.3, 0.3));
    Wr.sparkLight.intensity = 9 * sl;
  }

  // ------------------------------------------------------------ ışıklar, duman, parıltılar
  const redC = new THREE.Color(0xff2a14), wallGlow = new THREE.Color(0x5fd8ff);
  function stepMisc(t, S0) {
    // kapı, X-ray
    Wr.doorP.rotation.y = -S0.door; Wr.setXray(S0.xray);
    // duvarlar parlar ("İÇİ METAL"): 9.4-12.6
    const wg = during(t, 9.2, S(3) + 0.6, 0.4) * 0.5; Wr.liningM.emissive.copy(wallGlow).multiplyScalar(wg * 0.55);
    // iç ışık
    const run = (t >= T_START + 0.2 && t < S(10)) || (t >= T_W3 && t < T_W3E);
    const lit = t >= T_OPEN1 - 0.1 && t < T_CLOSE1 + 0.5 || t >= T_OPEN2 - 0.1;
    Wr.ovenLight.intensity = (lit || run ? 7 : 0) + (t >= T_SPARK && t < S(10) ? 30 * (t < 31 ? 1 : 0.4) * hh(Math.floor(t * 18), 3) : 0);
    Wr.ovenLight.position.set(-0.45, 2.1, -1.7);
    Wr.disp.visible = true;
    // magnetron kırmızı
    const rk = t >= T_RED && t < 52.9 ? smooth((t - T_RED) / 0.7) * (0.75 + 0.25 * Math.sin(t * 14)) : 0;
    Wr.mgMat.emissive.copy(redC).multiplyScalar(rk * 1.1); Wr.redLight.intensity = 90 * rk;
    // duman
    Wr.smoke.forEach((s, i) => { const a = t - T_SMOKE - i * 0.25; if (a < 0 || t > 52.9) { s.visible = false; return; } const u = (a % 1.8) / 1.8; s.visible = true; s.position.set(1.6 + Math.sin(i * 2 + a) * 0.25, 2.8 + u * 1.9, -1.2 + Math.cos(i) * 0.2); s.scale.setScalar(0.7 + u * 1.8); s.material.opacity = 0.5 * Math.sin(Math.PI * u); });
    // kafes çubukları: "Yani metal kafes gibi mi?"
    const ck = during(t, S(4) + 0.1, 19.9, 0.35); Wr.cage.visible = ck > 0.01; Wr.cage.material.opacity = 0.9 * ck;
    Wr.demo.visible = t >= T_JUMP1 + 0.05 && t < T_JUMP2 + 0.05;
    // başlat tuşu parlar
    Wr.startBtn.material.emissive?.setHex(0x1a8a40); if (Wr.startBtn.material.emissive) Wr.startBtn.material.emissive.multiplyScalar(t >= T_START ? 1 : 0.0001);
    // kâse uyarı halkası
    Wr.warn.material.opacity = t >= T_BOWL && t < T_JUMP2 + 0.2 ? 0.55 + 0.4 * Math.sin(t * 9) : 0;
    // lamba salınımı + buhar
    Wr.lampG.rotation.z = 0.025 * Math.sin(t * 1.1); Wr.lampG.rotation.x = 0.015 * Math.sin(t * 0.8 + 1);
    Wr.steam.forEach((s, i) => { const u = ((t * 0.35 + i / Wr.steam.length) % 1); s.position.set(Math.sin(u * 7 + i) * 0.22, 0.9 + u * 2.4, Math.cos(u * 5 + i) * 0.18); s.scale.setScalar(0.5 + u * 1.3); s.material.opacity = 0.42 * Math.sin(Math.PI * u); });
    // Usta fenerinin huzmesi
    const on = usta.rig.torch.visible && t < T_CLOSE1;
    if (on) {
      usta.group.updateMatrixWorld(true); const lp = usta.rig.torchLens.getWorldPosition(new THREE.Vector3());
      const tgt = t < T_OPEN1 + 0.9 ? V3(1.2, 1.3, -0.3) : V3(-0.5, 0.9, -1.8); const d = tgt.clone().sub(lp); const len = d.length();
      beam.position.copy(lp); beam.updateMatrixWorld(true); beam.lookAt(tgt); beam.scale.set(len * 0.22, len * 0.22, len);
      beam.material.opacity = 0.2 * smooth((t - 6.4) / 0.4) * (1 - smooth((t - T_CLOSE1 + 0.3) / 0.3)); beam.visible = true;
      torchLight.position.copy(lp); torchLight.intensity = 22 * smooth((t - 6.4) / 0.4) * (1 - smooth((t - T_CLOSE1 + 0.3) / 0.3));
    } else { beam.visible = false; torchLight.intensity = 0; }
  }

  // ------------------------------------------------------------ kamera planı
  const SH = [];
  const shot = (t0, t1, pa, ta, fa, pb, tb, fb, o = {}) => SH.push({ t0, t1, pa: V3(...pa), ta: V3(...ta), fa, pb: V3(...pb), tb: V3(...tb), fb, ...o });
  const orbit = (t0, t1, c, r0, r1, a0, a1, h0, h1, fov, ty = 0, o = {}) => SH.push({ t0, t1, orbit: { c: V3(...c), r0, r1, a0, a1, h0, h1, ty }, fa: fov, fb: fov, ...o });
  // A kanca
  shot(0, 4.3, [6.6, 2.0, 8.8], [-0.4, 1.15, 1.0], 40, [5.0, 1.7, 7.0], [-0.5, 1.2, 0.9], 36);
  // B Usta tırmanır
  shot(4.3, 8.4, [8.5, 2.6, 9.5], [1.5, 0.9, 2.6], 44, [6.2, 2.0, 8.4], [1.4, 1.1, 1.8], 40);
  // C kapı açılır, kamera fırına girer
  shot(8.4, 12.5, [0.7, 1.55, 5.2], [-0.5, 1.4, -1.0], 44, [0.2, 1.5, -0.4], [-0.7, 1.15, -3.0], 62);
  // D iç orbit
  shot(12.5, 17.5, [0.85, 2.15, -0.35], [-1.2, 1.0, -2.8], 78, [0.5, 1.85, -0.55], [-0.9, 1.15, -3.0], 78);
  // E çıkış + kafes
  shot(17.5, 19.9, [0.2, 1.55, -0.3], [-0.3, 1.5, -2.5], 66, [2.8, 3.2, 10.8], [0.0, 1.2, -1.2], 40);
  // F kapı ağı yakın plan
  shot(19.9, 24.3, [0.8, 1.5, 3.8], [-0.4, 1.45, 0.1], 36, [-0.1, 1.45, 1.6], [-0.4, 1.45, 0.1], 36);
  // G Teyfik çatalı taşır
  shot(24.3, 28.35, [-2.0, 2.4, 12.8], [0.2, 1.0, 2.0], 44, [1.2, 2.0, 11.0], [0.5, 1.0, 1.6], 42);
  // H kıvılcım yakın plan (pencere)
  shot(28.35, 31.0, [0.5, 1.45, 5.4], [-0.3, 1.1, -1.4], 36, [0.1, 1.35, 4.3], [-0.4, 1.0, -1.6], 33, { shake: 0.07 });
  // I X-ray orbit
  orbit(31.0, 36.9, [-0.1, 1.0, -1.7], 6.6, 6.0, -0.42, 0.3, 2.9, 2.4, 38, 0);
  // J omuz üstü
  shot(36.9, 39.9, [-2.4, 1.9, 4.9], [-0.5, 1.0, -0.4], 38, [-1.7, 1.55, 4.1], [-0.5, 0.95, -0.9], 32);
  // K üç nesne (kaydırma)
  shot(39.9, T_GOLD - 0.2, [-2.6, 2.2, 11.2], [-3.2, 1.0, 3.6], 40, [-3.0, 2.0, 10.4], [-3.3, 1.0, 3.6], 38);
  shot(T_GOLD - 0.2, T_BOWL - 0.2, [0.6, 2.2, 11.2], [0, 1.0, 3.6], 40, [0.2, 2.0, 10.4], [0, 1.0, 3.6], 38);
  shot(T_BOWL - 0.2, 46.5, [3.9, 2.2, 11.2], [3.2, 1.0, 3.6], 40, [3.5, 2.0, 10.4], [3.3, 1.0, 3.6], 38);
  // L boş fırın (yüksek)
  shot(46.5, 48.4, [3.4, 5.6, 6.2], [-0.3, 1.3, -1.6], 40, [2.2, 5.0, 5.2], [-0.3, 1.3, -1.6], 40);
  // M magnetron
  shot(48.4, 52.6, [6.4, 4.2, 4.6], [1.2, 1.8, -1.2], 42, [5.0, 3.4, 3.2], [1.3, 1.9, -1.2], 38);
  // N iki kişi
  shot(52.6, END_CARD + 3, [0.5, 1.5, 11.8], [0.0, 1.05, 3.0], 38, [0.2, 1.35, 10.4], [0.0, 1.05, 3.0], 34);

  const lerp3 = (a, b, k) => a.clone().lerp(b, k);
  function shotAt(sh, t) {
    const k = clamp((t - sh.t0) / Math.max(sh.t1 - sh.t0, 1e-3)), e = inOut(k) * 0.5 + k * 0.5;
    if (sh.orbit) { const o = sh.orbit, a = o.a0 + (o.a1 - o.a0) * e, r = o.r0 + (o.r1 - o.r0) * e, h = o.h0 + (o.h1 - o.h0) * e; return { P: V3(o.c.x + r * Math.sin(a), h, o.c.z + r * Math.cos(a)), T: o.c.clone().add(V3(0, o.ty, 0)), F: sh.fa }; }
    return { P: lerp3(sh.pa, sh.pb, e), T: lerp3(sh.ta, sh.tb, e), F: sh.fa + (sh.fb - sh.fa) * k };
  }
  function camAt(t) {
    let i = SH.findIndex((s, k) => !(SH[k + 1] && t >= SH[k + 1].t0)); if (i < 0) i = SH.length - 1;
    const sh = SH[i], nx = SH[i + 1]; let c = shotAt(sh, t);
    if (nx && t > sh.t1 - 0.6 && t < sh.t1 && !nx.cut) { const n = shotAt(nx, nx.t0); const f = smooth((t - (sh.t1 - 0.6)) / 0.6); c = { P: lerp3(c.P, n.P, f), T: lerp3(c.T, n.T, f), F: c.F + (n.F - c.F) * f }; }
    if (sh.shake) { const s = sh.shake * Math.max(0, 1 - Math.abs(t - (sh.t0 + 0.35)) / 1.3) + sh.shake * 0.25; c.P.x += (hh(Math.floor(t * 30), 1) - 0.5) * s; c.P.y += (hh(Math.floor(t * 30), 2) - 0.5) * s; }
    return c;
  }

  // ------------------------------------------------------------ overlay
  const $ = (id) => document.getElementById(id);
  const chipEl = $('chip'), subEl = $('sub'), flash = $('flash'), card = $('card'), canvas = $('gl'), sig = $('sig'), bangEl = $('bang');
  const forkTipW = () => { const tp = tips(); return tp[1].clone().lerp(tp[2], 0.5).add(V3(0, 0.3, 0)); };
  const BANG = [[S(8) + 0.4, 36.7, () => forkTipW()], [T_BANG3, T_JUMP2 - 0.05, () => V3(Wr.demoPos[2][0], 2.0, Wr.demoPos[2][1])], [T_RED + 0.3, 52.5, () => V3(1.6, 3.2, -1.2)]];
  const CHIPS = [[0.35, 4.2, 'METAL YASAK MI?', YEL], [8.9, 12.4, 'İÇİ METAL', TQ], [T_W1 + 0.1, 17.4, 'DALGA HAPSOLUR', TQ], [S(4) + 0.1, 19.8, 'KAFES GİBİ', TQ],
    [S(5) + 0.9, 24.0, 'DELİKLER KÜÇÜK', TQ, 'dalga ≈ 12 cm · delik ≈ 2 mm'], [T_SPARK + 0.1, 31.0, 'KIVILCIM!', RED], [S(8) + 0.3, 36.8, 'YÜK SİVRİ UÇTA<br>BİRİKİR', YEL],
    [T_FOIL, T_GOLD, 'FOLYO', YEL], [T_GOLD, T_BOWL, 'YALDIZ DA', YEL], [T_BOWL, T_JUMP2, 'KALIN KAP: RİSKLİ', RED], [T_JUMP2 + 0.2, 48.4, 'BOŞ FIRIN?', YEL], [S(12) + 0.1, 52.6, 'BOŞ ÇALIŞTIRMA', RED]];
  const FLASH_T = [T_JUMP1, T_JUMP2];
  const RED_W = new Set(['yasak', 'kıvılcım', 'şimşek', 'riskli', 'bozulabilir', 'hapsolur', 'çıkamaz']);
  const YEL_W = new Set(['metal', 'dalga', 'dalgayı', 'kafes', 'delikleri', 'çatal', 'çatalın', 'folyo', 'yaldız', 'yük', 'sivri', 'enerji', 'yemek', 'dişleri', 'kaşık', 'kaşıkla', 'boş', 'fırın', 'ağının']);
  const norm = (w) => w.toLowerCase().replace(/[^a-zçğıöşüâîû]/g, '');
  const chunks = [];
  for (const Ln of LINES) { let cur = []; Ln.words.forEach((w, i) => { if (cur.length && cur.map((x) => x.w).concat(w.w).join(' ').length > 16) { chunks.push(Object.assign(cur, { sp: Ln.sp })); cur = []; } cur.push(w); const last = i === Ln.words.length - 1, pu = /[.,?!]$/.test(w.w); if (last || pu || cur.length >= 3) { chunks.push(Object.assign(cur, { sp: Ln.sp })); cur = []; } }); }
  chunks.forEach((c, k) => { c.start = c[0].s; const nx = chunks[k + 1]; c.end = Math.min(nx ? nx[0].s : 99, c[c.length - 1].e + 0.35); });
  function subHTML(t) {
    const c = chunks.find((q) => t >= q.start - 0.02 && t < q.end); if (!c) return '';
    return c.map((w) => { const n = norm(w.w); const col = RED_W.has(n) ? RED : YEL_W.has(n) ? YEL : c.sp === 'T' ? '#bff5ff' : '#fff'; const act = t >= w.s; return `<span style="color:${col};opacity:${act ? 1 : 0.4};--s:${act ? 1 : 0.92}">${w.w.replace(/[.,]$/, '').toLocaleUpperCase('tr')}</span>`; }).join(' ');
  }
  const fit = (el, base) => { el.style.fontSize = base + 'px'; if (el.scrollWidth > 900) el.style.fontSize = Math.floor(base * 900 / el.scrollWidth) + 'px'; };
  const proj = new THREE.Vector3();
  function overlay(t) {
    const ch = CHIPS.find((c) => t >= c[0] && t < c[1]);
    if (ch) { const a = clamp((t - ch[0]) / 0.18), b = clamp((ch[1] - t) / 0.18); chipEl.innerHTML = ch[2] + (ch[4] ? `<small>${ch[4]}</small>` : ''); chipEl.style.setProperty('--c', ch[3]); chipEl.style.setProperty('--o', Math.min(a, b)); chipEl.style.setProperty('--s', 0.88 + 0.12 * outBack(a)); } else chipEl.style.setProperty('--o', 0);
    const bg = BANG.find((c) => t >= c[0] && t < c[1]);
    if (bg) { proj.copy(bg[2]()).project(camera); bangEl.style.left = ((proj.x * 0.5 + 0.5) * W_) + 'px'; bangEl.style.top = ((-proj.y * 0.5 + 0.5) * H_) + 'px';
      const a = clamp((t - bg[0]) / 0.2), b = clamp((bg[1] - t) / 0.2); bangEl.style.setProperty('--o', Math.min(a, b)); bangEl.style.setProperty('--s', (0.7 + 0.3 * outBack(a)) * (1 + 0.07 * Math.sin(t * 10))); } else bangEl.style.setProperty('--o', 0);
    const fl = FLASH_T.reduce((m, f) => Math.max(m, 1 - Math.abs(t - f) / 0.1), 0); flash.style.setProperty('--o', Math.max(0, fl));
    subEl.innerHTML = subHTML(t); fit(subEl, 92);
    sig.style.opacity = 1;
  }

  const tmpT = new THREE.Vector3();
  function sceneAt(t) {
    const S0 = ST(t);
    const tp = stepTey(t); stepUsta(t);
    tey.group.updateMatrixWorld(true); usta.group.updateMatrixWorld(true);
    stepFork(t, tp); stepSpoon(t, tp); stepMisc(t, S0); stepRings(t, S0.xray); stepSparks(t);
    const { P, T, F } = camAt(t);
    camera.position.copy(P); camera.fov = F; camera.updateProjectionMatrix(); camera.lookAt(T); camera.updateMatrixWorld();
    renderer.render(scene, camera);
  }
  function renderAt(tr) {
    const t = Math.max(0, Math.min(tr, 59.999));
    if (t >= END_CARD) {
      // son kart (sert kesme); son 0,6 sn ilk kareye çözülür (döngü)
      sceneAt(t >= FADE_LOOP ? 0 : 0.0);
      card.style.display = 'block'; chipEl.style.setProperty('--o', 0); flash.style.setProperty('--o', 0); sig.style.opacity = 0; bangEl.style.setProperty('--o', 0); subEl.innerHTML = '';
      card.style.opacity = t < FADE_LOOP ? 1 : 1 - smooth((t - FADE_LOOP) / 0.6);
      const dt = t - END_CARD;
      $('cuser').style.transform = `scale(${1 + 0.025 * Math.sin(dt * 5)})`; card.querySelector('.follow').style.transform = `translateY(${6 * Math.sin(dt * 3)}px)`;
      $('b1').style.transform = `scale(${(0.9 + 0.1 * outBack(clamp(dt / 0.3))) * (1 + 0.02 * Math.sin(dt * 4))})`; $('b2').style.transform = `scale(${(0.9 + 0.1 * outBack(clamp((dt - 0.12) / 0.3))) * (1 + 0.02 * Math.sin(dt * 4 + 1.5))})`;
      canvas.style.visibility = t < FADE_LOOP ? 'hidden' : 'visible';
      return;
    }
    card.style.display = 'none'; canvas.style.visibility = 'visible';
    sceneAt(t); overlay(t);
  }
  window.__dbg = { camAt, Wr, tey, usta, camera, scene };
  window.__renderAt = renderAt; window.__recordFrame = renderAt;
  const still = params.get('still'); renderAt(still !== null ? parseFloat(still) : 0);
  window.__ready = true;
}
