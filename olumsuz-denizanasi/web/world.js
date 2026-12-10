// "Ölümsüz denizanası" — 3D low-poly toon dünya (karaktersiz açıklayıcı). Birim: metre-benzeri sahne birimi.
// Tek sürekli okyanus: HUB (denizanası, deniz dibi) orijinde; hücre laboratuvarı (CELL) x=+60; yaşam döngüsü halkası (RING) z=-60.
import * as THREE from 'three';
import { toon, facet, addOutline, part, TOON_RAMP } from '../../pagoda/karakter/rig.js';

export const PAL = { deep: 0x06203a, deep2: 0x0a3a52, floor: 0x0d4a63, floor2: 0x0b3d55, teal: 0x4fe0d0, teal2: 0x2fb8c8, violet: 0x9a6bff, violetL: 0xc9a6ff, violetD: 0x5b3fb0, gold: 0xffc83d, ink: 0x050f1f, ice: 0x8fefff, grey: 0x6b7a88 };
export const OFF = { cell: [60, 0, 0], ring: [0, 0, -60] };
const PI = Math.PI, TAU = PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;
const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const outBack = (x, c = 1.9) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// ---------- x-ray (fresnel, toplamsal) malzemesi: kenarı parlak
export function xrayMat(color = PAL.ice, base = 0.0, rim = 1.0) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(color) }, uB: { value: base }, uR: { value: rim }, uOp: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uC; uniform float uB,uR,uOp; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2); gl_FragColor=vec4(uC*(uB+uR*f)*uOp,1.); }',
  });
}
const glowMat = (hex, op = 1) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const bas = (hex) => new THREE.MeshBasicMaterial({ color: hex });
const tm = (hex, extra = {}) => new THREE.MeshToonMaterial({ color: hex, gradientMap: TOON_RAMP, ...extra });

