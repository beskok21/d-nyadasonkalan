// BEKİR — AVM güvenlikçisi (yan karakter). Teyfik ile aynı iskelet (rig2.js), aynı toon/kontur dili; silüet farklı: uzun, ince, hafif kambur.
// Lacivert üniforma, kırmızı-beyaz yaka bandı, boynunda düdük, belinde telsiz; uzun yüz, kalın kaş, göz altı torbaları, kısa gri saç, bıyıksız.
import * as THREE from 'three';
import { part, pivot, toon, clamp } from '../../pagoda/karakter/rig.js';
import { Biped, buildLimb, buildHand, poseHand, V3 } from '../../pagoda/karakter/rig2.js';
import { TEYFIK_DIM, TORSO_PROFILE } from '../../pagoda/karakter/teyfik.js';

export const BEKIR_COLORS = {
  skin: 0xd8ad88, skinDark: 0xb98a6c, bag: 0xa97a72, shirt: 0x34498a, shirtDark: 0x24366b, pants: 0x27325f, shoe: 0x111111,
  hair: 0xa4a4a8, brow: 0x2a2220, white: 0xf3f1ea, red: 0xd2352b, mouth: 0x3a0a0a, metal: 0xc8cdd4, radio: 0x23252b,
};
const C = BEKIR_COLORS;
const KY = 1.5, KX = 0.62;       // boy ve genişlik çarpanı (Teyfik'e göre)
const lathe = (pts, segs = 9) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);

