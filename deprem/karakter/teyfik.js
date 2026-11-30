// TEYFİK — channel main character. Low-poly, flat-shaded toon. Bald, thick black brows,
// big black mustache, mustard sweater on a pear body, dark grey trousers, black block shoes.
// Height 1.23 m. Left-handed. Reference: karakter/teyfik.png. Spec: karakter/KARAKTER.md.
import * as THREE from 'three';
import { part, pivot, toon, clamp } from './rig.js';

export const TEYFIK_COLORS = {
  skin: 0xe0b994, skinDark: 0xc39274, sweater: 0xd9a52c, pants: 0x4d4d52,
  shoe: 0x151515, hair: 0x18130f, mouth: 0x3a0a0a, white: 0xf7f4ee,
};
const C = TEYFIK_COLORS;

function lathe(pts, segs) { return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs); }
function cyl(r0, r1, h, segs = 7) { const g = new THREE.CylinderGeometry(r1, r0, h, segs); g.translate(0, -h / 2, 0); return g; }

export class Character {
  setPose(s) {
    const r = this.rig;
    const t = s.t ?? 0;
    this.group.position.set(...(s.pos ?? [0, 0, 0]));
    this.group.rotation.y = s.rotY ?? 0;
    const walk = s.walkAmt ?? 0, ph = s.walk ?? 0;
    const sit = s.sit ?? 0;
    // breathing + walk bob
    const breathe = Math.sin(t * 2 * Math.PI / 3.2);
    r.torso.scale.set(1 - 0.006 * breathe, 1 + 0.02 * breathe, 1 - 0.006 * breathe);
    const bob = walk * 0.025 * Math.abs(Math.cos(ph)) - walk * 0.012;
    r.hips.position.y = this.hipY + bob - sit * (this.hipY - this.seatY) + (s.hop ?? 0);
    r.hips.rotation.z = walk * 0.06 * Math.sin(ph) + (s.sway ?? 0);
    r.hips.rotation.x = (s.lean ?? 0) + walk * 0.05;
    r.hips.rotation.y = (s.twist ?? 0) + walk * 0.08 * Math.sin(ph);
    const sq = s.squash ?? 0;   // squash & stretch, volume kept
    r.hips.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    if (r.belly) r.belly.position.z = 0.01 * walk * Math.sin(ph - 0.6);
    // legs
    const lw = 0.5 * walk;
    const legL = s.legL ?? [lw * Math.sin(ph) + sit * 1.45, Math.max(0, walk * 0.75 * Math.sin(ph + 1.9)) + sit * 1.45];
    const legR = s.legR ?? [-lw * Math.sin(ph) + sit * 1.45, Math.max(0, walk * 0.75 * Math.sin(ph + 1.9 + Math.PI)) + sit * 1.45];
    r.legL.position.y = r.hips.position.y - (this.hipY - this.legY);
    r.legR.position.y = r.legL.position.y;
    r.legL.rotation.x = -legL[0]; r.kneeL.rotation.x = legL[1];
    r.legR.rotation.x = -legR[0]; r.kneeR.rotation.x = legR[1];
    r.footL.rotation.x = -legL[1] * 0.5 + legL[0] * 0.3; r.footR.rotation.x = -legR[1] * 0.5 + legR[0] * 0.3;
    // arms: [forward, outward, elbow]
    const aw = 0.38 * walk;
    const armL = s.armL ?? [-aw * Math.sin(ph), 0.12, 0.25 + walk * 0.2];
    const armR = s.armR ?? [aw * Math.sin(ph), 0.12, 0.25 + walk * 0.2];
    r.armL.rotation.set(-armL[0], 0, armL[1]); r.elbowL.rotation.x = -armL[2];
    r.armR.rotation.set(-armR[0], 0, -armR[1]); r.elbowR.rotation.x = -armR[2];
    if (s.armLtwist !== undefined) r.armL.rotation.y = s.armLtwist;
    if (s.armRtwist !== undefined) r.armR.rotation.y = s.armRtwist;
    // head
    const e = s.expr ?? {};
    const look = s.look ?? [0, 0];
    r.head.rotation.set(look[1] - (e.headBack ?? 0) + (s.nod ?? 0), look[0], (e.headTilt ?? 0));
    this.face(e, s.talk ?? 0, s.blink ?? 0);
  }
}

