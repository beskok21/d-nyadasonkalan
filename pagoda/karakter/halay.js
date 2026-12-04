// Arka plan halayı: kedi (sıra başı, mendil), eşek (orta), köpek (sıra sonu). 120 BPM, 2 sn'lik 4 vuruşluk döngü:
// vuruş1 iki adım sağa, vuruş2 tekme, vuruş3 iki adım sola, vuruş4 omuz sallama. Eller IK ile birbirinin içine biner.
import * as THREE from 'three';
import { Animal } from './hayvan.js';
import { track, smooth, clamp } from './rig.js';

export const BPM = 120, BEAT = 60 / BPM;
const sm = smooth;
const SPACE0 = 0.46;                                   // dansçı merkezleri arası (S=1 için, m)

/** bir vuruş içindeki 0..1 konum ve vuruş numarası (0..3) */
export function beatInfo(t) { const c = ((t / (4 * BEAT)) % 1 + 1) % 1, b = Math.floor(c * 4), p = c * 4 - b; return { b, p, cyc: c }; }

// tek dansçı için yerel hareket (x kayması, ayak hedefleri, zıplama, omuz); herkes aynı hareketi yapar → eller hep aynı mesafede
export function danceState(t, k = 1, kStep = k) {
  const { b, p } = beatInfo(t), hx = 0.095 * k;
  const STEP = 0.2 * kStep;
  let x = 0, fR = [hx, 0, 0], fL = [-hx, 0, 0], hop = 0, shoulder = 0, kick = 0;       // fR = ekranda sağ ayak (+x)
  if (b === 0) {                                  // iki adım sağa: önce +x ayağı, sonra −x ayağı
    x = STEP * sm(p);
    const a = sm(clamp(p / 0.5)), c = sm(clamp((p - 0.5) / 0.5));
    fR = [hx + STEP * a * 1.0 + 0, 0.05 * Math.sin(Math.PI * clamp(p / 0.5)), 0];
    fL = [-hx + STEP * c, 0.05 * Math.sin(Math.PI * clamp((p - 0.5) / 0.5)), 0];
    hop = 0.012 * Math.sin(Math.PI * p * 2);
  } else if (b === 1) {                           // tekme/vurma: +x ayağı öne vurur, gövde sıçrar
    x = STEP;
    const kk = Math.sin(Math.PI * clamp(p / 0.6));
    fR = [hx + STEP, 0.14 * kk, 0.26 * kk]; fL = [-hx + STEP, 0, 0];
    hop = 0.03 * Math.sin(Math.PI * clamp(p / 0.6)); kick = kk;
  } else if (b === 2) {                           // iki adım sola
    x = STEP * (1 - sm(p));
    const a = sm(clamp(p / 0.5)), c = sm(clamp((p - 0.5) / 0.5));
    fL = [-hx + STEP * (1 - a), 0.05 * Math.sin(Math.PI * clamp(p / 0.5)), 0];
    fR = [hx + STEP * (1 - c), 0.05 * Math.sin(Math.PI * clamp((p - 0.5) / 0.5)), 0];
    hop = 0.012 * Math.sin(Math.PI * p * 2);
  } else {                                        // omuz sallama
    fR = [hx, 0, 0]; fL = [-hx, 0, 0];
    shoulder = Math.sin(p * Math.PI * 4);
    hop = 0.016 * Math.abs(Math.sin(p * Math.PI * 4));
  }
  // vuruş vurgusu (davul aynı karede): her vuruşun başında 1'den sönümlü
  const hit = Math.exp(-p * 7);
  return { x, fR, fL, hop, shoulder, hit, kick, b, p };
}