// ---------- denizanası (çan R=0.5): lathe çan (camsı, vertex renkli) + x-ray kenar + iç organlar + sinüs dokunaçlar
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _p2 = new THREE.Vector3();
let bellGeoCache = null;
function bellGeo() {
  if (bellGeoCache) return bellGeoCache;
  const R = 0.5, H = 0.42, prof = [new THREE.Vector2(R * 0.94, -0.07), new THREE.Vector2(R * 1.03, -0.025)], NS = 7;
  for (let i = 0; i <= NS; i++) { const a = (1 - i / NS) * PI / 2; prof.push(new THREE.Vector2(R * Math.sin(a), H * Math.cos(a))); }
  let g = new THREE.LatheGeometry(prof, 11); g = facet(g);
  const pos = g.getAttribute('position'), col = new Float32Array(pos.count * 3), c1 = new THREE.Color(PAL.teal), c2 = new THREE.Color(PAL.violet), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); c.copy(c1).lerp(c2, smooth((y + 0.05) / (H + 0.05))); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return (bellGeoCache = g);
}
export function makeJelly(o = {}) {
  const NT = o.nt || 12, NSEG = 7, R = 0.5, H = 0.42, ph0 = o.phase || 0;
  const root = new THREE.Group(), bellG = new THREE.Group(); root.add(bellG);
  const bellMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: TOON_RAMP, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false, emissive: 0x2a2f7a, emissiveIntensity: 0.9 });
  const bell = new THREE.Mesh(bellGeo(), bellMat); bell.renderOrder = 2; bellG.add(bell);
  const rimMat = xrayMat(PAL.ice, 0.0, 1.15); const rim = new THREE.Mesh(bellGeo(), rimMat); rim.scale.setScalar(1.02); rim.renderOrder = 3; bellG.add(rim);
  // iç organlar
  const inner = new THREE.Group(); bellG.add(inner);
  const stom = part(new THREE.CylinderGeometry(0.085, 0.11, 0.24, 6, 1), PAL.gold, { ow: 0.008 }); stom.position.y = 0.1; stom.material = tm(PAL.gold, { emissive: 0x7a4a00 }); inner.add(stom);
  const stomTip = part(new THREE.ConeGeometry(0.1, 0.1, 6), PAL.gold, { ow: 0.007 }); stomTip.material = stom.material; stomTip.position.y = -0.05; stomTip.rotation.x = PI; inner.add(stomTip);
  for (let k = 0; k < 4; k++) {                                  // 4 radyal kanal
    const a = k * PI / 2 + PI / 4, pts = []; for (let i = 0; i <= 5; i++) { const b = (1 - i / 5) * PI / 2 * 0.98; pts.push(new THREE.Vector3(Math.cos(a) * R * 0.9 * Math.sin(b), H * 0.88 * Math.cos(b), Math.sin(a) * R * 0.9 * Math.sin(b))); }
    const tube = new THREE.Mesh(facet(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.014, 5)), tm(PAL.violetL, { emissive: 0x5b3fb0 })); inner.add(tube);
    const gon = new THREE.Mesh(facet(new THREE.IcosahedronGeometry(0.05, 0)), tm(0xffe28a, { emissive: 0x7a5200 })); gon.position.set(Math.cos(a + PI / 4) * R * 0.52, H * 0.55, Math.sin(a + PI / 4) * R * 0.52); gon.scale.set(1, 0.7, 1); inner.add(gon);
  }
  // dokunaçlar (instanced silindir zinciri)
  const tg = new THREE.CylinderGeometry(0.011, 0.007, 1, 4); tg.translate(0, 0.5, 0);
  const tMat = tm(PAL.teal2, { emissive: 0x145a8a, emissiveIntensity: 1 }); const tent = new THREE.InstancedMesh(tg, tMat, NT * NSEG); tent.frustumCulled = false; root.add(tent);
  const hairs = []; for (let i = 0; i < NT; i++) hairs.push({ a: i / NT * TAU + 0.3, L: 0.8 + 0.6 * ((i * 7919) % 13) / 13, ph: ((i * 31) % 17) / 17 * TAU });
  const API = {
    root, bellMat, tMat, rimMat, R,
    update(t, P = {}) {
      const tt = t + ph0, u = (tt * 1.5) % 1, c = u < 0.55 ? Math.pow(Math.sin(PI * u / 0.55), 1.4) : 0;     // 90 BPM nabız
      const morph = P.morph || 0, sz = P.size == null ? 1 : P.size, tl = (P.tl == null ? 1 : P.tl) * (1 - morph);
      const sy = (1 + 0.2 * c) * lerp(1, 0.75, morph), sxz = (1 - 0.16 * c) * lerp(1, 0.55, morph);
      bellG.scale.set(sxz, sy, sxz); inner.scale.setScalar(1 - 0.5 * morph);
      const gray = P.gray || 0, gl = (P.glow == null ? 1 : P.glow) * (1 - 0.8 * gray);
      bellMat.emissiveIntensity = 0.9 * gl; bellMat.opacity = lerp(0.56, 0.9, morph) * lerp(1, 0.85, gray); bellMat.color.setScalar(1 - 0.55 * gray); tMat.emissiveIntensity = gl; tMat.color.setScalar(1 - 0.5 * gray); rimMat.uniforms.uOp.value = 0.25 + 0.75 * gl;
      rimMat.uniforms.uR.value = 1.15 * (0.4 + 0.6 * (P.rimK == null ? 1 : P.rimK));
      let k = 0; const droop = P.droop || 0;
      for (let i = 0; i < NT; i++) {
        const h = hairs[i], rr = R * (0.92 - 0.1 * c) * sxz; let px = Math.cos(h.a) * rr, py = -0.02 * sy, pz = Math.sin(h.a) * rr; _p.set(px, py, pz);
        const segL = (0.16 * h.L) * tl;
        for (let s = 0; s < NSEG; s++) {
          const f = s / NSEG, sw = Math.sin(tt * 2.1 - s * 0.75 + h.ph) * 0.05 * (0.3 + f * 1.6) * (0.6 + 0.8 * c), sw2 = Math.cos(tt * 1.7 - s * 0.8 + h.ph) * 0.04 * f;
          _p2.set(px * (1 - 0.06 * s * 0.1) + sw * Math.cos(h.a + PI / 2) + sw2 * Math.cos(h.a), py - segL * (1 - 0.35 * droop * f) * (0.85 + 0.15 * c) + 0.02 * c, pz + sw * Math.sin(h.a + PI / 2) + sw2 * Math.sin(h.a));
          _v.copy(_p2).sub(_p); const len = Math.max(1e-4, _v.length()); _q.setFromUnitVectors(_y, _v.multiplyScalar(1 / len));
          _s.set(1, len * (tl > 0.02 ? 1.04 : 0.001), 1); _m.compose(_p, _q, _s); tent.setMatrixAt(k++, _m); px = _p2.x; py = _p2.y; pz = _p2.z; _p.copy(_p2);
        }
      }
      tent.instanceMatrix.needsUpdate = true; root.scale.setScalar(sz);
      root.visible = sz > 0.001 && (P.vis == null || P.vis) && !P.hide;
      return c;
    },
  };
  return API;
}

