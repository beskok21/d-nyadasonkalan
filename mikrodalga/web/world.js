// Gece mutfağı + mikrodalga (X-ray kesit) + dalga halkaları + kıvılcımlar. Metre cinsinden, +Y yukarı.
// Dünya Teyfik ölçeğinde (1,23 m). Gerçek ev eşyaları 8,3x büyütülmüş: mikrodalga 4,2 x 2,5 x 3,4 m.
import * as THREE from 'three';
import { part, toon, TOON_RAMP, facet, addOutline } from '../karakter/rig.js';

export const TQ = 0x2ee6d6, YEL = 0xffd23f, RED = 0xff4a3a;
const hh = (a, b = 0, c = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return x - Math.floor(x); };

export function canvasTex(w, h, draw, rep = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const M = (hex, o = {}) => new THREE.MeshToonMaterial({ color: hex, gradientMap: TOON_RAMP, ...o });
const box = (w, h, d, mat, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const glowMat = (hex, op = 1) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });

// rounded-rectangle loop used as a "wave ring" (a thin tube)
function rrLoop(w, h, r, plane) {
  const pts = [], n = 8;
  const corner = (cx, cy, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  corner(w / 2 - r, h / 2 - r, 0); corner(-w / 2 + r, h / 2 - r, Math.PI / 2); corner(-w / 2 + r, -h / 2 + r, Math.PI); corner(w / 2 - r, -h / 2 + r, Math.PI * 1.5);
  const v = pts.map(([a, b]) => (plane === 'yz' ? new THREE.Vector3(0, b, a) : plane === 'xy' ? new THREE.Vector3(a, b, 0) : new THREE.Vector3(a, 0, b)));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, true, 'catmullrom', 0.0), 96, 0.04, 5, true);
}

