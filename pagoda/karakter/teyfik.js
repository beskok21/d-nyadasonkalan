// TEYFİK v2 — kanalın ana karakteri. Referans: karakter/teyfik.png, spec: karakter/KARAKTER.md.
// v1'den fark: kollar/bacaklar kapsül + eklem küresi, omuz göğse gömülü, tüm uzuvlar tek hiyerarşide (rig2.js).
import * as THREE from 'three';
import { part, pivot, toon, clamp } from './rig.js';
import { Biped, buildLimb, buildHand, poseHand, V3, DEG } from './rig2.js';

export const TEYFIK_COLORS = {
  skin: 0xe0b994, skinDark: 0xc39274, sweater: 0xd9a52c, sweaterDark: 0xb98a1f, pants: 0x4d4d52,
  shoe: 0x151515, hair: 0x18130f, mouth: 0x3a0a0a, white: 0xf7f4ee,
};
const C = TEYFIK_COLORS;
export const TORSO_PROFILE = [[0.2, 0.0], [0.245, 0.06], [0.258, 0.16], [0.244, 0.27], [0.208, 0.36], [0.145, 0.42], [0.06, 0.452], [0, 0.456]];   // [yarıçap, y] pelvis çerçevesi
export const torsoR = (y) => { const P = TORSO_PROFILE; if (y <= P[0][1]) return P[0][0]; for (let i = 1; i < P.length; i++) if (y <= P[i][1]) { const k = (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1]); return P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k; } return 0; };
const lathe = (pts, segs) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);

export const TEYFIK_DIM = {
  hipX: 0.095, ankleH: 0.062, hipIdle: 0.425, hipWalk: 0.397, bob: 0.028, hipSit: 0.335, sitFoot: 0.25,
  stride: 0.13, lift: 0.045, strideRun: 0.19, liftRun: 0.09, hipRun: 0.372, bobRun: 0.05, armSwing: 0.5, armRest: 0.22,
  shoulderX: 0.178, shoulderY: 0.24,   // göğüs çerçevesinde
};

