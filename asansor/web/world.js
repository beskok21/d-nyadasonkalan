// ASANSÖR KUYUSU KESİTİ: pit (y=0), kat holü (y=6), makine dairesi (y≈11). Birim metre, +Y yukarı, kamera +Z'den bakar.
// Her şey t'nin saf fonksiyonu: W.set({...}) durumu verir, film.js kareyi kurar.
import * as THREE from 'three';
import { part, pivot, toon, clamp, smooth } from '../../pagoda/karakter/rig.js';

export const PAL = { concrete: 0xd9d2c3, concrete2: 0xc2b9a7, cream: 0xf1e8d2, orange: 0xf2751f, orangeDark: 0xc95a10, navy: 0x1d2442, navy2: 0x34406b, steel: 0xb9c0cb, steelDark: 0x7d8694, red: 0xe5483b, yellow: 0xf5c518, rope: 0x7a6650, white: 0xf7f4ee };
export const CABTOP = 2.07;
export const LV = { pit: 0, landing: 6, mr: 11.0, Hs: 11.9 };
const PI = Math.PI;
const mat = (hex, o = {}) => new THREE.MeshToonMaterial({ color: hex, gradientMap: toon(0).gradientMap, ...o });
const box = (w, h, d, hex, x = 0, y = 0, z = 0, o = {}) => { const m = part(new THREE.BoxGeometry(w, h, d), hex, { ow: 0.012, ...o }); m.position.set(x, y, z); return m; };
const cyl = (r, h, hex, x = 0, y = 0, z = 0, seg = 12, o = {}) => { const m = part(new THREE.CylinderGeometry(r, r, h, seg), hex, { ow: 0.012, ...o }); m.position.set(x, y, z); return m; };
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }

