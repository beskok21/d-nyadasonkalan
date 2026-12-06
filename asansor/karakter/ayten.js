// BAKIMCI AYTEN USTA — yan karakter (bilen taraf). Teyfik ile aynı iskelet (rig2.js) ve toon/kontur dili; silüet: kısa, sağlam yapılı.
// Turuncu iş tulumu, sarı baret, alet kemeri, sağ elde büyük anahtar, kısa siyah saç, kalın kaşlar, ciddi ve hafif alaycı ifade.
import * as THREE from 'three';
import { part, pivot, toon, clamp } from '../../pagoda/karakter/rig.js';
import { Biped, buildLimb, buildHand, poseHand, V3 } from '../../pagoda/karakter/rig2.js';
import { TEYFIK_DIM, TORSO_PROFILE } from '../../pagoda/karakter/teyfik.js';

export const AYTEN_COLORS = {
  skin: 0xd9a47e, skinDark: 0xb98260, blouse: 0xf2751f, blouseDark: 0xc95a10, apron: 0x7a4a22, apronDark: 0x5a3416, skirt: 0xf2751f, shoe: 0x2a2420,
  hair: 0x1a1512, brow: 0x14100e, white: 0xf7f4ee, mouth: 0x5a1414, helmet: 0xf5c518, helmetDark: 0xc79c0c, steel: 0xb9c0cb, steelDark: 0x7d8694, cheek: 0xd9806a,
};
const C = AYTEN_COLORS;
const KY = 0.88, KX = 1.2;
const lathe = (pts, segs = 9) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);

