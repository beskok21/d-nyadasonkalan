// TERZİ ŞÜKRAN TEYZE — yan karakter (bilen taraf). Teyfik/Bekir ile aynı iskelet (rig2.js) ve toon/kontur dili; silüet: kısa, yuvarlak.
// Gri topuz, kalın çerçeveli gözlük, boynunda sarı mezura, mor önlük, parmaklarda yüksük, sevecen ama kesin ifade.
import * as THREE from 'three';
import { part, pivot, toon, clamp } from '../../pagoda/karakter/rig.js';
import { Biped, buildLimb, buildHand, poseHand, V3 } from '../../pagoda/karakter/rig2.js';
import { TEYFIK_DIM, TORSO_PROFILE } from '../../pagoda/karakter/teyfik.js';

export const SUKRAN_COLORS = {
  skin: 0xe2b995, skinDark: 0xc69473, blouse: 0xeadcc2, blouseDark: 0xc9b894, apron: 0x7b4fb4, apronDark: 0x5c3a8c, skirt: 0x4a3a58, shoe: 0x3a2a22,
  hair: 0xbcbcc2, brow: 0x6a6a70, white: 0xf7f4ee, mouth: 0x5a1414, tape: 0xf2cb2e, frame: 0x1b1410, thimble: 0xd4d8de, cheek: 0xe79a8a,
};
const C = SUKRAN_COLORS;
const KY = 0.86, KX = 1.12;
const lathe = (pts, segs = 9) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs);