export function buildWorld(scene) {
  const W = { root: new THREE.Group() }; scene.add(W.root); const R = W.root; const { Hs } = LV;
  scene.background = new THREE.Color(0xcfc6b4); scene.fog = new THREE.Fog(0xcfc6b4, 40, 120);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x8f8a9c, 2.1));
  const sun = W.sun = new THREE.DirectionalLight(0xfff0d8, 2.6); sun.position.set(-6, 14, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 8, bottom: -8, near: 1, far: 60 }); scene.add(sun, sun.target);
  // ---- arka duvar (beton panel çizgili) + zemin + kat levhaları
  const wallTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d9d2c3'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfc6b3'; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h); g.fillStyle = '#e2dccf'; g.fillRect(14, 14, 6, 6); g.fillRect(w - 20, 14, 6, 6); }, [14, 12]);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(56, 30), new THREE.MeshToonMaterial({ map: wallTex, gradientMap: toon(0).gradientMap })); wall.position.set(0, 7, -1.5); wall.receiveShadow = true; R.add(wall);
  const slab = (x, y, w, d, z = 0.6, hex = PAL.concrete2) => { const s = box(w, 0.22, d, hex, x, y - 0.11, z, { ow: 0.014 }); s.receiveShadow = true; R.add(s); return s; };
  slab(0.5, 0, 16, 6, 0.9);                                  // zemin / çukur tabanı
  slab(-3.6, 6, 4.6, 3.4, 0.8);                              // kat holü (kabin seviyesi)
  slab(1.0, 11.0, 7.4, 3.0, 0.1, PAL.concrete);               // makine dairesi zemini
  R.add(box(7.4, 0.2, 3.0, PAL.concrete, 1.0, 13.3, 0.1));    // makine dairesi tavanı
  for (const x of [-2.7, 4.7]) R.add(box(0.24, 2.4, 3.0, PAL.concrete, x, 12.1, 0.1));
  R.add(box(0.5, 13.4, 1.4, PAL.concrete, -1.5, 6.6, -0.8)); R.add(box(0.5, 13.4, 1.4, PAL.concrete, 3.45, 6.6, -0.8));   // kuyu yan duvarları (arka yarı)
  // kat kapısı çerçevesi (holün arkasında)
  const door = new THREE.Group(); door.position.set(-3.6, 6, -1.35); door.add(box(0.12, 2.3, 0.1, PAL.navy, -0.5, 1.15, 0)); door.add(box(0.12, 2.3, 0.1, PAL.navy, 0.5, 1.15, 0)); door.add(box(1.12, 0.12, 0.1, PAL.navy, 0, 2.3, 0)); R.add(door);
  R.add(box(0.2, 0.2, 0.1, PAL.red, -3.0, 6.9, -1.35, { outline: false }));  // kat düğmesi
  // raylar (iki yan) + braketler
  for (const sx of [1, -1]) {
    const rail = box(0.1, 13.0, 0.17, PAL.steel, sx * 1.05, 6.45, 0.0, { ow: 0.01 }); R.add(rail);
    const rhead = box(0.16, 13.0, 0.05, PAL.steelDark, sx * 1.05, 6.45, 0.11, { outline: false }); R.add(rhead);
    for (let y = 0.2; y < 12.9; y += 0.35) R.add(box(0.2, 0.025, 0.02, PAL.navy2, sx * 1.05, y, 0.125, { outline: false }));
    for (let y = 0.8; y < 13; y += 2.0) R.add(box(0.3, 0.09, 0.16, PAL.steelDark, sx * 1.05, y, -0.34, { ow: 0.008 }));
  }
  // ---- çukur: tampon yayı
  const buf = new THREE.Group(); buf.position.set(0, 0, 0); buf.add(box(0.7, 0.08, 0.6, PAL.navy2, 0, 0.04, 0)); for (let i = 0; i < 4; i++) { const c = part(new THREE.TorusGeometry(0.2, 0.035, 5, 12), PAL.red, { ow: 0.006 }); c.rotation.x = PI / 2; c.position.y = 0.16 + i * 0.1; buf.add(c); } R.add(buf);
  // ---- makine dairesi: tambur (axis x), motor, kontrol kutusu
  const drum = W.drum = new THREE.Group(); drum.position.set(0, Hs, -0.5); R.add(drum);
  const dcyl = part(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 16), PAL.steel, { ow: 0.014 }); dcyl.rotation.z = PI / 2; drum.add(dcyl);
  for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) { const ring = part(new THREE.TorusGeometry(0.5, 0.025, 5, 20), PAL.steelDark, { ow: 0.006 }); ring.rotation.y = PI / 2; ring.position.x = x; drum.add(ring); }
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; const tick = box(1.55, 0.1, 0.1, PAL.orange, 0, Math.cos(a) * 0.5, Math.sin(a) * 0.5, { outline: false }); tick.rotation.x = -a; drum.add(tick); }
  const axle = cyl(0.09, 3.2, PAL.steelDark, 0, Hs, -0.5, 8, { ow: 0.008 }); axle.rotation.z = PI / 2; R.add(axle);
  const motor = box(1.1, 0.9, 0.9, PAL.navy2, -2.0, 11.55, -0.5); R.add(motor); R.add(box(1.1, 0.14, 0.92, PAL.orange, -2.0, 11.9, -0.5, { outline: false })); R.add(cyl(0.18, 0.4, PAL.steelDark, -1.3, Hs, -0.5, 8));
  R.add(box(0.8, 1.2, 0.5, PAL.navy, 4.2, 11.7, -0.9)); R.add(box(0.5, 0.35, 0.05, PAL.orange, 4.2, 12.0, -0.63, { outline: false }));
  // ---- hız regülatörü (governor): çark + merkezkaç ağırlıklar + halat kıskacı + çukur kasnağı
  const gx = 2.0, gz = 0.3, GR = 0.45; const gov = W.gov = { wheel: new THREE.Group(), arms: [], jaws: [] };
  gov.wheel.position.set(gx, Hs, gz); R.add(gov.wheel);
  const wb = part(new THREE.CylinderGeometry(GR, GR, 0.12, 18), PAL.steel, { ow: 0.014 }); wb.rotation.x = PI / 2; gov.wheel.add(wb);
  const wr = part(new THREE.TorusGeometry(GR, 0.035, 5, 22), PAL.steelDark, { ow: 0.008 }); gov.wheel.add(wr);
  for (let i = 0; i < 4; i++) { const tk = box(0.07, 0.07, 0.14, i === 0 ? PAL.red : PAL.navy2, 0, GR - 0.03, 0.0, { outline: false }); const pv = pivot(0, 0, 0); pv.rotation.z = (i * PI) / 2; pv.add(tk); gov.wheel.add(pv); }
  for (const s of [1, -1]) { const pv = pivot(0, 0, 0.09); pv.rotation.z = s > 0 ? 0 : PI; const rod = box(0.03, 1, 0.03, PAL.steelDark, 0, 0.5, 0, { outline: false }); const ball = part(new THREE.SphereGeometry(0.075, 8, 6), PAL.red, { ow: 0.008 }); pv.add(rod, ball); gov.wheel.add(pv); gov.arms.push({ pv, rod, ball, s }); }
  gov.wheel.add(cyl(0.06, 0.2, PAL.steelDark, 0, 0, 0.08, 8)); gov.wheel.children[gov.wheel.children.length - 1].rotation.x = PI / 2;
  const gpit = W.gpit = new THREE.Group(); gpit.position.set(gx, 0.5, gz); R.add(gpit);
  const pb = part(new THREE.CylinderGeometry(GR, GR, 0.1, 16), PAL.steel, { ow: 0.012 }); pb.rotation.x = PI / 2; gpit.add(pb); gpit.add(part(new THREE.TorusGeometry(GR, 0.03, 5, 20), PAL.steelDark, { ow: 0.006 }));
  const rrx = [gx - GR, gx + GR], gtop = Hs, gbot = 0.5;
  for (const x of rrx) { const gr = part(new THREE.CylinderGeometry(0.016, 0.016, gtop - gbot, 5), PAL.rope, { ow: 0.005 }); gr.position.set(x, (gtop + gbot) / 2, gz); R.add(gr); }
  const jawY = Hs - 1.35; for (const s of [1, -1]) { const j = box(0.12, 0.26, 0.16, PAL.navy, gx - GR + s * 0.16, jawY, gz); R.add(j); gov.jaws.push({ j, s }); }
  const tag = W.tag = box(0.07, 0.14, 0.07, PAL.red, gx - GR, 5, gz, { ow: 0.006 }); R.add(tag);
  const tag2 = W.tag2 = box(0.07, 0.14, 0.07, PAL.red, gx + GR, 5, gz, { ow: 0.006 }); R.add(tag2);
  const linkG = W.link = new THREE.Group(); R.add(linkG); const lrod = box(0.6, 0.05, 0.05, PAL.orangeDark, 0.3, 0, 0, { ow: 0.008 }); linkG.add(lrod);
  // ---- karşı ağırlık (z=-1.0) + ipleri
  const cw = W.cw = new THREE.Group(); cw.add(box(1.0, 1.9, 0.34, PAL.navy2)); for (let i = 0; i < 5; i++) cw.add(box(0.94, 0.28, 0.36, i % 2 ? PAL.concrete2 : PAL.steelDark, 0, -0.76 + i * 0.38, 0, { outline: false })); cw.visible = false; R.add(cw);
  // ---- kabin
  const cab = W.cab = new THREE.Group(); R.add(cab);
  const floor = box(1.8, 0.12, 1.3, PAL.navy2, 0, 0.06, 0); cab.add(floor);
  const backW = box(1.8, 1.7, 0.06, PAL.cream, 0, 0.97, -0.62); backW.receiveShadow = true; cab.add(backW);
  cab.add(box(1.8, 0.14, 0.08, PAL.orange, 0, 0.42, -0.58, { outline: false }));
  for (const sx of [1, -1]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.7, 1.3), new THREE.MeshToonMaterial({ color: 0xbfd9ee, transparent: true, opacity: 0.16, depthWrite: false, gradientMap: toon(0).gradientMap })); sp.position.set(sx * 0.9, 0.97, 0); cab.add(sp); }
  for (const sx of [1, -1]) for (const sz of [1, -1]) cab.add(box(0.07, 1.76, 0.07, PAL.navy, sx * 0.9, 1.0, sz * 0.64));
  cab.add(box(1.96, 0.1, 1.4, PAL.navy2, 0, 1.9, 0)); cab.add(box(0.9, 0.12, 0.3, PAL.orange, 0, 2.01, 0, { ow: 0.01 }));
  cab.add(box(1.5, 0.04, 0.04, PAL.steel, 0, 0.78, -0.56, { outline: false }));
  const lamp = box(0.5, 0.05, 0.3, PAL.white, 0, 1.82, 0, { outline: false }); cab.add(lamp);
  // güvenlik freni (fren takozları): her yan raya bir takım
  W.wedges = [];
  for (const s of [1, -1]) {
    const g = new THREE.Group(); g.position.set(s * 0.9, 0.3, 0); cab.add(g);
    g.add(box(0.34, 0.5, 0.06, PAL.navy, s * 0.12, 0.0, -0.17, { ow: 0.01 }));                     // arka plaka (yuva)
    g.add(box(0.12, 0.44, 0.32, PAL.navy2, s * 0.32, 0, 0.0, { ow: 0.01 }));                       // sabit pabuç (rayın diş tarafı)
    const sh = new THREE.Shape(); sh.moveTo(0, -0.2); sh.lineTo(-0.03, -0.2); sh.lineTo(-0.24, 0.2); sh.lineTo(0, 0.2); sh.closePath();
    const wedge = part(new THREE.ExtrudeGeometry(sh, { depth: 0.26, bevelEnabled: false }), PAL.orange, { outline: false }); wedge.geometry.translate(0, 0, -0.13); wedge.add(new THREE.LineSegments(new THREE.EdgesGeometry(wedge.geometry), new THREE.LineBasicMaterial({ color: PAL.navy })));
    const wg = new THREE.Group(); wg.add(wedge); wg.scale.x = s; g.add(wg);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0, depthWrite: false })); glow.position.set(s * 0.15, 0.0, 0); g.add(glow);
    W.wedges.push({ g, wg, wedge, glow, s });
  }
  // ---- ipler
  const ropeMat = () => new THREE.MeshToonMaterial({ color: PAL.rope, gradientMap: toon(0).gradientMap });
  W.ropes = []; const MAXR = 4;
  for (let i = 0; i < MAXR; i++) {
    const up = part(new THREE.CylinderGeometry(1, 1, 1, 6), PAL.rope, { ow: 0.01 }), lo = part(new THREE.CylinderGeometry(1, 1, 1, 6), PAL.rope, { ow: 0.01 });
    const pu = pivot(0, 0, 0), pl = pivot(0, 0, 0); pu.add(up); pl.add(lo); R.add(pu, pl);
    const cwr = part(new THREE.CylinderGeometry(1, 1, 1, 6), PAL.rope, { ow: 0.01 }); R.add(cwr);
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0, depthWrite: false })); R.add(gl);
    W.ropes.push({ up, lo, pu, pl, cwr, gl });
  }
  const burst = W.burst = new THREE.Group(); for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffe14a : 0xff6b3d })); burst.add(sp); } R.add(burst); burst.visible = false;
  W.hh = (a) => { const x = Math.sin(a * 12.9898) * 43758.5453; return x - Math.floor(x); };
  // ---------------------------------------------------------------- durum
  // s: { cabY, n (halat sayısı 1|4), r (halat yarıçapı), snap (0|1 koptu mu), snapT (kopmadan beri sn), brake 0..1, govA (çark açısı), govOpen 0..1, govLock 0..1, tagY, linkUp 0..1, glow 0..1, ropeHide }
  W.set = (s) => {
    const n = s.n ?? 4, r = s.r ?? 0.024, cy = s.cabY, top = cy + CABTOP, xs = n === 1 ? [0] : [-0.45, -0.15, 0.15, 0.45];
    cab.position.set(0, cy, 0);
    cw.position.set(0, clamp(10.2 - 0.9 * cy, 1.3, 10.2), -1.0); const cwTop = cw.position.y + 0.95;
    drum.rotation.x = -cy / 0.5;
    W.ropes.forEach((rp, i) => {
      const on = i < n && !s.ropeHide; const x = xs[i] ?? 0;
      for (const o of [rp.pu, rp.pl, rp.gl]) o.visible = on; rp.cwr.visible = false;
      if (!on) return;
      rp.cwr.position.set(x, (Hs + cwTop) / 2, -1.0); rp.cwr.scale.set(r, Hs - cwTop, r);
      const sn = s.snap ? 1 : 0, T = s.snapT ?? 0;
      if (!sn) {
        const L = Hs - top; rp.pu.position.set(x, Hs, 0); rp.pu.rotation.set(0, 0, 0); rp.up.position.y = -L / 2; rp.up.scale.set(r, L, r);
        rp.pl.visible = false; rp.gl.position.set(x, (Hs + top) / 2, 0); rp.gl.scale.set(r * 2.6, Hs - top, r * 2.6); rp.gl.material.opacity = (s.glow ?? 0) * 0.55;
      } else {
        const wob = Math.exp(-T * 3) * Math.sin(T * 22 + i * 1.7), Lu = 2.2, Ll = 0.55;
        rp.pu.position.set(x, Hs, 0); rp.pu.rotation.z = 0.5 * wob + 0.12 * Math.sin(T * 2.2 + i); rp.up.position.y = -Lu / 2; rp.up.scale.set(r, Lu, r);
        rp.pl.position.set(x, top, 0); rp.pl.visible = true; rp.pl.rotation.z = 0.8 * Math.exp(-T * 2.5) * Math.sin(T * 17 + i * 2.1) * (i % 2 ? 1 : -1) + (i - 1.5) * 0.08; rp.lo.position.y = Ll / 2; rp.lo.scale.set(r, Ll, r); rp.gl.material.opacity = 0;
      }
    });
    // fren: takozlar yukarı ve rayı sıkıştıracak şekilde içe (0 -> 1)
    const b = clamp(s.brake ?? 0);
    for (const w of W.wedges) {
      w.wg.position.set(0, 0.28 * b - 0.06, 0); w.wedge.position.x = 0.1 - 0.08 * (1 - b); w.g.children[1].position.x = w.s * (0.32 - 0.06 * b);
      w.glow.material.opacity = (s.glowBrake ?? b) * 0.3 * (0.6 + 0.4 * Math.sin((s.t ?? 0) * 40)) * (b > 0.02 ? 1 : 0); w.glow.position.y = 0.28 * b - 0.06;
    }
    // regülatör
    const a = s.govA ?? 0, op = clamp(s.govOpen ?? 0), lk = clamp(s.govLock ?? 0);
    gov.wheel.rotation.z = -a; for (const ar of gov.arms) { const L = 0.12 + 0.3 * op; ar.rod.scale.y = L; ar.rod.position.y = L / 2; ar.ball.position.y = L; ar.pv.rotation.z = (ar.s > 0 ? 0 : PI) + 0; }
    for (const jw of gov.jaws) jw.j.position.x = gx - GR + jw.s * (0.16 - 0.14 * lk);
    W.tag.position.y = clamp(s.tagY ?? 5, 0.7, Hs - 0.4); W.tag2.position.y = clamp(Hs + 0.5 - (s.tagY ?? 5), 0.7, Hs - 0.4);
    // bağlantı kolu: kabinden regülatör ipine
    W.link.position.set(0.98, cy + 0.45, 0.3); W.link.scale.x = (gx - GR - 0.98) / 0.6; W.link.rotation.z = (s.linkUp ?? 0) * 0.4;
    W.pitPulleyA = a;
  };
  return W;
}
