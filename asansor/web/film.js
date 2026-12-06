// "Asansör halatı koparsa düşer misin?" — Teyfik (soran) + Bakımcı Ayten Usta (bilen). Her kare t'nin saf fonksiyonu: window.__renderAt(t)
import * as THREE from 'three';
import { Teyfik } from '../../pagoda/karakter/teyfik.js';
import { ANIMS } from '../../pagoda/karakter/anim.js';
import { Ayten } from '../karakter/ayten.js';
import { buildWorld, LV, PAL, CABTOP } from './world.js';
import { track, blinkAmount, clamp, smooth, outBack, EXPR, mixExpr, exprAt, talkAt, part, toon } from '../../pagoda/karakter/rig.js';

const W_ = 1080, H_ = 1920;
const LINES = await (await fetch('/asansor/timeline_lines.json')).json();
const S = (i) => LINES[i].start, E = (i) => LINES[i].end, WS = (i, k) => LINES[i].words[k].s, WE = (i, k) => LINES[i].words[k].e;
const NL = LINES.length - 1;
const WORDS = { T: LINES.filter((l) => l.sp === 'T').flatMap((l) => l.words), A: LINES.filter((l) => l.sp === 'A').flatMap((l) => l.words) };
const TOTAL = 40.0, LOOP_FADE = 0.55, END_CARD = Math.min(TOTAL - 3.2, Math.ceil((E(NL) + 1.3) * 10) / 10);
await document.fonts.load('700 96px Pop');
const PI = Math.PI, lerp = (a, b, k) => a + (b - a) * k;
const ease = (a, b, t) => smooth((t - a) / (b - a));
const fk = (...a) => ({ fk: a }); const IK = (x, y, z, pole, wrist) => ({ ik: [x, y, z], pole, wrist });
const X = (n, w = 1) => (w === 1 ? EXPR[n] : mixExpr([[n, w], ['neutral', 1 - w]]));
const wToL = (rotY, pos, wp) => { const d = [wp[0] - pos[0], wp[1] - pos[1], wp[2] - pos[2]]; const c = Math.cos(-rotY), s = Math.sin(-rotY); return [d[0] * c + d[2] * s, d[1], -d[0] * s + d[2] * c]; };
const gaze = (rotY, pos, wp, hy = 0.8) => { const l = wToL(rotY, pos, [wp[0], wp[1] - hy + pos[1], wp[2]]); return [clamp(Math.atan2(l[0], l[2]), -0.85, 0.85), clamp(-Math.atan2(l[1], Math.hypot(l[0], l[2])), -0.4, 0.4)]; };
const listen = (t, seed) => ({ blink: blinkAmount(t, seed), nod: 0.04 * Math.sin(t * 3.1 + seed) });
const integ = (f, a, b, dt = 0.02) => { let s = 0; for (let x = a; x < b; x += dt) s += f(x + dt / 2) * Math.min(dt, b - x); return s; };

// ------------------------------------------------------------ zaman çapaları
const tK = Math.min(WE(0, 1) + 0.12, WS(0, 2) - 0.08);                    // KÜT (hook)
const H_Y0 = 7.9, H_FT = 0.4, H_TB = tK - 0.1, H_TAU = H_TB - H_FT, H_G = 1.9 / (0.5 * H_TAU * H_TAU + 0.06 * H_TAU);
const B0 = S(1) - 0.05, C0 = S(2) - 0.05, D0 = S(3) - 0.05, E0 = S(4) - 0.05, F0 = S(5) - 0.05, G0 = S(6) - 0.05, H0 = S(7) - 0.05, I0 = S(8) - 0.05, J0 = S(9) - 0.05,
  K0 = S(10) - 0.05, L0 = S(11) - 0.05, M0 = S(12) - 0.05, N0 = S(13) - 0.05;
const T2s = WS(2, 0) + 0.12, T2i = E(2) - 0.05, RW0 = T2i + 0.3, RW1 = S(3) - 0.04;
const T3s = WS(3, 3) - 0.05, T3i = S(4) - 0.18;
const T8s = I0 + 0.02, TPAT = E(NL) + 0.32;
const OWN_Y0 = 1.3, OWN_TOP = 3.6, PIT_Y = 0.55, REW_Y = 3.4, REW_TOP = 4.2;
const GOVLOCK = WS(7, 9) - 0.02;
const v8 = (t) => 1.7 * ease(I0, WS(8, 3), t) * (1 - ease(WS(8, 4), WS(8, 8) + 0.1, t));
const D8 = integ(v8, I0, S(9));
const govW = (t) => (t >= GOVLOCK + 0.18 ? 0 : (t < H0 ? 1.4 : lerp(1.4, 9, (ease(WS(7, 5) - 0.1, WS(7, 6) + 0.5, t)) ** 1.5) * (1 - ease(GOVLOCK, GOVLOCK + 0.18, t))));
const GOV_TOT = integ(govW, 0, TOTAL, 0.025);