// ---------- polip: kist (top) → sap → baş + taç dokunaç; koloni dalları ve tomurcuk denizanaları
export function makePolyp() {
  const root = new THREE.Group();
  const ball = part(new THREE.IcosahedronGeometry(1, 1), PAL.violet, { ow: 0.02 }); ball.material = tm(PAL.violet, { emissive: 0x3a2a90, emissiveIntensity: 1 }); root.add(ball);
  const stalkG = new THREE.CylinderGeometry(0.11, 0.15, 1, 7, 1); stalkG.translate(0, 0.5, 0);
  const stalk = part(stalkG, PAL.teal2, { ow: 0.012 }); stalk.material = tm(PAL.teal2, { emissive: 0x145a70 }); root.add(stalk);
  const head = part(new THREE.IcosahedronGeometry(0.3, 1), PAL.violet, { ow: 0.014 }); head.material = tm(PAL.violet, { emissive: 0x3a2a90 }); root.add(head);
  const mouth = part(new THREE.ConeGeometry(0.07, 0.12, 6), PAL.gold, { ow: 0.008 }); mouth.material = tm(PAL.gold, { emissive: 0x7a4a00 }); root.add(mouth);
  const tg = new THREE.CylinderGeometry(0.03, 0.008, 1, 5); tg.translate(0, 0.5, 0);
  const crown = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(tg, tm(PAL.teal, { emissive: 0x1d6a8a })); root.add(m); crown.push(m); }
  // koloni dalları
  const branches = []; for (let i = 0; i < 3; i++) {
    const bg = new THREE.CylinderGeometry(0.045, 0.06, 1, 6, 1); bg.translate(0, 0.5, 0); const br = part(bg, PAL.teal2, { ow: 0.01 }); br.material = stalk.material; root.add(br);
    const bh = new THREE.Mesh(facet(new THREE.IcosahedronGeometry(0.09, 0)), tm(PAL.violet, { emissive: 0x3a2a90 })); root.add(bh);
    const bud = part(new THREE.IcosahedronGeometry(0.06, 0), PAL.violetL, { ow: 0.008 }); bud.material = tm(PAL.violetL, { emissive: 0x7a5ad0 }); root.add(bud);
    branches.push({ br, bh, bud, a: i * TAU / 3 + 0.5, hAt: 0.35 + i * 0.16 });
  }
  const API = {
    root, branches,
    // g: 0..1 olgunluk. br: 0..1 koloni dalları. budK[i]: 0..1 tomurcuk büyümesi (1 = kopmaya hazır)
    update(t, P = {}) {
      const g = P.g == null ? 1 : P.g, brK = P.br || 0, rb = 0.3 * lerp(1, 0.5, smooth(g * 2)), stalkH = 0.75 * smooth((g - 0.12) / 0.55), hk = smooth((g - 0.4) / 0.25), tk = smooth((g - 0.55) / 0.4), pulse = 1 + 0.04 * Math.sin(t * 9.4);
      ball.scale.set(rb * pulse, rb * 0.92 * pulse, rb * pulse); ball.position.y = rb * 0.85;
      stalk.scale.set(1 - 0.25 * smooth(g), Math.max(0.001, stalkH), 1 - 0.25 * smooth(g)); stalk.position.y = rb * 0.7; stalk.visible = stalkH > 0.01;
      const hy = rb * 0.7 + stalkH; head.position.y = hy + 0.15 * hk; head.scale.setScalar(Math.max(0.001, hk)); head.visible = hk > 0.01; mouth.position.y = hy + 0.15 * hk + 0.28 * hk; mouth.scale.setScalar(Math.max(0.001, hk)); mouth.visible = hk > 0.01;
      crown.forEach((m, i) => { const a = i / crown.length * TAU, L = 0.62 * tk * (0.85 + 0.15 * Math.sin(i * 3)), sw = Math.sin(t * 2.4 + i * 1.3) * 0.18; m.position.set(Math.cos(a) * 0.2 * hk, hy + 0.2 * hk, Math.sin(a) * 0.2 * hk); m.rotation.set(0, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = -a + PI / 2; m.rotation.x = PI / 2 - 0.55 + sw * 0.5; m.scale.set(1, Math.max(0.001, L), 1); m.visible = L > 0.01; });
      branches.forEach((b, i) => {
        const k = smooth((brK - i * 0.18) / 0.5), L = 0.55 * k, y0 = rb * 0.7 + stalkH * b.hAt; b.br.position.set(0, y0, 0); b.br.rotation.set(0, 0, 0); b.br.rotation.order = 'YXZ'; b.br.rotation.y = -b.a + PI / 2; b.br.rotation.x = PI / 2 - 0.85; b.br.scale.set(1, Math.max(0.001, L), 1); b.br.visible = L > 0.01;
        const dx = Math.cos(b.a) * Math.cos(0.85) * L, dy = Math.sin(0.85) * L, dz = Math.sin(b.a) * Math.cos(0.85) * L; b.bh.position.set(dx, y0 + dy, dz); b.bh.scale.setScalar(Math.max(0.001, k)); b.bh.visible = k > 0.02;
        const bk = (P.budK && P.budK[i]) || 0; b.bud.position.set(dx, y0 + dy + 0.1 * k, dz); b.bud.scale.setScalar(Math.max(0.001, bk) * (bk < 1 ? 1 : 0.001)); b.bud.visible = bk > 0.02 && bk < 1; b.tip = [dx, y0 + dy + 0.1, dz];
      });
    },
  };
  return API;
}