export class Ayten extends Biped {
  constructor() {
    const dim = {};
    for (const [n, v] of Object.entries(TEYFIK_DIM)) dim[n] = ['armSwing', 'armRest'].includes(n) ? v : v * KY;
    dim.hipX = TEYFIK_DIM.hipX * 1.02; dim.shoulderX = 0.172; dim.armRest = 0.2;
    super(dim);
    this.k = KY; this.name = 'Ayten';
    const g = this.group; g.name = 'Ayten';
    const r = this.rig, d = dim, k = KY, w = KX;
    const prof = TORSO_PROFILE.map(([rr, y]) => [rr * w, y * k]); this.profile = prof;
    this.torsoR = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const t = (y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1]); return prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * t; } return 0; };
    const pelvis = r.pelvis = pivot(0, d.hipIdle, 0, 'pelvis'); g.add(pelvis);
    pelvis.add(part(lathe([[0, -0.075 * k], [0.13 * w, -0.07 * k], [0.2 * w, -0.04 * k], [0.225 * w, 0.005 * k], [0.225 * w, 0.04 * k]], 9), C.skirt));
    for (const side of [1, -1]) {
      const leg = buildLimb(pelvis, [side * d.hipX, 0, 0], { L1: 0.2 * k, L2: 0.17 * k, r0: 0.058, r1: 0.052, r2: 0.047, colorU: C.skirt, colorF: C.skirt });
      const shoe = part(new THREE.BoxGeometry(0.105, 0.065, 0.18), C.shoe); shoe.position.set(0, -0.03, 0.035); leg.c.add(shoe);
      r[side > 0 ? 'legL' : 'legR'] = leg;
    }
    const spine = r.spine = pivot(0, 0.02 * k, 0, 'spine'); pelvis.add(spine);
    const chest = r.chest = pivot(0, 0.1 * k, 0, 'chest'); spine.add(chest);
    const belly = r.belly = pivot(0, -0.12 * k, 0); chest.add(belly);
    belly.add(part(lathe(prof, 9), C.blouse));
    // alet kemeri: bel kuşağı + toka + iki cep + çekiç sapı
    const beltY = 0.1 * k, bProf = prof.filter(([, y]) => y >= 0.05 * k && y <= 0.16 * k);
    const belt = part(new THREE.CylinderGeometry(0.255 * w, 0.255 * w, 0.045, 12), C.apron); belt.position.y = beltY; belly.add(belt);
    const buckle = part(new THREE.BoxGeometry(0.05, 0.04, 0.02), C.steel, { outline: false }); buckle.position.set(0, beltY, 0.255 * w); belly.add(buckle);
    for (const sx of [-1, 1]) { const pc = part(new THREE.BoxGeometry(0.075, 0.1, 0.05), C.apronDark); pc.position.set(sx * 0.17 * w, beltY - 0.04, 0.17 * w); pc.rotation.y = sx * 0.6; belly.add(pc); }
    const hamH = part(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 5), C.steelDark, { outline: false }); hamH.position.set(0.17 * w, beltY - 0.02, 0.21 * w); hamH.rotation.set(0.2, 0, 0.1); belly.add(hamH);
    void bProf;
    for (const side of [1, -1]) {
      const arm = buildLimb(chest, [side * d.shoulderX, 0.235 * k, 0], { L1: 0.2 * 0.98, L2: 0.17 * 0.98, r0: 0.05, r1: 0.046, r2: 0.04, colorU: C.blouse, colorF: C.blouse, foShort: 0.04 });
      const cuff = part(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8), C.blouseDark); cuff.position.y = 0.01; arm.c.add(cuff);
      const hd = buildHand(arm.c, side, C.skin, { k: 1.18 });
      const wrist = part(new THREE.IcosahedronGeometry(0.036, 0), C.skin, { outline: false }); arm.c.add(wrist);
      if (side < 0) { const wr = (this.wrench = new THREE.Group()); const sh = part(new THREE.CylinderGeometry(0.02, 0.024, 0.46, 6), C.steel); sh.position.y = -0.1; wr.add(sh); const jw = part(new THREE.BoxGeometry(0.13, 0.1, 0.034), C.steel); jw.position.y = -0.36; wr.add(jw); const gap = part(new THREE.BoxGeometry(0.05, 0.06, 0.04), C.steelDark, { outline: false }); gap.position.set(0, -0.395, 0); wr.add(gap); const grip = part(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 6), C.helmet); grip.position.y = 0.06; wr.add(grip); wr.position.set(0, -0.07, 0.04); wr.rotation.x = 0.4; arm.c.add(wr); }
      r[side > 0 ? 'armL' : 'armR'] = arm; (this.hands ??= {})[side > 0 ? 'L' : 'R'] = hd;
    }
    const neck = r.neck = pivot(0, 0.2 * k, 0, 'neck'); chest.add(neck);
    const nm = part(new THREE.CylinderGeometry(0.052, 0.062, 0.12, 8), C.skin, { outline: false }); nm.position.y = 0.04; neck.add(nm);
    this.tapes = [];
    // kafa: yuvarlak yüz, gri topuz, gözlük
    const head = r.head = pivot(0, 0.325 * k, 0, 'head'); chest.add(head);
    const skull = part(new THREE.IcosahedronGeometry(0.165, 1), C.skin); skull.scale.set(1.0, 0.98, 0.98); skull.position.y = 0.16; head.add(skull);
    const hair = part(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, 1.5), C.hair); hair.scale.set(1.0, 1.0, 1.02); hair.position.set(0, 0.17, -0.02); head.add(hair);
    // sarı baret: kubbe + siperlik + orta sırt
    const dome = part(new THREE.SphereGeometry(0.19, 12, 7, 0, Math.PI * 2, 0, 1.2), C.helmet); dome.position.set(0, 0.2, 0); dome.scale.set(1.0, 0.95, 1.04); head.add(dome);
    const brim = part(new THREE.CylinderGeometry(0.2, 0.2, 0.022, 12), C.helmetDark); brim.position.set(0, 0.215, 0.02); brim.scale.set(1, 1, 1.12); head.add(brim);
    const ridge = part(new THREE.BoxGeometry(0.05, 0.022, 0.34), C.helmetDark, { outline: false }); ridge.position.set(0, 0.375, 0); head.add(ridge);
    for (const side of [1, -1]) { const ear = part(new THREE.IcosahedronGeometry(0.036, 0), C.skin); ear.scale.set(0.6, 1.1, 0.8); ear.position.set(0.158 * side, 0.16, 0); head.add(ear); }
    const face = r.face = pivot(0, 0.16, 0); head.add(face);
    const nose = part(new THREE.IcosahedronGeometry(0.034, 0), C.skinDark, { outline: false }); nose.scale.set(0.9, 1.1, 1.2); nose.position.set(0, -0.02, 0.152); face.add(nose);
    this.eyes = [];
    for (const side of [1, -1]) {
      const eye = pivot(0.056 * side, 0.03, 0.14);
      const white = new THREE.Mesh(new THREE.CircleGeometry(0.027, 10), toon(C.white)); white.position.z = 0.002; eye.add(white);
      const dot = new THREE.Mesh(new THREE.IcosahedronGeometry(0.014, 0), toon(0x1a1a1a)); dot.scale.z = 0.5; dot.position.z = 0.006; eye.add(dot);
      eye.rotation.set(-0.12, 0.32 * side, 0);
      face.add(eye); this.eyes.push({ eye, white, dot });
      const brow = part(new THREE.BoxGeometry(0.085, 0.032, 0.03), C.brow, { outline: false });
      brow.position.set(0.056 * side, 0.098, 0.138); brow.rotation.y = 0.3 * side; face.add(brow); r[side > 0 ? 'browL' : 'browR'] = brow;
      const ch = part(new THREE.CircleGeometry(0.028, 8), C.cheek, { outline: false, cast: false }); ch.material = new THREE.MeshBasicMaterial({ color: C.cheek, transparent: true, opacity: 0.45, depthWrite: false }); ch.position.set(0.1 * side, -0.05, 0.12); ch.rotation.y = 0.8 * side; face.add(ch);
    }
    const mouth = r.mouth = new THREE.Mesh(new THREE.CircleGeometry(0.024, 10), toon(C.mouth));
    mouth.position.set(0, -0.085, 0.138); mouth.rotation.x = -0.3; face.add(mouth);
    const chin = part(new THREE.IcosahedronGeometry(0.045, 0), C.skin, { outline: false }); chin.position.set(0, -0.125, 0.085); chin.scale.set(1.3, 0.9, 1); face.add(chin);
    g.updateMatrixWorld(true);
  }
  setHand(side, spec) { poseHand(this.hands[side > 0 ? 'L' : 'R'], side, spec); }
  extras(s) {
    const t = s.t ?? 0; const sw = (s.sway ?? 0) + 0.05 * Math.sin(t * 2.3);
    void sw;
  }
  face(e, talk, blink) {
    const r = this.rig; const up = e.browUp ?? 0, tilt = e.browTilt ?? 0, asym = e.browAsym ?? 0;
    r.browL.position.y = 0.098 + 0.03 * up + 0.022 * asym; r.browR.position.y = 0.098 + 0.03 * up - 0.008 * asym;
    r.browL.rotation.z = -0.25 * tilt - 0.15 * asym; r.browR.rotation.z = 0.25 * tilt;
    const wide = e.wide ?? 0, squint = e.squint ?? 0, open = clamp(1 - blink, 0.05, 1) * (1 - 0.5 * squint);
    for (const { white, dot } of this.eyes) { white.scale.setScalar(clamp(wide + 0.95, 0, 1.5)); white.scale.y *= open; dot.scale.set(1 + 0.25 * wide, (1 + 0.25 * wide) * open, 0.5); }
    const m = clamp((e.mouth ?? 0) + talk * 0.9, 0, 1.6), smile = (e.smile ?? 0) - 0.05;      // temel: ciddi, hafif alaycı
    r.mouth.scale.set(1.15 + 0.4 * smile + 0.2 * m, 0.25 + 1.1 * m - 0.1 * smile, 1);
    r.mouth.position.y = -0.085 - 0.012 * m + 0.008 * smile;
  }
}
export const AYTEN_TEST_CAST = [['Ayten', () => new Ayten(), (c) => c]];
void V3;
