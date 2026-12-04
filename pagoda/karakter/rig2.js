// rig2: bağlantısı garanti edilen iki bacaklı karakter tabanı (Teyfik ve hayvanlar).
// Hiyerarşi: root(group) → pelvis → spine → chest → {neck→head, shoulderL/R → elbow → wrist → hand}
//                         pelvis → {hipL/R → knee → ankle → foot}
// Her uzuv kapsül: uçları komşu eklem küresinin içinde biter. Omuz küresi göğüs yüzeyine %40+ gömülü.
import * as THREE from 'three';
import { part, pivot, clamp, smooth } from './rig.js';

export const DEG = Math.PI / 180;
export const JOINT_K = 1.15;            // eklem küresi = uzuv yarıçapı x 1,15
export const LIMITS = { shoulder: 150 * DEG, elbow: [0, 145 * DEG], knee: [0, 140 * DEG], wrist: 60 * DEG, neck: 50 * DEG };

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Kapsül: Y ekseninde 0'dan -L'ye; iki ucunda yarım küre (yarıçap r0 üstte, r1 altta). */
export function capsuleGeo(r0, r1, L, segs = 7) {
  const profile = [];
  for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI / 2; profile.push(new THREE.Vector2(Math.max(r1 * Math.sin(a), 1e-4), -L - r1 * Math.cos(a))); }
  for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI / 2; profile.push(new THREE.Vector2(Math.max(r0 * Math.cos(a), 1e-4), r0 * Math.sin(a))); }
  return new THREE.LatheGeometry(profile, segs);
}

/** İki kemikli uzuv: a(omuz/kalça) → b(dirsek/diz) → c(bilek/ayak bileği). Kapsüller ve eklem küreleri iç içe. */
export function buildLimb(parent, pos, { L1, L2, r0, r1, r2, colorU, colorF, colorJ = colorU, joint = true, jointOutline = true, foShort = 0 }) {
  const a = pivot(pos[0], pos[1], pos[2], 'a'); parent.add(a);
  const b = pivot(0, -L1, 0, 'b'); a.add(b);
  const c = pivot(0, -L2, 0, 'c'); b.add(c);
  const up = part(capsuleGeo(r0, r1, L1), colorU); a.add(up);
  const fo = part(capsuleGeo(r1, r2, L2 - foShort), colorF); b.add(fo);
  const js = [];
  if (joint) {
    const sA = part(new THREE.IcosahedronGeometry(r0 * JOINT_K, 1), colorJ, { outline: jointOutline }); a.add(sA); js.push(sA);
    const sB = part(new THREE.IcosahedronGeometry(r1 * JOINT_K, 1), colorU, { outline: jointOutline }); b.add(sB); js.push(sB);
  }
  return { a, b, c, up, fo, js, L1, L2, r0, r1, r2 };
}

// ------------------------------------------------------------ IK (dünya uzayında, iki kemik)
const _A = V3(), _T = V3(), _dir = V3(), _pr = V3(), _K = V3(), _W = V3(), _m = new THREE.Matrix4();
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qp = new THREE.Quaternion();
function basisQ(y, zhint, out) {
  const x = V3().crossVectors(y, zhint).normalize();
  const z = V3().crossVectors(x, y);
  _m.makeBasis(x, y, z); return out.setFromRotationMatrix(_m);
}
/**
 * limb.a'nın dünya matrisi güncel olmalı. target: dünya konumu. pole: orta eklemin (dirsek/diz) çıkıntı yönü (dünya).
 * Döner: efektörün ulaştığı dünya konumu ve b'nin dünya quaternion'u (el/ayak yönü için).
 */