// ---------- minik çan (yaşam halkası ikonları)
function miniBell(hex, s = 1, droop = 0) {
  const g = new THREE.Group(); const m = part(new THREE.SphereGeometry(0.5, 8, 5, 0, TAU, 0, PI / 2), hex, { ow: 0.02 }); m.material = tm(hex, { emissive: new THREE.Color(hex).multiplyScalar(0.35), side: THREE.DoubleSide }); m.scale.set(1, 0.8 - 0.25 * droop, 1); g.add(m);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.5 - 0.2 * droop, 4), m.material); t.position.set(Math.cos(a) * 0.32, -0.25, Math.sin(a) * 0.32); g.add(t); }
  g.scale.setScalar(s); return g;
}

// ---------- yaşam döngüsü halkası (XY düzleminde kur, grup çevirir)
export function makeRing() {
  const root = new THREE.Group(), RR = 1.6; const stages = []; const seg = TAU / 5, gap = 0.12;
  const cols = [PAL.teal, PAL.teal2, PAL.teal, PAL.teal2, 0x4a5868];
  const arcs = [];
  for (let i = 0; i < 5; i++) {
    const m = part(new THREE.TorusGeometry(RR, 0.075, 6, 14, seg - gap), cols[i], { ow: 0.014 }); m.material = tm(cols[i], { emissive: i === 4 ? 0x0a0f14 : new THREE.Color(cols[i]).multiplyScalar(0.3) }); m.rotation.z = PI / 2 - i * seg - (seg - gap) - gap / 2; root.add(m); arcs.push(m);
    const a = PI / 2 - (i + 0.5) * seg; stages.push(new THREE.Vector3(Math.cos(a) * RR, Math.sin(a) * RR, 0));
  }
  // ikonlar: 0 bebek(planula), 1 polip, 2 genç, 3 yetişkin, 4 yaşlı
  const ic = [];
  const egg = part(new THREE.IcosahedronGeometry(0.2, 1), PAL.gold, { ow: 0.015 }); egg.scale.set(1, 0.7, 1); egg.material = tm(PAL.gold, { emissive: 0x7a4a00 }); ic.push(egg);
  const pol = new THREE.Group(); { const st = part(new THREE.CylinderGeometry(0.06, 0.09, 0.4, 6), PAL.teal2, { ow: 0.012 }); st.position.y = 0; pol.add(st); const hd = part(new THREE.IcosahedronGeometry(0.14, 0), PAL.violet, { ow: 0.012 }); hd.position.y = 0.25; pol.add(hd); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, t = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.01, 0.2, 4), tm(PAL.teal)); t.position.set(Math.cos(a) * 0.1, 0.34, Math.sin(a) * 0.1); t.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); pol.add(t); } } ic.push(pol);
  ic.push(miniBell(PAL.teal, 0.42)); ic.push(miniBell(PAL.violet, 0.62)); ic.push(miniBell(0x59687a, 0.58, 1));
  ic.forEach((o, i) => { o.position.copy(stages[i]); o.position.z = 0; root.add(o); o.rotation.x = PI / 2; });
  // sürekli akan ok: gold koni
  const arrow = part(new THREE.ConeGeometry(0.17, 0.4, 6), PAL.gold, { ow: 0.015 }); arrow.material = tm(PAL.gold, { emissive: 0x9a6a00 }); root.add(arrow);
  const trail = []; for (let i = 0; i < 7; i++) { const d = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05 * (1 - i * 0.1), 0), glowMat(PAL.gold, 0.8 - i * 0.1)); root.add(d); trail.push(d); }
  // atlama oku (yetişkin → polip, kirişle)
  const A = stages[3], Bp = stages[1], ctrl = new THREE.Vector3(0, -0.2, 0);
  const curve = new THREE.QuadraticBezierCurve3(A.clone(), ctrl, Bp.clone());
  const skip = new THREE.Mesh(facet(new THREE.TubeGeometry(curve, 16, 0.035, 5)), tm(PAL.gold, { emissive: 0xaa7a00 })); root.add(skip);
  // çatlak + çarpı (ters köşe)
  const cross = new THREE.Group(); for (const s of [1, -1]) { const b = part(new THREE.BoxGeometry(1.9, 0.26, 0.2), PAL.gold, { ow: 0.02 }); b.material = tm(PAL.gold, { emissive: 0xaa7a00 }); b.rotation.z = s * PI / 4; cross.add(b); } root.add(cross);
  const crackPts = [[-1.7, 0.9], [-0.9, 0.55], [-0.5, 0.0], [0.1, -0.3], [0.6, -0.85], [1.0, -1.1]]; const crack = new THREE.Group();
  for (let i = 0; i < crackPts.length - 1; i++) { const [x0, y0] = crackPts[i], [x1, y1] = crackPts[i + 1]; const L = Math.hypot(x1 - x0, y1 - y0); const b = new THREE.Mesh(new THREE.BoxGeometry(L, 0.07, 0.1), glowMat(PAL.gold, 0.95)); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.1); b.rotation.z = Math.atan2(y1 - y0, x1 - x0); crack.add(b); } root.add(crack);
  const API = {
    root, stages, RR, seg, crack, cross, arcs,
    // t: dönüş zamanı; mode 'skip' (yaşlılık atlanır) veya 'full' (tam tur); pop: ikonların belirmesi; cr: çatlak 0..1
    update(t, P = {}) {
      const spd = P.spd || 1, mode = P.mode || 'skip', pop = P.pop == null ? 1 : P.pop;
      const BS = [1.4, 1.8, 1.4, 1.35, 1.35]; ic.forEach((o, i) => { const k = clamp(pop * 6 - i * 0.7); o.scale.setScalar(Math.max(0.001, outBack(k) * BS[i])); o.position.y = stages[i].y + 0.03 * Math.sin(t * 3 + i); });
      // ok yolu: ring açısı
      let pos, dir;
      if (mode === 'skip') {
        const L1 = seg * 2 * RR, L2 = curve.getLength(), T = L1 + L2, d = ((t * spd) % 1) * T;
        if (d < L1) { const a = stages[1] ? (Math.atan2(stages[1].y, stages[1].x) - (d / RR)) : 0; pos = new THREE.Vector3(Math.cos(a) * RR, Math.sin(a) * RR, 0); dir = new THREE.Vector3(Math.sin(a), -Math.cos(a), 0); }
        else { const u = (d - L1) / L2; pos = curve.getPoint(u); dir = curve.getTangent(u); }
      } else { const a = PI / 2 - (t * spd % 1) * TAU; pos = new THREE.Vector3(Math.cos(a) * RR, Math.sin(a) * RR, 0); dir = new THREE.Vector3(Math.sin(a), -Math.cos(a), 0); }
      arrow.position.copy(pos); arrow.quaternion.setFromUnitVectors(_y, dir.clone().normalize()); arrow.scale.setScalar(clamp(pop * 4));
      trail.forEach((d, i) => { d.position.copy(pos).addScaledVector(dir, -0.14 * (i + 1)); d.visible = pop > 0.3; });
      skip.visible = mode === 'skip' && pop > 0.4; skip.scale.setScalar(1);
      const cr = P.cr || 0; crack.visible = cr > 0.01; crack.children.forEach((b, i) => { b.visible = cr * 6 > i; }); cross.visible = cr > 0.5; cross.scale.setScalar(Math.max(0.001, outBack(clamp((cr - 0.5) * 3)))); cross.position.z = 0.15;
      arcs[4].material.emissiveIntensity = 1;
    },
  };
  return API;
}

