// HASAN USTA — side character. Same low-poly toon language as Teyfik, different silhouette and colours:
// short and wide, blue overalls, grey beard, thick black glasses, red beanie, tool pouch on the belt.
// Height ~1.0 m. Uses Teyfik's Character.setPose (same rig keys).
import * as THREE from 'three';
import { part, pivot, toon, clamp } from './rig.js';
import { Character } from './teyfik.js';

export const USTA_COLORS = {
  skin: 0xcf9d78, skinDark: 0xb08060, overall: 0x2f62a8, overallDark: 0x244f8a, shirt: 0xd7d2c4, beanie: 0xd23b2e, beanieCuff: 0xa82d24,
  beard: 0xb9b8b2, glasses: 0x15110e, boot: 0x4a3224, pouch: 0x8a5a32, pouchDark: 0x6b4426, mouth: 0x3a0a0a, white: 0xf7f4ee, torch: 0xf2c230,
};
const C = USTA_COLORS;
function cyl(r0, r1, h, segs = 7) { const g = new THREE.CylinderGeometry(r1, r0, h, segs); g.translate(0, -h / 2, 0); return g; }
function lathe(pts, segs) { return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs); }

export class Usta extends Character {
  constructor() {
    super();
    const g = this.group = new THREE.Group(); g.name = 'HasanUsta';
    const r = this.rig = {};
    this.hipY = 0.36; this.legY = 0.34; this.seatY = 0.36;
    for (const side of [1, -1]) {
      const leg = pivot(0.1 * side, this.legY, 0);
      leg.add(part(cyl(0.075, 0.068, 0.16), C.overall));
      const knee = pivot(0, -0.16, 0); leg.add(knee);
      knee.add(part(cyl(0.068, 0.066, 0.13), C.overall));
      const foot = pivot(0, -0.13, 0); knee.add(foot);
      const boot = part(new THREE.BoxGeometry(0.14, 0.085, 0.22), C.boot); boot.position.set(0, -0.035, 0.04); foot.add(boot);
      g.add(leg);
      r[side > 0 ? 'legL' : 'legR'] = leg; r[side > 0 ? 'kneeL' : 'kneeR'] = knee; r[side > 0 ? 'footL' : 'footR'] = foot;
    }
    const hips = r.hips = pivot(0, this.hipY, 0, 'hips'); g.add(hips);
    const torso = r.torso = pivot(0, 0, 0, 'torso'); hips.add(torso);
    // wide barrel torso (overall), bib panel, straps
    const body = part(lathe([[0.2, -0.04], [0.27, 0.05], [0.3, 0.17], [0.28, 0.3], [0.22, 0.39], [0.12, 0.44], [0, 0.45]], 8), C.overall);
    torso.add(body);
    const bib = part(new THREE.BoxGeometry(0.27, 0.23, 0.04), C.overallDark, { outline: false }); bib.position.set(0, 0.27, 0.268); bib.rotation.x = -0.14; torso.add(bib);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.012), toon(C.overall)); pocket.position.set(0, 0.3, 0.295); pocket.rotation.x = -0.14; torso.add(pocket);
    for (const s of [1, -1]) { const strap = part(new THREE.BoxGeometry(0.045, 0.32, 0.03), C.overallDark, { outline: false }); strap.position.set(0.11 * s, 0.33, 0.24); strap.rotation.set(-0.3, 0, 0.1 * s); torso.add(strap); }
    const collar = part(new THREE.CylinderGeometry(0.09, 0.12, 0.05, 8), C.shirt, { outline: false }); collar.position.y = 0.43; torso.add(collar);
    // belt + tool pouch (bel çantası) on the left hip
    const belt = part(new THREE.CylinderGeometry(0.288, 0.296, 0.05, 8), C.pouchDark, { outline: false }); belt.position.y = 0.04; torso.add(belt);
    const pouch = r.pouch = pivot(0.2, 0.03, 0.2); pouch.rotation.y = 0.65; torso.add(pouch);
    pouch.add(part(new THREE.BoxGeometry(0.15, 0.12, 0.08), C.pouch));
    const flap = part(new THREE.BoxGeometry(0.155, 0.045, 0.085), C.pouchDark, { outline: false }); flap.position.y = 0.05; pouch.add(flap);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.01), toon(0xd9a52c)); buckle.position.set(0, 0.02, 0.045); pouch.add(buckle);
    const spanner = part(new THREE.BoxGeometry(0.025, 0.13, 0.02), 0xb7c0c8, { outline: false }); spanner.position.set(0.04, 0.1, 0); spanner.rotation.z = 0.2; pouch.add(spanner);
    // arms
    for (const side of [1, -1]) {
      const arm = pivot(0.28 * side, 0.34, 0.0);
      arm.add(part(cyl(0.062, 0.058, 0.17, 6), C.overall));
      const elbow = pivot(0, -0.17, 0); arm.add(elbow);
      elbow.add(part(cyl(0.058, 0.052, 0.14, 6), C.overall));
      const cuff = part(cyl(0.058, 0.058, 0.03, 6), C.shirt, { outline: false }); cuff.position.y = -0.125; elbow.add(cuff);
      const hand = part(new THREE.IcosahedronGeometry(0.055, 0), C.skin); hand.scale.set(0.9, 1.1, 0.95); hand.position.y = -0.18; elbow.add(hand);
      torso.add(arm);
      r[side > 0 ? 'armL' : 'armR'] = arm; r[side > 0 ? 'elbowL' : 'elbowR'] = elbow; r[side > 0 ? 'handL' : 'handR'] = hand;
    }
    // head
    const head = r.head = pivot(0, 0.43, 0, 'head'); head.scale.setScalar(1.05); torso.add(head);
    const skull = part(new THREE.IcosahedronGeometry(0.16, 1), C.skin); skull.scale.set(1.04, 0.98, 0.98); skull.position.y = 0.15; head.add(skull);
    for (const s of [1, -1]) { const ear = part(new THREE.IcosahedronGeometry(0.035, 0), C.skin); ear.scale.set(0.6, 1, 0.8); ear.position.set(0.168 * s, 0.14, 0); head.add(ear); }
    // red beanie: dome + folded cuff + pom
    const dome = part(new THREE.SphereGeometry(0.172, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5), C.beanie); dome.position.y = 0.205; dome.scale.set(1.04, 1.0, 1.02); head.add(dome);
    const cuffB = part(new THREE.CylinderGeometry(0.176, 0.18, 0.06, 8), C.beanieCuff); cuffB.position.y = 0.2; head.add(cuffB);
    const pom = part(new THREE.IcosahedronGeometry(0.04, 0), C.beanieCuff, { outline: false }); pom.position.y = 0.385; head.add(pom);
    const face = r.face = pivot(0, 0.15, 0); head.add(face);
    const nose = part(new THREE.IcosahedronGeometry(0.034, 0), C.skinDark, { outline: false }); nose.scale.set(0.95, 0.95, 1.1); nose.position.set(0, -0.015, 0.158); face.add(nose);
    this.eyes = [];
    for (const side of [1, -1]) {
      const eye = pivot(0.058 * side, 0.025, 0.148); eye.rotation.set(-0.15, 0.3 * side, 0);
      const white = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), toon(C.white)); white.position.z = 0.002; eye.add(white);
      const dot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.017, 0), toon(0x111111)); dot.scale.z = 0.5; dot.position.z = 0.006; eye.add(dot);
      face.add(eye); this.eyes.push({ eye, white, dot });
      // thick-rimmed round glasses
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.011, 4, 10), toon(C.glasses)); rim.position.set(0.058 * side, 0.025, 0.162); rim.rotation.y = 0.3 * side; face.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.046, 10), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.16 })); lens.position.set(0.058 * side, 0.025, 0.166); lens.rotation.y = 0.3 * side; face.add(lens);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.15), toon(C.glasses)); arm.position.set(0.1 * side, 0.03, 0.09); arm.rotation.y = -0.15 * side; face.add(arm);
      // bushy grey brows (above the glasses)
      const brow = part(new THREE.BoxGeometry(0.09, 0.03, 0.03), C.beard, { outline: false }); brow.position.set(0.062 * side, 0.095, 0.15); brow.rotation.y = 0.28 * side; face.add(brow);
      r[side > 0 ? 'browL' : 'browR'] = brow;
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.012), toon(C.glasses)); bridge.position.set(0, 0.03, 0.17); face.add(bridge);
    // grey beard + moustache
    const beard = part(lathe([[0.0, -0.17], [0.07, -0.165], [0.13, -0.12], [0.16, -0.06], [0.165, -0.015], [0.0, -0.015]], 7), C.beard, { outline: false }); beard.scale.set(1, 1, 0.98); beard.position.set(0, 0.0, 0.0); face.add(beard);
    const beardF = part(new THREE.IcosahedronGeometry(0.1, 0), C.beard, { outline: false }); beardF.scale.set(1.0, 1.1, 0.75); beardF.position.set(0, -0.11, 0.095); face.add(beardF);
    for (const side of [1, -1]) { const st = part(new THREE.CapsuleGeometry(0.02, 0.06, 3, 6), C.beard, { outline: false }); st.position.set(0.04 * side, -0.052, 0.158); st.rotation.set(0.2, 0.25 * side, 1.3 * side); face.add(st); }
    const mouth = r.mouth = new THREE.Mesh(new THREE.CircleGeometry(0.026, 10), toon(C.mouth)); mouth.position.set(0, -0.088, 0.168); mouth.rotation.x = -0.25; face.add(mouth);
    // flashlight (hidden unless used): lives on the right hand
    const torch = r.torch = new THREE.Group();
    torch.add(part(cyl(0.028, 0.028, 0.17, 6), C.torch, { outline: true, ow: 0.008 }));
    const headT = part(cyl(0.04, 0.04, 0.05, 8), 0x2b2b30, { outline: true, ow: 0.008 }); headT.position.y = -0.17; torch.add(headT);
    const lensT = new THREE.Mesh(new THREE.CircleGeometry(0.036, 8), new THREE.MeshBasicMaterial({ color: 0xfff6c8 })); lensT.rotation.x = Math.PI / 2; lensT.position.y = -0.196; torch.add(lensT); r.torchLens = lensT;
    torch.position.set(0, -0.18, 0.04); torch.rotation.x = -Math.PI / 2 + 0.0; torch.visible = false; r.elbowR.add(torch);
  }
  face(e, talk, blink) {
    const r = this.rig;
    const up = e.browUp ?? 0, tilt = e.browTilt ?? 0, asym = e.browAsym ?? 0;
    r.browL.position.y = 0.095 + 0.03 * up + 0.02 * asym; r.browR.position.y = 0.095 + 0.03 * up;
    r.browL.rotation.z = -0.25 * tilt - 0.12 * asym; r.browR.rotation.z = 0.25 * tilt;
    const wide = e.wide ?? 0, squint = e.squint ?? 0;
    const open = clamp(1 - blink, 0.05, 1) * (1 - 0.5 * squint);
    for (const { white, dot } of this.eyes) { white.scale.setScalar(clamp(wide, 0, 1.5)); white.scale.y *= open; dot.scale.set(1 + 0.2 * wide, (1 + 0.2 * wide) * open, 0.5); }
    const m = clamp((e.mouth ?? 0) + talk * 0.8, 0, 1.5), smile = e.smile ?? 0;
    r.mouth.scale.set(1.1 + 0.3 * smile + 0.15 * m, 0.22 + 1.0 * m, 1);
  }
}
