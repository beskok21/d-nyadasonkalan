// Halaycı hayvanlar: KEDİ, EŞEK, KÖPEK. Teyfik ile aynı rig (rig2.js), aynı toon/kontur dili.
// Kollar omuza, bacaklar kalçaya, kulaklar ve kuyruk kafaya/gövdeye gömülü; el ele tutuşma IK ile.
import * as THREE from 'three';
import { part, pivot, toon } from './rig.js';
import { Biped, buildLimb } from './rig2.js';
import { TEYFIK_DIM, TORSO_PROFILE } from './teyfik.js';

const lathe = (pts, segs = 8) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);
const SPEC = {
  cat:    { k: 0.86, w: 0.82, fur: 0xe8862a, light: 0xf6f0e4, dark: 0x3b2a1e, inner: 0xf2a6a0, name: 'Kedi' },
  donkey: { k: 0.98, w: 0.95, fur: 0x8d9097, light: 0xddd6c6, dark: 0x3a3a3f, inner: 0xb9a89a, name: 'Eşek' },
  dog:    { k: 0.9,  w: 0.88, fur: 0x8b5a2b, light: 0xead3a6, dark: 0x2b1b10, inner: 0x6c4320, name: 'Köpek' },
};
export const DANCER_COLORS = SPEC;