export function buildWorld(scene) {
  const W = { tickers: [], glowCache: [] };
  // ============================================================ ışık
  scene.background = new THREE.Color(0x070b18);
  scene.fog = new THREE.Fog(0x070b18, 38, 90);
  const hemi = new THREE.HemisphereLight(0x5c78c0, 0x1a1420, 0.5); scene.add(hemi);
  const moon = new THREE.DirectionalLight(0x6f8fe8, 0.85); moon.position.set(-14, 16, 8); scene.add(moon);   // pencereden mavi gece
  const lamp = W.lamp = new THREE.SpotLight(0xffa24a, 230, 70, 0.95, 0.65, 1.2);   // sarkıt lamba
  lamp.position.set(2.6, 11.2, -0.2); lamp.target.position.set(0.2, 0, 0.6); lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.03; lamp.shadow.camera.near = 3; lamp.shadow.camera.far = 40;
  scene.add(lamp, lamp.target);
  const fill = W.fill = new THREE.PointLight(0xffb870, 22, 30, 1.6); fill.position.set(2.6, 9.4, 3.2); scene.add(fill);
  const sparkLight = W.sparkLight = new THREE.PointLight(0xffd070, 0, 7, 2.0); scene.add(sparkLight);
  const ovenLight = W.ovenLight = new THREE.PointLight(0xffd9a0, 0, 14, 1.5); ovenLight.position.set(-0.45, 2.1, -1.7); scene.add(ovenLight);
  const redLight = W.redLight = new THREE.PointLight(0xff3020, 0, 10, 1.6); redLight.position.set(1.6, 1.9, -1.2); scene.add(redLight);

  // ============================================================ tezgâh + duvar
  const wood = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#b07c4c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#a5723f' : '#b98550'; g.fillRect(0, i * h / 6, w, h / 6 - 3); g.fillStyle = '#6b4526'; g.fillRect(0, i * h / 6 + h / 6 - 3, w, 3); } for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(80,50,25,.25)'; g.fillRect(hh(i, 1) * w, hh(i, 2) * h, 30 + hh(i, 3) * 60, 2); } }, [4, 3]);
  const counter = box(60, 8, 9.6, M(0xffffff, { map: wood })); counter.position.set(5, -4, 0.2); counter.receiveShadow = true; scene.add(counter);
  const front = box(60, 6, 0.3, M(0x2a3a58)); front.position.set(5, -3, 5.1); scene.add(front);
  const tile = canvasTex(1024, 1024, (g, w, h) => {
    const n = 8, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const tq = (x + y) % 4 === 0 || y === 2; g.fillStyle = tq ? '#2fb3a8' : '#f0e4c8'; g.fillRect(x * s, y * s, s, s);
      g.fillStyle = tq ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.4)'; g.fillRect(x * s + 6, y * s + 6, s * 0.42, 9);
      g.strokeStyle = '#9a8f78'; g.lineWidth = 7; g.strokeRect(x * s, y * s, s, s);
    }
  }, [8, 3.2]);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(70, 26), M(0xffffff, { map: tile })); wall.position.set(5, 13, -4.6); wall.receiveShadow = true; scene.add(wall);
  for (const sx of [-24, 34]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), M(0xe6d9bd)); sw.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2; sw.position.set(sx, 13, 8); scene.add(sw); }

  // pencere: mavi gece + uzakta sokak lambası
  const night = canvasTex(512, 640, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1a44'); gr.addColorStop(1, '#27437e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + hh(i, 9) * 0.6})`; g.fillRect(hh(i, 1) * w, hh(i, 2) * h * 0.5, 3, 3); }
    g.fillStyle = '#0a1230'; for (let i = 0; i < 9; i++) { const bx = i * 62 - 10, bh = 90 + hh(i, 4) * 140; g.fillRect(bx, h - bh, 58, bh); g.fillStyle = '#ffcf6a'; for (let k = 0; k < 4; k++) if (hh(i, k, 6) > 0.55) g.fillRect(bx + 10 + (k % 2) * 24, h - bh + 18 + Math.floor(k / 2) * 30, 11, 14); g.fillStyle = '#0a1230'; }
    g.fillStyle = '#05091c'; g.fillRect(398, h - 330, 8, 330);   // sokak lambası direği
    g.fillRect(380, h - 330, 30, 6);
    const lg = g.createRadialGradient(386, h - 332, 2, 386, h - 332, 70); lg.addColorStop(0, 'rgba(255,230,150,1)'); lg.addColorStop(0.2, 'rgba(255,200,100,.7)'); lg.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = lg; g.fillRect(300, h - 420, 180, 180);
  });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 7), new THREE.MeshBasicMaterial({ map: night })); win.position.set(9.2, 8.4, -4.55); scene.add(win);
  for (const [w, h, x, y] of [[6.2, 0.4, 9.2, 12.1], [6.2, 0.4, 9.2, 4.7], [0.4, 7.8, 6.1, 8.4], [0.4, 7.8, 12.3, 8.4], [0.25, 7, 9.2, 8.4], [5.6, 0.25, 9.2, 8.4]]) { const f = box(w, h, 0.5, M(0xf4ecd8)); f.position.set(x, y, -4.4); scene.add(f); }

  // raf + kavanozlar
  const shelf = box(7.5, 0.28, 1.5, M(0x8a5a32)); shelf.position.set(-3.2, 7.2, -3.8); scene.add(shelf);
  for (const [x, hgt, c] of [[-6.1, 1.0, 0x2fb3a8], [-5.0, 0.8, 0xf0e4c8], [-4.0, 1.2, 0xe39a3b], [-2.9, 0.9, 0x2fb3a8], [-1.8, 1.1, 0xf0e4c8], [-0.8, 0.8, 0xe39a3b], [0.2, 1.0, 0x2fb3a8]]) {
    const j = part(new THREE.CylinderGeometry(0.42, 0.42, hgt, 10), c, { ow: 0.03 }); j.position.set(x, 7.34 + hgt / 2, -3.8); scene.add(j);
    const lid = part(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 10), 0x2b3a58, { ow: 0.02 }); lid.position.set(x, 7.34 + hgt + 0.07, -3.8); scene.add(lid);
  }

  // buzdolabı (mıknatıslı)
  const fr = box(5.5, 15, 4.0, M(0xe9e2cf)); fr.position.set(-11.2, 7.5, -2.5); scene.add(fr);
  const frSplit = box(5.4, 0.12, 0.1, M(0x9a8f78), false); frSplit.position.set(-11.2, 10.2, -0.47); scene.add(frSplit);
  for (const y of [12.4, 7.6]) { const hd = box(0.28, 1.9, 0.3, M(0x2fb3a8)); hd.position.set(-8.9, y, -0.35); scene.add(hd); }
  const magn = [[-12.6, 6.4, 0xff4a3a, 0], [-11.4, 5.6, 0xffd23f, 1], [-10.2, 6.6, 0x2fb3a8, 2], [-12.0, 4.3, 0xe39a3b, 0], [-10.6, 4.8, 0xff4a3a, 1], [-11.6, 12.2, 0x2fb3a8, 2], [-10.4, 11.4, 0xffd23f, 0], [-12.5, 11.2, 0xe39a3b, 1]];
  for (const [x, y, c, k] of magn) { const mg = part(k === 1 ? new THREE.CylinderGeometry(0.34, 0.34, 0.12, 8) : k === 2 ? new THREE.BoxGeometry(0.6, 0.45, 0.12) : new THREE.IcosahedronGeometry(0.3, 0), c, { ow: 0.02 }); if (k === 1) mg.rotation.x = Math.PI / 2; mg.position.set(x, y, -0.42); scene.add(mg); }
  const note = box(1.3, 1.6, 0.04, M(0xfff8e0), false); note.position.set(-11.4, 5.4, -0.46); note.rotation.z = 0.08; scene.add(note);

  // sarkıt lamba
  const lampG = W.lampG = new THREE.Group(); lampG.position.set(2.6, 20, -0.2); scene.add(lampG);
  const cord = box(0.06, 9, 0.06, M(0x151515), false); cord.position.y = -4.5; lampG.add(cord);
  const shade = part(new THREE.ConeGeometry(1.6, 1.2, 12, 1, true), 0xe3702a, { outline: false }); shade.material = new THREE.MeshToonMaterial({ color: 0xe3702a, gradientMap: TOON_RAMP, side: THREE.DoubleSide, emissive: 0x6a2a08 }); shade.position.y = -9.6; lampG.add(shade);
  const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); bulb.position.y = -9.9; lampG.add(bulb);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), glowMat(0xffa24a, 0.25)); halo.position.y = -9.9; lampG.add(halo);

  // çay bardağı (buhar) + çatal-kaşık sepeti
  const cupG = new THREE.Group(); cupG.position.set(6.2, 0, 1.2); scene.add(cupG);
  const cupBody = part(new THREE.CylinderGeometry(0.62, 0.5, 1.0, 10, 1, true), 0xf4ecd8, { ow: 0.025 }); cupBody.position.set(0, 0.5, 0); cupG.add(cupBody);
  const cupBase = part(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 10), 0xf4ecd8, { outline: false }); cupBase.position.y = 0.03; cupG.add(cupBase);
  cupBody.material = new THREE.MeshToonMaterial({ color: 0xf4ecd8, gradientMap: TOON_RAMP, side: THREE.DoubleSide });
  const tea = new THREE.Mesh(new THREE.CircleGeometry(0.58, 10), new THREE.MeshToonMaterial({ color: 0x9a3b14, gradientMap: TOON_RAMP })); tea.rotation.x = -Math.PI / 2; tea.position.y = 0.85; cupG.add(tea);
  const handle = part(new THREE.TorusGeometry(0.28, 0.07, 5, 10), 0xf4ecd8, { ow: 0.02 }); handle.position.set(0.64, 0.5, 0); cupG.add(handle);
  const saucer = part(new THREE.CylinderGeometry(1.0, 0.85, 0.1, 12), 0x2fb3a8, { ow: 0.025 }); saucer.position.y = 0.03; cupG.add(saucer);
  const steam = W.steam = []; const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
  for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), steamMat.clone()); cupG.add(s); steam.push(s); }
  const pot = new THREE.Group(); pot.position.set(-6.0, 0, -2.4); scene.add(pot);
  const potBody = part(new THREE.CylinderGeometry(0.62, 0.55, 1.1, 10), 0x2fb3a8, { ow: 0.03 }); potBody.position.set(0, 0.55, 0); pot.add(potBody);
  W.cutlery = [];
  for (let i = 0; i < 5; i++) { const g = fork(i % 2 === 0 ? 'fork' : 'spoon', 0.9); g.rotation.set(-Math.PI / 2 + (hh(i, 1) - 0.5) * 0.5, (hh(i, 2) - 0.5) * 2.0, 0); g.position.set((hh(i, 3) - 0.5) * 0.5, 1.0, (hh(i, 4) - 0.5) * 0.4); g.scale.setScalar(0.62); pot.add(g); }

  // ============================================================ MİKRODALGA
  const MW = W.mw = new THREE.Group(); scene.add(MW);
  const BODY = 0xc4cfd8, DARK = 0x1c2230, METAL = 0xa9b6c2;
  const xrayMats = [];     // gövde malzemeleri (X-ray'de saydamlaşır)
  const shellM = (hex) => { const m = new THREE.MeshToonMaterial({ color: hex, gradientMap: TOON_RAMP, transparent: true, opacity: 1 }); m.userData.base = hex; xrayMats.push(m); return m; };
  const X0 = -2.1, X1 = 2.1, Y0 = 0.12, Y1 = 2.62, Z0 = -3.4, Z1 = 0;
  const CX0 = -1.92, CX1 = 1.0, CY0 = 0.45, CY1 = 2.42, CZ0 = -3.3, CZ1 = -0.08;
  const shellParts = [];
  const sp = (w, h, d, x, y, z, hex = BODY) => { const m = box(w, h, d, shellM(hex)); m.position.set(x, y, z); MW.add(m); addOutline(m, m.geometry, 0.022); shellParts.push(m); return m; };
  sp(X1 - X0, Y1 - CY1, Z1 - Z0, 0, (Y1 + CY1) / 2, (Z0 + Z1) / 2);                 // tavan
  sp(X1 - X0, CY0 - Y0, Z1 - Z0, 0, (Y0 + CY0) / 2, (Z0 + Z1) / 2);                 // taban
  sp(CX0 - X0, CY1 - CY0, Z1 - Z0, (X0 + CX0) / 2, (CY0 + CY1) / 2, (Z0 + Z1) / 2); // sol
  sp(X1 - CX1, CY1 - CY0, Z1 - Z0, (X1 + CX1) / 2, (CY0 + CY1) / 2, (Z0 + Z1) / 2); // sağ (kontrol paneli yanı)
  sp(CX1 - CX0, CY1 - CY0, CZ0 - Z0, (CX0 + CX1) / 2, (CY0 + CY1) / 2, (Z0 + CZ0) / 2);   // arka
  for (const f of [-1.35, 1.8]) { const ft = box(0.22, 0.14, 0.2, M(0x2a3040)); ft.position.set(f, 0.06, -0.5); MW.add(ft); const fb = ft.clone(); fb.position.z = -2.9; MW.add(fb); }
  // iç kaplama (metal): içe bakan düzlemler
  const liningM = new THREE.MeshToonMaterial({ color: 0x74828f, gradientMap: TOON_RAMP, transparent: true, opacity: 1, emissive: 0x000000 }); W.liningM = liningM;
  const lin = (w, h, rx, ry, x, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), liningM); p.rotation.set(rx, ry, 0); p.position.set(x, y, z); p.receiveShadow = true; MW.add(p); return p; };
  lin(CX1 - CX0, CY1 - CY0, 0, 0, (CX0 + CX1) / 2, (CY0 + CY1) / 2, CZ0 + 0.01);                // arka (normal +z)
  lin(CZ1 - CZ0, CY1 - CY0, 0, Math.PI / 2, CX0 + 0.01, (CY0 + CY1) / 2, (CZ0 + CZ1) / 2);       // sol (normal +x)
  lin(CZ1 - CZ0, CY1 - CY0, 0, -Math.PI / 2, CX1 - 0.01, (CY0 + CY1) / 2, (CZ0 + CZ1) / 2);      // sağ (normal -x)
  lin(CX1 - CX0, CZ1 - CZ0, -Math.PI / 2, 0, (CX0 + CX1) / 2, CY0 + 0.01, (CZ0 + CZ1) / 2);      // taban (normal +y)
  lin(CX1 - CX0, CZ1 - CZ0, Math.PI / 2, 0, (CX0 + CX1) / 2, CY1 - 0.01, (CZ0 + CZ1) / 2);       // tavan (normal -y)
  // ön çerçeve: kapı açıklığının çevresi
  sp(CX0 - X0 + 0.0, Y1 - Y0, 0.2, (X0 + CX0) / 2, (Y0 + Y1) / 2, -0.1);      // sol şerit
  sp(X1 - CX1, Y1 - Y0, 0.2, (X1 + CX1) / 2, (Y0 + Y1) / 2, -0.1);            // kontrol paneli
  sp(CX1 - CX0, CY1 - CY0 + 0.0, 0.0001, 0, 0, 0).visible = false;
  sp(CX1 - CX0, Y1 - CY1, 0.2, (CX0 + CX1) / 2, (CY1 + Y1) / 2, -0.1);        // üst şerit
  sp(CX1 - CX0, CY0 - Y0, 0.2, (CX0 + CX1) / 2, (Y0 + CY0) / 2, -0.1);        // alt şerit
  // kontrol paneli ayrıntıları
  const dispTex = canvasTex(256, 96, (g, w, h) => { g.fillStyle = '#071810'; g.fillRect(0, 0, w, h); g.fillStyle = '#4dff9a'; g.font = 'bold 66px monospace'; g.textAlign = 'center'; g.fillText('0:30', w / 2, 72); });
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.33), new THREE.MeshBasicMaterial({ map: dispTex })); disp.position.set(1.57, 2.25, 0.012); MW.add(disp); W.disp = disp;
  const dial = part(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 10), 0x2a3040, { ow: 0.02 }); dial.rotation.x = Math.PI / 2; dial.position.set(1.57, 1.62, 0.06); MW.add(dial);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const b = part(new THREE.BoxGeometry(0.34, 0.2, 0.08), 0x38425a, { ow: 0.015 }); b.position.set(1.4 + c * 0.4, 1.15 - r * 0.28, 0.05); MW.add(b); }
  const startBtn = W.startBtn = part(new THREE.BoxGeometry(0.7, 0.24, 0.1), 0x2fb35a, { ow: 0.02 }); startBtn.position.set(1.57, 0.5, 0.06); MW.add(startBtn);
  // kapı: menteşe sol kenarda
  const doorP = W.doorP = new THREE.Group(); doorP.position.set(X0, 0, 0); MW.add(doorP);
  const DW = CX1 + 0.1 - X0;   // 3.2
  const dpart = (w, h, x, y, hex = BODY) => { const m = box(w, h, 0.22, shellM(hex)); m.position.set(x, y, 0.13); doorP.add(m); addOutline(m, m.geometry, 0.02); shellParts.push(m); return m; };
  dpart(0.42, Y1 - Y0, 0.21, (Y0 + Y1) / 2); dpart(0.42, Y1 - Y0, DW - 0.21, (Y0 + Y1) / 2);
  dpart(DW - 0.8, 0.34, DW / 2, Y1 - 0.17); dpart(DW - 0.8, 0.34, DW / 2, Y0 + 0.17);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(DW - 0.84, Y1 - Y0 - 0.68), new THREE.MeshBasicMaterial({ color: 0x0b1018, transparent: true, opacity: 0.28, depthWrite: false })); glass.position.set(DW / 2, (Y0 + Y1) / 2, 0.2); doorP.add(glass); W.glass = glass;
  const meshTex = canvasTex(1024, 768, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(30,38,50,0.55)'; g.fillRect(0, 0, w, h); const nx = 64, ny = 48, sx = w / nx, sy = h / ny; g.globalCompositeOperation = 'destination-out'; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { g.beginPath(); g.arc((x + 0.5) * sx, (y + 0.5) * sy, sx * 0.33, 0, 6.283); g.fill(); } });
  const meshM = new THREE.MeshBasicMaterial({ map: meshTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }); W.meshM = meshM;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(DW - 0.84, Y1 - Y0 - 0.68), meshM); mesh.position.set(DW / 2, (Y0 + Y1) / 2, 0.205); doorP.add(mesh); W.doorMesh = mesh;
  const hnd = part(new THREE.BoxGeometry(0.16, 1.4, 0.2), 0x2a3040, { ow: 0.02 }); hnd.position.set(DW - 0.12, 1.4, 0.34); doorP.add(hnd);
  W.DW = DW;
  // kenar çizgileri (X-ray'de parlar)
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0 }); W.edgeMat = edgeMat;
  const body = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(X1 - X0, Y1 - Y0, Z1 - Z0)), edgeMat); body.position.set(0, (Y0 + Y1) / 2, (Z0 + Z1) / 2); MW.add(body);
  const dEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(DW, Y1 - Y0, 0.22)), edgeMat); dEdge.position.set(DW / 2, (Y0 + Y1) / 2, 0.13); doorP.add(dEdge);
  // iç parçalar (X-ray'de görünür): tabla, ray halkası, motor, magnetron, dalga kılavuzu, trafo, kapasitör
  const PCX = -0.46, PCZ = -1.7, PY = 0.56;
  const tt = W.turn = new THREE.Group(); tt.position.set(PCX, PY, PCZ); MW.add(tt);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.06, 20), new THREE.MeshToonMaterial({ color: 0xbfe8f4, gradientMap: TOON_RAMP, transparent: true, opacity: 0.55 })); plate.receiveShadow = true; tt.add(plate);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.035, 4, 24), new THREE.MeshBasicMaterial({ color: 0xcdf3ff })); rim.rotation.x = Math.PI / 2; tt.add(rim);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 5, 16), M(0x6a7482)); ring.rotation.x = Math.PI / 2; ring.position.set(PCX, PY - 0.14, PCZ); MW.add(ring);
  const hub = part(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 8), 0x6a7482, { ow: 0.015 }); hub.position.set(PCX, PY - 0.1, PCZ); MW.add(hub);
  const inner = new THREE.Group(); MW.add(inner); W.inner = inner;
  const mg = new THREE.Group(); mg.position.set(1.62, 1.9, -1.2); inner.add(mg);
  const mgBody = part(new THREE.CylinderGeometry(0.34, 0.34, 0.7, 10), 0x4a5260, { ow: 0.02 }); mgBody.rotation.z = Math.PI / 2; mg.add(mgBody);
  const mgMat = W.mgMat = new THREE.MeshToonMaterial({ color: 0x59606e, gradientMap: TOON_RAMP, emissive: 0x000000 });
  for (let i = 0; i < 6; i++) { const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 10), mgMat); fin.rotation.z = Math.PI / 2; fin.position.x = 0.12 + i * 0.1; mg.add(fin); }
  const mgCap = part(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 8), 0x2b3a58, { ow: 0.02 }); mgCap.rotation.z = Math.PI / 2; mgCap.position.x = 0.8; mg.add(mgCap);
  const mgMag = part(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 8), 0x2a2f3c, { ow: 0.02 }); mgMag.rotation.z = Math.PI / 2; mgMag.position.x = -0.4; mg.add(mgMag);
  const wg = part(new THREE.BoxGeometry(0.62, 0.52, 1.0), 0x7d8fa2, { ow: 0.02 }); wg.position.set(1.28, 1.9, -1.2); inner.add(wg); W.wg = wg;
  const tf = part(new THREE.BoxGeometry(0.8, 0.8, 0.9), 0x59606e, { ow: 0.02 }); tf.position.set(1.55, 0.85, -2.3); inner.add(tf);
  for (let i = 0; i < 4; i++) { const coil = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.06, 4, 10), M(0xe08a3a)); coil.position.set(1.55, 0.6 + i * 0.16, -2.3); coil.rotation.x = Math.PI / 2; inner.add(coil); }
  const cap = part(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 8), 0x2fb3a8, { ow: 0.02 }); cap.position.set(1.5, 0.9, -0.6); inner.add(cap);
  // tabaktaki yemek (tabak + yemek)
  const dish = W.dish = new THREE.Group(); dish.position.set(0, 0.05, 0); dish.scale.setScalar(0.72); tt.add(dish);
  const pl = part(new THREE.CylinderGeometry(0.98, 0.78, 0.12, 14), 0xf6f1e4, { ow: 0.02 }); pl.position.y = 0.09; dish.add(pl);
  const pl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.02, 14), M(0xdfd6c0)); pl2.position.y = 0.16; dish.add(pl2);
  for (const [x, z, s, c] of [[0.18, 0.1, 0.34, 0xe3702a], [-0.1, -0.12, 0.3, 0xd9a52c], [0.0, 0.25, 0.22, 0x5aa83c], [-0.28, 0.12, 0.2, 0xe3702a]]) { const f = part(new THREE.IcosahedronGeometry(s, 0), c, { ow: 0.02 }); f.position.set(x - 0.2, 0.28, z - 0.2); dish.add(f); }

  // ============================================================ dalga halkaları
  const rings = W.rings = [];
  const gx = rrLoop(2.95, 1.7, 0.35, 'yz'), gz = rrLoop(2.7, 1.7, 0.35, 'xy');
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(gx, glowMat(TQ, 0)); m.userData = { ax: 'x', i }; m.visible = false; MW.add(m); rings.push(m); }
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(gz, glowMat(TQ, 0)); m.userData = { ax: 'z', i }; m.visible = false; MW.add(m); rings.push(m); }
  W.ringBox = { x0: CX0 + 0.14, x1: CX1 - 0.14, z0: CZ0 + 0.14, z1: -0.22, yc: (CY0 + CY1) / 2, xc: (CX0 + CX1) / 2, zc: (CZ0 + CZ1) / 2 };
  // magnetrona dönen kırmızı halkalar (dalga kılavuzunda)
  const gg = rrLoop(0.95, 0.46, 0.12, 'yz'); W.redRings = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(gg, glowMat(RED, 0)); m.visible = false; MW.add(m); W.redRings.push(m); }
  // kafes çubukları (turkuaz): gövde yüzeyinde ızgara
  const cageN = [];
  const addBar = (cx, cy, cz, sx, sy, sz) => cageN.push([cx, cy, cz, sx, sy, sz]);
  const GX = 12, GY = 8, GZ = 10, TH = 0.035;
  for (let i = 0; i <= GX; i++) for (const y of [Y0, Y1]) for (const z of [Z0, Z1]) { /* köşe çubukları: uzun x doğrultusu yok; aşağıda */ }
  for (let i = 0; i <= GX; i++) { const x = X0 + (X1 - X0) * i / GX; for (const z of [Z1 + 0.02]) addBar(x, (Y0 + Y1) / 2, z, TH, Y1 - Y0, TH); for (const z of [Z0 - 0.02]) addBar(x, (Y0 + Y1) / 2, z, TH, Y1 - Y0, TH); }
  for (let j = 0; j <= GY; j++) { const y = Y0 + (Y1 - Y0) * j / GY; addBar(0, y, Z1 + 0.02, X1 - X0, TH, TH); addBar(0, y, Z0 - 0.02, X1 - X0, TH, TH); for (const x of [X0 - 0.02, X1 + 0.02]) addBar(x, y, (Z0 + Z1) / 2, TH, TH, Z1 - Z0); }
  for (let k = 0; k <= GZ; k++) { const z = Z0 + (Z1 - Z0) * k / GZ; for (const x of [X0 - 0.02, X1 + 0.02]) addBar(x, (Y0 + Y1) / 2, z, TH, Y1 - Y0, TH); for (const y of [Y0 - 0.02, Y1 + 0.02]) { addBar(0, y, z, X1 - X0, TH, TH); } }
  for (let i = 0; i <= GX; i++) { const x = X0 + (X1 - X0) * i / GX; for (const y of [Y0 - 0.02, Y1 + 0.02]) addBar(x, y, (Z0 + Z1) / 2, TH, TH, Z1 - Z0); }
  const cage = W.cage = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glowMat(TQ, 0.9), cageN.length); cage.frustumCulled = false;
  const dm = new THREE.Object3D(); cageN.forEach(([x, y, z, sx, sy, sz], i) => { dm.position.set(x, y, z); dm.scale.set(sx, sy, sz); dm.updateMatrix(); cage.setMatrixAt(i, dm.matrix); });
  cage.visible = false; MW.add(cage);
  // delik karşılaştırma: dalga boyu (12 cm) ve delik (2 mm) göstergesi (ağ yakın planında)
  W.xrayMats = xrayMats; W.shellParts = shellParts;

  // ============================================================ nesneler
  W.heroFork = fork('fork', 1.6); scene.add(W.heroFork);
  W.spoon = fork('spoon', 1.4); scene.add(W.spoon); W.spoon.visible = false;
  // kıvılcım nesneleri: folyo topu, yaldızlı tabak, kalın düz kâse
  const demo = W.demo = new THREE.Group(); scene.add(demo);
  const ped = (x, z) => { const p = part(new THREE.CylinderGeometry(0.9, 1.0, 0.5, 10), 0x2b3a58, { ow: 0.03 }); p.position.set(x, 0.25, z); demo.add(p); return p; };
  W.demoPos = [[-3.3, 3.6], [0, 3.6], [3.3, 3.6]];
  W.demoPos.forEach(([x, z]) => ped(x, z));
  const foil = new THREE.IcosahedronGeometry(0.55, 1); { const p = foil.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (hh(Math.round(p.getX(i) * 50), Math.round(p.getY(i) * 50), Math.round(p.getZ(i) * 50)) - 0.5) * 0.35; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } }
  const foilM = part(foil, 0xcfd6dd, { ow: 0.025 }); foilM.position.set(W.demoPos[0][0], 1.05, W.demoPos[0][1]); demo.add(foilM);
  const gp = new THREE.Group(); gp.position.set(W.demoPos[1][0], 0.62, W.demoPos[1][1]); demo.add(gp);
  gp.add(Object.assign(part(new THREE.CylinderGeometry(0.8, 0.62, 0.1, 14), 0xf6f1e4, { ow: 0.02 })));
  const goldR = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.05, 5, 20), M(0xe8b830, { emissive: 0x3a2a00 })); goldR.rotation.x = Math.PI / 2; goldR.position.y = 0.06; gp.add(goldR);
  const bowl = part(new THREE.LatheGeometry([[0.0, 0], [0.4, 0.02], [0.75, 0.3], [0.9, 0.62], [0.86, 0.64], [0.0, 0.02]].map(([r, y]) => new THREE.Vector2(r, y)), 12), 0x6c7684, { ow: 0.025 });
  bowl.material = new THREE.MeshToonMaterial({ color: 0x6c7684, gradientMap: TOON_RAMP, side: THREE.DoubleSide }); bowl.position.set(W.demoPos[2][0], 0.5, W.demoPos[2][1]); demo.add(bowl); W.bowl = bowl;
  const warn = W.warn = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.35, 20), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0, side: THREE.DoubleSide })); warn.rotation.x = -Math.PI / 2; warn.position.set(W.demoPos[2][0], 0.55, W.demoPos[2][1]); demo.add(warn);

  // ============================================================ kıvılcım sistemi (zikzak şimşek parçaları + parçacıklar)
  const NSEG = 220;
  const segGeo = new THREE.CylinderGeometry(1, 1, 1, 5); segGeo.rotateX(Math.PI / 2);
  const bolts = W.bolts = new THREE.InstancedMesh(segGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false }), NSEG); bolts.frustumCulled = false; bolts.renderOrder = 6; bolts.count = 0; scene.add(bolts);
  const boltGlow = W.boltGlow = new THREE.InstancedMesh(segGeo, glowMat(0xff9a2a, 0.28), NSEG); boltGlow.frustumCulled = false; boltGlow.renderOrder = 5; boltGlow.count = 0; scene.add(boltGlow);
  const NP = 160; const partGeo = new THREE.BoxGeometry(1, 1, 1);
  const pts = W.pts = new THREE.InstancedMesh(partGeo, new THREE.MeshBasicMaterial({ color: 0xffe08a }), NP); pts.frustumCulled = false; pts.renderOrder = 6; pts.count = 0; scene.add(pts);
  const orbs = W.orbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), glowMat(0xffe9a0, 0.9), 40); orbs.frustumCulled = false; orbs.renderOrder = 7; orbs.count = 0; scene.add(orbs);
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _up = new THREE.Vector3(0, 0, 1);
  const _o = new THREE.Object3D();
  W.frame = { ns: 0, np: 0, no: 0 };
  W.beginSparks = () => { W.frame.ns = 0; W.frame.np = 0; W.frame.no = 0; };
  // a->b zikzak şimşek (dünya koordinatı). amp: sapma, w: kalınlık
  W.bolt = (a, b, seed, t, { amp = 0.18, w = 0.035, n = 7, rate = 30 } = {}) => {
    const fr = Math.floor(t * rate), pts2 = [];
    const len = _a.copy(b).sub(a).length();
    const dir = _b.copy(b).sub(a).normalize();
    const ux = new THREE.Vector3(dir.y, -dir.x, 0.3).normalize(), uy = new THREE.Vector3().crossVectors(dir, ux).normalize();
    for (let k = 0; k <= n; k++) { const f = k / n, e = Math.sin(Math.PI * f); pts2.push(new THREE.Vector3().copy(a).addScaledVector(dir, len * f).addScaledVector(ux, (hh(seed, fr, k) - 0.5) * 2 * amp * e).addScaledVector(uy, (hh(seed + 3, fr, k) - 0.5) * 2 * amp * e)); }
    for (let k = 0; k < n; k++) {
      const p0 = pts2[k], p1 = pts2[k + 1]; _p.copy(p0).add(p1).multiplyScalar(0.5); const l = p0.distanceTo(p1);
      const idx = W.frame.ns; if (idx >= NSEG) return;
      _s.copy(p1).sub(p0).normalize(); _q.setFromUnitVectors(_up, _s);
      _m.compose(_p, _q, _a.set(w, w, l * 1.1)); bolts.setMatrixAt(idx, _m);
      _m.compose(_p, _q, _a.set(w * 2.8, w * 2.8, l * 1.02)); boltGlow.setMatrixAt(idx, _m);
      W.frame.ns++;
    }
  };
  // çift katman yazımı için ns'yi bolt() içinde ikinci mesh'te artırıyoruz (yukarıdaki döngü sırası bolts -> boltGlow)
  W.orb = (p, r) => { if (W.frame.no >= 40) return; _o.position.copy(p); _o.scale.setScalar(r); _o.rotation.set(0, 0, 0); _o.updateMatrix(); orbs.setMatrixAt(W.frame.no++, _o.matrix); };
  W.spark = (p, seed, t, t0, n = 14, spd = 3.2, life = 0.7) => {
    for (let i = 0; i < n; i++) {
      const age = ((t - t0) * 1.0 + hh(i, seed, 1) * life) % life, u = age / life; if (W.frame.np >= NP) return;
      const th = hh(i, seed, 2) * 6.283, ph = hh(i, seed, 3) * 1.4 - 0.2, sp2 = spd * (0.5 + hh(i, seed, 4));
      _o.position.set(p.x + Math.cos(th) * Math.cos(ph) * sp2 * age, p.y + Math.sin(ph) * sp2 * age - 4.5 * age * age, p.z + Math.sin(th) * Math.cos(ph) * sp2 * age);
      const sz = 0.05 * (1 - u) + 0.01; _o.scale.setScalar(sz); _o.rotation.set(age * 9, age * 7, 0); _o.updateMatrix(); pts.setMatrixAt(W.frame.np++, _o.matrix);
    }
  };
  W.endSparks = () => { bolts.count = boltGlow.count = W.frame.ns; pts.count = W.frame.np; orbs.count = W.frame.no; bolts.instanceMatrix.needsUpdate = boltGlow.instanceMatrix.needsUpdate = pts.instanceMatrix.needsUpdate = orbs.instanceMatrix.needsUpdate = true; };

  // duman (boş çalıştırma)
  const smoke = W.smoke = []; for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: 0x4a4d57, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); smoke.push(s); }

  // ---- eski wave/xray durumu güncelle
  W.setXray = (k) => {
    for (const m of xrayMats) { m.opacity = 1 - 0.86 * k; m.depthWrite = k < 0.2; m.color.set(m.userData.base).lerp(new THREE.Color(0x8ad4ff), 0.55 * k); m.emissive.set(0x0b2440).multiplyScalar(k); }
    liningM.opacity = 1 - 0.45 * k; liningM.depthWrite = k < 0.2; liningM.color.set(0x74828f).lerp(new THREE.Color(0x34475e), k);
    W.edgeMat.opacity = k;
    for (const m of shellParts) for (const c of m.children) if (c.userData.outline) c.visible = k < 0.3;
    glass.material.opacity = 0.28 * (1 - k) + 0.08 * k; meshM.opacity = 1;
    for (const o of W.inner.children) o.visible = true;
  };
  return W;
}