export class Teyfik extends Biped {
  constructor() {
    super(TEYFIK_DIM);
    const g = this.group; g.name = 'Teyfik';
    const r = this.rig, d = TEYFIK_DIM;
    const pelvis = r.pelvis = pivot(0, d.hipIdle, 0, 'pelvis'); g.add(pelvis);
    pelvis.add(part(lathe([[0, -0.075], [0.12, -0.07], [0.185, -0.04], [0.205, 0.005], [0.205, 0.04]], 9), C.pants));
    // bacaklar: pelvisin çocuğu (kalça küresi pelvise gömülü)
    for (const side of [1, -1]) {
      const leg = buildLimb(pelvis, [side * d.hipX, 0, 0], { L1: 0.2, L2: 0.17, r0: 0.062, r1: 0.056, r2: 0.05, colorU: C.pants, colorF: C.pants });
      const shoe = part(new THREE.BoxGeometry(0.115, 0.07, 0.19), C.shoe); shoe.position.set(0, -0.03, 0.035); leg.c.add(shoe);
      r[side > 0 ? 'legL' : 'legR'] = leg;
    }
    const spine = r.spine = pivot(0, 0.02, 0, 'spine'); pelvis.add(spine);
    const chest = r.chest = pivot(0, 0.1, 0, 'chest'); spine.add(chest);
    const belly = r.belly = pivot(0, -0.12, 0); chest.add(belly);
    belly.add(part(lathe(TORSO_PROFILE, 9), C.sweater));
    // kıvrım parçaları (3 düşük poligon kırışık) ve etek şeridi
    for (const [x, y, rz] of [[-0.09, 0.2, 0.5], [0.05, 0.14, -0.35], [0.12, 0.26, 0.25]]) {
      const cr = part(new THREE.BoxGeometry(0.075, 0.012, 0.02), C.sweaterDark, { outline: false }); cr.position.set(x, y, 0.235); cr.rotation.z = rz; belly.add(cr);
    }
    const hem = part(new THREE.CylinderGeometry(0.205, 0.2, 0.03, 9, 1, true), C.sweaterDark, { outline: false }); hem.position.y = 0.012; belly.add(hem);
    // kollar: göğsün çocuğu. Omuz küresi göğüs yüzeyine gömülü.
    for (const side of [1, -1]) {
      const arm = buildLimb(chest, [side * d.shoulderX, d.shoulderY, 0], { L1: 0.2, L2: 0.17, r0: 0.054, r1: 0.05, r2: 0.044, colorU: C.sweater, colorF: C.sweater, foShort: 0.044 });
      const cuff = part(new THREE.CylinderGeometry(0.052, 0.052, 0.035, 8), C.sweaterDark); cuff.position.y = 0.012; arm.c.add(cuff);
      const hd = buildHand(arm.c, side, C.skin);
      const wrist = part(new THREE.IcosahedronGeometry(0.04, 0), C.skin, { outline: false }); arm.c.add(wrist);
      r[side > 0 ? 'armL' : 'armR'] = arm; (this.hands ??= {})[side > 0 ? 'L' : 'R'] = hd;
    }
    // boyun + yaka + kafa
    const neck = r.neck = pivot(0, 0.2, 0, 'neck'); chest.add(neck);
    const neckMesh = part(new THREE.CylinderGeometry(0.058, 0.064, 0.12, 8), C.skin, { outline: false }); neckMesh.position.set(0, 0.04, 0); neck.add(neckMesh);
    const collar = part(new THREE.CylinderGeometry(0.078, 0.092, 0.05, 9), C.sweaterDark); collar.position.set(0, 0.09, 0); chest.add(collar);
    const head = r.head = pivot(0, 0.325, 0, 'head'); head.scale.setScalar(1.12); chest.add(head);
    const skull = part(new THREE.IcosahedronGeometry(0.165, 1), C.skin); skull.scale.set(1, 1.04, 0.96); skull.position.y = 0.15; head.add(skull);
    for (const side of [1, -1]) {
      const ear = part(new THREE.IcosahedronGeometry(0.035, 0), C.skin); ear.scale.set(0.6, 1, 0.8); ear.position.set(0.162 * side, 0.15, 0); head.add(ear);
    }
    const face = r.face = pivot(0, 0.15, 0); head.add(face);
    const nose = part(new THREE.IcosahedronGeometry(0.03, 0), C.skinDark, { outline: false }); nose.scale.set(0.9, 0.9, 1.1); nose.position.set(0, -0.012, 0.158); face.add(nose);
    this.eyes = [];
    for (const side of [1, -1]) {
      const eye = pivot(0.056 * side, 0.03, 0.148);
      const white = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), toon(C.white)); white.position.z = 0.002; eye.add(white);
      const dot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.017, 0), toon(0x111111)); dot.scale.z = 0.5; dot.position.z = 0.006; eye.add(dot);
      eye.rotation.set(-0.18, 0.34 * side, 0);
      face.add(eye); this.eyes.push({ eye, white, dot });
      const brow = part(new THREE.BoxGeometry(0.078, 0.022, 0.026), C.hair, { outline: false });
      brow.position.set(0.058 * side, 0.088, 0.142); brow.rotation.y = 0.32 * side; face.add(brow);
      r[side > 0 ? 'browL' : 'browR'] = brow;
    }
    const sg = r.stache = pivot(0, -0.052, 0.155); face.add(sg);       // bıyık grubu: yay-sönüm ile sallanır
    for (const side of [1, -1]) {
      const st = part(new THREE.CapsuleGeometry(0.026, 0.06, 3, 6), C.hair, { outline: false });
      st.position.set(0.04 * side, 0, -0.003); st.rotation.set(0.2, 0.25 * side, 1.25 * side); sg.add(st);
    }
    const sm = part(new THREE.CapsuleGeometry(0.024, 0.03, 3, 6), C.hair, { outline: false }); sm.position.set(0, 0.007, 0.005); sm.rotation.z = Math.PI / 2; sg.add(sm);
    const mouth = r.mouth = new THREE.Mesh(new THREE.CircleGeometry(0.028, 10), toon(C.mouth));
    mouth.position.set(0, -0.098, 0.148); mouth.rotation.x = -0.35; face.add(mouth);
    g.updateMatrixWorld(true);
  }
  setHand(side, spec) { poseHand(this.hands[side > 0 ? 'L' : 'R'], side, spec); }
  extras(s, u, amt) {
    // bıyık: konuşmada ve yürürken sallanır (sönümlü salınım), hop/sıçramada geride kalır
    const t = s.t ?? 0, tk = s.talk ?? 0, st = this.rig.stache;
    st.rotation.set(0.06 * Math.sin(t * 9.0) * (tk + amt * 0.6) - (s.hopV ?? 0) * 0.08, 0, 0.05 * Math.sin(t * 7.3 + 1) * (tk + amt * 0.5));
    st.position.y = -0.052 - (s.hopV ?? 0) * 0.004;
  }
  face(e, talk, blink) {
    const r = this.rig;
    const up = e.browUp ?? 0, tilt = e.browTilt ?? 0, asym = e.browAsym ?? 0;
    r.browL.position.y = 0.088 + 0.03 * up + 0.022 * asym; r.browR.position.y = 0.088 + 0.03 * up - 0.008 * asym;
    r.browL.rotation.z = -0.25 * tilt - 0.15 * asym; r.browR.rotation.z = 0.25 * tilt;
    const wide = e.wide ?? 0, squint = e.squint ?? 0;
    const open = clamp(1 - blink, 0.05, 1) * (1 - 0.55 * squint);
    for (const { white, dot } of this.eyes) {
      white.scale.setScalar(clamp(wide, 0, 1.5)); white.scale.y *= open;
      dot.scale.set(1 + 0.25 * wide, (1 + 0.25 * wide) * open, 0.5);
    }
    const m = clamp((e.mouth ?? 0) + talk * 0.9, 0, 1.6), smile = e.smile ?? 0;
    r.mouth.scale.set(1.1 + 0.35 * smile + 0.2 * m, 0.25 + 1.1 * m, 1);
    r.mouth.position.y = -0.098 - 0.012 * m + 0.006 * smile;
  }
}