export class Bekir extends Biped {
  constructor() {
    const dim = {};
    for (const [n, v] of Object.entries(TEYFIK_DIM)) dim[n] = ['armSwing', 'armRest'].includes(n) ? v : v * KY;
    dim.hipX = TEYFIK_DIM.hipX * KX * 1.05; dim.shoulderX = 0.108; dim.armRest = 0.16;
    super(dim);
    this.k = KY; this.name = 'Bekir';
    const g = this.group; g.name = 'Bekir';
    const r = this.rig, d = dim, k = KY, w = KX;
    const prof = TORSO_PROFILE.map(([rr, y]) => [rr * w, y * k]); this.profile = prof;
    this.torsoR = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const t = (y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1]); return prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * t; } return 0; };
    const pelvis = r.pelvis = pivot(0, d.hipIdle, 0, 'pelvis'); g.add(pelvis);
    pelvis.add(part(lathe([[0, -0.075 * k], [0.12 * w, -0.07 * k], [0.185 * w, -0.04 * k], [0.205 * w, 0.005 * k], [0.205 * w, 0.04 * k]], 9), C.pants));
    // kemer + toka + telsiz (pelvise bağlı)
    const belt = part(new THREE.CylinderGeometry(0.135, 0.135, 0.04, 10), 0x0e0e12, { outline: false }); belt.position.y = 0.045; pelvis.add(belt);
    const buckle = part(new THREE.BoxGeometry(0.05, 0.045, 0.012), C.metal, { outline: false }); buckle.position.set(0, 0.045, 0.138); pelvis.add(buckle);
    const radio = part(new THREE.BoxGeometry(0.05, 0.1, 0.035), C.radio); radio.position.set(0.138, 0.06, 0.0); radio.rotation.z = -0.08; pelvis.add(radio);
    const ant = part(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 5), 0x0a0a0a, { outline: false }); ant.position.set(0.012, 0.085, 0); radio.add(ant);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.004), new THREE.MeshBasicMaterial({ color: 0x5dff8a })); led.position.set(0, 0.02, 0.019); radio.add(led);
    for (const side of [1, -1]) {
      const leg = buildLimb(pelvis, [side * d.hipX, 0, 0], { L1: 0.2 * k, L2: 0.17 * k, r0: 0.052, r1: 0.047, r2: 0.043, colorU: C.pants, colorF: C.pants });
      const shoe = part(new THREE.BoxGeometry(0.1, 0.07, 0.22), C.shoe); shoe.position.set(0, -0.03, 0.05); leg.c.add(shoe);
      r[side > 0 ? 'legL' : 'legR'] = leg;
    }
    const spine = r.spine = pivot(0, 0.02 * k, 0, 'spine'); pelvis.add(spine);
    const chest = r.chest = pivot(0, 0.1 * k, 0, 'chest'); spine.add(chest);
    const belly = r.belly = pivot(0, -0.12 * k, 0); chest.add(belly);
    belly.add(part(lathe(prof, 9), C.shirt));
    const pocket = part(new THREE.BoxGeometry(0.06, 0.06, 0.012), C.shirtDark, { outline: false }); pocket.position.set(-0.075, 0.38, 0.152); pocket.rotation.x = -0.25; belly.add(pocket);
    const badge = part(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 8), 0xe3c24a, { outline: false }); badge.rotation.x = Math.PI / 2; badge.position.set(0.075, 0.4, 0.15); belly.add(badge);
    // kollar: göğsün çocuğu
    for (const side of [1, -1]) {
      const arm = buildLimb(chest, [side * d.shoulderX, 0.24 * k, 0], { L1: 0.2 * 1.4, L2: 0.17 * 1.4, r0: 0.042, r1: 0.038, r2: 0.034, colorU: C.shirt, colorF: C.shirt, foShort: 0.036 });
      const cuff = part(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 8), C.shirtDark); cuff.position.y = 0.01; arm.c.add(cuff);
      const hd = buildHand(arm.c, side, C.skin, { k: 1.15 });
      const wrist = part(new THREE.IcosahedronGeometry(0.032, 0), C.skin, { outline: false }); arm.c.add(wrist);
      r[side > 0 ? 'armL' : 'armR'] = arm; (this.hands ??= {})[side > 0 ? 'L' : 'R'] = hd;
    }
    // boyun, yaka bandı (kırmızı-beyaz), düdük
    const neck = r.neck = pivot(0, 0.2 * k, 0, 'neck'); chest.add(neck);
    const nm = part(new THREE.CylinderGeometry(0.046, 0.054, 0.14, 8), C.skin, { outline: false }); nm.position.y = 0.05; neck.add(nm);
    for (let i = 0; i < 8; i++) {
      const seg = part(new THREE.CylinderGeometry(0.072, 0.082, 0.05, 4, 1, false, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? C.white : C.red, { outline: false });
      seg.position.y = 0.45; seg.scale.set(1.15, 1, 1.15); chest.add(seg);
    }
    const collar = part(new THREE.CylinderGeometry(0.066, 0.078, 0.025, 10, 1, true), C.shirtDark, { outline: false }); collar.position.y = 0.49; collar.scale.set(1.15, 1, 1.15); chest.add(collar);
    for (const side of [1, -1]) { const cd = part(new THREE.BoxGeometry(0.008, 0.3, 0.008), 0x15151a, { outline: false }); cd.position.set(side * 0.045, 0.31, 0.145); cd.rotation.set(0.0, 0, side * 0.2); chest.add(cd); }
    const whistle = this.whistle = pivot(0, 0.17, 0.166); chest.add(whistle);
    const wb = part(new THREE.CapsuleGeometry(0.016, 0.045, 3, 6), C.metal, { outline: false }); wb.rotation.z = Math.PI / 2; whistle.add(wb);
    const wh = part(new THREE.BoxGeometry(0.024, 0.018, 0.022), C.metal, { outline: false }); wh.position.set(-0.034, 0.006, 0); whistle.add(wh);
    // kafa: uzun yüz, kısa gri saç
    const head = r.head = pivot(0, 0.325 * k, 0, 'head'); head.scale.setScalar(1.0); chest.add(head);
    const skull = part(new THREE.IcosahedronGeometry(0.15, 1), C.skin); skull.scale.set(0.86, 1.22, 0.95); skull.position.y = 0.17; head.add(skull);
    const hair = part(new THREE.SphereGeometry(0.158, 10, 6, 0, Math.PI * 2, 0, 1.25), C.hair, { outline: true }); hair.scale.set(0.9, 1.2, 1.0); hair.position.set(0, 0.185, -0.012); head.add(hair);
    for (const side of [1, -1]) {
      const ear = part(new THREE.IcosahedronGeometry(0.035, 0), C.skin); ear.scale.set(0.6, 1.1, 0.8); ear.position.set(0.138 * side, 0.17, 0); head.add(ear);
    }
    const face = r.face = pivot(0, 0.17, 0); head.add(face);
    const nose = part(new THREE.IcosahedronGeometry(0.034, 0), C.skinDark, { outline: false }); nose.scale.set(0.8, 1.35, 1.2); nose.position.set(0, -0.025, 0.142); face.add(nose);
    this.eyes = [];
    for (const side of [1, -1]) {
      const eye = pivot(0.048 * side, 0.035, 0.132);
      const white = new THREE.Mesh(new THREE.CircleGeometry(0.026, 10), toon(C.white)); white.position.z = 0.002; eye.add(white);
      const dot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.014, 0), toon(0x111111)); dot.scale.z = 0.5; dot.position.z = 0.006; eye.add(dot);
      eye.rotation.set(-0.15, 0.34 * side, 0);
      face.add(eye); this.eyes.push({ eye, white, dot });
      const bag = part(new THREE.IcosahedronGeometry(0.02, 0), C.bag, { outline: false }); bag.scale.set(1.5, 0.55, 0.5); bag.position.set(0.05 * side, 0.0, 0.134); bag.rotation.set(-0.15, 0.34 * side, 0); face.add(bag);   // göz altı torbası
      const brow = part(new THREE.BoxGeometry(0.075, 0.03, 0.026), C.brow, { outline: false });
      brow.position.set(0.05 * side, 0.088, 0.128); brow.rotation.y = 0.32 * side; face.add(brow);
      r[side > 0 ? 'browL' : 'browR'] = brow;
    }
    const mouth = r.mouth = new THREE.Mesh(new THREE.CircleGeometry(0.024, 10), toon(C.mouth));
    mouth.position.set(0, -0.092, 0.12); mouth.rotation.x = -0.3; face.add(mouth);
    const chin = part(new THREE.IcosahedronGeometry(0.04, 0), C.skin, { outline: false }); chin.position.set(0, -0.135, 0.075); chin.scale.set(1.2, 0.9, 1); face.add(chin);
    g.updateMatrixWorld(true);
  }
  setHand(side, spec) { poseHand(this.hands[side > 0 ? 'L' : 'R'], side, spec); }
  extras(s) {
    const t = s.t ?? 0; this.whistle.rotation.z = 0.05 * Math.sin(t * 2.1) + (s.whistleSwing ?? 0);
  }
  face(e, talk, blink) {
    const r = this.rig;
    const up = e.browUp ?? 0, tilt = e.browTilt ?? 0, asym = e.browAsym ?? 0;
    r.browL.position.y = 0.088 + 0.03 * up + 0.022 * asym - 0.008; r.browR.position.y = 0.088 + 0.03 * up - 0.008 * asym - 0.008;
    r.browL.rotation.z = -0.25 * tilt - 0.15 * asym - 0.1; r.browR.rotation.z = 0.25 * tilt + 0.1;     // yorgun: kaşlar hafif düşük
    const wide = e.wide ?? 0, squint = Math.min(1, (e.squint ?? 0) + 0.32);                             // yorgun: göz kapakları yarı
    const open = clamp(1 - blink, 0.05, 1) * (1 - 0.55 * squint);
    for (const { white, dot } of this.eyes) {
      white.scale.setScalar(clamp(wide + 0.9, 0, 1.5)); white.scale.y *= open;
      dot.scale.set(1 + 0.25 * wide, (1 + 0.25 * wide) * open, 0.5);
    }
    const m = clamp((e.mouth ?? 0) + talk * 0.9, 0, 1.6), smile = e.smile ?? 0;
    r.mouth.scale.set(1.1 + 0.35 * smile + 0.2 * m, 0.25 + 1.1 * m, 1);
    r.mouth.position.y = -0.092 - 0.012 * m + 0.006 * smile - 0.006;
  }
}
export const BEKIR_TEST_CAST = [['Bekir', () => new Bekir(), (c) => c]];
void V3;