export class Animal extends Biped {
  constructor(kind, S = 1) {
    const sp = SPEC[kind], k = sp.k * S;
    const dim = {};
    for (const [n, v] of Object.entries(TEYFIK_DIM)) dim[n] = ['armSwing', 'armRest'].includes(n) ? v : v * k;
    dim.shoulderX = TEYFIK_DIM.shoulderX * k * sp.w;
    super(dim);
    this.kind = kind; this.sp = sp; this.k = k; this.S = S;
    const g = this.group; g.name = sp.name;
    const r = this.rig, d = dim;
    const prof = TORSO_PROFILE.map(([rr, y]) => [rr * k * sp.w, y * k]);
    this.profile = prof;
    this.torsoR = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const t = (y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1]); return prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * t; } return 0; };
    const pelvis = r.pelvis = pivot(0, d.hipIdle, 0, 'pelvis'); g.add(pelvis);
    pelvis.add(part(lathe([[0, -0.07 * k], [0.12 * k * sp.w, -0.065 * k], [0.185 * k * sp.w, -0.035 * k], [0.2 * k * sp.w, 0.02 * k]], 8), sp.fur));
    for (const side of [1, -1]) {
      const leg = buildLimb(pelvis, [side * d.hipX, 0, 0], { L1: 0.2 * k, L2: 0.17 * k, r0: 0.062 * k, r1: 0.056 * k, r2: 0.05 * k, colorU: sp.fur, colorF: sp.fur });
      const foot = part(new THREE.BoxGeometry(0.11 * k, 0.07 * k, 0.19 * k), sp.dark); foot.position.set(0, -0.03 * k, 0.035 * k); leg.c.add(foot);
      r[side > 0 ? 'legL' : 'legR'] = leg;
    }
    const spine = r.spine = pivot(0, 0.02 * k, 0, 'spine'); pelvis.add(spine);
    const chest = r.chest = pivot(0, 0.1 * k, 0, 'chest'); spine.add(chest);
    const belly = r.belly = pivot(0, -0.12 * k, 0); chest.add(belly);
    belly.add(part(lathe(prof, 8), sp.fur));
    const patch = part(new THREE.IcosahedronGeometry(0.15 * k, 1), sp.light, { outline: false }); patch.scale.set(0.95 * sp.w, 1.25, 0.5); patch.position.set(0, 0.22 * k, 0.2 * k * sp.w); belly.add(patch);
    for (const side of [1, -1]) {
      const arm = buildLimb(chest, [side * d.shoulderX, 0.24 * k, 0], { L1: 0.19 * k, L2: 0.16 * k, r0: 0.05 * k, r1: 0.046 * k, r2: 0.042 * k, colorU: sp.fur, colorF: sp.fur, foShort: 0.0 });
      const paw = part(new THREE.IcosahedronGeometry(0.058 * k, 1), sp.light); paw.position.y = -0.02 * k; arm.c.add(paw);
      r[side > 0 ? 'armL' : 'armR'] = arm;
    }
    const neck = r.neck = pivot(0, 0.2 * k, 0, 'neck'); chest.add(neck);
    const nm = part(new THREE.CylinderGeometry(0.06 * k, 0.07 * k, 0.12 * k, 7), sp.fur, { outline: false }); nm.position.y = 0.04 * k; neck.add(nm);
    const head = r.head = pivot(0, 0.325 * k, 0, 'head'); chest.add(head);
    const hs = kind === 'donkey' ? [0.86, 1.0, 1.1] : kind === 'cat' ? [1.12, 0.92, 0.95] : [1, 0.95, 1.0];
    const skull = part(new THREE.IcosahedronGeometry(0.15 * k, 1), sp.fur); skull.scale.set(...hs); skull.position.y = 0.14 * k; head.add(skull);
    const mz = part(new THREE.IcosahedronGeometry(0.075 * k, 1), sp.light); mz.position.set(0, 0.095 * k, (kind === 'donkey' ? 0.18 : kind === 'dog' ? 0.14 : 0.1) * k);
    mz.scale.set(kind === 'donkey' ? 0.95 : 1.1, kind === 'donkey' ? 1.15 : 0.85, kind === 'donkey' ? 1.8 : 1.3); head.add(mz);
    const nose = part(new THREE.IcosahedronGeometry(0.03 * k, 0), sp.dark, { outline: false }); nose.position.set(0, 0.115 * k, mz.position.z + 0.1 * k * (kind === 'donkey' ? 1.4 : 1)); head.add(nose);
    for (const side of [1, -1]) {
      const eye = part(new THREE.IcosahedronGeometry(0.022 * k, 0), 0x0c0c0c, { outline: false }); eye.position.set(0.065 * k * side, 0.175 * k, 0.115 * k); head.add(eye);
      const hi = new THREE.Mesh(new THREE.IcosahedronGeometry(0.007 * k, 0), toon(0xffffff)); hi.position.set(0.006 * k, 0.008 * k, 0.017 * k); eye.add(hi);
    }
    // kulaklar (kafaya gömülü kök)
    r.ears = [];
    for (const side of [1, -1]) {
      const ear = pivot(0.075 * k * side, 0.26 * k, -0.01 * k); head.add(ear);
      let mesh;
      if (kind === 'cat') { mesh = part(new THREE.ConeGeometry(0.06 * k, 0.13 * k, 4), sp.fur); mesh.position.y = 0.04 * k; ear.rotation.z = -0.28 * side; const inn = part(new THREE.ConeGeometry(0.035 * k, 0.09 * k, 4), sp.inner, { outline: false }); inn.position.set(0, 0.035 * k, 0.015 * k); mesh.add(inn); }
      else if (kind === 'donkey') { mesh = part(capsuleY(0.04 * k, 0.24 * k), sp.fur); mesh.position.y = 0.02 * k; ear.rotation.z = -0.5 * side; mesh.scale.z = 0.55; const inn = part(capsuleY(0.026 * k, 0.2 * k), sp.inner, { outline: false }); inn.position.set(0, 0.0, 0.016 * k); mesh.add(inn); }
      else { ear.position.set(0.12 * k * side, 0.22 * k, 0); mesh = part(new THREE.IcosahedronGeometry(0.06 * k, 1), sp.inner); mesh.scale.set(0.35, 1.5, 0.9); mesh.position.y = -0.05 * k; ear.rotation.z = 0.15 * side; }
      ear.add(mesh); r.ears.push(ear);
    }
    if (kind === 'donkey') { for (let i = 0; i < 4; i++) { const m = part(new THREE.BoxGeometry(0.05 * k, 0.05 * k, 0.04 * k), sp.dark, { outline: false }); m.position.set(0, (0.3 - i * 0.03) * k, (0.02 - i * 0.04) * k); m.rotation.x = 0.4; head.add(m); } }
    // kuyruk: pelvise gömülü, 3 parçalı zincir
    const tail0 = r.tail0 = pivot(0, 0.0, -0.17 * k * sp.w); pelvis.add(tail0);
    const tl = kind === 'cat' ? 0.2 : kind === 'donkey' ? 0.2 : 0.1;
    const t1 = part(capsuleY(0.028 * k, tl * k), sp.fur); tail0.add(t1);
    const tail1 = r.tail1 = pivot(0, -tl * k, 0); tail0.add(tail1);
    const t2 = part(capsuleY(0.024 * k, tl * 0.9 * k), kind === 'donkey' ? sp.dark : sp.fur); tail1.add(t2);
    if (kind === 'cat') { const tip = part(new THREE.IcosahedronGeometry(0.03 * k, 1), sp.light); tip.position.y = -tl * 0.9 * k - 0.02 * k; tail1.add(tip); }
    tail0.rotation.x = kind === 'dog' ? -2.2 : -2.9;     // yukarı kıvrık
    g.updateMatrixWorld(true);
  }
  setHand() {}
  extras(s) {
    const r = this.rig, t = s.t ?? 0, b = s.beat ?? 0;           // b: vuruş vurgusu 0..1 (müzikle aynı karede)
    const wag = Math.sin(t * 12) * 0.5 + (s.sway ?? 0) * 0;
    r.tail0.rotation.z = wag * (this.kind === 'dog' ? 0.8 : 0.35);
    r.tail1.rotation.z = Math.sin(t * 12 - 0.9) * (this.kind === 'dog' ? 0.5 : 0.5);
    r.tail1.rotation.x = 0.6 + 0.2 * Math.sin(t * 6);
    const sgn = [1, -1];
    r.ears.forEach((e, i) => {
      if (this.kind === 'donkey') { e.rotation.z = -0.5 * sgn[i] - sgn[i] * 0.55 * b; e.rotation.x = -0.25 * b; }
      else if (this.kind === 'cat') { e.rotation.x = -0.25 * b; }
      else { e.rotation.z = sgn[i] * (0.15 + 0.7 * b); }
    });
  }
}
function capsuleY(r, L) { const g = new THREE.CapsuleGeometry(r, L, 3, 6); g.translate(0, L / 2 + r * 0.0, 0); return g; }
export const makeAnimal = (kind) => new Animal(kind);
export const TEST_CAST = ['cat', 'donkey', 'dog'].map((k) => [SPEC[k].name, () => new Animal(k)]);