export function solveIK(limb, target, pole) {
  const { a, b, L1, L2 } = limb;
  a.updateWorldMatrix(true, false);
  _A.setFromMatrixPosition(a.matrixWorld);
  _dir.copy(target).sub(_A);
  let dist = _dir.length();
  if (dist < 1e-5) { _dir.set(0, -1, 0); dist = 1e-5; } else _dir.divideScalar(dist);
  const dd = clamp(dist, Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  limb.reach = dist; limb.clamped = dist > L1 + L2 - 1e-3 || dist < Math.abs(L1 - L2) + 1e-3;
  const cosA = (L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _pr.copy(pole).addScaledVector(_dir, -pole.dot(_dir));
  if (_pr.lengthSq() < 1e-8) _pr.set(0, 0, 1).addScaledVector(_dir, -_dir.z);
  _pr.normalize();
  _K.copy(_A).addScaledVector(_dir, L1 * cosA).addScaledVector(_pr, L1 * sinA);
  _W.copy(_A).addScaledVector(_dir, dd);
  basisQ(V3().subVectors(_A, _K).normalize(), _pr, _qa);
  basisQ(V3().subVectors(_K, _W).normalize(), _pr, _qb);
  a.parent.updateWorldMatrix(true, false);
  a.parent.getWorldQuaternion(_qp);
  a.quaternion.copy(_qp).invert().multiply(_qa);
  b.quaternion.copy(_qa).invert().multiply(_qb);
  limb.bWorldQ = _qb.clone();
  return _W.clone();
}

const smoothstep = smooth;
const frac = (x) => x - Math.floor(x);

/**
 * Ortak karakter tabanı. Alt sınıf buildBody() ile mesh'leri kurar; setPose(s) hareketi uygular.
 * Pose alanları (hepsi isteğe bağlı): t, pos, rotY, walkDist, walkAmt, gait('walk'|'run'), sit, lean, twist, sway, hop, squash,
 *   armL/armR: {fk:[ileri, dışa, dirsek, burulma, bilekX, bilekZ]} veya {ik:[x,y,z] (karakter uzayı), pole:[x,y,z]}, handL/handR
 *   footL/footR: [x,y,z] karakter uzayında ayak bileği hedefi (verilmezse yürüyüş/duruş)
 */
export class Biped {
  constructor(dim) {
    this.dim = dim; this.group = new THREE.Group(); this.rig = {};
    this.stats = { clampShoulder: 0, clampElbow: 0, clampKnee: 0, clampWrist: 0, clampNeck: 0, reach: 0 };
  }
  // yürüme/koşma faz ve ayak hedefleri (karakter uzayı). u: dolaşılan mesafe / çevrim uzunluğu.
  gaitFoot(side, u, amt, gait) {
    const d = this.dim, S = gait === 'run' ? d.strideRun : d.stride, lift = gait === 'run' ? d.liftRun : d.lift;
    const f = frac(u + (side > 0 ? 0 : 0.5));
    let z, y = 0;
    if (f < 0.5) z = S - 4 * S * f;                                  // sabit duruş: gövdeye göre geri
    else { const g = (f - 0.5) * 2; z = -S + 2 * S * smoothstep(g); y = lift * Math.sin(Math.PI * g); }
    return [z * amt, y * amt];
  }
  setPose(s) {
    const r = this.rig, d = this.dim, t = s.t ?? 0, G = this.group;
    G.position.set(...(s.pos ?? [0, 0, 0])); G.rotation.y = s.rotY ?? 0;
    const amt = s.walkAmt ?? 0, gait = s.gait ?? 'walk';
    const S = gait === 'run' ? d.strideRun : d.stride;
    const u = (s.walkDist ?? 0) / (4 * S);
    const sit = s.sit ?? 0;
    // --- pelvis
    const breathe = Math.sin(t * 2 * Math.PI / 3.2);
    const bobWalk = gait === 'run' ? d.hipRun + d.bobRun * Math.abs(Math.sin(2 * Math.PI * u * 2)) : d.hipWalk + d.bob * (1 - Math.cos(4 * Math.PI * u)) / 2;
    let hipY = d.hipIdle + (bobWalk - d.hipIdle) * amt;
    hipY += (d.hipSit - d.hipIdle) * sit + (s.crouch ?? 0) * -1 + (s.hop ?? 0);
    r.pelvis.position.set(0, hipY, 0);
    const ph = 2 * Math.PI * u;
    r.pelvis.rotation.set((s.lean ?? 0) * 0 + amt * 0.04, (s.twist ?? 0) * 0.5 + amt * 0.09 * Math.sin(ph), (s.sway ?? 0) + amt * 0.05 * Math.sin(ph));
    r.spine.rotation.set((s.lean ?? 0) + amt * (gait === 'run' ? 0.18 : 0.05), (s.twist ?? 0) * 0.5 - amt * 0.12 * Math.sin(ph), -amt * 0.04 * Math.sin(ph) + (s.bend ?? 0));
    const sq = s.squash ?? 0;
    r.spine.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);   // squash yalnız gövdede: bacak IK'sı ölçekten etkilenmez
    r.chest.scale.set(1 - 0.006 * breathe, 1 + 0.02 * breathe, 1 - 0.006 * breathe);
    if (r.belly) r.belly.position.z = (0.012 * amt) * Math.sin(ph - 0.7) + 0.004 * breathe;
    G.updateMatrixWorld(true);
    // --- bacaklar (IK, dünya uzayı)
    for (const side of [1, -1]) {
      const leg = side > 0 ? r.legL : r.legR;
      const [gz, gy] = this.gaitFoot(side, u, amt, gait);
      let tgt = (side > 0 ? s.footL : s.footR);
      if (!tgt) tgt = [side * d.hipX, d.ankleH + gy + Math.max(0, s.hop ?? 0) * 0.7, gz];
      if (sit > 0 && !(side > 0 ? s.footL : s.footR)) tgt = [tgt[0], tgt[1], tgt[2] + sit * d.sitFoot];
      const w = V3(tgt[0], tgt[1], tgt[2]).applyMatrix4(G.matrixWorld);
      const pole = V3(side * 0.12, 0, 1).transformDirection(G.matrixWorld);
      solveIK(leg, w, pole);
      this.stats.reach = Math.max(this.stats.reach, leg.reach);
      if (leg.clamped) this.stats.clampKnee++;
      // ayak: dünyada düz, yürüyüşte topuk/burun eğimi
      const pitch = (s.footPitch?.[side > 0 ? 0 : 1]) ?? -gy * 3.2 * 0 + (gy > 0.002 ? -0.35 * Math.sin(Math.PI * Math.min(1, gy / (d.lift || 1))) : 0);
      const qf = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, 0, 0));
      const gq = new THREE.Quaternion(); G.getWorldQuaternion(gq); qf.premultiply(gq);
      leg.c.quaternion.copy(leg.bWorldQ).premultiply(new THREE.Quaternion()).invert().multiply(qf);
      leg.b.updateMatrixWorld(true);
    }
    // --- kollar
    for (const side of [1, -1]) {
      const arm = side > 0 ? r.armL : r.armR, spec = (side > 0 ? s.armL : s.armR);
      this.poseArm(arm, side, spec, u, amt, t, s);
      this.setHand(side, side > 0 ? s.handL : s.handR);
    }
    // --- kafa
    const look = s.look ?? [0, 0], e = s.expr ?? {};
    const lim = LIMITS.neck;
    const nodx = clamp(look[1] - (e.headBack ?? 0) + (s.nod ?? 0), -lim, lim), roty = clamp(look[0], -lim, lim);
    if (nodx !== look[1] - (e.headBack ?? 0) + (s.nod ?? 0) || roty !== look[0]) this.stats.clampNeck++;
    r.head.rotation.set(nodx, roty, clamp(e.headTilt ?? 0, -lim, lim));
    this.face?.(e, s.talk ?? 0, s.blink ?? 0, s);
    this.extras?.(s, u, amt);
    G.updateMatrixWorld(true);
  }
  poseArm(arm, side, spec, u, amt, t, s) {
    const d = this.dim, ph = 2 * Math.PI * u;
    const sw = (side > 0 ? -1 : 1) * d.armSwing * amt * Math.sin(ph);   // karşıt sallanma: ayakla ters
    if (spec?.ik) {
      const w = V3(...spec.ik).applyMatrix4(this.group.matrixWorld);
      const pl = spec.pole ?? [side * 0.5, -0.2, -1];
      solveIK(arm, w, V3(...pl).transformDirection(this.group.matrixWorld));
      if (arm.clamped) this.stats.clampElbow++;
      arm.c.quaternion.identity();
      if (spec.wrist) arm.c.rotation.set(clamp(spec.wrist[0] ?? 0, -LIMITS.wrist, LIMITS.wrist), 0, clamp(spec.wrist[1] ?? 0, -LIMITS.wrist, LIMITS.wrist));
      return;
    }
    const f = spec?.fk ?? [sw, d.armRest, 0.22 + 0.25 * amt, 0, 0, 0];
    const L = LIMITS, sh = L.shoulder;
    let [fw, out, el, tw = 0, wx = 0, wz = 0] = f;
    const fw2 = clamp(fw, -sh, sh), out2 = clamp(out, -sh, sh), tw2 = clamp(tw, -sh, sh);
    if (fw2 !== fw || out2 !== out || tw2 !== tw) this.stats.clampShoulder++;
    const el2 = clamp(el, L.elbow[0], L.elbow[1]); if (el2 !== el) this.stats.clampElbow++;
    const wx2 = clamp(wx, -L.wrist, L.wrist), wz2 = clamp(wz, -L.wrist, L.wrist); if (wx2 !== wx || wz2 !== wz) this.stats.clampWrist++;
    arm.a.rotation.order = 'XZY';
    arm.a.rotation.set(-fw2, tw2 * -side, side * out2);
    arm.b.rotation.set(-el2, 0, 0);
    arm.c.rotation.set(wx2, 0, wz2);
  }
}