// ---------- yırtıcı balık (koyu siluet + turkuaz kenar) ve patojen
export function makeFish() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const dark = tm(0x0f2748, { emissive: 0x05101f });
  const mk = (geo, mat, o = 0.03) => { const m = new THREE.Mesh(facet(geo), mat); const h = new THREE.Mesh(facet(geo), new THREE.MeshBasicMaterial({ color: PAL.ice, side: THREE.BackSide })); h.scale.setScalar(1 + o); m.add(h); return m; };
  const b = mk(new THREE.IcosahedronGeometry(1, 1), dark, 0.035); b.scale.set(2.0, 0.95, 0.7); body.add(b);
  const tail = new THREE.Group(); tail.position.x = -1.8; body.add(tail); const tc = mk(new THREE.ConeGeometry(0.7, 1.2, 4), dark, 0.05); tc.rotation.z = PI / 2; tc.position.x = -0.5; tc.scale.set(1, 1, 0.35); tail.add(tc);
  const dor = mk(new THREE.ConeGeometry(0.5, 0.9, 4), dark, 0.05); dor.position.set(-0.1, 0.95, 0); dor.scale.set(1, 1, 0.3); dor.rotation.z = 0.35; body.add(dor);
  const jaw = new THREE.Group(); jaw.position.set(1.6, -0.1, 0); body.add(jaw); const jw = mk(new THREE.ConeGeometry(0.45, 1.0, 4), dark, 0.05); jw.rotation.z = -PI / 2; jw.position.set(0.3, -0.15, 0); jw.scale.set(1, 1, 0.8); jaw.add(jw);
  const eye = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), new THREE.MeshBasicMaterial({ color: PAL.gold })); eye.position.set(1.25, 0.28, 0.5); body.add(eye); const eye2 = eye.clone(); eye2.position.z = -0.5; body.add(eye2);
  return { root: g, update(t, open) { tail.rotation.y = Math.sin(t * 6) * 0.35; body.rotation.z = Math.sin(t * 3) * 0.04; jaw.rotation.z = -0.55 * open; } };
}
export function makePathogen() {
  const g = new THREE.Group(); const core = part(new THREE.IcosahedronGeometry(0.1, 1), PAL.violetD, { ow: 0.012 }); core.material = tm(PAL.violetD, { emissive: 0x2a1470 }); g.add(core);
  const gg = new THREE.ConeGeometry(0.03, 0.12, 4); for (let i = 0; i < 12; i++) { const v = new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - 2 * (i + 0.5) / 12), i * 2.399); const s = new THREE.Mesh(gg, tm(PAL.gold, { emissive: 0x7a4a00 })); s.position.copy(v).multiplyScalar(0.12); s.quaternion.setFromUnitVectors(_y, v); g.add(s); }
  return g;
}

