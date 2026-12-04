// TEYFİK hareket kütüphanesi. Her hareket t (sn) ve varyasyon v (1|2) alan SAF fonksiyon; Teyfik.setPose'a verilecek poz döner.
// Prensipler: anticipation → overshoot → settle, karşıt sallanma, nefes, 3-8 kare gecikmeli takip.
import { track, EXPR, mixExpr, smooth, inOut, outBack, clamp, blinkAmount } from './rig.js';
import { TEYFIK_DIM } from './teyfik.js';

const D = TEYFIK_DIM, PI = Math.PI;
const A = (fwd, out, el, tw = 0, wx = 0, wz = 0) => ({ fk: [fwd, out, el, tw, wx, wz] });
const IK = (x, y, z, pole, wrist) => ({ ik: [x, y, z], pole, wrist });
const X = (n, w = 1) => (w === 1 ? EXPR[n] : mixExpr([[n, w], ['neutral', 1 - w]]));
const lerp = (a, b, k) => a + (b - a) * k;
const mixA = (p, q, k) => ({ fk: p.fk.map((v, i) => v + ((q.fk[i] ?? 0) - v) * k) });
const restL = A(0, D.armRest, 0.25), restR = A(0, D.armRest, 0.25);
// iki anahtar arasında kol karışımı: keys [[t, armSpec, ease?]...] (yalnız fk)
export function armTrack(keys, t) {
  const ts = keys.map((k) => k[0]);
  const idx = Math.max(0, ts.findIndex((x) => x > t) - 1);
  if (t <= ts[0]) return keys[0][1];
  if (t >= ts[ts.length - 1]) return keys[keys.length - 1][1];
  const [t0, a0] = keys[idx], [t1, a1, e = 'io'] = keys[idx + 1];
  const u = clamp((t - t0) / (t1 - t0));
  const k = e === 'back' ? outBack(u, 1.6) : e === 's' ? smooth(u) : inOut(u);
  return mixA(a0, a1, k);
}
const breathe = (t) => ({ sway: 0.012 * Math.sin(t * 1.3), lean: 0.015 * Math.sin(t * 0.9) });
const blink = (t, seed) => blinkAmount(t, seed);