export class Sukran extends Biped {
  constructor() {
    const dim = {};
    for (const [n, v] of Object.entries(TEYFIK_DIM)) dim[n] = ['armSwing', 'armRest'].includes(n) ? v : v * KY;
    dim.hipX = TEYFIK_DIM.hipX * 1.02; dim.shoulderX = 0.172; dim.armRest = 0.2;
    super(dim);
    this.k = KY; this.name = 'Sukran';
    const g = this.group; g.name = 'Sukran';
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
    // mor önlük: gövdeyi saran kabuk (belden göğse) + önlük göğüslüğü + askılar + cep
    const apronProf = prof.filter(([, y]) => y <= 0.36 * k).map(([rr, y]) => [rr * 1.045 + 0.004, y]);
    belly.add(part(lathe(apronProf, 9), C.apron, { outline: true }));
    const bib = part(new THREE.BoxGeometry(0.2 * w, 0.13, 0.022), C.apron); bib.position.set(0, 0.405 * k, 0.136 * w); bib.rotation.x = -0.1; belly.add(bib);
    for (const side of [1, -1]) { const st = part(new THREE.BoxGeometry(0.03, 0.17, 0.016), C.apronDark, { outline: false }); st.position.set(side * 0.08 * w, 0.455 * k, 0.095 * w); st.rotation.set(-0.45, 0, side * -0.18); belly.add(st); }
    const pocket = part(new THREE.BoxGeometry(0.13, 0.085, 0.014), C.apronDark, { outline: false }); pocket.position.set(0, 0.2 * k, 0.215 * w); pocket.rotation.x = -0.05; belly.add(pocket);
    for (let i = 0; i < 3; i++) { const pin = part(new THREE.SphereGeometry(0.008, 5, 4), [0xe5483b, 0x4aa3ff, 0xf2cb2e][i], { outline: false }); pin.position.set(-0.035 + i * 0.035, 0.248 * k, 0.222 * w); belly.add(pin); }
    for (const side of [1, -1]) {
      const arm = buildLimb(chest, [side * d.shoulderX, 0.235 * k, 0], { L1: 0.2 * 0.98, L2: 0.17 * 0.98, r0: 0.05, r1: 0.046, r2: 0.04, colorU: C.blouse, colorF: C.blouse, foShort: 0.04 });
      const cuff = part(new THREE.CylinderGeometry(0.046, 0.046, 0.03, 8), C.blouseDark); cuff.position.y = 0.01; arm.c.add(cuff);
      const hd = buildHand(arm.c, side, C.skin, { k: 1.18 });
      const wrist = part(new THREE.IcosahedronGeometry(0.036, 0), C.skin, { outline: false }); arm.c.add(wrist);
      for (const f of [hd.idx.k2, hd.mid.k2]) { const th = part(new THREE.CylinderGeometry(0.0125, 0.0145, 0.02, 7), C.thimble, { outline: false }); th.position.y = -0.03; f.add(th); }
      r[side > 0 ? 'armL' : 'armR'] = arm; (this.hands ??= {})[side > 0 ? 'L' : 'R'] = hd;
    }
    const neck = r.neck = pivot(0, 0.2 * k, 0, 'neck'); chest.add(neck);
    const nm = part(new THREE.CylinderGeometry(0.052, 0.062, 0.12, 8), C.skin, { outline: false }); nm.position.y = 0.04; neck.add(nm);
    // sarı mezura: boyunda halka + önden sarkan iki şerit (tik çizgili)
    const band = part(new THREE.TorusGeometry(0.088, 0.011, 5, 14), C.tape, { outline: false }); band.rotation.x = Math.PI / 2; band.position.y = 0.455 * k; band.scale.set(1.12, 1.0, 1.0); chest.add(band);
    this.tapes = [];
    for (const side of [1, -1]) {
      const strip = pivot(side * 0.045, 0.45 * k, 0.1); chest.add(strip);
      const sb = part(new THREE.BoxGeometry(0.034, 0.3, 0.005), C.tape, { outline: false }); sb.position.y = -0.15; strip.add(sb);
      for (let i = 0; i < 8; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(i % 2 ? 0.014 : 0.026, 0.004, 0.006), new THREE.MeshBasicMaterial({ color: 0x1a1a1a })); tk.position.set(0, -0.03 - i * 0.034, 0.002); strip.add(tk); }
      strip.rotation.x = -0.12; this.tapes.push(strip);
    }
    // kafa: yuvarlak yüz, gri topuz, gözlük
    const head = r.head = pivot(0, 0.325 * k, 0, 'head'); chest.add(head);
    const skull = part(new THREE.IcosahedronGeometry(0.165, 1), C.skin); skull.scale.set(1.0, 0.98, 0.98); skull.position.y = 0.16; head.add(skull);
    const hair = part(new THREE.SphereGeometry(0.172, 10, 6, 0, Math.PI * 2, 0, 1.22), C.hair); hair.scale.set(1.0, 1.0, 1.02); hair.position.set(0, 0.17, -0.02); head.add(hair);
    const bun = part(new THREE.IcosahedronGeometry(0.085, 1), C.hair); bun.position.set(0, 0.35, -0.06); head.add(bun);
    const pin = part(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 5), C.thimble, { outline: false }); pin.position.set(0, 0.35, -0.06); pin.rotation.z = 1.2; head.add(pin);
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
      const ring = part(new THREE.TorusGeometry(0.047, 0.0085, 5, 14), C.frame, { outline: false }); ring.position.set(0, 0, 0.016); eye.add(ring);        // kalın çerçeve
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.046, 14), new THREE.MeshBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.16, depthWrite: false })); lens.position.z = 0.015; eye.add(lens);
      const brow = part(new THREE.BoxGeometry(0.07, 0.022, 0.022), C.brow, { outline: false });
      brow.position.set(0.056 * side, 0.098, 0.138); brow.rotation.y = 0.3 * side; face.add(brow); r[side > 0 ? 'browL' : 'browR'] = brow;
      const ch = part(new THREE.CircleGeometry(0.028, 8), C.cheek, { outline: false, cast: false }); ch.material = new THREE.MeshBasicMaterial({ color: C.cheek, transparent: true, opacity: 0.45, depthWrite: false }); ch.position.set(0.1 * side, -0.05, 0.12); ch.rotation.y = 0.8 * side; face.add(ch);
    }
    const bridge = part(new THREE.BoxGeometry(0.03, 0.01, 0.01), C.frame, { outline: false }); bridge.position.set(0, 0.032, 0.152); face.add(bridge);
    const mouth = r.mouth = new THREE.Mesh(new THREE.CircleGeometry(0.024, 10), toon(C.mouth));
    mouth.position.set(0, -0.085, 0.138); mouth.rotation.x = -0.3; face.add(mouth);
    const chin = part(new THREE.IcosahedronGeometry(0.045, 0), C.skin, { outline: false }); chin.position.set(0, -0.125, 0.085); chin.scale.set(1.3, 0.9, 1); face.add(chin);
    g.updateMatrixWorld(true);
  }
  setHand(side, spec) { poseHand(this.hands[side > 0 ? 'L' : 'R'], side, spec); }
  extras(s) {
    const t = s.t ?? 0; const sw = (s.sway ?? 0) + 0.05 * Math.sin(t * 2.3);
    this.tapes.forEach((st, i) => { st.rotation.z = (i ? -1 : 1) * 0.03 + 0.05 * Math.sin(t * 2.6 + i); st.rotation.x = -0.12 + 0.06 * Math.sin(t * 2.1 + i * 1.4) + sw * 0.05; });
  }
  face(e, talk, blink) {
    const r = this.rig; const up = e.browUp ?? 0, tilt = e.browTilt ?? 0, asym = e.browAsym ?? 0;
    r.browL.position.y = 0.098 + 0.03 * up + 0.022 * asym; r.browR.position.y = 0.098 + 0.03 * up - 0.008 * asym;
    r.browL.rotation.z = -0.25 * tilt - 0.15 * asym; r.browR.rotation.z = 0.25 * tilt;
    const wide = e.wide ?? 0, squint = e.squint ?? 0, open = clamp(1 - blink, 0.05, 1) * (1 - 0.5 * squint);
    for (const { white, dot } of this.eyes) { white.scale.setScalar(clamp(wide + 0.95, 0, 1.5)); white.scale.y *= open; dot.scale.set(1 + 0.25 * wide, (1 + 0.25 * wide) * open, 0.5); }
    const m = clamp((e.mouth ?? 0) + talk * 0.9, 0, 1.6), smile = (e.smile ?? 0) + 0.25;      // temel: hafif gülümseme
    r.mouth.scale.set(1.15 + 0.4 * smile + 0.2 * m, 0.25 + 1.1 * m - 0.1 * smile, 1);
    r.mouth.position.y = -0.085 - 0.012 * m + 0.008 * smile;
  }
}
export const SUKRAN_TEST_CAST = [['Sukran', () => new Sukran(), (c) => c]];
void V3;