// ---------- hücre laboratuvarı: iki hücre tipi (A mor, B turkuaz-altın), kesit (clipping plane)
export function makeCells() {
  const root = new THREE.Group(), cells = []; const rnd = mulberry(7);
  const shells = [[1.0, 62], [0.64, 28], [0.3, 7]];
  for (const [r, n] of shells) for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, rad = Math.sqrt(1 - y * y), th = i * 2.399963 + r * 3; const p = new THREE.Vector3(Math.cos(th) * rad * r, y * r, Math.sin(th) * rad * r); if (p.x > 0.06) continue; cells.push({ p, sz: (r > 0.9 ? 0.21 : r > 0.5 ? 0.17 : 0.13) * (0.9 + 0.2 * rnd()), r, n: rnd() }); }
  const NC = cells.length, mat = (hex, em) => new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: TOON_RAMP, emissive: em });
  const gA = facet(new THREE.IcosahedronGeometry(1, 1)), gB = facet(new THREE.OctahedronGeometry(1.1, 0));
  const mA = mat(PAL.violet, 0x2a2070), mB = mat(PAL.teal, 0x0e5a62);
  const iA = new THREE.InstancedMesh(gA, mA, NC), iB = new THREE.InstancedMesh(gB, mB, NC); iA.frustumCulled = iB.frustumCulled = false; root.add(iA, iB);
  const oA = new THREE.InstancedMesh(gA, new THREE.MeshBasicMaterial({ color: PAL.ink, side: THREE.BackSide }), NC); oA.frustumCulled = false; root.add(oA);
  const oB = new THREE.InstancedMesh(gB, new THREE.MeshBasicMaterial({ color: PAL.ink, side: THREE.BackSide }), NC); oB.frustumCulled = false; root.add(oB);
  const plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.25, 14, 10), new THREE.MeshToonMaterial({ color: PAL.ice, transparent: true, opacity: 0.16, gradientMap: TOON_RAMP, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [plane], emissive: 0x1d6a8a })); shell.renderOrder = 1; root.add(shell);
  const shellRim = new THREE.Mesh(new THREE.SphereGeometry(1.26, 14, 10), (() => { const m = xrayMat(PAL.ice, 0, 1.3); return m; })()); shellRim.renderOrder = 2; root.add(shellRim);
  const cutRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.03, 5, 28), glowMat(PAL.gold, 0.95)); cutRing.rotation.y = PI / 2; root.add(cutRing);
  const cA = new THREE.Color(PAL.violet), cB = new THREE.Color(PAL.teal), cG = new THREE.Color(PAL.gold), col = new THREE.Color();
  const dirv = new THREE.Vector3(0.2, 0.7, 0.7).normalize(); const tk = cells.map((c) => clamp((c.p.dot(dirv) + 1.1) / 2.2) * 0.8 + c.n * 0.15);
  const API = {
    root, cells, NC,
    // t0: dönüşüm başlangıcı, T: toplam süre. p0: sweep
    update(t, t0, T) {
      for (let i = 0; i < NC; i++) {
        const c = cells[i], ti = t0 + tk[i] * T * 0.78, p = clamp((t - ti) / (T * 0.22)), pa = 1 - smooth(p * 1.6), pb = outBack(clamp((p - 0.35) * 1.5), 1.6), bob = 1 + 0.04 * Math.sin(t * 3 + i);
        const sA = c.sz * Math.max(0.0001, pa) * bob, sB = c.sz * 1.0 * Math.max(0.0001, pb) * bob;
        _m.compose(c.p, _q.identity(), _s.set(sA, sA, sA)); iA.setMatrixAt(i, _m); _m.compose(c.p, _q.identity(), _s.set(sA * 1.1, sA * 1.1, sA * 1.1)); oA.setMatrixAt(i, _m);
        _q.setFromAxisAngle(_v.set(0.3, 1, 0.2).normalize(), t * 0.8 + i); _m.compose(c.p, _q, _s.set(sB, sB * 1.3, sB)); iB.setMatrixAt(i, _m); _m.compose(c.p, _q, _s.set(sB * 1.12, sB * 1.4, sB * 1.12)); oB.setMatrixAt(i, _m); _q.identity();
        col.copy(cA).lerp(cG, smooth(p * 2)); iA.setColorAt(i, col); col.copy(cG).lerp(cB, smooth(clamp(p * 1.4 - 0.3) * 1.4)); iB.setColorAt(i, col);
      }
      for (const m of [iA, iB, oA, oB]) m.instanceMatrix.needsUpdate = true; iA.instanceColor.needsUpdate = iB.instanceColor.needsUpdate = true;
      cutRing.scale.setScalar(1 + 0.01 * Math.sin(t * 5));
    },
  };
  return API;
}

