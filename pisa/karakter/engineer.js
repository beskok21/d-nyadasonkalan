// MÜHENDİS — side character. Same low-poly toon language as Teyfik, different silhouette:
// box body, dark green vest over a cream shirt, orange hard hat, holds a yellow level (mastar).
import * as THREE from 'three';
import { part, pivot, toon, clamp } from './rig.js';
import { Character } from './teyfik.js';

export const ENG_COLORS = { skin: 0xd6a57f, shirt: 0xe9e2cf, vest: 0x2f5b3c, pants: 0x34405a, shoe: 0x1b1b1b, helmet: 0xf08a24, hair: 0x2a1d14, level: 0xf2c230, mouth: 0x3a0a0a, white: 0xf7f4ee };
const C = ENG_COLORS;
function cyl(r0, r1, h, segs = 6) { const g = new THREE.CylinderGeometry(r1, r0, h, segs); g.translate(0, -h / 2, 0); return g; }

export class Engineer extends Character {
  constructor() {
    super();
    const g = this.group = new THREE.Group(); g.name = 'Muhendis';
    const r = this.rig = {};
    this.hipY = 0.5; this.legY = 0.48; this.seatY = 0.46;
    for (const side of [1, -1]) {
      const leg = pivot(0.085 * side, this.legY, 0);
      leg.add(part(cyl(0.06, 0.055, 0.23), C.pants));
      const knee = pivot(0, -0.23, 0); leg.add(knee);
      knee.add(part(cyl(0.055, 0.05, 0.19), C.pants));
      const foot = pivot(0, -0.19, 0); knee.add(foot);
      const shoe = part(new THREE.BoxGeometry(0.11, 0.07, 0.2), C.shoe); shoe.position.set(0, -0.03, 0.04); foot.add(shoe);
      g.add(leg);
      r[side > 0 ? 'legL' : 'legR'] = leg; r[side > 0 ? 'kneeL' : 'kneeR'] = knee; r[side > 0 ? 'footL' : 'footR'] = foot;
    }
    const hips = r.hips = pivot(0, this.hipY, 0); g.add(hips);
    const torso = r.torso = pivot(); hips.add(torso);
    const shirt = part(new THREE.BoxGeometry(0.34, 0.44, 0.24), C.shirt); shirt.position.y = 0.2; torso.add(shirt);
    const belt = part(new THREE.BoxGeometry(0.35, 0.06, 0.25), C.pants, { outline: false }); belt.position.y = 0.01; torso.add(belt);
    for (const side of [1, -1]) {   // vest panels
      const v = part(new THREE.BoxGeometry(0.13, 0.4, 0.255), C.vest, { outline: false }); v.position.set(0.11 * side, 0.21, 0); torso.add(v);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.01), toon(0x24472f)); pocket.position.set(0.11 * side, 0.17, 0.13); torso.add(pocket);
    }
    const back = part(new THREE.BoxGeometry(0.35, 0.4, 0.04), C.vest, { outline: false }); back.position.set(0, 0.21, -0.11); torso.add(back);
    for (const side of [1, -1]) {
      const arm = pivot(0.2 * side, 0.4, 0);
      arm.add(part(cyl(0.05, 0.045, 0.22), C.shirt));
      const elbow = pivot(0, -0.22, 0); arm.add(elbow);
      elbow.add(part(cyl(0.045, 0.04, 0.18), C.shirt));
      const hand = part(new THREE.IcosahedronGeometry(0.045, 0), C.skin); hand.scale.set(0.85, 1.1, 0.9); hand.position.y = -0.21; elbow.add(hand);
      torso.add(arm);
      r[side > 0 ? 'armL' : 'armR'] = arm; r[side > 0 ? 'elbowL' : 'elbowR'] = elbow; r[side > 0 ? 'handL' : 'handR'] = hand;
    }
    // level (mastar) in the right hand
    const lvl = r.level = new THREE.Group();
    lvl.add(part(new THREE.BoxGeometry(0.05, 0.6, 0.035), C.level));
    const bub = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.04), toon(0x7fd6e8)); bub.position.y = 0.05; lvl.add(bub);
    lvl.position.set(0, -0.24, 0.03); lvl.rotation.x = 0.0; r.elbowR.add(lvl);
    const head = r.head = pivot(0, 0.42, 0); torso.add(head);
    head.add(part(new THREE.CylinderGeometry(0.05, 0.055, 0.06, 6), C.skin, { outline: false }));
    const skull = part(new THREE.IcosahedronGeometry(0.15, 1), C.skin); skull.position.y = 0.15; skull.scale.set(1, 1.02, 0.95); head.add(skull);
    const hat = part(new THREE.SphereGeometry(0.162, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), C.helmet); hat.position.y = 0.19; head.add(hat);
    const brim = part(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 10), C.helmet); brim.position.set(0, 0.19, 0.03); head.add(brim);
    const ridge = part(new THREE.BoxGeometry(0.04, 0.05, 0.3), C.helmet, { outline: false }); ridge.position.set(0, 0.33, 0); head.add(ridge);
    const face = pivot(0, 0.15, 0); head.add(face);
    this.eyes = [];
    for (const side of [1, -1]) {
      const eye = pivot(0.05 * side, 0.01, 0.138); eye.rotation.set(-0.1, 0.34 * side, 0);
      const white = new THREE.Mesh(new THREE.CircleGeometry(0.027, 10), toon(C.white)); white.position.z = 0.002; eye.add(white);
      const dot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.016, 0), toon(0x111111)); dot.scale.z = 0.5; dot.position.z = 0.006; eye.add(dot);
      face.add(eye); this.eyes.push({ eye, white, dot });
      const brow = part(new THREE.BoxGeometry(0.06, 0.016, 0.02), C.hair, { outline: false }); brow.position.set(0.052 * side, 0.058, 0.132); brow.rotation.y = 0.3 * side; face.add(brow);
      r[side > 0 ? 'browL' : 'browR'] = brow;
    }
    const nose = part(new THREE.IcosahedronGeometry(0.026, 0), 0xc08a66, { outline: false }); nose.position.set(0, -0.025, 0.148); face.add(nose);
    const mouth = r.mouth = new THREE.Mesh(new THREE.CircleGeometry(0.024, 10), toon(C.mouth)); mouth.position.set(0, -0.075, 0.135); mouth.rotation.x = -0.3; face.add(mouth);
  }
  face(e, talk, blink) {
    const r = this.rig;
    const up = e.browUp ?? 0, tilt = e.browTilt ?? 0, asym = e.browAsym ?? 0;
    r.browL.position.y = 0.058 + 0.025 * up + 0.018 * asym; r.browR.position.y = 0.058 + 0.025 * up;
    r.browL.rotation.z = -0.25 * tilt - 0.12 * asym; r.browR.rotation.z = 0.25 * tilt;
    const wide = e.wide ?? 0, open = clamp(1 - blink, 0.05, 1) * (1 - 0.5 * (e.squint ?? 0));
    for (const { white, dot } of this.eyes) { white.scale.setScalar(clamp(wide, 0, 1.5)); white.scale.y *= open; dot.scale.set(1, open, 0.5); }
    const m = clamp((e.mouth ?? 0) + talk * 0.85, 0, 1.5), smile = e.smile ?? 0;
    r.mouth.scale.set(1.2 + 0.4 * smile + 0.15 * m, 0.22 + 1.0 * m, 1);
  }
}
