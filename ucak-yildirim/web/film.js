// "Uçağa yıldırım düşünce neden düşmüyor?" — Teyfik (soran) + Kaptan Selim (bilen). KARMA: 3D low-poly toon dünya + 2D SVG kukla karakterler.
// Her kare t'nin saf fonksiyonu: window.__renderAt(t). 2D karakterler 3D noktalara perspektifle oturtulur (gerçek ölçek).
import * as THREE from 'three';
import { buildWorld, OFF, R_AT, PAL } from './world.js';
import { Char, EXPR, exprAt, ease, smooth, outBack, blink, talk, connCheck } from '../karakter/chars2d.js';

const W_ = 1080, H_ = 1920, PI = Math.PI, lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const LINES = await (await fetch('/ucak-yildirim/timeline_lines.json')).json();
const S = (i) => LINES[i].start, E = (i) => LINES[i].end, WS = (i, k) => LINES[i].words[k].s, WE = (i, k) => LINES[i].words[k].e;
const NL = LINES.length - 1;
const WORDS = { T: LINES.filter((l) => l.sp === 'T').flatMap((l) => l.words), K: LINES.filter((l) => l.sp === 'K').flatMap((l) => l.words) };
const TOTAL = 40.0, LOOP_FADE = 0.55, END_CARD = Math.min(TOTAL - 3.1, Math.ceil((E(NL) + 1.2) * 10) / 10);
await document.fonts.load('700 96px Pop');
const OX = OFF.cabin[0], TX = OFF.tank;
const TPAT = Math.min(E(NL) + 0.28, Math.min(40 - 3.1, Math.ceil((E(NL) + 1.2) * 10) / 10) - 0.12);                                  // son şimşek (döngü)
const TCUT = Math.min(WE(0, 2) + 0.06, S(1) - 0.3);         // dış → pencere kesmesi
const UPM = 290;                                            // karakter birimi / metre

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, W_ / H_, 0.1, 600);
  const world = buildWorld(scene);
  const svg = document.getElementById('chars');
  const gFar = document.createElementNS('http://www.w3.org/2000/svg', 'g'); svg.appendChild(gFar);
  const tey = new Char('teyfik', svg), kap = new Char('kaptan', svg);
  const animals = ['kedi', 'esek', 'kopek'].map((k) => new Char(k, svg));
  // kedinin kırmızı mendili (el ucunda döner)
  const mendil = document.createElementNS('http://www.w3.org/2000/svg', 'g'); const mr = document.createElementNS('http://www.w3.org/2000/svg', 'path'); mr.setAttribute('d', 'M 0 0 L 30 -10 L 36 14 L 8 26 Z'); mr.setAttribute('fill', '#e5483b'); mr.setAttribute('stroke', '#16131c'); mr.setAttribute('stroke-width', '3'); mendil.appendChild(mr); animals[0].extras.appendChild(mendil);
  const cardCat = new Char('kedi', document.getElementById('cardsvg'));
  const ov = document.getElementById('ov'), chip = document.getElementById('chip'), sub = document.getElementById('sub'), card = document.getElementById('card'), fx = document.getElementById('fx'), tint = document.getElementById('tint'), flash = document.getElementById('flash');
  document.getElementById('sig').style.display = 'none'; tint.style.display = 'none';
  const wipe = document.createElement('div'); wipe.style.cssText = 'position:absolute;top:0;left:0;width:1080px;height:1920px;background:linear-gradient(90deg,#b184ff 0,#b184ff 6%,#1b2347 6%,#1b2347 100%);opacity:0;'; ov.appendChild(wipe);
  const tick = document.createElement('div'); tick.style.cssText = 'position:absolute;left:0;width:1080px;top:520px;text-align:center;font-size:260px;color:#6fe39a;-webkit-text-stroke:20px #14100c;paint-order:stroke fill;opacity:0'; tick.textContent = '✔'; ov.appendChild(tick);
  const hand = document.createElement('div'); void hand;
  const CHIPCOL = { T: '#ffd23f', K: '#b9a2ff' };

  // ------------------------------------------------------------ çekim listesi
  const B = (i) => S(i) - 0.05;
  const SHOTS = [
    { id: 'ext0', a: 0, b: TCUT }, { id: 'win0', a: TCUT, b: B(1) }, { id: 'aisle', a: B(1), b: B(2) }, { id: 'tclose', a: B(2), b: B(3) }, { id: 'xray', a: B(3), b: B(4) },
    { id: 'cage', a: B(4), b: B(5) }, { id: 'birds', a: B(5), b: B(6) }, { id: 'think', a: B(6), b: B(7) }, { id: 'macro', a: B(7), b: B(8) }, { id: 'scare', a: B(8), b: B(9) },
    { id: 'tank', a: B(9), b: B(10) }, { id: 'thumb', a: B(10), b: B(11) }, { id: 'pan', a: B(11), b: B(12) }, { id: 'final', a: B(12), b: 99 },
  ];
  const shotOf = (t) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];
  const WIPES = SHOTS.slice(1).map((s) => s.a);
  const LABELS = [
    [WS(0, 3) - 0.05, E(0) + 0.2, 'NEDEN HÂLÂ UÇUYORUZ?', '#ffd23f'], [WS(1, 5) - 0.05, E(1) - 0.05, 'YILDA ~1 YILDIRIM', '#b9a2ff'],
    [WS(3, 2) - 0.05, E(3) - 0.05, 'AKIM DIŞTAN AKAR', '#b9a2ff'], [WS(4, 4) - 0.05, E(4) + 0.1, 'KAFES ETKİSİ', '#ffd23f'], [WS(5, 4) - 0.05, E(5) - 0.05, 'İÇERİSİ SAKİN', '#6fb7ff'],
    [WS(7, 0) - 0.05, E(7) - 0.4, 'ÇIKIŞ: KUYRUK / KANAT UCU', '#b9a2ff'], [WS(9, 0) - 0.05, E(9) - 0.05, 'TANK KORUMALI', '#6fe39a'], [WS(10, 0) - 0.05, E(10) + 0.1, 'UÇAK = KAFES', '#ffd23f'],
    [WS(11, 2) - 0.05, E(11) + 0.15, 'ÇOĞU YOLCU FARK ETMEZ', '#6fb7ff'],
  ];
  const FX = [[0.0, 0.5, 'ÇAT!', '#eadcff', '-6deg', 560], [WS(7, 2) - 0.02, WS(7, 2) + 0.5, 'BZZT!', '#ffe14a', '5deg', 560], [TPAT, TPAT + 0.6, 'ÇAT!', '#eadcff', '-6deg', 560]];
  // ------------------------------------------------------------ altyazı (1-3 kelime, kelime senkronlu)
  const GROUPS = [];
  for (const l of LINES) for (let i = 0; i < l.words.length; i += 3) { const n = (l.words.length - i === 4) ? 2 : 3; const ws = l.words.slice(i, i + n); ws.forEach((w) => { w.sp = l.sp; }); GROUPS.push(ws); i -= (3 - n); }
  const dedup = []; for (const g of GROUPS) if (!dedup.some((h) => h[0] === g[0])) dedup.push(g); GROUPS.length = 0; GROUPS.push(...dedup);
  const clean = (w) => w.replace(/[.,!?:;…]/g, '').toLocaleUpperCase('tr');
  sub.style.top = '1262px'; sub.style.left = '0'; sub.style.width = '1080px'; sub.style.display = 'flex'; sub.style.justifyContent = 'center'; sub.style.alignItems = 'baseline'; sub.style.gap = '22px';
  function setSub(t) {
    let g = null;
    for (let i = 0; i < GROUPS.length; i++) { const a = GROUPS[i][0].s - 0.04, b = i + 1 < GROUPS.length ? Math.max(GROUPS[i + 1][0].s - 0.04, a + 0.1) : GROUPS[i][GROUPS[i].length - 1].e + 0.2; if (t >= a && t < b) { g = GROUPS[i]; break; } }
    if (!g || t >= END_CARD) { sub.innerHTML = ''; sub.dataset.k = ''; return; }
    const key = GROUPS.indexOf(g) + ':' + g.map((w) => (t >= w.s - 0.02 ? 1 : 0)).join('');
    if (sub.dataset.k !== key) {
      sub.dataset.k = key;
      // vurgulu kelime: kutu içinde (Teyfik sarı kazağıyla karışmasın)
      sub.innerHTML = g.map((w) => { const on = t >= w.s - 0.02 && t < w.e + 0.1; return `<span style="color:${on ? '#14100c' : '#fff'};${on ? `background:${CHIPCOL[w.sp]};border-radius:16px;padding:0 14px;-webkit-text-stroke:0` : ''};--s:${on ? 1.06 : 1}">${clean(w.w)}</span>`; }).join('');
      sub.style.fontSize = '88px'; const wd = [...sub.children].reduce((a, c) => a + c.offsetWidth, 0) + 40 * sub.children.length; if (wd > 980) sub.style.fontSize = Math.floor(88 * 980 / wd) + 'px';
    }
  }

  // ------------------------------------------------------------ kamera
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const track = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const k = smooth((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[i - 1][1].map((v, j) => lerp(v, keys[i][1][j], k)); } return keys[keys.length - 1][1]; };
  const lin = (a, b, t0, t1, t) => a.map((v, j) => lerp(v, b[j], clamp((t - t0) / (t1 - t0))));
  function camFor(t, sh) {
    const up = [0, 1, 0]; let p, tg, fov = 50;
    switch (sh.id) {
      case 'ext0': p = lin([6.5, -1.5, 12.5], [5.5, -1.3, 14], 0, TCUT, t); tg = [11, 2.2, 0]; fov = 56; break;
      case 'win0': p = lin([OX + 1.4, 1.35, 2.6], [OX + 1.3, 1.35, 2.2], sh.a, sh.b, t); tg = [OX - 1.7, 1.25, -0.9]; fov = 70; break;
      case 'aisle': p = [OX + 0.05, 1.5, 5.2]; tg = [OX, 1.15, -10]; fov = 58; break;
      case 'tclose': p = lin([OX + 1.25, 1.35, 0.9], [OX + 1.05, 1.34, 0.6], sh.a, sh.b, t); tg = [OX - 1.2, 1.2, -0.5]; fov = 62; break;
      case 'xray': up[0] = 1; up[1] = 0; p = [0, 0, 40]; tg = lin([9, 0, 0], [-5, 0, 0], sh.a, sh.b, t); tg[2] = 0; fov = 52; break;
      case 'cage': up[0] = 1; up[1] = 0; p = lin([0, 0, 42], [0, 0, 36], sh.a, sh.b, t); tg = [lerp(2, -1, clamp((t - sh.a) / (sh.b - sh.a))), 0, 0]; fov = 52; break;
      case 'birds': up[0] = 1; up[1] = 0; p = [0, 40, 0.001]; tg = lin([8, 0, 0], [-6, 0, 0], sh.a, sh.b, t); fov = 50; break;
      case 'think': p = [OX + 0.7, 1.45, 3.2]; tg = [OX - 0.1, 1.2, -1.6]; fov = 56; break;
      case 'macro': {
        const a1 = WS(7, 2) - 0.05, a2 = WS(7, 5) - 0.1;
        if (t < a1) { p = lin([-3, 4.5, 17], [-4.5, 3.8, 15.5], sh.a, a1, t); tg = [-13.5, 2.8, 0.2]; fov = 50; }
        else if (t < a2) { p = lin([2.5, 4.5, 21], [1.5, 3.8, 19.5], a1, a2, t); tg = [-2.6, 0.2, 8.5]; fov = 50; }
        else { p = lin([-4.6, 2.8, 12.6], [3, 4, 38], a2, sh.b, t); tg = lin([-2.6, 0.2, 9.6], [0, 0, 0], a2, sh.b, t); fov = 50; }
        break;
      }
      case 'scare': { const z = 1 - ease(S(8) - 0.05, S(8) + 0.13, t) + ease(S(8) + 0.3, S(8) + 0.52, t) * 0.55; p = [OX + 1.25, 1.35, 0.9]; tg = [OX - 1.2, 1.3, -0.5]; fov = lerp(48, 66, clamp(0.55 * (1 - ease(S(8) - 0.05, S(8) + 0.13, t)) + 0.45 * ease(S(8) + 0.3, S(8) + 0.52, t))); void z; break; }
      case 'tank': { const k = clamp((t - sh.a) / (sh.b - sh.a)); p = [TX[0] + lerp(-2.2, 2.2, k), TX[1] + 3.0, TX[2] + 10]; tg = [TX[0] + lerp(-1.2, 1.2, k), TX[1] + 0.1, TX[2]]; fov = 52; break; }
      case 'thumb': p = [OX + 1.4, 1.4, 1.3]; tg = [OX - 1.1, 1.1, -0.5]; fov = 68; break;
      case 'pan': { const k = smooth((t - (WS(11, 3) - 0.15)) / 1.2); p = lin([OX + 0.1, 1.45, 1.2], [OX, 1.2, 0.2], 0, 1, k); tg = lin([OX - 0.1, 1.2, -1.2], [OX, 1.0, -9], 0, 1, k); fov = lerp(56, 46, k); break; }
      case 'final': p = lin([OX + 1.0, 1.35, 1.0], [OX + 0.8, 1.35, 0.7], sh.a, END_CARD, t); tg = [OX - 1.2, 1.15, -0.4]; fov = 64; break;
    }
    return { p, t: tg, up, fov };
  }
  // ------------------------------------------------------------ 2D karakterlerin 3D'ye oturtulması
  const _v = new THREE.Vector3();
  function proj(x, y, z) { _v.set(x, y, z).project(camera); const dist = camera.position.distanceTo(new THREE.Vector3(x, y, z)); return { x: (_v.x * 0.5 + 0.5) * W_, y: (1 - (_v.y * 0.5 + 0.5)) * H_, ppm: H_ / (2 * dist * Math.tan(camera.fov * PI / 360)), vis: _v.z < 1 && Math.abs(_v.x) < 1.6 }; }
  const place = (ch, floor, hM, pose, extra = {}) => {
    const q = proj(floor[0], floor[1], floor[2]);
    if (!q.vis) { ch.root.style.display = 'none'; return; } ch.root.style.display = '';
    ch.setPose({ ...pose, x: q.x, y: q.y, scale: q.ppm / UPM * (extra.k ?? 1) });
  };
  const hideAll = () => { for (const c of [tey, kap, ...animals]) c.root.style.display = 'none'; };

  // ------------------------------------------------------------ poz üreticileri
  const listenP = (t, seed) => ({ blink: blink(t, seed), t });
  function teyfikPose(t, sh) {
    const tk = talk(WORDS.T, t), base = { ...listenP(t, 3), talk: tk, hipL: [3, 2], hipR: [-3, 2] };
    const id = sh.id, lt = t - sh.a;
    if (id === 'win0') {   // korkmuş, camdan bakar
      const k = ease(sh.a, sh.a + 0.2, t);
      return { ...base, expr: exprAt([[0, 'horror'], [1.2, 'surprised']], lt), armL: [lerp(10, 120, k), lerp(8, 50, k)], armR: [lerp(10, 105, k), lerp(8, 70, k)], handL: 'open', handR: 'open', lean: -2 * k, yaw: -0.6, look: [-1, 0], sweat: true, headDy: 0 };
    }
    if (id === 'tclose') { const p = ease(WS(2, 5) - 0.2, WS(2, 5) + 0.1, t); return { ...base, expr: exprAt([[0, 'surprised'], [WS(2, 4), 'curious']], lt), armL: [lerp(110, 40, p), lerp(30, 120, p)], armR: [lerp(100, 20, p), lerp(30, 10, p)], handL: p > 0.5 ? 'point' : 'open', handR: 'open', tilt: 5 * p, yaw: -0.3 }; }
    if (id === 'cage') { const w = (t - sh.a) * 5.5, on = ease(WS(4, 3) - 0.1, WS(4, 3) + 0.15, t); return { ...base, expr: exprAt([[0, 'curious'], [WS(4, 3), 'happy']], lt), armL: [lerp(10, 105 + 28 * Math.sin(w), on), lerp(8, 55 + 25 * Math.cos(w), on)], armR: [lerp(10, 105 - 28 * Math.sin(w), on), lerp(8, 55 - 25 * Math.cos(w), on)], handL: 'point', handR: 'point', lean: 2 * Math.sin(w * 0.5) }; }
    if (id === 'think') return { ...base, expr: exprAt([[0, 'curious'], [WS(6, 5), 'suspicious']], lt), armR: [38, 128], handR: 'fist', armL: [32, 100], handL: 'fist', tilt: 6, yaw: 0.5, look: [1, 0] };
    if (id === 'scare') { const q = ease(S(8) - 0.05, S(8) + 0.1, t); return { ...base, expr: exprAt([[0, 'horror']], lt), armL: [lerp(10, 36, q), lerp(8, 130, q)], armR: [lerp(10, 36, q), lerp(8, 130, q)], handL: 'open', handR: 'open', sweat: true, squash: 0.05 * Math.sin(lt * 30) * Math.exp(-lt * 4), yaw: -0.3 }; }
    if (id === 'thumb') { const q = ease(WS(10, 2) - 0.2, WS(10, 2) + 0.1, t); return { ...base, expr: exprAt([[0, 'understood'], [WS(10, 2), 'happy']], lt), armR: [lerp(10, 92, q), lerp(8, 65, q)], handR: q > 0.4 ? 'thumb' : 'relaxed', armL: [14, 10], bob: -4 * Math.abs(Math.sin(lt * 7)) * q, tilt: 4 * q }; }
    if (id === 'final') {
      const ear = ease(WS(12, 3) - 0.1, WS(12, 3) + 0.15, t), fl = t > TPAT ? 1 : 0, pt = ease(TPAT - 0.05, TPAT + 0.1, t);
      return { ...base, expr: exprAt([[0, 'surprised'], [WS(12, 3), 'horror']], lt), armL: [lerp(10, 36, ear), lerp(8, 140, ear)], armR: [lerp(12, 30, ear), lerp(8, 120, ear)], handL: 'open', handR: 'fist', headPop: 0.04 * Math.sin(t * 40) * ear, squash: fl ? 0.08 * Math.exp(-(t - TPAT) * 8) * Math.cos((t - TPAT) * 30) : 0, yaw: -0.4, sweat: fl, tilt: 3 * pt };
    }
    return { ...base, expr: EXPR.normal };
  }
  function kaptanPose(t, sh) {
    const tk = talk(WORDS.K, t), base = { ...listenP(t, 9), talk: tk }, id = sh.id;
    if (id === 'aisle') {
      const k = clamp((t - sh.a) / (WE(1, 12 > LINES[1].words.length - 1 ? LINES[1].words.length - 1 : 12) - sh.a + 0.2)), ph = (t - sh.a) * 7.5, raise = ease(WS(1, 0) - 0.1, WS(1, 0) + 0.2, t);
      return { ...base, expr: exprAt([[0, 'calm'], [WS(1, 5), 'happy']], t - sh.a), hipL: [24 * Math.sin(ph) * (1 - k * 0.6), 26 * Math.max(0, Math.sin(ph + 1.5))], hipR: [-24 * Math.sin(ph) * (1 - k * 0.6), 26 * Math.max(0, -Math.sin(ph + 1.5))], armL: [lerp(18 * Math.sin(ph), 100, raise), lerp(8, 18, raise)], armR: [-10 * Math.sin(ph) + 12, 12], handL: raise > 0.5 ? 'open' : 'relaxed', handR: 'relaxed', bob: -4 * Math.abs(Math.sin(ph)) * (1 - k * 0.8), lean: 1 * Math.sin(ph) };
    }
    if (id === 'think') return { ...base, expr: exprAt([[0, 'calm'], [WS(6, 5), 'suspicious']], t - sh.a), armL: [16, 10], armR: [12, 12], handL: 'relaxed', handR: 'relaxed', tilt: 2 };
    if (id === 'pan') {
      const sg = ease(WS(11, 2) - 0.15, WS(11, 2) + 0.15, t) * (1 - ease(WS(11, 4) + 0.1, WS(11, 4) + 0.5, t));
      return { ...base, expr: exprAt([[0, 'calm'], [WS(11, 1), 'happy']], t - sh.a), armL: [lerp(16, 52, sg), lerp(8, 70, sg)], armR: [lerp(12, 52, sg), lerp(8, 70, sg)], handL: sg > 0.4 ? 'open' : 'relaxed', handR: sg > 0.4 ? 'open' : 'relaxed', bob: -9 * sg, tilt: 8 * sg };
    }
    return { ...base, expr: EXPR.calm };
  }
  // halay (120 BPM, 2 sn'lik 4 vuruşluk döngü): iki adım sağa, vurma, iki adım sola, omuz sallama. Şimşekte 3 kare donar.
  const BOLTS = [0.0, TPAT];
  const danceT = (t) => t - BOLTS.reduce((s, e) => s + clamp(t - e, 0, 0.1), 0) * 0 - (BOLTS.some((e) => t >= e && t < e + 0.1) ? (t - BOLTS.find((e) => t >= e && t < e + 0.1)) : 0);
  function halayPose(i, t) {
    const dt = danceT(t), c = (dt % 2) / 2, beat = Math.floor(dt / 0.5) % 4, bf = (dt % 0.5) / 0.5, th = 2 * PI * dt;
    const step = [1, 1, 0, -1][beat], sx = 12 * Math.sin(2 * PI * c) * 1.0;
    const up = Math.abs(Math.sin(2 * PI * dt * 2)) * 8;
    const hit = beat === 2 && bf < 0.25 ? 0.1 : 0;
    const ph = 2 * PI * dt * 2 + i * 0.4;
    return { t: dt, x0: sx, air: up, squash: hit, hipL: [18 * Math.sin(ph) * (beat === 2 ? 0.3 : 1), 14 * Math.max(0, Math.sin(ph + 1.4))], hipR: [-18 * Math.sin(ph) * (beat === 2 ? 0.3 : 1), 14 * Math.max(0, -Math.sin(ph + 1.4))], armL: [i === 0 ? 125 + 25 * Math.sin(th * 2) : 62, i === 0 ? 40 : 34], armR: [62, 30], handL: 'relaxed', handR: 'relaxed', expr: EXPR.happy, talk: 0.3 + 0.3 * Math.abs(Math.sin(th * 2)), earBounce: Math.sin(ph) , tilt: 6 * Math.sin(2 * PI * c * 2) * (beat === 3 ? 1.6 : 1), tailAmt: 1.2, blink: blink(t, i + 2), shoulder: beat === 3 ? 1 : 0, bob: -(beat === 3 ? 5 * Math.sin(th * 4) : 0) };
  }

  // ------------------------------------------------------------ dünya durumu
  const bead = (pth, u) => { const d = clamp(u) * pth.L; let i = 1; while (i < pth.length - 1 && pth.lens[i] < d) i++; const k = (d - pth.lens[i - 1]) / Math.max(1e-6, pth.lens[i] - pth.lens[i - 1]); return pth[i - 1].clone().lerp(pth[i], clamp(k)); };
  const EV = []; EV.push(['bolt', 0.0], ['bolt', TPAT], ['bzzt', WS(7, 2)], ['tick', E(9) - 0.55], ['tak', WS(1, 0)]);
  for (const l of LABELS) EV.push(['pop', l[0]]); for (const w of WIPES) EV.push(['wipe', w]); EV.push(['end', END_CARD]);
  const flashAt = (t) => { let f = 0; for (const k of BOLTS) { const q = t - k; if (q >= 0 && q < 0.16) f = Math.max(f, q < 0.07 ? 1 : 1 - (q - 0.07) / 0.09); } return f; };

  function renderAt(tIn) {
    const tReal = Math.min(Math.max(tIn, 0), TOTAL), inCard = tReal >= END_CARD, t = inCard ? 0 : tReal, COVER = params.get('cover') === '1';
    const sh = shotOf(t), fl = flashAt(t);
    // ---- dünya
    const ext = ['ext0', 'xray', 'cage', 'birds', 'macro'].includes(sh.id), cabin = !ext && sh.id !== 'tank', tankShot = sh.id === 'tank';
    world.plane.visible = ext; world.sky.visible = true; world.clouds.visible = ext; world.cab.visible = cabin; world.tank.visible = tankShot;
    world.paths.forEach(() => {});
    const xr = sh.id === 'xray' || sh.id === 'birds' || sh.id === 'cage' ? 1 : 0;
    world.hullMat.opacity = sh.id === 'birds' ? 0.18 : (xr ? 0.3 : 1); world.hullOut.material.opacity = xr ? 0.35 : 1; world.inner.visible = xr === 1; world.core.material.opacity = xr ? 0.35 + 0.1 * Math.sin(t * 3) : 0; world.windows.visible = !xr;
    world.cage.material.opacity = sh.id === 'cage' ? ease(WS(4, 3) - 0.1, WS(4, 3) + 0.5, t) * 0.95 : (sh.id === 'thumb' ? 0 : 0);
    world.wings.forEach((w) => { w.material.opacity = xr ? 0.45 : 1; });
    // şimşek (t=0'dan 0.5'e kadar bolt görünür; son şimşekte pencere)
    const boltOn = sh.id === 'ext0' && t < 0.5 && (t < 0.07 || (t > 0.1 && t < 0.2) || (t > 0.28 && t < 0.4)); world.bolt.visible = boltOn;
    world.flashL.intensity = fl * 800; world.hemi.intensity = 1.5 + fl * 3; world.sun.intensity = 2.2 + fl * 3;
    const bigFlash = (t >= TPAT && t < TPAT + 0.16) ? 1 : 0; world.bigWin.material.color.setHex(bigFlash ? 0xffffff : (t < 0.5 ? 0xffffff : 0x1d2b5c)); world.cabWins.forEach((w) => w.material.color.setHex(fl > 0.2 && cabin ? 0xe8e0ff : 0x1d2b5c));
    world.cabLight.intensity = 8 + fl * 20;
    // akım boncukları (dış kabukta burundan kuyruğa/kanat uçlarına)
    const curOn = (sh.id === 'xray') ? 1 : (sh.id === 'birds' ? 1 : (sh.id === 'cage' ? 0.8 : (sh.id === 'macro' ? 0.6 : 0)));
    world.beads.forEach(({ m, p, i }) => { const pth = world.paths[p]; if (!curOn || !ext) { m.visible = false; return; } const start = (sh.id === 'xray' ? WS(3, 0) : sh.a) - 0.05, u = ((t - start) * 0.5 + i / 16) % 1, base = ((t - start) * 0.5) > 0 ? 1 : 0; m.visible = !!base && (sh.id !== 'macro' || true); const pt = bead(pth, u); m.position.copy(pt); const s = 1 + 0.4 * Math.sin(t * 20 + i + p); m.scale.setScalar(s * 1.2); m.material.color.setHex(i % 3 === 0 ? 0xffffff : PAL.purple); m.material.opacity = 0.9; });
    // makro kıvılcım
    { const k1 = t - (WS(7, 0)), spk = sh.id === 'macro'; world.sparks.visible = spk; if (spk) { const tail = t < WS(7, 2) - 0.05; const org = tail ? V(-14.6, 2.9, 0) : V(-3.0, -0.4, 10.1); const lt = tail ? t - sh.a : t - (WS(7, 2) - 0.05); world.sparks.children.forEach((m, i) => { const a = i * 0.9 + 0.5, r = 0.4 + (lt * 3 + i * 0.2) % 1.6; m.position.set(org.x - Math.abs(Math.cos(a)) * r * 1.2, org.y + Math.sin(a) * r * 0.9, org.z + Math.cos(a * 2) * r * 0.5); m.scale.setScalar(Math.max(0.1, 1.5 - r * 0.6)); m.rotation.set(t * 8, t * 6, 0); }); void k1; } }
    // tank kesiti boncukları: kabuk çevresinde akım, içeride sakin turuncu
    if (tankShot) { const k = (t - sh.a) * 0.9; world.tankBeads.forEach((m, i) => { const u = ((k + i / 30) % 1) * 2 - 1; const side = i % 3; const px = u * 2.7; const py = side === 0 ? 0.92 : (side === 1 ? -0.92 : 0.0); const pz = side === 2 ? 1.25 : (side === 0 ? 0.3 : -0.3); m.position.set(px, py, pz); m.scale.setScalar(1.0); m.material.color.setHex(i % 2 ? 0xffffff : PAL.purple); }); world.tankIn.position.y = 0.02 * Math.sin(t * 2); }
    // ---- kamera
    const c = camFor(t, sh); camera.fov = c.fov; camera.up.set(...c.up); camera.updateProjectionMatrix();
    let shk = 0; if (sh.id === 'ext0') shk = 0.5 * (t < 0.5 ? 1 - t / 0.5 : 0.1); for (const k of [WS(7, 2), TPAT, S(8)]) { const q = t - k; if (q >= 0 && q < 0.25) shk = Math.max(shk, 0.12 * (1 - q / 0.25)); }
    const sx = shk * Math.sin(t * 90), sy = shk * Math.cos(t * 77);
    camera.position.set(c.p[0] + sx, c.p[1] + sy, c.p[2]); camera.lookAt(c.t[0] + sx, c.t[1] + sy, c.t[2]); camera.setViewOffset(W_, H_, 0, 150, W_, H_); camera.updateMatrixWorld();
    world.sun.position.set(c.t[0] - 8, c.t[1] + 14, c.t[2] + 16); world.sun.target.position.set(...c.t); world.sun.target.updateMatrixWorld();
    // ---- 2D karakterler
    hideAll(); const cabinShot = ['win0', 'aisle', 'tclose', 'think', 'scare', 'thumb', 'pan', 'final'].includes(sh.id);
    const lightF = 1 + fl * 1.6; svg.style.filter = `brightness(${lightF.toFixed(2)}) drop-shadow(-3px -2px 0 rgba(130,170,255,.45))`;
    if (cabinShot) {
      const TA = { win0: [OX - 1.15, 0, -0.55], tclose: [OX - 1.0, 0, -0.5], scare: [OX - 1.0, 0, -0.5], thumb: [OX - 0.9, 0, -0.35], final: [OX - 1.0, 0, -0.35], think: [OX - 0.35, 0, 1.0] }[sh.id];
      if (TA) { const P = teyfikPose(t, sh); place(tey, TA, 1.54, P, { k: 1.0 }); }
      if (sh.id === 'aisle') { const k = clamp((t - sh.a) / (WE(1, 4) - sh.a + 0.5)); place(kap, [OX + 0.12, 0, lerp(-9.5, 0.2, smooth(k))], 1.9, kaptanPose(t, sh)); }
      if (sh.id === 'think') place(kap, [OX + 0.55, 0, -1.3], 1.9, kaptanPose(t, sh));
      if (sh.id === 'pan') place(kap, [OX + 0.95, 0, -0.9], 1.9, kaptanPose(t, sh));
      // halaycılar: kabinin en arkasında (satır 0b,1,2,4?,6,10,11,12)
      const dancers = ['win0', 'aisle', 'tclose', 'think', 'thumb', 'pan', 'final'].includes(sh.id);
      if (dancers) { const zD = -5.2; animals.forEach((a, i) => { const q = halayPose(i, t); const xs = [-0.62, 0.0, 0.62][i]; place(a, [OX + xs + q.x0 * 0.005, 0, zD], i === 1 ? 1.15 : 1.0, q, { k: 1.0 }); const wr = a.parts.wR; if (i === 0 && a.parts.wL) { const wl = a.parts.wL; mendil.setAttribute('transform', `translate(${wl[0] - 18} ${wl[1] - 8}) rotate(${(t * 360 * 1.5) % 360})`); } void wr; }); }
    }
    if (sh.id === 'cage') { const P = teyfikPose(t, sh); const q = proj(world.plane.position.x, 0, 0); void q; tey.root.style.display = ''; tey.setPose({ ...P, x: 540, y: 1215, scale: 1.7 }); }
    // ---- 2B yazı katmanı
    let lab = null; if (COVER) lab = [0, 9, 'NEDEN HÂLÂ UÇUYORUZ?', '#ffd23f', 1, 1];
    if (!COVER) for (const [a, b, txt, col] of LABELS) if (t >= a && t < b) lab = [a, b, txt, col, t - a, b - t];
    if (lab) { const pop = outBack(clamp(lab[4] / 0.22), 1.7), fade = clamp(lab[5] / 0.15); chip.textContent = lab[2]; chip.style.setProperty('--c', lab[3]); chip.style.setProperty('--s', (0.6 + 0.4 * pop).toFixed(3)); chip.style.setProperty('--o', Math.min(1, clamp(lab[4] / 0.1) * fade).toFixed(3)); chip.style.fontSize = lab[2].length > 20 ? '50px' : '60px'; } else chip.style.setProperty('--o', 0);
    if (COVER) { sub.innerHTML = ''; chip.style.fontSize = '78px'; chip.style.top = '250px'; } else setSub(t);
    let fxOn = null; if (!COVER) for (const f of FX) if (t >= f[0] && t < f[1]) fxOn = f;
    if (fxOn) { const lt = t - fxOn[0], d = fxOn[1] - fxOn[0], pop = outBack(clamp(lt / 0.16), 2.2), fade = clamp((d - lt) / 0.14); fx.textContent = fxOn[2]; fx.style.color = fxOn[3]; fx.style.top = fxOn[5] + 'px'; fx.style.setProperty('--r', fxOn[4]); fx.style.setProperty('--s', (0.5 + 0.5 * pop).toFixed(3)); fx.style.setProperty('--o', fade.toFixed(3)); } else fx.style.setProperty('--o', 0);
    { const tk = t - (E(9) - 0.55); tick.style.opacity = tk > 0 && sh.id === 'tank' ? clamp(tk / 0.12).toFixed(2) : 0; tick.style.transform = `scale(${(0.6 + 0.4 * outBack(clamp(tk / 0.25), 2)).toFixed(3)})`; }
    flash.style.opacity = Math.min(1, fl * 0.5).toFixed(3);
    { let wp = -1; for (const w of WIPES) { const k = (t - (w - 0.13)) / 0.26; if (k >= 0 && k <= 1) wp = k; } if (wp < 0 || COVER) wipe.style.opacity = 0; else { wipe.style.opacity = 1; wipe.style.transform = `translateX(${(-1080 + 2160 * wp).toFixed(1)}px)`; } }
    if (inCard) {
      card.style.display = 'block'; const lt = tReal - END_CARD, a = clamp(lt / 0.18); const tl = TOTAL - 1 / 30 - tReal; card.style.opacity = tl < LOOP_FADE ? clamp(tl / LOOP_FADE).toFixed(3) : 1;
      card.querySelector('.q').style.transform = `scale(${0.85 + 0.15 * outBack(a, 1.5)})`;
      for (const id of ['b1', 'b2']) { const e = document.getElementById(id); const k = outBack(clamp((lt - (id === 'b1' ? 0.35 : 0.5)) / 0.3), 1.6); e.style.transform = `scale(${k.toFixed(3)})`; }
      document.getElementById('cuser').style.opacity = clamp((lt - 1.0) / 0.3);
      // kedi mendili kameraya fırlatır
      const th = clamp((lt - 1.2) / 0.9); cardCat.setPose({ x: 300, y: 1760, scale: 1.7, t: lt, expr: EXPR.happy, talk: 0.4 * Math.abs(Math.sin(lt * 14)), armL: [lerp(10, 150, ease(1.0, 1.25, lt)), 40], armR: [24, 16], handL: 'open', handR: 'relaxed', bob: -4 * Math.abs(Math.sin(lt * 6)), blink: blink(lt, 5), tailAmt: 1.2 });
    } else card.style.display = 'none';
    renderer.render(scene, camera);
  }
  // ---- 2D bağlantı testi: filmdeki gerçek kareler (0 ve her 5. kare), her görünen karakterde
  window.__conn2d = () => {
    const viol = []; let frames = 0, checks = 0;
    for (let f = 0; f < END_CARD * 30; f += 5) { renderAt(f / 30); frames++; for (const [n, ch] of [['Teyfik', tey], ['Kaptan', kap], ['Kedi', animals[0]], ['Eşek', animals[1]], ['Köpek', animals[2]]]) { if (ch.root.style.display === 'none') continue; const r = connCheck(ch); checks += r.checks; if (r.viol) viol.push(`kare ${f} ${n}: ${r.msgs.join(', ')}`); } }
    renderAt(0); frames++;
    return { frames, checks, viol };
  };
  window.__renderAt = renderAt; window.__total = TOTAL; window.__END_CARD = END_CARD; window.__EV = EV; window.__anchors = { TCUT, TPAT, END_CARD };
  window.__poses = { teyfikPose, kaptanPose, halayPose };
  renderAt(0); window.__ready = true; void R_AT; void TX;
}