// çatal / kaşık: +Z doğrultusunda uzanır, sap ucu z=0, dişler z=len. Ölçek: len metre.
export function fork(kind, len) {
  const g = new THREE.Group(), steel = 0xb4c0cd;
  const t = 0.035 * (len / 1.6) * 1.6;
  const mk = (geo, x, y, z, ow = 0.012) => { const m = part(geo, steel, { ow: ow * (len / 1.6) }); m.position.set(x, y, z); g.add(m); return m; };
  const s = len / 1.6;
  mk(new THREE.BoxGeometry(0.13 * s, t, 0.5 * s), 0, 0, 0.25 * s);                 // sap (kalın uç)
  mk(new THREE.BoxGeometry(0.1 * s, t, 0.62 * s), 0, 0, 0.78 * s);                 // sap (ince boyun)
  if (kind === 'fork') {
    mk(new THREE.BoxGeometry(0.34 * s, t, 0.3 * s), 0, 0, 1.2 * s);                // gövde
    for (let i = 0; i < 4; i++) mk(new THREE.BoxGeometry(0.052 * s, t, 0.5 * s), (-0.135 + i * 0.09) * s, 0, 1.45 * s, 0.008);   // dişler
    g.userData.tips = [0, 1, 2, 3].map((i) => new THREE.Vector3((-0.135 + i * 0.09) * s, 0, 1.7 * s));
  } else {
    const bowl = mk(new THREE.IcosahedronGeometry(0.2 * s, 1), 0, 0, 1.42 * s); bowl.scale.set(1.0, 0.25, 1.4);
    g.userData.tips = [new THREE.Vector3(0, 0, 1.7 * s)];
  }
  g.userData.len = len;
  return g;
}