// ---------- ana dünya
export function buildWorld(scene) {
  scene.background = new THREE.Color(PAL.deep); scene.fog = new THREE.FogExp2(PAL.deep, 0.05);
  const hemi = new THREE.HemisphereLight(0x8fd8ff, 0x0a2a44, 1.15); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xbfeaff, 2.2); key.position.set(-3, 8, 5); scene.add(key);
  const rimL = new THREE.DirectionalLight(0xa88bff, 1.9); rimL.position.set(4, 3, -6); scene.add(rimL);
  const W = { hemi, key, rimL };
  // deniz dibi
  const gg = new THREE.PlaneGeometry(90, 90, 36, 36); gg.rotateX(-PI / 2); const gp = gg.getAttribute('position'), rnd = mulberry(11);
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); const d = Math.hypot(x, z); gp.setY(i, (Math.sin(x * 0.7) * Math.cos(z * 0.6) * 0.09 + (rnd() - 0.5) * 0.1) * Math.min(1, d / 3)); }
  const floor = new THREE.Mesh(facet(gg), tm(PAL.floor, { emissive: 0x04151f })); floor.receiveShadow = false; scene.add(floor);
  const rocks = new THREE.Group(); scene.add(rocks); const rr = mulberry(5);
  for (let i = 0; i < 46; i++) {
    const a = rr() * TAU, d = 7.5 + rr() * 14, s = 0.18 + rr() * rr() * 1.5, hex = rr() < 0.5 ? PAL.floor2 : 0x14556f;
    const m = part(new THREE.IcosahedronGeometry(1, 0), hex, { outline: d < 9, ow: 0.03 }); m.position.set(Math.cos(a) * d, s * 0.25, Math.sin(a) * d); m.scale.set(s * (0.9 + rr() * 0.6), s * (0.5 + rr() * 0.4), s * (0.9 + rr() * 0.6)); m.rotation.set(rr() * 3, rr() * 3, rr() * 3); rocks.add(m);
  }
  for (let i = 0; i < 26; i++) { const a = rr() * TAU, d = 2.6 + rr() * 4.6, sc = 0.08 + rr() * 0.22; const m = part(new THREE.IcosahedronGeometry(1, 0), rr() < 0.5 ? PAL.floor2 : 0x1a6482, { ow: 0.04 }); m.position.set(Math.cos(a) * d, sc * 0.2, Math.sin(a) * d); m.scale.set(sc * 1.3, sc * 0.7, sc * 1.1); m.rotation.set(rr() * 3, rr() * 3, rr() * 3); rocks.add(m); }
  // mercan benzeri düşük poligon filiz (dekor)
  for (let i = 0; i < 16; i++) { const a = rr() * TAU, d = 7.2 + rr() * 9; const c = new THREE.Group(); const h = 0.5 + rr() * 0.9; const st = part(new THREE.ConeGeometry(0.12, h, 5), i % 2 ? PAL.violetD : PAL.teal2, { ow: 0.02 }); st.position.y = h / 2; c.add(st); c.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); c.rotation.z = (rr() - 0.5) * 0.3; rocks.add(c); }
  // ışık huzmeleri
  const shafts = new THREE.Group(); scene.add(shafts); const sm = glowMat(PAL.ice, 0.05);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6 + i * 0.1, 1.8 + i * 0.25, 18, 8, 1, true), sm); m.position.set(-5 + i * 2.2, 8.6, -3 - (i % 3) * 3); m.rotation.z = 0.28; m.rotation.x = 0.1 * (i % 2 ? 1 : -1); shafts.add(m); }
  W.shafts = shafts;
  // deniz karı (kamera çevresinde sarılır)
  const NP = 340, sp = new Float32Array(NP * 3), base = []; const pr = mulberry(21); for (let i = 0; i < NP; i++) base.push([pr() * 16 - 8, pr() * 16 - 8, pr() * 16 - 8, 0.2 + pr() * 0.5, pr() * TAU]);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: PAL.ice, size: 0.045, transparent: true, opacity: 0.7, depthWrite: false, sizeAttenuation: true })); snow.frustumCulled = false; scene.add(snow);
  W.snowUpdate = (t, cam) => {
    const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    for (let i = 0; i < NP; i++) { const b = base[i]; let x = b[0] + Math.sin(t * 0.3 + b[4]) * 0.4, y = b[1] + t * b[3] * 0.6, z = b[2] + Math.cos(t * 0.25 + b[4]) * 0.4; x = ((x - cx) % 16 + 24) % 16 - 8 + cx; y = ((y - cy) % 16 + 24) % 16 - 8 + cy; z = ((z - cz) % 16 + 24) % 16 - 8 + cz; sp[i * 3] = x; sp[i * 3 + 1] = y; sp[i * 3 + 2] = z; }
    sg.attributes.position.needsUpdate = true;
  };
  // hub öğeleri
  W.jelly = makeJelly({ phase: 0 }); W.jelly.root.position.set(0, 1.5, 0); scene.add(W.jelly.root);
  W.polyp = makePolyp(); scene.add(W.polyp.root);
  W.buds = [0, 1, 2].map((i) => { const j = makeJelly({ nt: 6, phase: 0.2 + i * 0.27 }); scene.add(j.root); return j; });
  W.jelly2 = makeJelly({ phase: 0.4 }); scene.add(W.jelly2.root);
  W.fish = makeFish(); scene.add(W.fish.root);
  W.pathos = [...Array(7)].map(() => { const p = makePathogen(); scene.add(p); return p; });
  W.burst = [...Array(14)].map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), bas(PAL.gold)); scene.add(m); return m; });
  // zaman halkası (kanca): dikey halka, tik çubukları, kol
  const clk = new THREE.Group(); scene.add(clk); W.clk = clk;
  const NTK = 60, tickG = new THREE.BoxGeometry(0.035, 0.14, 0.035), ticks = new THREE.InstancedMesh(tickG, new THREE.MeshBasicMaterial({ color: 0xffffff }), NTK); ticks.frustumCulled = false; clk.add(ticks);
  const ringT = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.018, 4, 48), glowMat(PAL.ice, 0.55)); clk.add(ringT);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 0.04), new THREE.MeshBasicMaterial({ color: PAL.gold })); hand.position.y = 0.6; const handG = new THREE.Group(); handG.add(hand); clk.add(handG);
  const hub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), bas(PAL.gold)); clk.add(hub);
  W.clock = { update(t, o, spin, camPos) {
    clk.visible = o > 0.01; const cl = new THREE.Color(), cg = new THREE.Color(PAL.gold), cw = new THREE.Color(PAL.ice); const prog = (spin * 60) % 60;
    for (let i = 0; i < NTK; i++) { const a = PI / 2 - i / NTK * TAU, r = 1.25; _q.setFromAxisAngle(_v.set(0, 0, 1), a - PI / 2); _m.compose(_p.set(Math.cos(a) * r, Math.sin(a) * r, 0), _q, _s.set(1, i % 5 === 0 ? 1.6 : 1, 1).multiplyScalar(o)); ticks.setMatrixAt(i, _m); const d = ((prog - i) % 60 + 60) % 60; cl.copy(d < 22 ? cg : cw).multiplyScalar(d < 22 ? 1 : 0.55); ticks.setColorAt(i, cl); }
    ticks.instanceMatrix.needsUpdate = true; ticks.instanceColor.needsUpdate = true; handG.rotation.z = -spin * TAU; ringT.material.opacity = 0.55 * o; hand.scale.set(1, o, 1); hub.scale.setScalar(o);
    clk.quaternion.copy(camPos); } };
  // hücre laboratuvarı
  W.cells = makeCells(); W.cells.root.position.set(...OFF.cell); scene.add(W.cells.root);
  // halka
  W.ring = makeRing(); W.ring.root.rotation.x = -PI / 2 * 0.0; const rg = new THREE.Group(); rg.add(W.ring.root); rg.position.set(...OFF.ring); rg.position.y = 1.5; scene.add(rg); W.ringG = rg;
  // cetvel (4,5 mm)
  const ruler = new THREE.Group(); scene.add(ruler); W.ruler = ruler;
  const rb = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.05), bas(PAL.gold)); ruler.add(rb); for (let i = 0; i <= 9; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.03, i % 3 === 0 ? 0.2 : 0.12, 0.04), bas(PAL.gold)); tk.position.set(-0.5 + i / 9, i % 3 === 0 ? 0.1 : 0.06, 0); ruler.add(tk); }
  for (const s of [-1, 1]) { const cp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.06), bas(PAL.gold)); cp.position.set(s * 0.5, 0.03, 0); ruler.add(cp); }
  // yara + açlık ikonları (3B)
  const icons = new THREE.Group(); scene.add(icons); W.icons = icons;
  const bolt = part(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.moveTo(0.05, 0.4); s.lineTo(-0.18, 0.0); s.lineTo(-0.02, 0.0); s.lineTo(-0.1, -0.4); s.lineTo(0.2, 0.06); s.lineTo(0.03, 0.06); s.closePath(); return s; })(), { depth: 0.1, bevelEnabled: false }), PAL.gold, { ow: 0.02 }); bolt.material = tm(PAL.gold, { emissive: 0xaa7a00 }); icons.add(bolt);
  const bowl = new THREE.Group(); const bw = part(new THREE.SphereGeometry(0.34, 9, 5, 0, TAU, PI / 2, PI / 2), PAL.gold, { ow: 0.02 }); bw.material = tm(PAL.gold, { emissive: 0xaa7a00, side: THREE.DoubleSide }); bowl.add(bw); const bx = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), bas(PAL.ink)); bx.position.y = 0.0; bowl.add(bx); bowl.position.x = 0.9; icons.add(bowl); W.bowl = bowl; W.bolt = bolt;
  return W;
}