export function startFilm(renderer, params) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, W_ / H_, 0.1, 400);
  const world = buildWorld(scene);
  const tey = new Teyfik(), ayt = new Ayten(); scene.add(tey.group, ayt.group);
  const fill = new THREE.DirectionalLight(0xfff4e6, 0.7); scene.add(fill, fill.target);
  const csT = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), new THREE.MeshBasicMaterial({ color: 0x3a2a18, transparent: true, opacity: 0.3, depthWrite: false })); csT.rotation.x = -PI / 2; scene.add(csT);
  const csA = csT.clone(); scene.add(csA);
  // makro oklar (kama/ped rayı iki yandan sıkar)
  const arrows = []; for (const s of [1, -1]) { const a = new THREE.Group(); const sh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.02), new THREE.MeshBasicMaterial({ color: 0x7ee7ff, depthTest: false })); sh.position.x = 0.1; const hd = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 3), new THREE.MeshBasicMaterial({ color: 0x7ee7ff, depthTest: false })); hd.rotation.z = PI / 2; hd.position.x = -0.02; sh.renderOrder = hd.renderOrder = 9; a.add(sh, hd); a.visible = false; scene.add(a); arrows.push({ a, s }); }
  // ter damlası (Teyfik)
  const sweat = []; for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 5), new THREE.MeshBasicMaterial({ color: 0x8fd3ff })); d.scale.y = 1.4; tey.rig.head.add(d); sweat.push(d); }

  // ------------------------------------------------------------ yazı katmanı
  const ov = document.getElementById('ov'), chip = document.getElementById('chip'), sub = document.getElementById('sub'), card = document.getElementById('card'), sig = document.getElementById('sig'), fx = document.getElementById('fx'), tint = document.getElementById('tint'), flash = document.getElementById('flash'); if (sig) sig.style.display = 'none';
  const wipe = document.createElement('div'); wipe.style.cssText = 'position:absolute;top:0;left:0;width:1080px;height:1920px;background:linear-gradient(90deg,#f2751f 0,#f2751f 6%,#fff3d4 6%,#fff3d4 100%);opacity:0;'; ov.appendChild(wipe);
  const CHIPCOL = { T: '#ffd23f', A: '#ff8a3d' };
  const LABELS = [
    [WS(0, 3) - 0.05, E(0) + 0.15, 'NEDEN DÜŞMÜYOR?', '#ffd23f'],
    [WS(1, 2) - 0.05, E(1), 'KENDİ ASANSÖRÜM', '#7ee7ff'],
    [RW0 + 0.02, RW1, 'GERİ SAR', '#7ee7ff'],
    [WS(3, 1) - 0.05, WE(3, 1) + 0.5, 'KALIN HALAT', '#ffd23f'],
    [WS(6, 4) - 0.05, E(6) - 0.1, 'ÇOKLU HALAT', '#ffd23f'],
    [WS(7, 2) - 0.05, WE(7, 3) + 0.35, 'HIZ REGÜLATÖRÜ', '#ffd23f'],
    [WS(7, 6) - 0.05, WE(7, 8) + 0.1, 'MERKEZKAÇ', '#7ee7ff'],
    [WS(7, 9) - 0.05, E(7) + 0.25, 'HALAT KİLİTLİ', '#ff6b5a'],
    [WS(8, 2) - 0.05, WE(8, 3) + 0.45, 'FREN TAKOZU', '#ffd23f'],
    [WS(8, 7) - 0.05, E(8) + 0.3, 'KENETLENİR', '#ff6b5a'],
    [WS(12, 2) - 0.05, WE(12, 5) + 0.1, 'FARK ETMEZ', '#7ee7ff'],
    [WS(12, 7) - 0.05, E(12) + 0.2, 'FREN TUTTU', '#ff8a3d'],
  ];
  const FX = [  // büyük çizgi roman yazıları [t0, t1, metin, renk, rot, top px]
    [0.0, 0.62, 'PAT!', '#ff5a4a', '-7deg', 520], [tK - 0.02, tK + 0.5, 'KÜT!', '#ffe14a', '5deg', 560], [T2s + 0.02, T2s + 0.55, 'PAT!', '#ff5a4a', '-6deg', 560],
    [T2i - 0.05, T2i + 0.55, 'BAM!', '#ffe14a', '6deg', 560], [T3s + 0.0, T3s + 0.5, 'PAT!', '#ff5a4a', '-5deg', 560], [T3i - 0.05, T3i + 0.55, 'BAM!', '#ffe14a', '5deg', 560],
    [WS(8, 4) + 0.05, WS(8, 4) + 0.65, 'TAK!', '#7ee7ff', '-4deg', 540], [WS(11, 5) - 0.02, WS(11, 5) + 0.5, 'HOP!', '#ffe14a', '5deg', 560], [TPAT, TPAT + 0.7, 'PAT!', '#ff5a4a', '-7deg', 520],
  ];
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

  // ------------------------------------------------------------ dünya durumu (kabin, halat, fren)
  const hookY = (t) => {
    if (t < H_FT) return H_Y0;
    if (t < H_TB) return H_Y0 - 0.5 * H_G * (t - H_FT) ** 2;
    const vb = H_G * H_TAU, u = clamp((t - H_TB) / 0.12), d = 0.5 * H_G * H_TAU ** 2 + vb * 0.12 * (u - u * u / 2), tt = t - H_TB - 0.12;
    return H_Y0 - d + (tt > 0 ? 0.045 * Math.exp(-tt * 7) * Math.sin(tt * 26) : 0);
  };
  const fallY = (t, ts, ti, y0, y1) => { const g = 2 * (y0 - y1) / ((ti - ts) ** 2); const dt = clamp(t - ts, 0, ti - ts); const y = y0 - 0.5 * g * dt * dt; return t > ti ? y1 + 0.05 * Math.exp(-(t - ti) * 9) * Math.abs(Math.sin((t - ti) * 15)) : y; };
  // dönüş: { y, own, snap, snapT, brake, r, n, tc (içerik zamanı), phase }
  function stage(t) {
    const o = { y: 6, own: false, snap: 0, snapT: 0, brake: 0, r: 0.024, n: 4, linkUp: 0, glow: 0, glowBrake: undefined, tc: t, phase: 'real' };
    if (t < B0) {                                                     // A kanca: gerçek asansör, kopmuş halatlar, KÜT
      o.phase = 'hook'; o.y = hookY(t); o.snap = 1; o.snapT = 0.02 + Math.max(0, t - H_FT); o.brake = ease(tK - 0.13, tK - 0.04, t); o.linkUp = ease(H_FT, tK - 0.15, t);
    } else if (t < G0) {                                              // kendi asansörüm (tek halat, fren yok)
      o.own = true; o.n = 1; o.r = 0.03; o.phase = 'own';
      if (t < T2s) { o.y = lerp(OWN_Y0, OWN_TOP, clamp((t - B0) / (T2s - B0))); o.tc = t; }
      else if (t < RW0) { o.y = fallY(t, T2s, T2i, OWN_TOP, PIT_Y); o.snap = 1; o.snapT = t - T2s; }
      else if (t < RW1) { const k = smooth((t - RW0) / (RW1 - RW0)), tc = lerp(RW0, T2s, k); o.tc = tc; o.y = lerp(PIT_Y, REW_Y, k) * 1; o.y = lerp(fallY(RW0, T2s, T2i, OWN_TOP, PIT_Y), OWN_TOP, k); o.snap = k < 0.97 ? 1 : 0; o.snapT = (T2i - T2s) * (1 - k); o.phase = 'rewind'; }
      else if (t < T3s) { o.y = lerp(OWN_TOP, REW_TOP, clamp((t - RW1) / (T3s - RW1))); o.r = lerp(0.03, 0.075, ease(WS(3, 0), WE(3, 1), t)); }
      else { o.r = 0.075; o.y = fallY(t, T3s, T3i, REW_TOP, PIT_Y); o.snap = 1; o.snapT = t - T3s; }
      if (t >= RW1 && t < T3s) o.y = lerp(OWN_TOP, REW_TOP, clamp((t - RW1) / (T3s - RW1)));
    } else if (t < I0) {                                              // gerçek asansör, halatlar sağlam, kat seviyesi
      o.phase = 'real'; o.y = 6; o.glow = t >= WS(6, 4) - 0.05 && t < H0 ? ease(WS(6, 4) - 0.05, WS(6, 4) + 0.25, t) * (0.55 + 0.45 * Math.sin(t * 7)) : 0;
    } else if (t < J0) {                                              // yavaş çekim fren
      o.phase = 'slow'; o.snap = 1; o.snapT = t - T8s; o.y = 6 + D8 - integ(v8, I0, t); o.linkUp = ease(WS(8, 1), WS(8, 3), t); o.brake = ease(WS(8, 3) + 0.05, WS(8, 5), t); o.glowBrake = o.brake;
    } else {                                                          // kenetlenmiş, halatlar sarkık
      o.phase = 'held'; o.y = 6; o.snap = 1; o.snapT = Math.min(t - T8s, 9) + 0.0; o.linkUp = 1; o.brake = 1;
      if (t >= TPAT) { o.snapT = t - TPAT; }
    }
    return o;
  }
  // ------------------------------------------------------------ Teyfik
  const TY = (st, lift = 0) => st.y + 0.12 + lift;
  function teyfikAt(t, st) {
    const o = { pos: [0, TY(st), 0.14], rotY: 0, pose: {}, vis: true, sweat: 0 };
    const tc = st.tc, tk = TALK('T', t), base = { t, talk: tk, ...listen(t, 3) };
    const up = fk(0.6, 1.5, 0.5), cheeks = fk(1.0, 0.45, 1.9), rest = fk(0, 0.22, 0.25);
    if (st.phase === 'hook') {
      const fl = t < tK ? 0.17 + 0.13 * ease(H_FT, tK, t) : Math.max(0, 0.3 * (1 - (((t - H_TB - 0.03) / 0.26) ** 2)));
      const land = t > H_TB + 0.28 ? 1 : 0, sq = land ? 0.1 * Math.exp(-(t - H_TB - 0.28) * 9) * Math.cos((t - H_TB - 0.28) * 30) : 0;
      const kk = ease(H_TB - 0.05, H_TB + 0.3, t);
      o.pos = [0, TY(st, fl), 0.14];
      o.pose = { ...base, blink: t < 0.5 ? 0 : base.blink, lean: -0.05 * (1 - kk), look: [0, 0], armL: kk < 0.6 ? up : cheeks, armR: kk < 0.6 ? up : cheeks, handL: 'open', handR: 'open', squash: sq, footL: fl > 0.03 ? [0.095, 0.2 + 0.1 * (fl / 0.3), 0.05] : undefined, footR: fl > 0.03 ? [-0.095, 0.17 + 0.1 * (fl / 0.3), 0.0] : undefined, expr: t < tK + 0.02 ? X('horror') : exprAt([[0, 'surprised'], [0.7, 'curious']], t - tK) };
      if (t >= tK - 0.0) o.pose.nod = 0.0;
    } else if (st.phase === 'own' || st.phase === 'rewind') {
      const fallN = tc >= T2s && tc < RW0 ? 1 : 0, fall3 = tc >= T3s ? 1 : 0, inFall = fallN || fall3;
      const ts = fall3 ? T3s : T2s, ti = fall3 ? T3i : T2i;
      const fl = inFall ? 0.28 * Math.min(1, ease(ts, ts + 0.3, tc)) * (tc < ti - 0.04 ? 1 : 0) : 0;
      const drop = inFall && tc >= ti - 0.04 ? 0 : 0;
      o.pos = [0, TY(st, fl + drop), 0.14];
      if (tc < T2s) {                                                     // B: gurur dolu sürüş
        const lt = t - S(1), pnt = ease(WS(1, 4) - 0.1, WS(1, 4) + 0.12, t) * (1 - ease(WE(1, 5) + 0.1, WE(1, 5) + 0.3, t)), dn = ease(WS(1, 6) - 0.1, WS(1, 6) + 0.12, t) * (1 - ease(WE(1, 7) + 0.1, WE(1, 7) + 0.3, t)), th = ease(WS(1, 8) - 0.05, WS(1, 8) + 0.2, t);
        const arm = fk(lerp(0.15, 2.5, pnt) + 0.9 * dn, lerp(0.25, 0.3, pnt), lerp(0.25, 0.15, pnt) + 0.2 * dn);
        o.pose = { ...base, lean: 0.04, look: [0.1 * Math.sin(t * 1.3), lerp(0.0, -0.25, pnt)], armL: pnt + dn > 0.05 ? arm : fk(0.2 * (1 - th) + 0.1, 0.5 * (1 - th) + 0.22, 0.4), handL: pnt + dn > 0.05 ? 'point' : 'relaxed', armR: th > 0.05 ? fk(0.9 * th, 0.4, 1.0 * th + 0.25) : rest, handR: th > 0.05 ? 'thumbsUp' : 'relaxed', expr: exprAt([[0, 'happy']], lt) };
      } else if (inFall) {                                                // koptu! düşüyor
        const lt = tc - ts, k = ease(0, 0.2, lt);
        o.pose = { ...base, lean: -0.08 * k, look: [0, 0], armL: fk(0.6 * k, 1.5 * k + 0.22 * (1 - k), 0.5 * k + 0.25), armR: fk(0.6 * k, 1.5 * k + 0.22 * (1 - k), 0.5 * k + 0.25), handL: 'open', handR: 'open', footL: fl > 0.03 ? [0.095, 0.2, 0.05] : undefined, footR: fl > 0.03 ? [-0.095, 0.18, 0.0] : undefined, expr: X(lt < 0.15 ? 'surprised' : 'horror') };
        if (tc >= ti - 0.04) { const q = tc - (ti - 0.04); o.pose.squash = 0.1 * Math.exp(-q * 8) * Math.cos(q * 24); o.pose.expr = exprAt([[0, 'horror'], [0.4, 'troubled']], q); o.pose.armL = o.pose.armR = fk(0.2, 0.9, 0.5); }
      } else if (tc < D0 + 0.0 && t >= RW1) {                              // rewind sonrası → D başlar
        o.pose = { ...base, expr: X('happy') };
      } else {
        const lt = t - D0; const th = ease(WS(3, 1), WS(3, 1) + 0.3, t);
        o.pose = { ...base, lean: 0.03, look: [0.05, 0], armL: fk(0.8 * th, 0.5, 0.9 * th + 0.2), armR: rest, handL: 'thumbsUp', handR: 'relaxed', expr: exprAt([[0, 'happy'], [1.4, 'suspicious']], lt) };
      }
      if (st.phase === 'rewind') { o.pose.expr = X('surprised'); }
      if (t >= T3i + 0.05) { const lt = t - T3i; o.pose = { ...base, lean: 0.05 * Math.sin(lt * 5) * Math.exp(-lt), look: [0, 0], armL: fk(0.1, 0.7, 0.6), armR: fk(0.1, 0.7, 0.6), handL: 'open', handR: 'open', squash: 0.04 * Math.exp(-lt * 6) * Math.cos(lt * 28), expr: exprAt([[0, 'troubled'], [1.0, 'curious']], lt) }; }
    } else {                                                              // kat seviyesinde dururken (gerçek asansör)
      const lt = t - G0, toA = [-1.9, 6.4, 0.9];
      o.pos = [0, TY(st), 0.14]; o.rotY = -0.35;
      if (t < G0 + 99 && t >= G0 && t < I0) {                              // G, H: dinler
        o.pose = { ...base, look: gaze(-0.35, o.pos, toA), armL: rest, armR: rest, handL: 'relaxed', handR: 'relaxed', expr: exprAt([[0, 'curious'], [WS(6, 9) - G0, 'understood']], lt) };
        if (t > WS(6, 4) && t < WS(6, 6)) o.pose.look = [0.0, 0.35];
      } else if (st.phase === 'slow') { o.pose = { ...base, look: [0, 0], armL: fk(0.3, 0.9, 0.4), armR: fk(0.3, 0.9, 0.4), handL: 'open', handR: 'open', expr: X('surprised') }; }
      else if (t < K0) {                                                  // J: "Yani halat kopsa bile düşmeyiz, öyle mi?"
        const lt2 = t - J0, q = ease(WS(9, 0), WS(9, 2), t);
        o.pose = { ...base, lean: 0.04, look: gaze(-0.35, o.pos, toA), armL: fk(0.7 * q + 0.1, 0.8 * q + 0.22 * (1 - q), 0.8 * q + 0.25), armR: fk(0.7 * q + 0.1, 0.8 * q + 0.22 * (1 - q), 0.8 * q + 0.25), handL: { a: 'relaxed', b: 'palmUp', k: q }, handR: { a: 'relaxed', b: 'palmUp', k: q }, expr: exprAt([[0, 'curious'], [1.8, 'understood']], lt2) };
      } else if (t < L0) {                                                // K: Ayten konuşur, Teyfik dinler, rahatlar
        o.pose = { ...base, look: gaze(-0.35, o.pos, toA), armL: rest, armR: rest, handL: 'relaxed', handR: 'relaxed', expr: exprAt([[0, 'understood'], [1.0, 'happy']], t - K0) };
      } else if (t < M0) {                                                // L: son anda zıplarım
        const jp = ease(WS(11, 5) - 0.12, WS(11, 5) + 0.02, t), air = Math.max(0, Math.sin(clamp((t - (WS(11, 5) - 0.05)) / 0.55) * PI)) * 0.3;
        const sq = t > WS(11, 5) + 0.5 ? 0.08 * Math.exp(-(t - WS(11, 5) - 0.5) * 9) * Math.cos((t - WS(11, 5) - 0.5) * 28) : (t < WS(11, 5) - 0.05 ? 0.07 * ease(WS(11, 5) - 0.25, WS(11, 5) - 0.05, t) : 0);
        const up2 = ease(WS(11, 3), WS(11, 4), t);
        o.pos = [0, TY(st, air), 0.14]; o.rotY = 0;
        o.pose = { ...base, lean: -0.03, look: [0, 0.05], armL: fk(0.3 + 0.4 * up2, 0.3 + 0.9 * jp, 0.9), armR: fk(0.3 + 0.4 * up2, 0.3 + 0.9 * jp, 0.9), handL: 'fist', handR: 'fist', squash: sq, hop: 0.0, footL: air > 0.02 ? [0.095, 0.15, 0.05] : undefined, footR: air > 0.02 ? [-0.095, 0.13, 0.0] : undefined, expr: exprAt([[0, 'happy'], [WS(11, 5) - L0, 'surprised']], t - L0) };
      } else if (t < N0) {                                                // M: Ayten omuz silker, Teyfik ne olduğunu anlar
        o.pose = { ...base, look: gaze(-0.35, o.pos, toA), armL: rest, armR: rest, handL: 'relaxed', handR: 'relaxed', expr: exprAt([[0, 'suspicious'], [WS(12, 7) - M0, 'understood']], t - M0) };
      } else {                                                            // N: sevinç + son
        const lt3 = t - N0, k = ease(WS(13, 0), WS(13, 2), t), pt = ease(TPAT - 0.1, TPAT + 0.1, t);
        o.pos = [0, TY(st), 0.14]; o.rotY = 0;
        o.pose = { ...base, lean: -0.02, look: [0, 0.05], armL: fk(0.5 * k, 1.0 * k + 0.22 * (1 - k), 0.4 * k + 0.25), armR: fk(0.5 * k, 1.0 * k + 0.22 * (1 - k), 0.4 * k + 0.25), handL: 'thumbsUp', handR: 'open', expr: t > TPAT ? X('surprised') : exprAt([[0, 'happy']], lt3), squash: pt > 0 ? 0.06 * Math.sin(PI * pt) : 0 };
      }
    }
    return o;
  }
  // ------------------------------------------------------------ Ayten
  function aytenAt(t, st) {
    const o = { pos: [-30, 0, 0], rotY: 0, pose: {}, vis: false };
    const tk = TALK('A', t), base = { t: t + 0.7, talk: tk, ...listen(t, 9) }, wr = fk(0.5, 0.2, 0.9), rest = fk(0, 0.22, 0.25);
    if (t >= E0 && t < G0) {                                                // E, F: çukurun yanında, çıkıp gelir
      const lt = t - E0, adv = ease(E0, WS(4, 2) + 0.1, t), x = lerp(-3.0, -1.55, adv);
      o.vis = true; o.pos = [x, 0, 0.9]; o.rotY = 1.15;
      const tw = ease(WS(4, 3), E(4), t), p5 = ease(WS(5, 0), WS(5, 3), t);
      o.pose = { ...base, walkAmt: 1 - smooth((t - E0) / (WS(4, 2) + 0.1 - E0)), walkDist: (x + 3.0) * 1.0 + t * 0.0, lean: 0.03, look: gaze(1.15, o.pos, [0, 0.9, 0.2]), armR: fk(0.5 + 0.2 * tw, 0.2, 0.9 - 0.2 * tw), handR: 'grip', armL: t < WS(4, 2) ? rest : fk(0.3, 0.6 + 0.3 * tw, 1.6), handL: 'fist', expr: exprAt([[0, 'suspicious'], [E(4) - E0, 'suspicious'], [S(5) - E0 + 1.0, 'curious']], lt) };
      if (t >= S(5) - 0.05) { o.pose.armR = fk(0.5, 0.2, 0.9); o.pose.armL = fk(0.3, 0.7, 1.7); o.pose.expr = exprAt([[0, 'suspicious']], 0); o.pose.look = gaze(1.15, o.pos, [0, 0.9, 0.2]); }
      void p5;
    } else if (t >= G0 && t < H0 || (t >= I0)) {                           // G..: kat holünde (kabin seviyesi)
      o.vis = true; o.pos = [-1.9, 6.0, 0.9]; o.rotY = 1.15;
      const lt = t - G0;
      const pnt = ease(WS(6, 3), WS(6, 4) + 0.1, t) * (1 - ease(WE(6, 12) - 0.2, WE(6, 12) + 0.1, t));
      if (t < H0) o.pose = { ...base, lean: 0.03, look: gaze(1.15, o.pos, [0, 6.9, 0.2], 0.8), armR: fk(lerp(0.5, 2.3, pnt), lerp(0.2, 0.35, pnt), lerp(0.9, 0.2, pnt)), handR: 'grip', armL: fk(0.3, 0.7, 1.7), handL: 'fist', expr: exprAt([[0, 'suspicious'], [WS(6, 5) - G0, 'happy']], lt) };
      else if (t < J0) { o.vis = false; }
      else if (t < K0) { const q = t - J0; o.pose = { ...base, look: gaze(1.15, o.pos, [0, 6.9, 0.2], 0.8), armR: fk(0.5, 0.2, 0.9), handR: 'grip', armL: fk(0.3, 0.7, 1.7), handL: 'fist', expr: exprAt([[0, 'suspicious'], [1.5, 'curious']], q) }; }
      else if (t < L0) { const q = t - K0, nd = ease(WS(10, 0), WS(10, 1), t); o.pose = { ...base, nod: 0.12 * Math.sin(q * 7) * nd, look: gaze(1.15, o.pos, [0, 6.9, 0.2], 0.8), armR: fk(0.5, 0.2, 0.9), handR: 'grip', armL: fk(0.2, 0.9, 1.0), handL: 'open', expr: exprAt([[0, 'happy'], [1.8, 'suspicious']], q) }; }
      else if (t < M0) { const q = t - L0; o.pose = { ...base, look: gaze(1.15, o.pos, [0, 7.0, 0.2], 0.8), armR: fk(0.5, 0.2, 0.9), handR: 'grip', armL: fk(0.3, 0.7, 1.7), handL: 'fist', expr: exprAt([[0, 'suspicious']], q) }; }
      else if (t < N0) { const q = t - M0, sh = ease(WS(12, 2), WS(12, 3), t) * (1 - ease(WS(12, 6) + 0.2, WS(12, 7), t)); o.pose = { ...base, twist: 0.0, look: gaze(1.15, o.pos, [0, 6.9, 0.2], 0.8), armR: fk(0.5 * (1 - sh) + 0.1 * sh, 0.2 + 0.7 * sh, 0.9 + 0.3 * sh), handR: sh > 0.3 ? 'open' : 'grip', armL: fk(0.1, 0.2 + 0.9 * sh, 0.9 * sh + 0.3), handL: sh > 0.3 ? 'open' : 'fist', expr: exprAt([[0, 'suspicious'], [WS(12, 7) - M0, 'happy']], q), squash: -0.02 * sh }; }
      else { const q = t - N0; o.pose = { ...base, look: gaze(1.15, o.pos, [0, 6.9, 0.2], 0.8), armR: fk(0.5, 0.2, 0.9), handR: 'grip', armL: fk(0.2, 0.3, 1.2), handL: 'relaxed', expr: exprAt([[0, 'happy']], q) }; }
    } else if (t >= H0 && t < I0) {                                         // H: makine dairesinde, regülatörü gösterir
      const lt = t - H0, pnt = ease(WS(7, 2), WS(7, 3), t), op = ease(WS(7, 6), WS(7, 8), t);
      o.vis = true; o.pos = [3.05, 11.0, 0.9]; o.rotY = -0.95;
      o.pose = { ...base, lean: 0.03, look: gaze(-0.95, o.pos, [2.0, 11.9, 0.3], 0.8), armR: fk(lerp(0.5, 1.7, Math.max(pnt, op)), lerp(0.2, 0.3, pnt), lerp(0.9, 0.4, pnt)), handR: 'grip', armL: fk(0.3, 0.7, 1.7), handL: 'fist', expr: exprAt([[0, 'suspicious'], [WS(7, 9) - H0, 'happy']], lt) };
    }
    return o;
  }
  // ------------------------------------------------------------ kamera planları
  const CABX = 0;
  const SHOTS = [
    { a: 0, b: B0, pos: [[0, [0.2, 7.5, 6.9]], [B0, [0.15, 7.2, 6.5]]], tgt: [[0, [0.0, 8.2, 0.0]], [B0, [0.0, 7.6, 0.0]]] },                                       // A hook
    { a: B0, b: C0, cam: 'ownB' },                                                                                                                                        // B kendi asansörüm
    { a: C0, b: D0, cam: 'ownC' },                                                                                                                                        // C kopma + geri sar
    { a: D0, b: E0, cam: 'ownD' },                                                                                                                                        // D kalın halat, yine kopar
    { a: E0, b: F0, pos: [[E0, [-0.65, 1.2, 7.0]], [F0, [-0.7, 1.15, 6.5]]], tgt: [[E0, [-0.65, 1.15, 0.5]], [F0, [-0.7, 1.15, 0.5]]] },                              // E Ayten gelir
    { a: F0, b: G0, pos: [[F0, [0.25, 1.3, 3.6]], [G0, [0.15, 1.3, 3.3]]], tgt: [[F0, [0.0, 1.2, 0.15]], [G0, [0.0, 1.2, 0.15]]] },                                  // F Teyfik yakın
    { a: G0, b: H0, cam: 'ropes' },                                                                                                                                       // G çoklu halat
    { a: H0, b: I0, pos: [[H0, [2.5, 11.8, 5.2]], [I0, [2.4, 11.85, 4.3]]], tgt: [[H0, [2.4, 11.75, 0.3]], [I0, [2.3, 11.8, 0.3]]] },                                // H regülatör
    { a: I0, b: J0, cam: 'macro' },                                                                                                                                       // I fren takozu makro
    { a: J0, b: K0, pos: [[J0, [-0.55, 5.55, 3.7]], [K0, [-0.4, 5.6, 3.3]]], tgt: [[J0, [0.0, 6.65, 0.1]], [K0, [0.0, 6.65, 0.1]]] },                                  // J Teyfik soru (alçak)
    { a: K0, b: L0, pos: [[K0, [-0.6, 6.8, 4.4]], [L0, [-1.0, 6.85, 3.9]]], tgt: [[K0, [-1.75, 6.85, 0.9]], [L0, [-1.8, 6.85, 0.9]]] },                               // K Ayten orta plan
    { a: L0, b: M0, pos: [[L0, [0.1, 6.6, 6.2]], [M0, [0.1, 6.8, 5.9]]], tgt: [[L0, [0.0, 6.75, 0.1]], [M0, [0.0, 6.9, 0.1]]] },                                      // L zıplama (geniş)
    { a: M0, b: N0, pos: [[M0, [-3.5, 6.2, 4.7]], [N0, [-3.3, 6.25, 4.3]]], tgt: [[M0, [-1.9, 6.6, 0.9]], [N0, [-1.9, 6.65, 0.9]]] },                                 // M Ayten omuz silker
    { a: N0, b: 99, cam: 'final' },                                                                                                                                       // N final
  ];
  const shotOf = (t) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];
  const WIPES = SHOTS.slice(1).map((s) => s.a);
  function camFor(t, shot, st) {
    switch (shot.cam) {
      case 'ownB': { const y = st.y; return { p: [0.1, y + 0.9, 5.8], t: [0, y + 0.7, 0.1] }; }
      case 'ownC': return { p: [0.5, 3.4, 8.6], t: [0.0, 3.0, 0.1] };
      case 'ownD': { const cy = t < T3s ? st.y + 0.9 : lerp(REW_TOP + 0.9, 1.5, ease(T3s + 0.15, T3i, t)); return { p: [-0.5, cy - 0.5, 5.9], t: [0, cy, 0.1] }; }
      case 'ropes': { const up = ease(WS(6, 3), WS(6, 4) + 0.2, t); const tg = lerp(7.8, 9.3, up); return { p: [-0.7, tg + 0.15, 8.4], t: [-0.55, tg, 0.1] }; }
      case 'macro': { const y = st.y + 0.32; const k = ease(I0, I0 + 0.5, t); return { p: [1.9 - 0.15 * k, y + 0.05, 2.9 - 0.3 * k], t: [1.0, y, 0.05] }; }
      case 'final': {
        const k = ease(N0, TPAT, t), k2 = ease(TPAT - 0.1, END_CARD - 0.05, t); return { p: [lerp(-0.1, 0.2, k2), lerp(5.6, 7.5, Math.max(k * 0.4, k2)), lerp(4.0, 6.9, k2)], t: [0, lerp(6.75, 8.2, k2), 0.0] };
      }
    }
    return { p: track(shot.pos.map(([a, v]) => [a, v, 'io']), t), t: track(shot.tgt.map(([a, v]) => [a, v, 'io']), t) };
  }

  const cabPanels = world.cab.children.filter((c) => c.isMesh && c.material.transparent);
  const sparks = world.burst;
  const EV = [];                                                          // ses olayları (audio.py için)
  EV.push(['pat', 0.0], ['kut', tK], ['pat', T2s], ['bam', T2i], ['rewind', RW0], ['rewindEnd', RW1], ['pat', T3s], ['bam', T3i], ['gov', WS(7, 5)], ['lock', GOVLOCK], ['pat', T8s], ['tak', WS(8, 4) + 0.05], ['hop', WS(11, 5)], ['pat', TPAT]);
  for (const l of LABELS) EV.push(['pop', l[0]]);
  for (const w of WIPES) EV.push(['wipe', w]); EV.push(['end', END_CARD]);

  function renderAt(tIn) {
    const tReal = Math.min(Math.max(tIn, 0), TOTAL), inCard = tReal >= END_CARD, t = inCard ? 0 : tReal, COVER = params.get('cover') === '1';
    const shot = shotOf(t), st = stage(t);
    // ---- dünya
    const govA = integ(govW, 0, t, 0.025), lockK = ease(GOVLOCK - 0.02, GOVLOCK + 0.12, t) * (t < I0 ? 1 : 0), spin = t < I0 ? 1 : 0;
    world.set({ cabY: st.y, n: st.n, r: st.r, snap: st.snap, snapT: st.snapT, brake: st.brake, glow: st.glow, linkUp: st.linkUp, govA: spin ? govA : GOV_TOT, govOpen: spin ? ease(WS(7, 6), WS(7, 8), t) * (t < H0 ? 0 : 1) : 1, govLock: spin ? lockK : 1, tagY: 11.2 - 0.45 * (spin ? govA : GOV_TOT) % 9, t, glowBrake: st.glowBrake });
    for (const w of world.wedges) w.g.visible = !st.own; world.link.visible = !st.own && shot.cam !== 'macro'; cabPanels.forEach((p) => { p.visible = shot.cam !== 'macro'; });
    world.root.traverse(() => {});
    // ---- karakterler
    const to = teyfikAt(t, st), ao = aytenAt(t, st);
    tey.group.visible = to.vis; tey.setPose({ ...to.pose, pos: to.pos, rotY: to.rotY, t });
    ayt.group.visible = ao.vis; ayt.setPose({ ...ao.pose, pos: ao.pos, rotY: ao.rotY, t: t + 0.7 });
    sweat.forEach((d, i) => { const k = (t * 1.3 + i / 3) % 1; const on = (st.phase === 'hook' && t < tK) || (t >= T3i && t < T3i + 2); d.visible = on; d.position.set((i - 1) * 0.1 + 0.1, 0.38 - 0.3 * k, 0.12); d.scale.setScalar(0.9 * (1 - k * 0.5)); });
    csT.position.set(to.pos[0], st.y + 0.125, to.pos[2]); csT.visible = to.vis && to.pos[1] - (st.y + 0.12) < 0.4; csA.position.set(ao.pos[0], ao.pos[1] + 0.012, ao.pos[2]); csA.visible = ao.vis;
    // ---- kıvılcım ve oklar (makro)
    { const kk = t - (WS(8, 4) + 0.05); sparks.visible = shot.cam === 'macro' && kk > 0 && kk < 1.0; if (sparks.visible) sparks.children.forEach((c, i) => { const a = i * 0.785 + 0.3, r = 0.35 * Math.min(kk, 0.6) * (0.6 + 0.4 * (i % 3)); c.position.set(Math.cos(a) * r * 0.7, Math.sin(a) * r - 0.4 * kk * kk, 0.1); c.scale.setScalar(Math.max(0.01, 1 - kk / 1.0)); }); sparks.position.set(1.0, st.y + 0.32, 0.2); }
    arrows.forEach(({ a, s }) => { a.visible = shot.cam === 'macro' && t > WS(8, 3) && t < WS(8, 9) + 0.2; if (a.visible) { const k = 0.5 + 0.5 * Math.sin(t * 8); const tt = ease(WS(8, 3), WS(8, 5), t); a.position.set(1.05 + s * (0.52 - 0.18 * tt * k), st.y + 0.46, 0.22); a.rotation.z = s > 0 ? 0 : PI; } });
    // ---- kamera
    const c = camFor(t, shot, st);
    let sh = 0; for (const [k, e] of [[tK, 0.25], [T2i, 0.25], [T3i, 0.25], [WS(8, 4) + 0.05, 0.3], [WS(11, 5) + 0.45, 0.2], [GOVLOCK, 0.25]]) { const q = t - k; if (q >= 0 && q < e) sh = Math.max(sh, (1 - q / e) * 0.04); }
    const sx = sh * Math.sin(t * 90), sy = sh * Math.cos(t * 77);
    camera.position.set(c.p[0] + sx, c.p[1] + sy, c.p[2]); camera.up.set(0, 1, 0); camera.lookAt(c.t[0] + sx, c.t[1] + sy, c.t[2]); camera.setViewOffset(W_, H_, 0, 150, W_, H_);
    fill.position.set(c.p[0] - 2, c.p[1] + 3, c.p[2] + 2); fill.target.position.set(...c.t); fill.target.updateMatrixWorld();
    world.sun.target.position.set(c.t[0], c.t[1], 0); world.sun.position.set(c.t[0] - 4, c.t[1] + 8, 9); world.sun.target.updateMatrixWorld();

    // ---- 2B katman
    let lab = null; if (COVER) lab = [0, 9, 'NEDEN DÜŞMÜYOR?', '#ffd23f', 1, 1];
    if (!COVER) for (const [a, b, txt, col] of LABELS) if (t >= a && t < b) lab = [a, b, txt, col, t - a, b - t];
    if (lab) { const pop = outBack(clamp(lab[4] / 0.22), 1.7), fade = clamp(lab[5] / 0.15); chip.textContent = lab[2]; chip.style.setProperty('--c', lab[3]); chip.style.setProperty('--s', (0.6 + 0.4 * pop).toFixed(3)); chip.style.setProperty('--o', Math.min(1, clamp(lab[4] / 0.1) * fade).toFixed(3)); } else chip.style.setProperty('--o', 0);
    if (COVER) { sub.innerHTML = ''; chip.style.fontSize = '86px'; chip.style.top = '250px'; } else setSub(t);
    let fxOn = null; if (!COVER) for (const f of FX) if (t >= f[0] && t < f[1]) fxOn = f;
    if (fxOn) { const lt = t - fxOn[0], d = fxOn[1] - fxOn[0], pop = outBack(clamp(lt / 0.16), 2.2), fade = clamp((d - lt) / 0.14); fx.textContent = fxOn[2]; fx.style.color = fxOn[3]; fx.style.top = fxOn[5] + 'px'; fx.style.setProperty('--r', fxOn[4]); fx.style.setProperty('--s', (0.5 + 0.5 * pop).toFixed(3)); fx.style.setProperty('--o', fade.toFixed(3)); } else fx.style.setProperty('--o', 0);
    { const rw = t >= RW0 && t < RW1 ? Math.min(1, (t - RW0) / 0.1, (RW1 - t) / 0.1) : 0; tint.style.setProperty('--o', (0.8 * rw).toFixed(3)); }
    { let fo = 0; for (const k of [tK, T2i, T3i, GOVLOCK]) { const q = t - k; if (q >= 0 && q < 0.09) fo = Math.max(fo, 0.55 * (1 - q / 0.09)); } if (flash) flash.style.opacity = fo.toFixed(3); }
    { let wp = -1; for (const w of WIPES) { const k = (t - (w - 0.13)) / 0.26; if (k >= 0 && k <= 1) wp = k; } if (wp < 0 || COVER) wipe.style.opacity = 0; else { wipe.style.opacity = 1; wipe.style.transform = `translateX(${(-1080 + 2160 * wp).toFixed(1)}px)`; } }
    if (inCard) {
      card.style.display = 'block'; const lt = tReal - END_CARD, a = clamp(lt / 0.18); const tl = TOTAL - 1 / 30 - tReal; card.style.opacity = tl < LOOP_FADE ? (clamp(tl / LOOP_FADE)).toFixed(3) : 1;
      card.querySelector('.q').style.transform = `scale(${0.85 + 0.15 * outBack(a, 1.5)})`;
      for (const id of ['b1', 'b2']) { const e = document.getElementById(id); const k = outBack(clamp((lt - (id === 'b1' ? 0.35 : 0.5)) / 0.3), 1.6); e.style.transform = `scale(${(k * (1 + 0.025 * Math.sin((lt - 0.8) * 5 + (id === 'b2' ? 1.6 : 0)) * clamp((lt - 0.8) / 0.3))).toFixed(3)})`; }
      document.getElementById('cuser').style.opacity = clamp((lt - 1.0) / 0.3); document.getElementById('cuser').style.transform = `translateY(${(Math.sin(lt * 4) * 6).toFixed(1)}px)`;
    } else card.style.display = 'none';
    renderer.render(scene, camera);
  }
  window.__renderAt = renderAt; window.__total = TOTAL; window.__END_CARD = END_CARD; window.__EV = EV; window.__anchors = { tK, B0, C0, D0, E0, F0, G0, H0, I0, J0, K0, L0, M0, N0, T2s, T2i, RW0, RW1, T3s, T3i, TPAT, GOVLOCK, END_CARD };
  // bağlantı testi (filmdeki gerçek kareler): Teyfik ve Ayten
  window.__conn = () => {
    const viol = []; let frames = 0, checks = 0; const Pw = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    const fl = []; for (let f = 0; f < END_CARD * 30; f += 5) fl.push(f); fl.push(0);
    for (const f of fl) {
      renderAt(f / 30); frames++;
      for (const [who, ch] of [['Teyfik', tey], ['Ayten', ayt]]) {
        if (!ch.group.visible) continue; ch.group.updateMatrixWorld(true);
        for (const [n, l] of Object.entries({ armL: ch.rig.armL, armR: ch.rig.armR, legL: ch.rig.legL, legR: ch.rig.legR })) {
          const A = Pw(l.a), B = Pw(l.b), C = Pw(l.c);
          const s1 = { c: A.clone().add(B).multiplyScalar(0.5), r: A.distanceTo(B) / 2 + l.r1 }, s2 = { c: B.clone().add(C).multiplyScalar(0.5), r: B.distanceTo(C) / 2 + l.r2 };
          checks++; if (!(s1.c.distanceTo(s2.c) < s1.r + s2.r)) viol.push(`kare ${f} ${who}: ${n} kesişmiyor`);
          checks++; if (Math.abs(A.distanceTo(B) / l.L1 - 1) > 0.07 || Math.abs(B.distanceTo(C) / l.L2 - 1) > 0.07) viol.push(`kare ${f} ${who}: ${n} segment boyu değişti`);
          if (n.startsWith('arm')) { const chs = ch.rig.chest, inv = new THREE.Matrix4().copy(chs.matrixWorld).invert(), p = A.clone().applyMatrix4(inv), sc = chs.scale.x, rad = Math.hypot(p.x, p.z), k0 = ch.k ?? 1, yPel = p.y + 0.12 * k0;
            const tr = ch.torsoR ?? ((y) => { const P = [[0.2, 0.0], [0.245, 0.06], [0.258, 0.16], [0.244, 0.27], [0.208, 0.36], [0.145, 0.42], [0.06, 0.452], [0, 0.456]]; for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const k = (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1]); return P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k; } return 0; });
            const embed = (tr(yPel) * sc - rad) / (l.r0 * 1.15); checks++; if (embed < 0.4 - 1e-6) viol.push(`kare ${f} ${who}: ${n} omuz gömülmesi ${(embed * 100).toFixed(0)}%`); }
        }
        const neck = Pw(ch.rig.neck).applyMatrix4(new THREE.Matrix4().copy(ch.rig.chest.matrixWorld).invert()); checks++; if (Math.abs(neck.y - 0.2 * (ch.k ?? 1)) > 0.02 || Math.hypot(neck.x, neck.z) > 0.02) viol.push(`kare ${f} ${who}: boyun tabanı kaymış`);
      }
    }
    return { frames, checks, viol };
  };
  renderAt(0); window.__ready = true; void PAL; void LV; void CABTOP; void CABX; void ANIMS; void part; void toon; void mixExpr;
}
