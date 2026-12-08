// 3D low-poly toon dünya: gece fırtınası, yolcu uçağı (dış, x-ray, kafes, akım), kabin koridoru, kanat/yakıt tankı kesiti.
// Birim metre. Uçak +X'e doğru uçar (burun +X), kamera +Z'den bakar; dikey kadrajda camera.up=(1,0,0) ile uçak yukarı uçar.
import * as THREE from 'three';
import { part, toon } from '../../pagoda/karakter/rig.js';

export const PAL = { sky0: 0x0f1330, sky1: 0x2a2f5e, cloud: 0x3a4172, cloud2: 0x262b52, hull: 0xe9edf2, hull2: 0xb8c2d2, navy: 0x1b2347, bolt: 0xeadcff, purple: 0xb184ff, calm: 0x6fb7ff, orange: 0xf2751f, cream: 0xf1e8d2, carpet: 0x34406b, seat: 0x4a5a9a };
export const OFF = { cabin: [200, 0, 0], tank: [0, 80, 0] };
const PI = Math.PI;
const mat = (hex, o = {}) => new THREE.MeshToonMaterial({ color: hex, gradientMap: toon(0).gradientMap, ...o });
const bas = (hex, o = {}) => new THREE.MeshBasicMaterial({ color: hex, ...o });
const box = (w, h, d, hex, x = 0, y = 0, z = 0, o = {}) => { const m = part(new THREE.BoxGeometry(w, h, d), hex, { ow: 0.02, ...o }); m.position.set(x, y, z); return m; };
export const R_AT = (x) => { if (x < -15) return 0.05; if (x < -9) { const k = (x + 15) / 6; return 0.25 + 1.75 * Math.sin(k * PI / 2); } if (x < 7) return 2.0; if (x < 13.6) { const k = (x - 7) / 6.6; return 2.0 * Math.sqrt(Math.max(0.001, 1 - k * k)) + 0.05; } return 0.05; };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function buildWorld(scene) {
  const W = { root: new THREE.Group() }; scene.add(W.root); const R = W.root;
  // ---- gökyüzü kubbesi (degrade) + bulutlar
  const skyT = canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#080a1e'); gr.addColorStop(0.5, '#1a1f48'); gr.addColorStop(1, '#2e3568'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  W.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false })); R.add(W.sky);
  scene.background = new THREE.Color(0x1a1f48); scene.fog = new THREE.Fog(0x232a5a, 60, 260);
  W.hemi = new THREE.HemisphereLight(0x8ea0ff, 0x2a2f5e, 1.5); scene.add(W.hemi);
  W.sun = new THREE.DirectionalLight(0xbcc8ff, 2.2); W.sun.position.set(-8, 14, 16); scene.add(W.sun, W.sun.target);
  W.flashL = new THREE.PointLight(0xd8c8ff, 0, 160, 1.2); W.flashL.position.set(14, 8, 6); scene.add(W.flashL);
  const clouds = new THREE.Group(); R.add(clouds);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const g = new THREE.Group(); const n = 4 + Math.floor(rnd() * 3); for (let j = 0; j < n; j++) { const m = part(new THREE.IcosahedronGeometry(3 + rnd() * 4, 0), rnd() < 0.5 ? PAL.cloud : PAL.cloud2, { ow: 0.05, cast: false }); m.position.set((j - n / 2) * 4.5, rnd() * 2, rnd() * 3); g.add(m); } g.position.set(-90 + rnd() * 180, -22 + rnd() * 44, -40 - rnd() * 100); if (rnd() < 0.3) g.position.z = 30 + rnd() * 30, g.position.y = -30 - rnd() * 10; clouds.add(g); }
  W.clouds = clouds;
  // ---- uçak
  const plane = W.plane = new THREE.Group(); R.add(plane);
  const prof = []; for (let x = -15; x <= 13.65; x += 0.6) prof.push(new THREE.Vector2(R_AT(x), x)); prof.push(new THREE.Vector2(0.02, 13.7));
  const latheG = new THREE.LatheGeometry(prof, 20); latheG.rotateZ(-PI / 2);
  const hullMat = mat(PAL.hull, { transparent: true, opacity: 1 }); const hull = new THREE.Mesh(latheG, hullMat); hull.castShadow = false; plane.add(hull); W.hull = hull; W.hullMat = hullMat;
  const hullOut = new THREE.Mesh(latheG, new THREE.MeshBasicMaterial({ color: 0x14102a, side: THREE.BackSide, transparent: true, opacity: 1 })); hullOut.scale.set(1.0, 1.018, 1.018); plane.add(hullOut); W.hullOut = hullOut;
  W.cage = new THREE.Mesh(latheG, new THREE.MeshBasicMaterial({ color: 0xcdb6ff, wireframe: true, transparent: true, opacity: 0 })); W.cage.scale.set(1.0, 1.035, 1.035); plane.add(W.cage);
  const wingShape = (s) => { const sh = new THREE.Shape(); sh.moveTo(3, 1.7 * s); sh.lineTo(-1, 1.7 * s); sh.lineTo(-3.3, 10 * s); sh.lineTo(-1.8, 10 * s); sh.lineTo(3, 1.9 * s); sh.closePath(); return sh; };
  W.wings = [];
  for (const s of [1, -1]) {
    const g = new THREE.ExtrudeGeometry(wingShape(s), { depth: 0.22, bevelEnabled: false }); g.rotateX(PI / 2); g.translate(0, -0.55, 0);
    const wm = part(g, PAL.hull2, { ow: 0.025 }); wm.material.transparent = true; plane.add(wm); W.wings.push(wm);
    const eng = part(new THREE.CylinderGeometry(0.55, 0.45, 2.6, 12), PAL.navy, { ow: 0.02 }); eng.rotation.z = PI / 2; eng.position.set(2.2, -1.2, 4.2 * s); plane.add(eng);
  }
  const fin = new THREE.Shape(); fin.moveTo(-9, 1.5); fin.lineTo(-13.2, 1.5); fin.lineTo(-14.8, 6.2); fin.lineTo(-12.2, 6.2); fin.lineTo(-9, 1.6); fin.closePath();
  const fm = part(new THREE.ExtrudeGeometry(fin, { depth: 0.22, bevelEnabled: false }), PAL.navy, { ow: 0.022 }); fm.position.z = -0.11; plane.add(fm);
  for (const s of [1, -1]) { const st = new THREE.Shape(); st.moveTo(-12, 0.1 * s); st.lineTo(-14.4, 0.1 * s); st.lineTo(-15.2, 3.6 * s); st.lineTo(-13.6, 3.6 * s); st.lineTo(-12, 0.2 * s); st.closePath(); const g = new THREE.ExtrudeGeometry(st, { depth: 0.14, bevelEnabled: false }); g.rotateX(PI / 2); const m = part(g, PAL.hull2, { ow: 0.02 }); m.position.y = 0.6; plane.add(m); }
  // pencereler (yalnız +Z yüzü)
  W.windows = new THREE.Group(); plane.add(W.windows);
  for (let x = -8; x <= 7; x += 1.25) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.27, 10), bas(0x1d2b5c)); const y = 0.55, z = Math.sqrt(2.0 * 2.0 - y * y) + 0.012; m.position.set(x, y, z); W.windows.add(m); }
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.03, 2.03, 16, 20, 1, true), bas(PAL.navy, { side: THREE.FrontSide })); stripe.rotation.z = PI / 2; stripe.position.set(-1, -0.7, 0); stripe.scale.set(1, 1, 1); stripe.geometry.scale(1, 1, 1); stripe.visible = false;
  // yolcu bölmesi (x-ray için içeri): mavi sakin çekirdek + koltuk sıraları
  const inner = W.inner = new THREE.Group(); plane.add(inner);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 16, 16, 1, true), bas(PAL.calm, { transparent: true, opacity: 0.0, side: THREE.DoubleSide })); core.rotation.z = PI / 2; core.position.x = -1; inner.add(core); W.core = core;
  const seats = W.seats = new THREE.Group(); inner.add(seats);
  for (let x = -8; x <= 7; x += 1.0) for (const z of [-1.0, -0.5, 0.5, 1.0]) { const m = box(0.55, 0.6, 0.35, PAL.seat, x, -0.4, z, { ow: 0.012, cast: false }); seats.add(m); }
  inner.visible = false;
  W.lightningGroup = new THREE.Group(); R.add(W.lightningGroup);
  // şimşek: köşeli kalın çizgi şerit
  const pts = [[13.8, 40, -2], [12.4, 30, -1], [14.0, 22, -1.6], [12.6, 14, -0.6], [13.9, 8, -0.2], [13.4, 2.6, 0]];
  const bolt = new THREE.Group();
  for (let i = 0; i < pts.length - 1; i++) { const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]); const len = a.distanceTo(b); const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, len, 0.3), bas(PAL.bolt)); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); bolt.add(m); const gl = new THREE.Mesh(new THREE.BoxGeometry(1.6, len, 0.2), bas(PAL.purple, { transparent: true, opacity: 0.45 })); gl.position.copy(m.position); gl.quaternion.copy(m.quaternion); bolt.add(gl); }
  W.bolt = bolt; W.lightningGroup.add(bolt); bolt.visible = false;
  // ---- akım boncukları (yollar)
  const P = (x, th, k = 1.05) => new THREE.Vector3(x, R_AT(x) * Math.sin(th) * k, R_AT(x) * Math.cos(th) * k);
  const hullPath = (th, x0 = 13.3, x1 = -14.5) => { const a = []; for (let x = x0; x >= x1; x -= 0.5) a.push(P(x, th)); return a; };
  const wingPath = (s) => { const a = []; for (let x = 13.3; x >= 1.5; x -= 0.6) a.push(P(x, 0.5)); const root = P(1.5, 0.5); for (let k = 0; k <= 8; k++) a.push(new THREE.Vector3(1.8 - k * 0.6, -0.5, (1.9 + k * 1.0) * s)); void root; return a; };
  W.paths = [hullPath(1.15), hullPath(0.55), hullPath(-0.05), wingPath(1), wingPath(-1)];
  W.paths.forEach((pth) => { let L = 0; pth.lens = [0]; for (let i = 1; i < pth.length; i++) { L += pth[i].distanceTo(pth[i - 1]); pth.lens.push(L); } pth.L = L; });
  W.beads = []; const bg = new THREE.SphereGeometry(0.2, 6, 5);
  for (let p = 0; p < W.paths.length; p++) for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(bg, bas(0xffffff, { transparent: true })); m.visible = false; R.add(m); W.beads.push({ m, p, i }); }
  W.sparks = new THREE.Group(); R.add(W.sparks); W.sparks.visible = false;
  for (let i = 0; i < 20; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), bas(i % 2 ? 0xffffff : PAL.purple)); W.sparks.add(m); }
  // ---- kabin koridoru (x ofsetli)
  const cab = W.cab = new THREE.Group(); cab.position.set(...OFF.cabin); R.add(cab);
  const wallM = mat(PAL.cream); const flo = box(3.6, 0.1, 50, PAL.carpet, 0, -0.05, -20, { ow: 0.015 }); cab.add(flo);
  for (const s of [-1, 1]) { cab.add(box(0.1, 2.5, 50, PAL.cream, s * 1.8, 1.2, -20, { ow: 0.015, cast: false })); cab.add(box(0.5, 0.4, 50, PAL.hull2, s * 1.45, 2.2, -20, { ow: 0.015 })); }
  cab.add(box(3.7, 0.1, 50, PAL.cream, 0, 2.5, -20, { ow: 0.015 })); const endW = box(3.6, 2.6, 0.1, 0xe9d9b6, 0, 1.2, -44); cab.add(endW);
  cab.add(box(1.2, 2.3, 0.08, PAL.navy, 0, 1.15, -43.9, { ow: 0.012 }));
  W.cabWins = [];
  for (let z = 3; z > -40; z -= 1.3) for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.65), bas(0x1d2b5c)); w.position.set(s * 1.74, 1.3, z); w.rotation.y = -s * PI / 2; cab.add(w); W.cabWins.push(w);
    const fr = box(0.04, 0.78, 0.6, PAL.hull2, s * 1.76, 1.3, z, { ow: 0.01, cast: false }); cab.add(fr);
    if (z > 1.6 || (s > 0 && z > -3.2)) continue;
    for (const sx of [s * 1.2]) { cab.add(box(0.6, 0.55, 0.6, PAL.seat, sx - s * 0.3, 0.5, z + 0.3, { ow: 0.012, cast: false })); cab.add(box(0.5, 0.95, 0.12, PAL.seat, sx - s * 0.3, 0.95, z + 0.05, { ow: 0.012, cast: false })); }
    cab.add(box(0.6, 0.55, 0.6, PAL.seat, s * 0.55, 0.5, z + 0.3, { ow: 0.012, cast: false })); cab.add(box(0.5, 0.95, 0.12, PAL.seat, s * 0.55, 0.95, z + 0.05, { ow: 0.012, cast: false }));
  }
  // büyük pencere (Teyfik'in) solda, z=0
  W.bigWin = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.8), bas(0x1d2b5c)); W.bigWin.position.set(-1.73, 1.35, 0); W.bigWin.rotation.y = PI / 2; cab.add(W.bigWin);
  W.winFrame = box(0.05, 0.96, 1.16, PAL.hull2, -1.76, 1.35, 0, { ow: 0.015 }); cab.add(W.winFrame);
  W.cabLight = new THREE.PointLight(0xffe9c8, 8, 18, 1.5); W.cabLight.position.set(0, 2.2, -2); cab.add(W.cabLight);
  // ---- kanat kesiti: yakıt tankı (kalın kabuk + tel örgü + tank)
  const tk = W.tank = new THREE.Group(); tk.position.set(...OFF.tank); R.add(tk);
  const shell = part(new THREE.BoxGeometry(5.2, 1.8, 2.4), PAL.hull2, { ow: 0.03 }); shell.material.transparent = true; shell.material.opacity = 0.2; tk.add(shell);
  const meshL = new THREE.Mesh(new THREE.BoxGeometry(4.9, 1.55, 2.15), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true })); tk.add(meshL);
  const tank = part(new THREE.BoxGeometry(4.0, 1.0, 1.5), PAL.orange, { ow: 0.025 }); tk.add(tank); W.tankIn = tank;
  const tcore = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.7, 1.25), bas(0xffc16a, { transparent: true, opacity: 0.35 })); tk.add(tcore);
  tk.add(box(6.6, 0.3, 3.2, PAL.navy2 ?? 0x34406b, 0, -1.2, 0, { ow: 0.02, cast: false }));
  W.tankBeads = []; for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(bg, bas(0xffffff, { transparent: true })); tk.add(m); W.tankBeads.push(m); }
  return W;
}
const bgSphere = new THREE.SphereGeometry(0.2, 6, 5); void bgSphere;