export function buildHalay(S = 1.7) {
  const SPACE = SPACE0 * S;
  const group = new THREE.Group(); group.name = 'Halay';
  const chars = { cat: new Animal('cat', S), donkey: new Animal('donkey', S), dog: new Animal('dog', S) };
  const order = ['cat', 'donkey', 'dog'];
  order.forEach((n, i) => { group.add(chars[n].group); });
  // kedinin mendili
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34, 6, 6), new THREE.MeshToonMaterial({ color: 0xd62828, side: THREE.DoubleSide }));
  cloth.userData.base = cloth.geometry.attributes.position.array.slice(); cloth.castShadow = true;
  chars.cat.rig.armR.c.add(cloth);
  const api = {
    group, chars, cloth, SPACE, S,
    // sway: depremde platform sallanması (x, rad); beatT: müzik saati
    pose(t, o = {}) {
      const { sway = 0, flail = 0 } = o;
      const st = {}; order.forEach((n) => (st[n] = danceState(t, chars[n].k, 0.9 * S)));
      order.forEach((n, i) => {
        const c = chars[n], s = st[n], k = c.k, hx = c.dim.hipX;
        const x0 = (i - 1) * SPACE;
        const baseX = x0 + s.x + sway * 0.6;
        // eller: komşuyla orta noktada buluşur (dünya x'i sabit), dış eller serbest
        const midR = x0 + SPACE / 2 + s.x, midL = x0 - SPACE / 2 + s.x;            // dünya x (platform çerçevesi)
        const loc = (wx) => wx - baseX;                                              // yerel x (dansçı çerçevesi, rotY=0)
        const handY = 0.52 * S;
        const spec = { t, pos: [baseX, 0, 0], rotY: 0, hop: s.hop, twist: s.shoulder * 0.3 + sway * 0.4, sway: sway * 0.5 + s.shoulder * 0.04, lean: 0.03 * s.hit, beat: s.hit, squash: 0.02 * s.hit,
          footR: [s.fR[0] - s.x, s.fR[1], s.fR[2]].map((v, j) => (j === 0 ? v : v)), footL: [s.fL[0] - s.x, s.fL[1], s.fL[2]] };
        // ayak hedefleri dansçı yerel x'inde: gövde s.x kadar kaydığı için dünya konumundan çıkarılır
        spec.footR = [s.fR[0] - s.x, s.fR[1], s.fR[2]]; spec.footL = [s.fL[0] - s.x, s.fL[1], s.fL[2]];
        spec.footL[1] += Math.max(0, s.hop) * 0.7; spec.footR[1] += (s.kick > 0 ? 0 : Math.max(0, s.hop) * 0.7);
        // sol el (+x yanı) sonraki dansçıyla tutuşur, sağ el (−x yanı) öncekiyle
        if (i < order.length - 1) spec.armL = { ik: [loc(midR), handY + 0.02 * s.shoulder, 0.02], pole: [0.4, -0.4, -1] };
        else spec.armL = { fk: [0.2, 0.55 + 0.25 * Math.max(0, s.hit), 0.5] };            // köpeğin dış eli
        if (i > 0) spec.armR = { ik: [loc(midL), handY + 0.02 * s.shoulder, 0.02], pole: [-0.4, -0.4, -1] };
        else { // kedi: mendili baş üstünde çevirir
          const w = t * 2 * Math.PI * 2;
          if (!o.cloth) { /* mendil elde */ }
          spec.armR = { ik: [-0.17 * k + 0.1 * Math.cos(w), 0.98 * k + 0.06 * Math.sin(w * 2) + 0.08, 0.1 + 0.08 * Math.sin(w)], pole: [-0.5, -0.1, -1] };
        }
        void hx; void flail;
        c.setPose(spec);
      });
      // mendil dalgalanması (köşesinden tutulur; dünyada aşağı sarkar)
      const p = cloth.geometry.attributes.position, b0 = cloth.userData.base;
      for (let i = 0; i < p.count; i++) { const x = b0[i * 3], y = b0[i * 3 + 1]; p.setZ(i, 0.035 * Math.sin(x * 22 - t * 18 + y * 6) * (0.3 + Math.abs(y + 0.17) * 3)); }
      p.needsUpdate = true; cloth.geometry.computeVertexNormals();
      const wq = new THREE.Quaternion(); chars.cat.rig.armR.c.getWorldQuaternion(wq);
      const want = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2 * Math.sin(t * 9), 0, 0.5 * Math.sin(t * 12) - 0.2));
      cloth.quaternion.copy(wq).invert().multiply(want); cloth.position.set(0.02, 0.0, 0.0);
      cloth.geometry.translate(0, 0, 0);
    },
  };
  return api;
}