export class Teyfik extends Character {
  constructor() {
    super();
    const g = this.group = new THREE.Group(); g.name = 'Teyfik';
    const r = this.rig = {};
    this.hipY = 0.45; this.legY = 0.43; this.seatY = 0.45;
    // legs (root level so the body can bob over them)
    for (const side of [1, -1]) {
      const leg = pivot(0.095 * side, this.legY, 0);
      const thigh = part(cyl(0.062, 0.056, 0.2), C.pants); leg.add(thigh);
      const knee = pivot(0, -0.2, 0); leg.add(knee);
      const shin = part(cyl(0.055, 0.05, 0.17), C.pants); knee.add(shin);
      const foot = pivot(0, -0.17, 0); knee.add(foot);
      const shoe = part(new THREE.BoxGeometry(0.115, 0.07, 0.19), C.shoe); shoe.position.set(0, -0.03, 0.035); foot.add(shoe);
      g.add(leg);
      r[side > 0 ? 'legL' : 'legR'] = leg; r[side > 0 ? 'kneeL' : 'kneeR'] = knee; r[side > 0 ? 'footL' : 'footR'] = foot;
    }
    const hips = r.hips = pivot(0, this.hipY, 0, 'hips'); g.add(hips);
    const pantsTop = part(lathe([[0, -0.07], [0.12, -0.065], [0.185, -0.035], [0.205, 0.01], [0.205, 0.03]], 9), C.pants);
    hips.add(pantsTop);
    const torso = r.torso = pivot(0, 0, 0, 'torso'); hips.add(torso);
    const belly = r.belly = pivot(); torso.add(belly);
    const body = part(lathe([[0.2, 0.0], [0.245, 0.06], [0.258, 0.16], [0.244, 0.27], [0.208, 0.36], [0.145, 0.42], [0.06, 0.452], [0, 0.456]], 9), C.sweater);
    belly.add(body);
    // arms
    for (const side of [1, -1]) {
      const arm = pivot(0.212 * side, 0.36, 0.0);
      const up = part(cyl(0.05, 0.045, 0.21, 6), C.sweater); arm.add(up);
      const elbow = pivot(0, -0.21, 0); arm.add(elbow);
      const fore = part(cyl(0.045, 0.04, 0.17, 6), C.sweater); elbow.add(fore);
      const hand = part(new THREE.IcosahedronGeometry(0.045, 0), C.skin); hand.scale.set(0.85, 1.15, 0.9); hand.position.y = -0.2; elbow.add(hand);
      const thumb = part(new THREE.BoxGeometry(0.02, 0.04, 0.025), C.skin, { outline: false }); thumb.position.set(-0.03 * side, -0.185, 0.03); elbow.add(thumb);
      torso.add(arm);
      r[side > 0 ? 'armL' : 'armR'] = arm; r[side > 0 ? 'elbowL' : 'elbowR'] = elbow; r[side > 0 ? 'handL' : 'handR'] = hand;
    }
    // head
    const head = r.head = pivot(0, 0.445, 0, 'head'); head.scale.setScalar(1.12); torso.add(head);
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
      const stache = part(new THREE.CapsuleGeometry(0.026, 0.06, 3, 6), C.hair, { outline: false });
      stache.position.set(0.04 * side, -0.058, 0.152); stache.rotation.set(0.2, 0.25 * side, 1.25 * side); face.add(stache);
    }
    const stacheMid = part(new THREE.CapsuleGeometry(0.024, 0.03, 3, 6), C.hair, { outline: false });
    stacheMid.position.set(0, -0.045, 0.16); stacheMid.rotation.z = Math.PI / 2; face.add(stacheMid);
    const mouth = r.mouth = new THREE.Mesh(new THREE.CircleGeometry(0.028, 10), toon(C.mouth));
    mouth.position.set(0, -0.098, 0.148); mouth.rotation.x = -0.35; face.add(mouth);
  }
  face(e, talk, blink) {
    const r = this.rig;
    const up = e.browUp ?? 0, tilt = e.browTilt ?? 0, asym = e.browAsym ?? 0;
    r.browL.position.y = 0.088 + 0.03 * up + 0.022 * asym; r.browR.position.y = 0.088 + 0.03 * up - 0.008 * asym;
    r.browL.rotation.z = -0.25 * tilt - 0.15 * asym; r.browR.rotation.z = 0.25 * tilt;
    const wide = e.wide ?? 0, squint = e.squint ?? 0;
    const open = clamp(1 - blink, 0.05, 1) * (1 - 0.55 * squint);
    for (const { white, dot } of this.eyes) {
      white.scale.setScalar(clamp(wide, 0, 1.5));
      white.scale.y *= open;
      dot.scale.set(1 + 0.25 * wide, (1 + 0.25 * wide) * open, 0.5);
    }
    const m = clamp((e.mouth ?? 0) + talk * 0.9, 0, 1.6), smile = e.smile ?? 0;
    r.mouth.scale.set(1.1 + 0.35 * smile + 0.2 * m, 0.25 + 1.1 * m, 1);
    r.mouth.position.y = -0.098 - 0.012 * m + 0.006 * smile;
  }
}