export const ANIMS = {
  idle: { dur: 4, f(t, v) {
    const b = breathe(t), look = [0.16 * Math.sin(t * 0.8 + v), 0.05 * Math.sin(t * 1.1)];
    if (v === 1) return { ...b, look, blink: blink(t, 1), armL: A(0.04 * Math.sin(t * 1.5), D.armRest + 0.02 * Math.sin(t * 1.7), 0.25), armR: A(0.04 * Math.sin(t * 1.5 + 1), D.armRest + 0.02 * Math.sin(t * 1.9), 0.25), expr: X('neutral') };
    return { ...b, sway: 0.03 * Math.sin(t * 1.1), look, blink: blink(t, 2), armL: IK(0.25, 0.43, 0.06, [1, 0, -0.4]), armR: IK(-0.25, 0.43, 0.06, [-1, 0, -0.4]), handL: 'fist', handR: 'fist', expr: X('happy', 0.5) };
  } },
  walk: { dur: 2.4, f(t, v) {
    const spd = v === 1 ? 0.9 : 1.05, dist = spd * t, ph = dist / (4 * D.stride) * 2 * PI;
    const swing = v === 1 ? 0.45 : 0.75;
    return { walkAmt: 1, walkDist: dist, pos: [0, 0, dist], rotY: 0, look: [0, 0.03 * Math.sin(ph * 2)], blink: blink(t, 3),
      armL: A(-swing * Math.sin(ph), D.armRest + (v === 2 ? 0.15 : 0), 0.35 + 0.15 * Math.abs(Math.sin(ph)) * (v === 2 ? 2 : 1)), armR: A(swing * Math.sin(ph), D.armRest + (v === 2 ? 0.15 : 0), 0.35 + 0.15 * Math.abs(Math.cos(ph)) * (v === 2 ? 2 : 1)),
      handL: 'relaxed', handR: 'relaxed', expr: X(v === 1 ? 'neutral' : 'happy', 0.8), nod: 0.04 * Math.sin(ph * 2) };
  } },
  run: { dur: 1.8, f(t, v) {
    const spd = v === 1 ? 2.0 : 2.5, dist = spd * t, S = D.strideRun, ph = dist / (4 * S) * 2 * PI;
    const sw = v === 1 ? 0.9 : 1.2;
    return { gait: 'run', walkAmt: 1, walkDist: dist, pos: [0, 0, dist], lean: 0.1, look: [0, 0], blink: blink(t, 4),
      armL: A(-sw * Math.sin(ph), 0.25, 1.4), armR: A(sw * Math.sin(ph), 0.25, 1.4), handL: 'fist', handR: 'fist', expr: X(v === 1 ? 'surprised' : 'horror', 0.6) };
  } },
  point: { dur: 3, f(t, v) {
    const k = track([[0, 0], [0.45, 1, 'antic'], [2.4, 1, 'io'], [3, 0, 'io']], t);
    const target = v === 1 ? [0.5, 0.95, 1.0] : [0.18, 1.45, 0.5];
    const ik = IK(lerp(0.2, target[0], k), lerp(0.4, target[1], k), lerp(0.05, target[2], k), [0.8, -0.6, -0.5]);
    return { ...breathe(t), look: [-0.25 * k, 0.1 * k * (v === 2 ? -3 : 1)], blink: blink(t, 5), armL: k > 0.02 ? ik : restL, armR: restR, handL: { a: 'relaxed', b: 'point', k: smooth(k * 2) }, expr: mixExpr([['neutral', 1 - k], ['curious', k]]), twist: -0.15 * k };
  } },
  surprise: { dur: 2.4, f(t, v) {
    const k = track([[0, 0], [0.12, -0.15, 'io'], [0.35, 1.1, 'back'], [0.7, 1, 'io'], [1.8, 1, 'io'], [2.4, 0, 'io']], t);
    const back = track([[0, 0], [0.12, 0.03], [0.4, -0.45, 'back'], [1.0, -0.4], [1.9, -0.4], [2.4, 0]], t);
    const hop = Math.max(0, Math.sin(clamp((t - 0.15) / 0.5) * PI)) * 0.1;
    const squash = track([[0, 0], [0.12, 0.08], [0.3, -0.06, 'back'], [0.62, 0.05], [0.8, 0]], t);
    const kk = clamp(k, 0, 1.2);
    const armsUp = v === 1 ? A(0.6 * kk, 1.5 * kk, 0.5 * kk) : A(1.0 * kk, 0.45 * kk, 1.9 * kk);
    return { pos: [0, 0, back], hop, squash, lean: -0.14 * kk, look: [0, -0.1 * kk], blink: t > 0.8 && t < 1.0 ? Math.sin((t - 0.8) / 0.2 * PI) : 0,
      armL: armsUp, armR: armsUp, handL: 'open', handR: 'open', expr: mixExpr([['neutral', Math.max(0, 1 - kk)], ['surprised', Math.min(kk, 1)], ['horror', Math.max(0, kk - 1) * 3]]), hopV: Math.cos(clamp((t - 0.15) / 0.5) * PI) * 2 };
  } },
  think: { dur: 3, f(t, v) {
    const k = track([[0, 0], [0.6, 1, 'back'], [2.3, 1], [3, 0]], t);
    const chin = IK(lerp(0.2, 0.05, k), lerp(0.4, 0.86, k), lerp(0.05, 0.21, k), [1, -0.2, -0.6]);
    const head = IK(lerp(0.2, 0.2, k), lerp(0.4, 1.12, k), lerp(0.05, 0.0, k), [1, 0, -0.6]);
    const scratch = Math.sin(t * 14) * 0.02 * k;
    return { ...breathe(t), look: [0.15 * k, -0.1 * k], blink: blink(t, 6), armL: k < 0.02 ? restL : v === 1 ? chin : { ik: [head.ik[0] + scratch, head.ik[1], head.ik[2]], pole: head.pole },
      armR: A(0.3 * k, 0.2, 1.8 * k), handL: { a: 'relaxed', b: v === 1 ? 'fist' : 'open', k }, expr: mixExpr([['neutral', 1 - k], [v === 1 ? 'curious' : 'suspicious', k]]), nod: 0.1 * k };
  } },
  shrug: { dur: 2.2, f(t, v) {
    const k = track([[0, 0], [0.18, -0.12], [0.5, 1, 'back'], [1.5, 1], [2.2, 0]], t);
    const k2 = Math.max(k, 0);
    const arm = v === 1 ? A(0.25 * k2, 0.75 * k2 + D.armRest * (1 - k2), 1.4 * k2, 0, 0, 0) : A(0.5 * k2, 0.45 * k2 + D.armRest * (1 - k2), 2.0 * k2);
    return { sway: 0.05 * k2 * Math.sin(t * 5) * (t > 0.5 ? 1 : 0), crouch: -0.01 * k2, look: [0.1 * k2, 0], nod: 0.05 * k2, blink: blink(t, 7), armL: arm, armR: arm, handL: { a: 'relaxed', b: 'palmUp', k: k2 }, handR: { a: 'relaxed', b: 'palmUp', k: k2 }, expr: mixExpr([['neutral', 1 - k2], ['curious', k2]]), squash: -0.02 * k2 };
  } },
  clap: { dur: 2.4, f(t, v) {
    const f = v === 1 ? 3.2 : 4.6, c = Math.sin(t * f * 2 * PI), open = 0.5 + 0.5 * c;
    const arm = (s) => IK(s * (0.03 + 0.16 * open), 0.62, 0.27, [s * 0.8, -0.2, -0.6]);
    return { ...breathe(t), hop: v === 2 ? 0.015 * Math.abs(Math.sin(t * f * PI)) : 0, blink: blink(t, 8), armL: arm(1), armR: arm(-1), handL: 'open', handR: 'open', expr: X('happy') };
  } },
  lookup: { dur: 3, f(t, v) {
    const k = track([[0, 0], [0.5, 1, 'back'], [2.4, 1], [3, 0]], t);
    const shade = IK(lerp(0.2, 0.1, k), lerp(0.4, 1.12, k), lerp(0.05, 0.14, k), [1, 0, -0.5]);
    return { ...breathe(t), lean: -0.1 * k, nod: 0.45 * k, look: [0.2 * Math.sin(t * 1.2) * k, 0], blink: blink(t, 9), armL: v === 1 && k > 0.02 ? shade : restL, armR: v === 1 ? restR : A(0.4 * k, D.armRest + 0.3 * k, 0.4), handL: 'open', expr: mixExpr([['neutral', 1 - k], ['surprised', k * 0.6]]) };
  } },
  measure: { dur: 3, f(t, v) {
    const k = track([[0, 0], [0.5, 1, 'back'], [1.6, 1], [2.1, v === 1 ? 0.35 : 1.4, 'back'], [2.6, v === 1 ? 0.35 : 1.4], [3, 0]], t);
    const gap = lerp(0.12, 0.42, k);
    return { ...breathe(t), blink: blink(t, 10), look: [0, 0], armL: IK(gap, 0.58, 0.32, [1, 0, -0.4], [0, 0.3]), armR: IK(-gap, 0.58, 0.32, [-1, 0, -0.4], [0, -0.3]), handL: 'open', handR: 'open', expr: X('curious') };
  } },
  recoil: { dur: 2, f(t, v) {
    const k = track([[0, 0], [0.1, -0.1], [0.3, 1, 'back'], [1.2, 1], [2, 0]], t);
    return { pos: [0, 0, -0.35 * Math.max(k, 0)], lean: -0.2 * Math.max(k, 0), walkAmt: 0, hop: 0.03 * Math.sin(clamp(t / 0.35) * PI), look: [0, -0.1 * k], blink: 0, armL: A(0.5 * k, 0.7 * k, 0.9 * k), armR: A(0.5 * k, 0.7 * k, 0.9 * k), handL: 'open', handR: 'open', expr: mixExpr([['neutral', 1 - Math.max(k, 0)], [v === 1 ? 'suspicious' : 'horror', Math.max(k, 0)]]) };
  } },
  peek: { dur: 3, f(t, v) {
    const k = track([[0, 0], [0.7, 1, 'back'], [2.2, 1], [3, 0]], t);
    return { lean: 0.5 * k, bend: 0.05 * k, nod: 0.25 * k, crouch: 0.03 * k, look: [0.15 * Math.sin(t * 1.5), -0.1], blink: blink(t, 11), armL: A(0.5 * k, 0.3, 0.9 * k), armR: A(0.2 * k, 0.4, 0.4 * k), handL: 'open', handR: 'relaxed', expr: X('curious') };
  } },
  bigshow: { dur: 3, f(t, v) {
    const k = track([[0, 0], [0.4, -0.1], [0.9, 1, 'back'], [2.4, 1], [3, 0]], t);
    const k2 = Math.max(k, 0), w = v === 1 ? 1.35 : 1.0;
    return { ...breathe(t), blink: blink(t, 12), look: [0, 0.1 * k2], armL: A(0.5 * k2, w * k2 * 1.0 + D.armRest * (1 - k2), 0.2 * k2, 0), armR: A(0.5 * k2, w * k2 * 1.0 + D.armRest * (1 - k2), 0.2 * k2, 0), handL: 'open', handR: 'open', expr: mixExpr([['neutral', 1 - k2], ['surprised', 0.8 * k2]]), hop: v === 2 ? 0.04 * Math.sin(clamp((t - 0.9) / 0.4) * PI) : 0 };
  } },
  joy: { dur: 2, f(t, v) {
    const k = track([[0, 0], [0.15, -0.1], [0.55, 1], [0.95, 0], [1.1, -0.06], [1.3, 0, 'io'], [2, 0]], t);
    const air = Math.max(0, Math.sin(clamp((t - 0.15) / 0.8) * PI)) * 0.2;
    const arm = A(0.3, 2.2 * smooth(clamp((t - 0.15) / 0.4)) * (1 - smooth(clamp((t - 1.0) / 0.5))) + D.armRest * 0.5, 0.2);
    return { hop: air, squash: track([[0, 0], [0.15, 0.1], [0.3, -0.07, 'back'], [0.95, 0], [1.1, 0.09], [1.35, 0, 'back']], t), armL: v === 1 ? arm : A(-0.3, 1.2, 0.3), armR: arm, handL: 'open', handR: 'open', blink: 0, expr: mixExpr([['neutral', 1 - Math.min(1, Math.abs(k) + 0.0)], ['happy', Math.min(1, Math.abs(k) + 0.0)]]), look: [0, 0.1] };
  } },
  raise: { dur: 2.4, f(t, v) {
    const k = track([[0, 0], [0.12, -0.12], [0.45, 1, 'back'], [1.7, 1], [2.4, 0]], t);
    const arm = IK(lerp(0.2, v === 1 ? 0.18 : 0.12, k), lerp(0.4, 1.5, k), lerp(0.05, 0.1, k), [1, 0, -0.5]);
    const wave = Math.sin(t * 9) * 0.08 * (v === 2 ? 1 : 0) * k;
    return { ...breathe(t), look: [0, 0.05], blink: blink(t, 13), armL: k > 0.02 ? { ik: [arm.ik[0] + wave, arm.ik[1], arm.ik[2]], pole: arm.pole } : restL, armR: restR, handL: 'open', expr: X('happy', 0.6 * k) };
  } },
  flex: { dur: 2.4, f(t, v) {
    const k = track([[0, 0], [0.15, -0.1], [0.5, 1, 'back'], [1.8, 1], [2.4, 0]], t);
    const k2 = Math.max(k, 0);
    const a = v === 1 ? A(0.2 * k2, 1.5 * k2, 2.2 * k2) : A(0.9 * k2, 0.5 * k2, 2.4 * k2);
    return { sway: 0.03 * Math.sin(t * 3) * k2, crouch: 0.01 * k2, armL: a, armR: a, handL: { a: 'relaxed', b: 'fist', k: k2 }, handR: { a: 'relaxed', b: 'fist', k: k2 }, look: [0.2 * Math.sin(t * 1.7) * k2, 0], blink: blink(t, 14), expr: mixExpr([['neutral', 1 - k2], ['happy', k2]]), squash: -0.02 * k2 };
  } },
  swing: { dur: 3, f(t, v) {   // iki kolla zıt yönde sallanma (şinbaşira ile kule)
    const w = 2 * PI * 0.9, s = Math.sin(t * w), k = smooth(clamp(t / 0.4)) * (1 - smooth(clamp((t - 2.6) / 0.4)));
    return { sway: 0.05 * s * k, armL: A(0.1, 1.2 + 0.3 * s, 0.2, 0, 0, 0.1 * s), armR: A(0.1, 1.2 - 0.3 * s, 0.2), handL: 'open', handR: 'open', look: [0, 0], blink: blink(t, 15), expr: X('curious', 0.7 * k), twist: 0.12 * s * k };
  } },
};
export const ANIM_NAMES = Object.keys(ANIMS);
