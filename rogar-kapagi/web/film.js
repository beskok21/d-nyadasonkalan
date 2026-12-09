// "Rögar kapağı neden yuvarlak?" — Teyfik (soran) + Rıza Usta (bilen). KARMA: 3D low-poly toon dünya + 2D SVG kukla karakterler.
// Her kare t'nin saf fonksiyonu: window.__renderAt(t). 2D karakterler 3D noktalara perspektifle oturtulur (gerçek ölçek).
import * as THREE from 'three';
import { buildWorld, OFF, PAL, HOLE_SQ, LID_SQ, LID_DIAG, LID_RD, OPEN_RD, CIRC_X } from './world.js';
import { Char, EXPR, exprAt, ease, smooth, outBack, blink, talk, connCheck, ikArm } from '../karakter/chars2d.js';

const W_ = 1080, H_ = 1920, PI = Math.PI, lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), D2R = PI / 180;
const LINES = await (await fetch('/rogar-kapagi/timeline_lines.json')).json();
const S = (i) => LINES[i].start, E = (i) => LINES[i].end, WS = (i, k) => LINES[i].words[Math.min(k, LINES[i].words.length - 1)].s, WE = (i, k) => LINES[i].words[Math.min(k, LINES[i].words.length - 1)].e;
const NL = LINES.length - 1;
const WORDS = { T: LINES.filter((l) => l.sp === 'T').flatMap((l) => l.words), K: LINES.filter((l) => l.sp === 'K').flatMap((l) => l.words) };
const TOTAL = 38.0, LOOP_FADE = 0.5;
await document.fonts.load('700 96px Pop');
const SY = OFF.sec[1], UPM = 290;
const GUM0 = 0.36;                                              // ilk GÜM (kanca)
const TPAT = Math.min(E(NL) + 0.5, TOTAL - 2.3 - 1.1);          // son GÜM (döngü)
const END_CARD = Math.min(TOTAL - 2.3, Math.ceil((TPAT + 1.0) * 10) / 10);
const TCARRY = TPAT - 0.7;                                       // son top-down planın başlangıcı
const GUMS = [GUM0, TPAT];
const TIN = WS(5, 4) + 0.02;                                    // kancanın kapağa vurduğu an

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, W_ / H_, 0.1, 600);
  const world = buildWorld(scene);
  const NSV = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('chars');
  const tey = new Char('teyfik', svg), riz = new Char('riza', svg);
  const animals = ['kedi', 'esek', 'kopek'].map((k) => new Char(k, svg));
  const mendil = document.createElementNS(NSV, 'g'); const mr = document.createElementNS(NSV, 'path'); mr.setAttribute('d', 'M 0 0 L 30 -10 L 36 14 L 8 26 Z'); mr.setAttribute('fill', '#e5483b'); mr.setAttribute('stroke', '#16131c'); mr.setAttribute('stroke-width', '3'); mendil.appendChild(mr); animals[0].extras.appendChild(mendil);
  const cardCat = new Char('kedi', document.getElementById('cardsvg'));
  const cardMendil = document.createElementNS(NSV, 'g'); const cmr = mr.cloneNode(); cardMendil.appendChild(cmr); document.getElementById('cardsvg').appendChild(cardMendil);
  const ov = document.getElementById('ov'), chip = document.getElementById('chip'), sub = document.getElementById('sub'), card = document.getElementById('card'), fx = document.getElementById('fx'), tint = document.getElementById('tint'), flash = document.getElementById('flash');
  document.getElementById('sig').style.display = 'none'; tint.style.display = 'none'; flash.style.display = 'none';
  const mk = (css, txt = '') => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;' + css; d.textContent = txt; ov.appendChild(d); return d; };
  const wipe = mk('top:0;left:0;width:1080px;height:1920px;background:linear-gradient(90deg,#f2751f 0,#f2751f 6%,#2a1838 6%,#2a1838 100%);opacity:0;');
  const marks = [0, 1, 2].map(() => mk('width:200px;margin-left:-100px;text-align:center;font-size:150px;opacity:0;-webkit-text-stroke:14px #14100c;paint-order:stroke fill;'));
  const names = ['KARE', 'DAİRE', 'REULEAUX'].map((n) => mk('width:300px;margin-left:-150px;text-align:center;font-size:56px;color:#fff;-webkit-text-stroke:11px #14100c;paint-order:stroke fill;opacity:0;', n));
  const dimLab = mk('left:0;width:1080px;text-align:center;font-size:54px;color:#fff;-webkit-text-stroke:11px #14100c;paint-order:stroke fill;opacity:0;');
  const CHIPCOL = { T: '#ffd23f', K: '#ff9a4a' };

  // ------------------------------------------------------------ çekim listesi (ardışık iki çekimde aynı kadraj yok)
  const B = (i) => S(i) - 0.05;
  const SHOTS = [
    { id: 'hookTop', a: 0, b: 0.7 }, { id: 'hook2', a: 0.7, b: B(1) }, { id: 'sec1', a: B(1), b: B(2) }, { id: 'tclose', a: B(2), b: B(3) }, { id: 'sec2', a: B(3), b: B(4) },
    { id: 'lift', a: B(4), b: B(5) }, { id: 'hit', a: B(5), b: B(6) }, { id: 'think', a: B(6), b: B(7) }, { id: 'circ', a: B(7), b: B(8) }, { id: 'draw', a: B(8), b: B(9) },
    { id: 'three', a: B(9), b: B(10) }, { id: 'nod', a: B(10), b: B(11) }, { id: 'roll', a: B(11), b: B(12) }, { id: 'carry', a: B(12), b: TCARRY }, { id: 'drop', a: TCARRY, b: 99 },
  ];
  const shotOf = (t) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];
  const WIPES = SHOTS.slice(2).map((s) => s.a);
  const LABELS = [
    [0.12, E(0) - 0.05, 'KARE KAPAK NASIL DÜŞTÜ?', '#ffd23f'], [WS(1, 2) - 0.05, E(1) + 0.1, 'KÖŞEGEN > KENAR', '#ff9a4a'], [WS(3, 0) - 0.05, E(3) - 0.35, 'KÖŞEGEN ≈ 1,41 × KENAR', '#ff9a4a'],
    [WS(4, 4) - 0.05, E(4) + 0.1, 'ÇOK AĞIR', '#ffd23f'], [WS(5, 0) - 0.05, E(5) + 0.15, '~100 KG', '#ff9a4a'], [WS(7, 0) - 0.05, E(7) - 0.05, 'HER YÖNDE AYNI GENİŞLİK', '#ff9a4a'],
    [WS(8, 3) - 0.05, E(8) + 0.2, 'REULEAUX ÜÇGENİ', '#ffd23f'], [WS(9, 0) - 0.05, E(9) - 0.05, 'SABİT GENİŞLİK = DÜŞMEZ', '#6fe39a'], [WS(11, 0) - 0.05, E(11) - 0.2, 'TEK SEBEP DEĞİL', '#ff9a4a'],
  ];
  const FX = [[GUM0 - 0.02, GUM0 + 0.62, 'GÜM!', '#ffe14a', '-6deg', 560], [TIN - 0.02, TIN + 0.5, 'TIN!', '#cfe9ff', '5deg', 500], [TPAT - 0.02, TPAT + 0.6, 'GÜM!', '#ffe14a', '-6deg', 560]];
  // ------------------------------------------------------------ altyazı (1-3 kelime, kelime senkronlu, vurgu kutu içinde)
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
      sub.innerHTML = g.map((w) => { const on = t >= w.s - 0.02 && t < w.e + 0.1; return `<span style="color:${on ? '#14100c' : '#fff'};${on ? `background:${CHIPCOL[w.sp]};border-radius:16px;padding:0 14px;-webkit-text-stroke:0` : ''};--s:${on ? 1.06 : 1}">${clean(w.w)}</span>`; }).join('');
      sub.style.fontSize = '88px'; const wd = [...sub.children].reduce((a, c) => a + c.offsetWidth, 0) + 40 * sub.children.length; if (wd > 980) sub.style.fontSize = Math.floor(88 * 980 / wd) + 'px';
    }
  }

  // ------------------------------------------------------------ kamera
  const lin = (a, b, t0, t1, t) => a.map((v, j) => lerp(v, b[j], smooth((t - t0) / (t1 - t0))));
  const CS = 1.5;   // sütun aralığı
  function camFor(t, sh) {
    const up = [0, 1, 0]; let p, tg, fov = 50;
    const k = clamp((t - sh.a) / Math.max(0.1, Math.min(sh.b, END_CARD) - sh.a));
    switch (sh.id) {
      case 'hookTop': p = lin([0.15, 5.4, 2.2], [0, 5.0, 2.0], 0, 0.7, t); tg = [-0.1, 0, 0.1]; fov = 52; break;
      case 'hook2': p = lin([1.5, 1.7, 5.2], [0.9, 1.45, 4.5], sh.a, sh.b, t); tg = [0.1, 0.8, -0.8]; fov = 58; break;
      case 'sec1': p = lin([-CS + 0.1, SY + 0.5, 7.0], [-CS, SY + 0.35, 6.0], sh.a, sh.b, t); tg = [-CS - 0.05, SY + 0.3, 0]; fov = 46; break;
      case 'tclose': p = lin([-0.9, 1.35, 2.6], [-0.55, 1.35, 2.1], sh.a, sh.b, t); tg = [0.05, 1.2, 0]; fov = 52; break;
      case 'sec2': p = lin([-CS + 0.4, SY + 0.3, 5.2], [-CS + 0.1, SY + 0.2, 4.4], sh.a, sh.b, t); tg = [-CS + 0.05, SY + 0.1, 0]; fov = 46; break;
      case 'lift': p = lin([0.0, 0.75, 4.6], [0.15, 0.85, 4.1], sh.a, sh.b, t); tg = [0.15, 0.8, 0]; fov = 54; break;
      case 'hit': p = lin([1.25, 1.1, 3.6], [0.95, 1.0, 3.2], sh.a, sh.b, t); tg = [0.1, 0.85, 0]; fov = 54; break;
      case 'think': p = [1.0, 1.4, 2.7]; tg = [-0.1, 1.2, 0]; fov = 52; break;
      case 'circ': {
        if (t < (WS(7, 4) - 0.1)) { p = lin([CIRC_X + 0.1, 4.6, 1.9], [CIRC_X, 4.2, 1.7], sh.a, WS(7, 4), t); tg = [CIRC_X, 0, 0.1]; fov = 50; }
        else { p = lin([0.45, SY + 0.4, 6.2], [0.3, SY + 0.3, 5.4], WS(7, 4) - 0.1, sh.b, t); tg = [0.05, SY + 0.2, 0]; fov = 46; }
        break;
      }
      case 'draw': p = lin([-0.6, 1.2, 3.7], [-0.4, 1.25, 3.3], sh.a, sh.b, t); tg = [0.25, 1.1, 0]; fov = 54; break;
      case 'three': p = lin([0, SY + 0.2, 12.6], [0, SY + 0.1, 11.2], sh.a, sh.b, t); tg = [0, SY - 0.2, 0]; fov = 44; break;
      case 'nod': p = lin([-0.4, 0.9, 2.9], [-0.1, 1.0, 2.5], sh.a, sh.b, t); tg = [0.1, 1.3, 0]; fov = 52; break;
      case 'roll': { const kk = smooth((t - (WS(11, 4) - 0.1)) / 1.2); p = lin([-1.0, 0.75, 3.6], [1.0, 1.5, 3.2], 0, 1, kk); tg = lin([0.3, 0.55, 0], [2.4, 0.9, -6.5], 0, 1, kk); fov = lerp(54, 50, kk); break; }
      case 'carry': p = lin([0.15, 1.1, 4.2], [0.3, 1.2, 3.8], sh.a, sh.b, t); tg = [0.15, 0.85, 0]; fov = 54; break;
      case 'drop': p = lin([0.15, 5.4, 2.2], [0, 5.0, 2.0], 0, 1, clamp((t - sh.a) / 0.7)); tg = [-0.1, 0, 0.1]; fov = 52; break;
    }
    return { p, t: tg, up, fov };
  }
  // ------------------------------------------------------------ 2D karakterlerin 3D'ye oturtulması
  const _v = new THREE.Vector3(), _w = new THREE.Vector3();
  function proj(x, y, z) { _v.set(x, y, z).project(camera); const dist = camera.position.distanceTo(_w.set(x, y, z)); return { x: (_v.x * 0.5 + 0.5) * W_, y: (1 - (_v.y * 0.5 + 0.5)) * H_, ppm: H_ / (2 * dist * Math.tan(camera.fov * PI / 360)), vis: _v.z < 1 && Math.abs(_v.x) < 1.6 }; }
  // reach: [['L'|'R', [x,y,z]], ...] dünya noktasına IK ile uzanır
  const place = (ch, floor, pose, extra = {}) => {
    const q = proj(floor[0], floor[1], floor[2]);
    if (!q.vis) { ch.root.style.display = 'none'; return; } ch.root.style.display = '';
    const sc = q.ppm / UPM * (extra.k ?? 1), P = { ...pose, x: q.x, y: q.y, scale: sc, flip: extra.flip };
    for (const [sd, pt] of extra.reach || []) { const r = proj(pt[0], pt[1], pt[2]); const lx = (r.x - q.x) / sc * (extra.flip ? -1 : 1), ly = (r.y - q.y) / sc; P['arm' + sd] = ikArm(ch.c, sd === 'L' ? -1 : 1, lx, ly); }
    ch.setPose(P);
  };
  const hideAll = () => { for (const c of [tey, riz, ...animals]) c.root.style.display = 'none'; };
  const listenP = (t, seed) => ({ blink: blink(t, seed), t });

  // ------------------------------------------------------------ poz üreticileri
  function teyfikPose(t, sh) {
    const tk = talk(WORDS.T, t), base = { ...listenP(t, 3), talk: tk, hipL: [3, 2], hipR: [-3, 2], armL: [10, 8], armR: [10, 8], handL: 'relaxed', handR: 'relaxed' };
    const id = sh.id, lt = t - sh.a;
    if (id === 'hookTop') { const q = ease(0, 0.25, t); return { ...base, expr: exprAt([[0, 'surprised'], [0.9, 'horror']], t), armL: [lerp(60, 85, q), 60], armR: [lerp(50, 70, q), 55], handL: 'open', handR: 'open', yaw: 0.6, look: [1, 0.5], bob: -6 * Math.exp(-t * 4), squash: -0.04 * Math.exp(-t * 6) }; }
    if (id === 'hook2') { const q = ease(sh.a, sh.a + 0.2, t); return { ...base, expr: exprAt([[0, 'horror'], [E(0) - 0.5, 'surprised']], t), handR: 'point', handL: 'open', armL: [lerp(85, 40, q), 40], yaw: 0.5, look: [0.5, 0.8], sweat: true, tilt: 4 * q }; }
    if (id === 'sec1') return { ...base, expr: exprAt([[0, 'curious'], [WS(1, 6), 'surprised']], lt), armL: [16, 30], armR: [12, 70], handR: 'fist', tilt: 3, look: [1, 0.6], yaw: 0.4 };
    if (id === 'tclose') { const p = ease(WS(2, 0) - 0.1, WS(2, 0) + 0.2, t); return { ...base, expr: exprAt([[0, 'surprised'], [WS(2, 1), 'curious']], lt), armL: [lerp(18, 40, p), lerp(30, 125, p)], handL: 'point', armR: [12, 12], tilt: 6 * p, yaw: -0.3, look: [1, 0], browPunch: 5 * Math.sin(lt * 3) }; }
    if (id === 'lift') {
      const eff = clamp((t - WS(4, 4)) / 0.5), str = Math.sin(lt * 14) * 0.5 * eff;
      return { ...base, expr: exprAt([[0, 'happy'], [WS(4, 4), 'horror']], lt), handR: 'fist', handL: 'fist', armL: [34, 118], lean: 14 * Math.min(1, eff * 2), squash: 0.06 * eff + 0.02 * str, sweat: eff > 0.3, tilt: -3 * eff + str, yaw: 0.3, look: [1, 0.3] };
    }
    if (id === 'think') return { ...base, expr: exprAt([[0, 'curious'], [WS(6, 4), 'suspicious']], lt), armR: [38, 128], handR: 'fist', armL: [32, 100], handL: 'fist', tilt: 6, yaw: 0.5, look: [1, 0] };
    if (id === 'circ') return { ...base, expr: exprAt([[0, 'suspicious']], lt), handR: 'open', armR: [60, 40], tilt: 3, yaw: 0.3, look: [1, 0.8] };
    if (id === 'draw') {
      const a = (t - WS(8, 0)) / (WE(8, 3) - WS(8, 0)), c = clamp(a), ph = c * 3, seg = Math.min(2, Math.floor(ph)), u = ph - seg;
      const V = [[-30, -330], [40, -330], [5, -400]], P0 = V[seg], P1 = V[(seg + 1) % 3], px = lerp(P0[0], P1[0], u) + 80, py = lerp(P0[1], P1[1], u) + 20;
      const ar = ikArm(CFG_T, -1, px - 100, py + 10), ar2 = ikArm(CFG_T, 1, px + 20, py + 10);
      return { ...base, expr: exprAt([[0, 'curious'], [WS(8, 3), 'happy']], lt), armL: ar, armR: ar2, handL: 'point', handR: 'point', tilt: 3, yaw: -0.2 };
    }
    if (id === 'nod') { const q = ease(WS(10, 2) - 0.1, WS(10, 2) + 0.2, t); const nd = Math.sin(lt * 9) * 5 * ease(WS(10, 0), WS(10, 2), t) * (1 - ease(E(10), E(10) + 0.5, t)); return { ...base, expr: exprAt([[0, 'curious'], [WS(10, 2), 'understood']], lt), armR: [lerp(10, 34, q), lerp(8, 30, q)], armL: [lerp(10, 38, q), lerp(8, 24, q)], handL: 'palm', handR: 'palm', headDy: nd, tilt: 4 * q, yaw: 0.2 }; }
    if (id === 'carry') { const q = ease(WS(12, 4) - 0.1, WS(12, 4) + 0.2, t); return { ...base, expr: exprAt([[0, 'happy'], [WS(12, 4), 'suspicious']], lt), armR: [lerp(12, 40, q), lerp(8, 70, q)], handR: 'fist', armL: [lerp(10, 60, q), lerp(10, 90, q)], handL: 'fist', tilt: 3 * q, yaw: 0.3, look: [1, 0.2] }; }
    if (id === 'drop') { const q = ease(sh.a, sh.a + 0.25, t), r = ease(TPAT - 0.1, TPAT + 0.1, t); return { ...base, expr: exprAt([[0, 'suspicious'], [TPAT - 0.05, 'surprised'], [TPAT + 0.5, 'horror']], t - sh.a), armL: [lerp(70, 20, q), lerp(60, 20, q)], handL: 'open', armR: [lerp(12, 10, r), lerp(8, 12, r)], handR: 'open', yaw: 0.6, look: [1, 0.5], squash: 0.05 * Math.exp(-Math.max(0, t - TPAT) * 6) * Math.cos(Math.max(0, t - TPAT) * 30) }; }
    return { ...base, expr: EXPR.normal };
  }
  const CFG_T = tey.c;
  function rizaPose(t, sh) {
    const tk = talk(WORDS.K, t), base = { ...listenP(t, 9), talk: tk, hipL: [2, 2], hipR: [-2, 2], armL: [14, 10], armR: [12, 12], handL: 'relaxed', handR: 'relaxed', toolRot: 20 }, id = sh.id, lt = t - sh.a;
    const sw = Math.sin(lt * 4) * 0.5 + 0.5;
    if (id === 'hook2') return { ...base, tool: true };
    if (id === 'sec1') { const q = ease(WS(1, 0) - 0.1, WS(1, 0) + 0.3, t); return { ...base, expr: exprAt([[0, 'calm'], [WS(1, 6), 'happy']], lt), armL: [lerp(14, 70, q), lerp(10, 40, q)], handL: 'point', armR: [12, 24], tool: true, toolRot: 10, bob: -2 * Math.abs(Math.sin(lt * 6)) * q }; }
    if (id === 'sec2') return { ...base, expr: exprAt([[0, 'calm'], [WS(3, 5), 'happy']], lt), armL: [70, 40 + 10 * sw], handL: 'point', armR: [14, 40], tool: true, toolRot: 10 };
    if (id === 'hit') {
      const sw2 = ease(TIN - 0.28, TIN, t) * (1 - ease(TIN, TIN + 0.25, t)), pre = ease(WS(5, 0), TIN - 0.28, t);
      return { ...base, expr: exprAt([[0, 'happy']], lt), armR: [lerp(18, 130, pre) - 70 * sw2, lerp(12, 20, pre) + 10 * sw2], handR: 'fist', toolRot: lerp(24, 150, pre) - 140 * sw2 + 40 * sw2, armL: [20, 30], handL: 'open', lean: -3 * sw2 + 2 * pre, squash: 0.04 * sw2, tool: true };
    }
    if (id === 'circ') { const q = ease(WS(7, 0) - 0.1, WS(7, 0) + 0.3, t); return { ...base, expr: exprAt([[0, 'calm'], [WS(7, 8), 'happy']], lt), armL: [lerp(14, 74, q), lerp(10, 44, q)], handL: 'point', armR: [12, 20], tool: true, toolRot: 10 }; }
    if (id === 'three') return { ...base, expr: exprAt([[0, 'calm'], [WS(9, 6), 'suspicious']], lt), armL: [60 + 14 * Math.sin(lt * 5), 40], handL: 'open', tool: true, toolRot: 10 };
    if (id === 'roll') { const ps = ease(S(11) - 0.1, S(11) + 0.35, t) * (1 - ease(S(11) + 0.35, S(11) + 0.7, t)); return { ...base, expr: exprAt([[0, 'happy']], lt), armR: [lerp(14, 78, ps), lerp(12, 40, ps)], handR: 'fist', toolRot: lerp(24, 100, ps), armL: [lerp(20, 50, sw * 0.5), 40], handL: 'open', lean: 6 * ps, tool: true }; }
    return { ...base, expr: EXPR.calm };
  }
  // halay (120 BPM, 2 sn'lik 4 vuruşluk döngü): iki adım sağa, vurma, iki adım sola, omuz sallama. GÜM'de 3 kare donar.
  const danceT = (t) => { for (const g of GUMS) if (t >= g && t < g + 0.1) return g; return t - (GUMS.some((g) => t >= g + 0.1) ? 0.1 : 0) * 1; };
  function halayPose(i, t) {
    const dt = danceT(t) + 0.0, c = (dt % 2) / 2, beat = Math.floor(dt / 0.5) % 4, bf = (dt % 0.5) / 0.5, th = 2 * PI * dt;
    const sx = 12 * Math.sin(2 * PI * c), up = Math.abs(Math.sin(2 * PI * dt * 2)) * 8, hit = beat === 2 && bf < 0.25 ? 0.1 : 0, ph = 2 * PI * dt * 2 + i * 0.4;
    return { t: dt, x0: sx, air: up, squash: hit, hipL: [18 * Math.sin(ph) * (beat === 2 ? 0.3 : 1), 14 * Math.max(0, Math.sin(ph + 1.4))], hipR: [-18 * Math.sin(ph) * (beat === 2 ? 0.3 : 1), 14 * Math.max(0, -Math.sin(ph + 1.4))], armL: [i === 0 ? 125 + 25 * Math.sin(th * 2) : 62, i === 0 ? 40 : 34], armR: [62, 30], handL: 'relaxed', handR: 'relaxed', expr: EXPR.happy, talk: 0.3 + 0.3 * Math.abs(Math.sin(th * 2)), earBounce: Math.sin(ph), tilt: 6 * Math.sin(2 * PI * c * 2) * (beat === 3 ? 1.6 : 1), tailAmt: 1.2, blink: blink(t, i + 2), bob: -(beat === 3 ? 5 * Math.sin(th * 4) : 0) };
  }
  const dancers = (t, z, xs, k) => animals.forEach((a, i) => { const q = halayPose(i, t); place(a, [xs[i] + q.x0 * 0.006, 0.16, z], q, { k }); if (i === 0 && a.parts.wL) { const wl = a.parts.wL; mendil.setAttribute('transform', `translate(${wl[0] - 18} ${wl[1] - 8}) rotate(${(t * 360 * 1.5) % 360})`); } });

  // ------------------------------------------------------------ dünya durumu
  const EV = []; EV.push(['gum', GUM0], ['gum', TPAT], ['tin', TIN]);
  for (const l of LABELS) EV.push(['pop', l[0]]); for (const w of WIPES) EV.push(['wipe', w]); EV.push(['end', END_CARD]);
  EV.push(['lift', WS(4, 4) + 0.5], ['tick', WS(9, 3)], ['tick', WS(9, 3) + 0.4], ['cross', WS(9, 1)], ['roll', S(11) + 0.3]);
  // kare kapak sokaktaki delikten düşer (u: sn; GÜM u=0.66)
  function fallSq(lid, u) {
    const tl = (PI / 180) * 80 * ease(0.2, 0.56, u), y = u < 0.5 ? 0.32 - 0.5 * ease(0.2, 0.5, u) : -0.18 - 14 * (u - 0.5) ** 2;
    lid.position.set(0, y, 0); lid.rotation.set(0, 0, 0); lid.rotation.order = 'YXZ'; lid.rotation.y = PI / 4 + 0.5 * (1 - ease(0, 0.25, u)); lid.rotation.x = tl; lid.visible = u < 0.85 && u > -0.5;
  }
  // kesit sahnesinde kapak: pass=true ise açı büyür ve delikten geçer; değilse eğilir ve yuvada kalır
  function secLid(col, u, pass, rot0 = 0) {
    const lg = col.lid; let th, y = -0.07;
    if (pass) { th = (PI / 180) * 80 * ease(0, 0.85, u); y = -0.07 - 6 * Math.max(0, u - 0.4) ** 2; } else { th = 0.3 * Math.sin(PI * clamp(u / 1.3)) * (u < 1.3 ? 1 : 0) + rot0; y = -0.07 + 0.03 * Math.sin(PI * clamp(u / 1.3)); }
    lg.position.set(col.cx, y, 0); lg.rotation.z = th; lg.visible = y > -4.2; return th;
  }
  const resetSec = () => world.cols.forEach((c) => { c.lid.position.set(c.cx, -0.07, 0); c.lid.rotation.z = 0; c.lid.visible = false; c.icon.visible = false; });
  const lerpTo = (a, b, k) => a + (b - a) * clamp(k);

  function renderAt(tIn) {
    const tReal = Math.min(Math.max(tIn, 0), TOTAL), inCard = tReal >= END_CARD, tr = inCard ? 0 : tReal, COVER = params.get('cover') === '1';
    const t = (() => { for (const g of GUMS) if (tr >= g && tr < g + 0.1) return g; return tr; })();   // GÜM sonrası 3 kare donma (dünya + karakterler)
    const sh = shotOf(tr), shT = shotOf(t);
    hideAll(); resetSec();
    // ---- görünürlükler
    const secShot = ['sec1', 'sec2', 'three'].includes(sh.id) || (sh.id === 'circ' && tr >= WS(7, 4) - 0.1);
    for (const l of [world.lidSq, world.lidRd, world.lidBig, world.lidRoll, world.rx3]) l.visible = false;
    world.arrowRed.visible = world.arrowOr.visible = world.arrowBlue.visible = false; world.dust.material.opacity = 0;
    let dimTxt = '', dimY = 0;
    // ---- şekil/kapaklar
    const id = sh.id;
    if (id === 'hookTop' || id === 'hook2') { fallSq(world.lidSq, t + 0.30); }
    if (id === 'drop') { fallSq(world.lidSq, t - (TPAT - 0.66)); }
    for (const g of GUMS) { const q = t - g; if (q >= 0 && q < 0.5) { world.dust.position.set(0, 0.02, 0); world.dust.scale.setScalar(1 + q * 4); world.dust.material.opacity = 0.7 * (1 - q / 0.5); } }
    if (id === 'lift') {
      const eff = clamp((t - WS(4, 4)) / 0.5), lf = 0.07 * Math.max(0, Math.sin(clamp((t - WS(4, 4) - 0.05) / 0.45) * PI)) ** 0.8 * (eff > 0 ? 1 : 0), shk = 0.012 * Math.sin(t * 40) * (lf > 0 ? 1 : 0);
      world.lidBig.visible = true; world.lidBig.rotation.set(PI / 2 - 0.14, 0, 0); world.lidBig.position.set(0.58 + shk, 0.5 * Math.cos(0.14) + 0.03 + lf, 0.25);
    }
    if (id === 'hit') { world.lidRd.visible = true; world.lidRd.rotation.set(PI / 2, 0, 0); const j = Math.exp(-Math.max(0, t - TIN) * 12) * Math.sin((t - TIN) * 60) * 0.012; world.lidRd.position.set(0.6 + j, LID_RD / 2 + 0.025, 0.1); }
    if (id === 'circ' && !secShot) {
      world.lidRd.visible = true; const a = t * 1.8; world.lidRd.position.set(CIRC_X, 0.075, 0); world.lidRd.rotation.set(0.12 * Math.sin(t * 3), a, 0.12 * Math.cos(t * 3));
      world.arrowOr.visible = true; world.arrowOr.userData.set(LID_RD); world.arrowOr.position.set(CIRC_X, 0.15, 0); world.arrowOr.rotation.set(0, -a * 1.0 - 0.6, 0);
      dimTxt = '0,66 m'; dimY = 0;
    }
    if (id === 'draw') { const k = outBack((t - WS(8, 3) + 0.05) / 0.35, 2); world.rx3.visible = t > WS(8, 3) - 0.05; world.rx3.rotation.order = 'XYZ'; world.rx3.rotation.set(PI / 2, t * 1.2, 0); world.rx3.position.set(0.7, 1.15, 0.2); world.rx3.scale.setScalar(Math.max(0.01, 0.85 * k)); }
    if (id === 'roll') {
      const k = clamp((t - (S(11) + 0.3)) / 1.9), x = lerp(-0.1, 2.9, k * (2 - k) * 0.9 + k * 0.1);
      world.lidRoll.visible = true; world.lidRoll.rotation.order = 'ZXY'; world.lidRoll.rotation.set(PI / 2, 0, 0); world.lidRoll.rotation.z = 0; const g = world.lidRoll; g.rotation.set(0, 0, 0); g.rotation.x = PI / 2; g.rotation.y = 0; g.rotation.order = 'YXZ'; g.rotation.z = 0; g.position.set(x, LID_RD / 2 + 0.025, 0.05); g.rotation.y = -(x + 0.1) / (LID_RD / 2);
      g.rotation.set(PI / 2, 0, 0); g.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), -(x + 0.1) / (LID_RD / 2));
    }
    if (id === 'carry') { world.lidSq.visible = true; world.lidSq.rotation.set(PI / 2, 0.0, 0); world.lidSq.rotation.order = 'YXZ'; world.lidSq.rotation.y = 0.35; world.lidSq.rotation.x = PI / 2 - 0.12; world.lidSq.position.set(0.62, LID_SQ / 2 + 0.03, 0.2); }
    // ---- kesit sahnesi
    if (secShot) {
      const c0 = world.cols[0], c1 = world.cols[1], c2 = world.cols[2];
      if (id === 'sec1') {
        const u = Math.max(0, (t - WS(1, 6) + 0.1) * 0.55), th = secLid(c0, u, true); world.arrowRed.visible = t > WS(1, 2) - 0.05; world.arrowOr.visible = t > WS(1, 3) - 0.05;
        const ph = outBack((t - WS(1, 2)) / 0.3, 1.6); world.arrowRed.userData.set(LID_DIAG * Math.min(1, ph)); world.arrowRed.position.set(c0.cx, 0.24 + c0.lid.position.y, 0.5); world.arrowRed.rotation.z = th;
        world.arrowOr.userData.set(LID_SQ * Math.min(1, outBack((t - WS(1, 3)) / 0.3, 1.6))); world.arrowOr.position.set(c0.cx, 0.52, 0.5); world.arrowOr.rotation.z = 0;
      } else if (id === 'sec2') {
        const u = Math.max(0, (t - WS(3, 6) + 0.1) * 0.9), th = secLid(c0, u, true);
        world.arrowRed.visible = true; world.arrowOr.visible = true; world.arrowRed.userData.set(LID_DIAG * Math.min(1, outBack((t - WS(3, 2)) / 0.35, 1.6))); world.arrowRed.position.set(c0.cx, 0.24 + c0.lid.position.y, 0.5); world.arrowRed.rotation.z = th;
        world.arrowOr.userData.set(LID_SQ * Math.min(1, outBack((t - WS(3, 0)) / 0.35, 1.6))); world.arrowOr.position.set(c0.cx, 0.55, 0.5);
      } else if (id === 'circ') {
        const u = Math.max(0, t - WS(7, 5)), th = secLid(c1, u, false); c1.lid.visible = true; world.arrowBlue.visible = true; world.arrowBlue.userData.set(LID_RD); world.arrowBlue.position.set(c1.cx, 0.28 + c1.lid.position.y, 0.5); world.arrowBlue.rotation.z = th;
      } else if (id === 'three') {
        const T0 = WS(9, 0) - 0.05;
        for (const c of world.cols) { c.icon.visible = true; c.icon.rotation.order = 'XYZ'; c.icon.rotation.set(PI / 2, (t - T0) * 1.5, 0); c.icon.position.y = 1.5; }
        secLid(c0, Math.max(0, (t - WS(9, 1) + 0.15) * 0.9), true); secLid(c1, Math.max(0, (t - WS(9, 1) + 0.15) * 0.9), false); secLid(c2, Math.max(0, (t - WS(9, 1) + 0.15) * 0.9), false);
        c0.lid.visible = c0.lid.position.y > -4.2;
      }
    }
    // ---- görünürlük: sokak/ kesit sahne dünyada ayrı konumda, kamera hangisine bakıyorsa o görünür
    // ---- kamera
    const c = camFor(t, shT); camera.fov = c.fov; camera.up.set(...c.up); camera.updateProjectionMatrix();
    let shk = 0; for (const g of GUMS) { const q = tr - g; if (q >= 0 && q < 0.4) shk = Math.max(shk, 0.16 * (1 - q / 0.4)); } { const q = tr - TIN; if (q >= 0 && q < 0.25) shk = Math.max(shk, 0.04 * (1 - q / 0.25)); }
    const sx = shk * Math.sin(tr * 90), sy = shk * Math.cos(tr * 77);
    camera.position.set(c.p[0] + sx, c.p[1] + sy, c.p[2]); camera.lookAt(c.t[0] + sx, c.t[1] + sy, c.t[2]); camera.setViewOffset(W_, H_, 0, 150, W_, H_); camera.updateMatrixWorld();
    world.sun.position.set(c.t[0] - 6, c.t[1] + 6, c.t[2] + 9); world.sun.target.position.set(...c.t); world.sun.target.updateMatrixWorld();
    // ---- 2D karakterler
    svg.style.filter = 'drop-shadow(-3px -2px 0 rgba(255,170,110,.35))';
    const TP = () => teyfikPose(t, sh), RP = () => rizaPose(t, sh);
    switch (id) {
      case 'hookTop': place(tey, [-0.78, 0, 0.5], TP(), { k: 1.0, flip: true }); break;
      case 'hook2': place(tey, [-0.5, 0, 0.5], TP(), { k: 1, flip: true }); dancers(t, -6.5, [0.9, 1.6, 2.3], 1.8); break;
      case 'sec1': place(tey, [-CS - 0.85, SY, 0.45], TP(), { k: 1 }); place(riz, [-CS + 0.62, SY, 0.45], RP(), { k: 1, flip: true }); break;
      case 'tclose': place(tey, [0.0, 0, 0.3], TP(), { k: 1 }); break;
      case 'sec2': place(riz, [-CS + 0.62, SY, 0.45], RP(), { k: 1, flip: true }); break;
      case 'lift': place(tey, [-0.12, 0, 0.1], TP(), { k: 1, reach: [['R', [0.58 - 0.5 + 0.0, 1.0 + 0.02, 0.28]]] }); break;
      case 'hit': place(riz, [-0.25, 0, 0.1], RP(), { k: 1 }); break;
      case 'think': place(tey, [-0.25, 0, 0], TP(), { k: 1 }); break;
      case 'circ': if (secShot) place(riz, [0.88, SY, 0.45], RP(), { k: 1, flip: true }); else { place(riz, [CIRC_X - 0.95, 0, 0.45], RP(), { k: 1 }); place(tey, [CIRC_X + 1.0, 0, 0.45], TP(), { k: 1, flip: true }); } break;
      case 'draw': place(tey, [-0.3, 0, 0], TP(), { k: 1 }); break;
      case 'three': place(riz, [2.05, SY, 0.45], RP(), { k: 1, flip: true }); place(tey, [-2.05, SY, 0.45], teyfikPose(t, { id: 'circ', a: sh.a }), { k: 1 }); break;
      case 'nod': place(tey, [0.1, 0, 0], TP(), { k: 1 }); break;
      case 'roll': place(riz, [-0.75, 0, 0.1], RP(), { k: 1 }); if (tr > WS(11, 4) - 0.3) dancers(t, -6.5, [1.2, 1.95, 2.7], 1.7); break;
      case 'carry': place(tey, [-0.45, 0, 0.1], TP(), { k: 1 }); dancers(t, -7, [1.0, 1.7, 2.4], 1.8); break;
      case 'drop': place(tey, [-0.78, 0, 0.5], TP(), { k: 1, flip: true }); break;
    }
    // ---- 2B yazı katmanı
    let lab = null; if (COVER) lab = [0, 9, 'KARE KAPAK DÜŞTÜ!', '#ffd23f', 1, 1];
    if (!COVER) for (const [a, b, txt, col] of LABELS) if (tr >= a && tr < b) lab = [a, b, txt, col, tr - a, b - tr];
    if (lab) { const pop = outBack(clamp(lab[4] / 0.22), 1.7), fade = clamp(lab[5] / 0.15); chip.textContent = lab[2]; chip.style.setProperty('--c', lab[3]); chip.style.setProperty('--s', (0.6 + 0.4 * pop).toFixed(3)); chip.style.setProperty('--o', Math.min(1, clamp(lab[4] / 0.1) * fade).toFixed(3)); chip.style.fontSize = lab[2].length > 20 ? '50px' : '60px'; } else chip.style.setProperty('--o', 0);
    if (COVER) { sub.innerHTML = ''; chip.style.fontSize = '78px'; chip.style.top = '250px'; } else setSub(tr);
    let fxOn = null; if (!COVER) for (const f of FX) if (tr >= f[0] && tr < f[1]) fxOn = f;
    if (fxOn) { const lt = tr - fxOn[0], d = fxOn[1] - fxOn[0], pop = outBack(clamp(lt / 0.16), 2.2), fade = clamp((d - lt) / 0.14); fx.textContent = fxOn[2]; fx.style.color = fxOn[3]; fx.style.top = fxOn[5] + 'px'; fx.style.setProperty('--r', fxOn[4]); fx.style.setProperty('--s', (0.5 + 0.5 * pop).toFixed(3)); fx.style.setProperty('--o', fade.toFixed(3)); } else fx.style.setProperty('--o', 0);
    // ölçü yazısı (sokak daire sahnesi)
    if (dimTxt) { const q = proj(CIRC_X, 0.2, 0.55); dimLab.textContent = dimTxt; dimLab.style.top = (q.y + 150) + 'px'; dimLab.style.opacity = 1; } else dimLab.style.opacity = 0;
    // sütun etiketleri ve işaretler
    names.forEach((n, i) => { const on = id === 'three' && tr > WS(9, 0) - 0.05; n.style.opacity = on ? 1 : 0; if (on) { const q = proj(world.cols[i].cx, SY - 0.45, 0.5); n.style.left = q.x + 'px'; n.style.top = q.y + 'px'; } });
    marks.forEach((m, i) => { const t0 = i === 0 ? WS(9, 1) + 0.55 : WS(9, 3) + (i - 1) * 0.4 + 0.1, on = id === 'three' && tr > t0; m.style.opacity = on ? Math.min(1, (tr - t0) / 0.1) : 0; if (on) { const q = proj(world.cols[i].cx, SY - 1.5, 0.5); m.style.left = q.x + 'px'; m.style.top = (q.y - 80) + 'px'; m.textContent = i === 0 ? '✖' : '✔'; m.style.color = i === 0 ? '#ff5252' : '#6fe39a'; m.style.transform = `scale(${(0.6 + 0.4 * outBack(clamp((tr - t0) / 0.25), 2)).toFixed(3)})`; } });
    { let wp = -1; for (const w of WIPES) { const k = (tr - (w - 0.13)) / 0.26; if (k >= 0 && k <= 1) wp = k; } if (wp < 0 || COVER) wipe.style.opacity = 0; else { wipe.style.opacity = 1; wipe.style.transform = `translateX(${(-1080 + 2160 * wp).toFixed(1)}px)`; } }
    if (inCard) {
      card.style.display = 'block'; const lt = tReal - END_CARD, a = clamp(lt / 0.18); const tl = TOTAL - 1 / 30 - tReal; card.style.opacity = tl < LOOP_FADE ? clamp(tl / LOOP_FADE).toFixed(3) : 1;
      card.querySelector('.q').style.transform = `scale(${0.85 + 0.15 * outBack(a, 1.5)})`;
      for (const bid of ['b1', 'b2']) { const e = document.getElementById(bid); const k = outBack(clamp((lt - (bid === 'b1' ? 0.35 : 0.5)) / 0.3), 1.6); e.style.transform = `scale(${k.toFixed(3)})`; }
      document.getElementById('cuser').style.opacity = clamp((lt - 1.0) / 0.3);
      const th = ease(1.35, 1.6, lt), thr = clamp((lt - 1.55) / 0.8);
      cardCat.setPose({ x: 230, y: 1850, scale: 1.45, t: lt, expr: EXPR.happy, talk: 0.4 * Math.abs(Math.sin(lt * 14)), armL: [lerp(10, 150, th) - 80 * ease(1.55, 1.7, lt), 40], armR: [24, 16], handL: 'open', handR: 'relaxed', bob: -4 * Math.abs(Math.sin(lt * 6)), blink: blink(lt, 5), tailAmt: 1.2 });
      const wl = cardCat.parts.wL; if (lt < 1.55 && wl) { cardMendil.style.display = ''; cardMendil.setAttribute('transform', `translate(${230 + wl[0] * 1.45} ${1850 + wl[1] * 1.45}) scale(1.45) rotate(${(lt * 400) % 360})`); }
      else if (thr > 0 && thr < 1) { cardMendil.style.display = ''; const s = lerp(1.6, 9, thr * thr); cardMendil.setAttribute('transform', `translate(${lerp(240, 560, thr)} ${lerp(1500, 920, thr)}) scale(${s.toFixed(2)}) rotate(${(thr * 900).toFixed(0)})`); cardMendil.style.opacity = 1 - clamp((thr - 0.8) / 0.2); } else cardMendil.style.display = 'none';
    } else { card.style.display = 'none'; cardMendil.style.display = 'none'; }
    renderer.render(scene, camera);
  }
  // ---- 2D bağlantı testi: filmdeki gerçek kareler (0 ve her 5. kare), her görünen karakterde
  window.__conn2d = () => {
    const viol = []; let frames = 0, checks = 0;
    for (let f = 0; f < END_CARD * 30; f += 5) { renderAt(f / 30); frames++; for (const [n, ch] of [['Teyfik', tey], ['Rıza', riz], ['Kedi', animals[0]], ['Eşek', animals[1]], ['Köpek', animals[2]]]) { if (ch.root.style.display === 'none') continue; const r = connCheck(ch); checks += r.checks; if (r.viol) viol.push(`kare ${f} ${n}: ${r.msgs.join(', ')}`); } }
    renderAt(0); frames++;
    return { frames, checks, viol };
  };
  window.__renderAt = renderAt; window.__total = TOTAL; window.__END_CARD = END_CARD; window.__EV = EV; window.__anchors = { GUM0, TPAT, TIN, END_CARD };
  renderAt(0); window.__ready = true; void PAL; void HOLE_SQ; void OPEN_RD; void D2R; void lerpTo;
}