// ------------------------------------------------------------ el (blok parmaklı, 6 poz)
export const HAND_POSES = {
  open:     { idx: [0, 0], mid: [0, 0], th: [0.15, 0, 0] },
  point:    { idx: [0, 0], mid: [1.35, 1.5], th: [0.9, 0.6, 0.1] },
  fist:     { idx: [1.4, 1.5], mid: [1.4, 1.5], th: [1.0, 0.8, 0.3] },
  palmUp:   { idx: [0.1, 0.1], mid: [0.1, 0.1], th: [0.35, 0, 0] },
  thumbsUp: { idx: [1.4, 1.5], mid: [1.4, 1.5], th: [-0.2, 0, -0.5] },
  grip:     { idx: [0.9, 1.0], mid: [0.9, 1.0], th: [0.7, 0.4, 0.2] },
  relaxed:  { idx: [0.25, 0.3], mid: [0.3, 0.35], th: [0.3, 0.1, 0.1] },
};
export function buildHand(parent, side, skin, dims = {}) {
  const k = dims.k ?? 1.3;
  const h = pivot(0, 0, 0, 'hand'); parent.add(h);
  const palm = part(new THREE.BoxGeometry(0.062 * k, 0.062 * k, 0.04 * k), skin); palm.position.set(0, -0.038 * k, 0); h.add(palm);
  const mk = (x, w, len, name) => {
    const k1 = pivot(x, -0.07 * k, 0.0); h.add(k1);
    const s1 = part(new THREE.BoxGeometry(w, len, 0.036 * k), skin, { outline: true }); s1.position.y = -len / 2; k1.add(s1);
    const k2 = pivot(0, -len, 0); k1.add(k2);
    const s2 = part(new THREE.BoxGeometry(w * 0.92, len * 0.85, 0.034 * k), skin, { outline: true }); s2.position.y = -len * 0.425; k2.add(s2);
    return { k1, k2, name };
  };
  const idx = mk(-side * -0.02 * k, 0.022 * k, 0.03 * k, 'idx');    // işaret parmağı (gövde dışına yakın taraf)
  const mid = mk(side * 0.016 * k, 0.034 * k, 0.034 * k, 'mid');      // üç parmak bloğu
  const t1 = pivot(-side * 0.034 * k, -0.034 * k, 0.012 * k); h.add(t1);
  const ts1 = part(new THREE.BoxGeometry(0.024 * k, 0.034 * k, 0.028 * k), skin); ts1.position.y = -0.017 * k; t1.add(ts1);
  const t2 = pivot(0, -0.034 * k, 0); t1.add(t2);
  const ts2 = part(new THREE.BoxGeometry(0.022 * k, 0.026 * k, 0.026 * k), skin); ts2.position.y = -0.013 * k; t2.add(ts2);
  return { h, palm, idx, mid, t1, t2 };
}
export function poseHand(hd, side, spec) {
  let p = HAND_POSES.relaxed;
  if (typeof spec === 'string') p = HAND_POSES[spec] ?? p;
  else if (spec && spec.a) {   // {a, b, k}
    const A = HAND_POSES[spec.a], B = HAND_POSES[spec.b ?? spec.a], k = spec.k ?? 0;
    const mix = (x, y) => x.map((v, i) => v + ((y[i] ?? 0) - v) * k);
    p = { idx: mix(A.idx, B.idx), mid: mix(A.mid, B.mid), th: mix(A.th, B.th) };
  }
  const cs = -side;   // avuç gövdeye bakar; kıvrılma avuç yönüne
  hd.idx.k1.rotation.set(0, 0, cs * p.idx[0]); hd.idx.k2.rotation.set(0, 0, cs * p.idx[1]);
  hd.mid.k1.rotation.set(0, 0, cs * p.mid[0]); hd.mid.k2.rotation.set(0, 0, cs * p.mid[1]);
  hd.t1.rotation.set(p.th[0] * -1, 0, cs * (p.th[2] ?? 0) + side * 0.15); hd.t2.rotation.set(-p.th[1], 0, 0);
}

export { V3, frac };
