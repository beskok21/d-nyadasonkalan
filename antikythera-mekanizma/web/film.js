// "2000 yıllık bilgisayar: Antikythera mekanizması" — 3D açıklayıcı (karaktersiz). Her kare t'nin saf fonksiyonu: window.__renderAt(t).
import * as THREE from 'three';
import { buildWorld, poseGears, PAL, OFF, LAYER_DZ } from './world.js';

const W_ = 1080, H_ = 1920, PI = Math.PI, lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, eo = (x) => 1 - Math.pow(1 - clamp(x), 2.4), outBack = (x, c = 1.7) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const LINES = await (await fetch('/antikythera-mekanizma/timeline_lines.json')).json();
const NL = LINES.length - 1, S = (i) => LINES[i].start, E = (i) => LINES[i].end;
const TOTAL = 38.0, LOOP_FADE = 0.5;
await document.fonts.load('700 96px Pop');
const END_CARD = Math.min(TOTAL - 2.3, Math.ceil((E(NL) + 0.3) * 10) / 10);
const B = LINES.map((_, i) => (i === 0 ? 0 : S(i) - 0.05)); B.push(END_CARD);     // sahne sınırları (konuşma satırına bağlı)
const s = (i) => B[i], d = (i) => B[i + 1] - B[i];
// piecewise-smooth anahtar kareler
function K(t, pts) { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return b === a ? vb : lerp(va, vb, smooth((t - a) / (b - a))); } return pts[pts.length - 1][1]; }
const NG = 34;

export function startFilm(renderer, params) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, W_ / H_, 0.01, 200);
  const Wd = buildWorld(scene), dev = Wd.dev; dev.rotation.order = 'YXZ'; const NGG = Wd.gears.length;
  const ov = document.getElementById('ov'), chip = document.getElementById('chip'), subEl = document.getElementById('sub'), card = document.getElementById('card'), dis = document.getElementById('dis'), bar = document.getElementById('bar'), midlab = document.getElementById('midlab'), linesSvg = document.getElementById('lines');
  const mk = (cls, txt = '') => { const e = document.createElement('div'); e.className = cls; e.textContent = txt; ov.insertBefore(e, dis); return e; };
  const labF = mk('lab', 'ÖN KADRAN'), labB = mk('lab', 'ARKA KADRAN'), labL = mk('lab', 'ANTİK ALET'), labR = mk('lab', 'KULE SAATİ'), labSun = mk('lab', 'GÜNEŞ'), labQ = mk('lab', 'KİM YAPTI?');
  const NS = 'http://www.w3.org/2000/svg';
  const mkLine = () => { const l = document.createElementNS(NS, 'line'); l.setAttribute('stroke', '#8fefff'); l.setAttribute('stroke-width', '7'); l.setAttribute('stroke-linecap', 'round'); l.style.opacity = 0; linesSvg.appendChild(l); return l; };
  const lnF = mkLine(), lnB = mkLine();

  // ---- dişli sıralaması: ilk ikisi kabuktan taşan (katman 3), geri kalan üretim sırasıyla
  const order = [...Array(NGG).keys()]; const peek = order.filter((i) => Wd.gears[i].l === 3).slice(0, 2); const rest = order.filter((i) => !peek.includes(i)); const ord = [...peek, ...rest];
  const popT = new Array(NGG); ord.forEach((gi, k) => { popT[gi] = k < 2 ? s(2) + 0.1 : s(2) + 0.2 + (k - 2) * (d(2) - 0.85) / Math.max(1, NGG - 3); });
  const foundSet = new Set(); { let k = 0; for (const gi of [...Array(NGG).keys()].sort((a, b) => ((a * 7919) % 31) - ((b * 7919) % 31))) { if (k++ < 13) foundSet.add(gi); } }
  const foundT = {}; { let k = 0; for (const gi of foundSet) foundT[gi] = s(9) + 0.85 + (k++) * (d(9) - 1.6) / foundSet.size; }
  const goldMat = new THREE.MeshToonMaterial({ color: PAL.gold, emissive: 0x7a5200, gradientMap: Wd.gm[0].solid.material.gradientMap });
  for (const e of Wd.gm) e.solid.userData.m0 = e.solid.material;

  // ---- sürücü açısı (hız profili)
  const spd = (t) => K(t, [[0, 0.35], [s(3) + 0.3, 0.35], [s(3) + 1.2, 1.4], [s(4), 0.8], [s(5) + 1.5, 0.8], [s(6) - 0.1, 0.8], [s(6) + 0.6, 3.4], [E(6) - 0.2, 3.4], [s(7), 0.5], [s(10), 0.5], [END_CARD, 0.35]]);
  const DT = 1 / 120, DR = [0]; for (let i = 1; i <= Math.ceil(TOTAL / DT) + 2; i++) DR.push(DR[i - 1] + spd((i - 1) * DT) * DT);
  const drive = (t) => { const x = clamp(t, 0, TOTAL) / DT, i = Math.floor(x); return lerp(DR[i], DR[i + 1], x - i); };

  // ---- kamera
  const V = (a) => new THREE.Vector3(...a);
  const P0 = { p: [1.2, 3.4, 3.0], l: [0, 0.1, 0], fov: 55 }, LUMP = { p: [0.42, 0.42, 0.85], l: [0, 0.09, 0], fov: 46 }, FAR = { p: [3.4, 1.4, 5.2], l: [-0.95, 2.1, -0.9], fov: 52 }, CLOSE = { p: [0.55, 0.55, 0.9], l: [0, 0.1, 0], fov: 44 }, CLOSE2 = { p: [0.22, 0.5, 0.55], l: [0, 0.12, 0], fov: 44 };
  const CY = 0.95, orbit = (th, r, h) => ({ p: [r * Math.sin(th), h, r * Math.cos(th)], l: [0, CY, 0], fov: 46 });
  const F1 = { p: [0, 0.99, 0.66], l: [0, 1.0, 0], fov: 44 }, F2 = { p: [0, 1.2, 1.25], l: [0, 1.17, 0], fov: 44 }, BK = { p: [0, 0.93, 0.92], l: [0, 0.915, 0], fov: 44 }, SD1 = { p: [0.42, 1.04, 0.95], l: [0.07, 1.1, 0], fov: 46 }, SD2 = { p: [0.2, 1.08, 0.9], l: [0.06, 1.1, 0], fov: 46 };
  const mix = (A, Bb, k) => ({ p: A.p.map((v, i) => lerp(v, Bb.p[i], k)), l: A.l.map((v, i) => lerp(v, Bb.l[i], k)), fov: lerp(A.fov, Bb.fov, k) });
  const OT = 40, OW = -40;
  const camAt = (t) => {
    let i = 0; while (i < NL && t >= B[i + 1]) i++; const u = clamp((t - B[i]) / (B[i + 1] - B[i])); let c;
    switch (i) {
      case 0: c = mix(P0, LUMP, eo(u)); break;
      case 1: c = u < 0.5 ? mix(LUMP, FAR, smooth(u / 0.42)) : mix(FAR, CLOSE, smooth((u - 0.55) / 0.45)); if (u >= 0.42 && u < 0.55) c = FAR; break;
      case 2: c = mix(CLOSE, CLOSE2, smooth(u)); break;
      case 3: { const o = orbit(lerp(-1.15, -0.45, smooth(u)), 0.95, lerp(1.0, 1.1, u)); c = mix(CLOSE2, o, smooth((t - B[3]) / 0.9)); break; }
      case 4: { const a = mix(orbit(-0.45, 0.95, 1.1), F1, smooth((t - B[4]) / 0.5)); c = u < 0.45 ? a : mix(F1, F2, smooth((u - 0.45) / 0.35)); if (u < 0.45) c = a; break; }
      case 5: c = mix(F2, BK, smooth((t - B[5]) / 0.7)); c = mix(c, { p: [0, 0.93, 0.88], l: [0, 0.915, 0], fov: 44 }, smooth(u) * 0.8); break;
      case 6: c = mix(mix(BK, SD1, smooth((t - B[6]) / 0.8)), SD2, smooth(u) * smooth((t - B[6]) / 0.8)); break;
      case 7: c = mix({ p: [OT - 2.4, 1.3, 9.0], l: [OT - 2.4, 0.75, 0], fov: 50 }, { p: [OT + 2.4, 1.4, 9.0], l: [OT + 2.4, 0.8, 0], fov: 50 }, smooth(u)); break;
      case 8: c = mix({ p: [0.0, 2.0, OW + 4.6], l: [0, 2.2, OW - 4], fov: 50 }, { p: [0.0, 1.6, OW + 3.0], l: [0, 1.9, OW - 4], fov: 50 }, smooth(u)); break;
      case 9: c = orbit(lerp(-0.55, 0.55, smooth(u)), 1.25, lerp(1.75, 1.4, u)); c.fov = 46; break;
      default: { const st = orbit(0.55, 1.25, 1.4); c = mix(st, P0, smooth(u)); }
    }
    return c;
  };

  // ---- cihaz durumu
  function devState(t) {
    const t3 = s(3), t5 = s(5), t6 = s(6), t9 = s(9), t10 = s(10), d10 = d(10);
    const up = [[0, 0], [t3, 0], [t3 + 0.9, 1], [t10 + 0.1, 1], [t10 + d10 * 0.8, 0]];
    const o = {};
    o.y = K(t, [[0, 0.1], [t3, 0.1], [t3 + 0.9, 0.95], [t10 + 0.1, 0.95], [t10 + d10 * 0.8, 0.1]]);
    o.rz = K(t, [[0, 1.35], [t3, 1.35], [t3 + 0.9, 0], [t10 + 0.1, 0], [t10 + d10 * 0.8, 1.35]]);
    o.rx = K(t, [[0, -0.3], [t3, -0.3], [t3 + 0.9, 0], [t10 + 0.1, 0], [t10 + d10 * 0.8, -0.3]]);
    o.ry = K(t, [[0, 0.3], [t3, 0.3], [t3 + 0.9, 0], [t5 - 0.05, 0], [t5 + 0.6, PI], [t6 - 0.1, PI], [t6 + 0.8, 0.85], [s(7), 0.85], [t9, 0], [E(9), 0.45], [t10 + 0.1, 0.45], [t10 + d10 * 0.8, 0.3]]);
    o.crust = K(t, [[0, 1], [s(2) + 0.12, 1], [s(2) + 0.85, 0], [t10 + 0.9, 0], [t10 + d10 * 0.88, 1]]);
    o.blob = K(t, [[0, 0], [s(2) + 0.12, 0], [s(2) + 0.85, 1], [t3 + 0.1, 1], [t3 + 0.6, 0], [t10 + 0.4, 0], [t10 + 0.9, 1], [t10 + d10 * 0.88, 1], [END_CARD, 0]]);
    o.box = K(t, [[t3 + 0.1, 0], [t3 + 0.6, 1], [t3 + 1.3, 1], [t3 + 1.8, 0], [t9 - 0.05, 0], [t9 + 0.5, 1], [t10 + 0.2, 1], [t10 + 0.8, 0]]);
    o.plate = K(t, [[t3 + 0.2, 0], [t3 + 0.9, 1], [t9 + 0.15, 1], [t9 + 0.7, 0], [t10 + 0.4, 0]]);
    o.ex = K(t, [[t3 + 0.7, 0], [t3 + 1.5, 1], [s(4) - 0.1, 1], [s(4) + 0.4, 0]]);
    o.ghost = K(t, [[t9 - 0.05, 0], [t9 + 0.5, 1], [t10 + 0.1, 1], [t10 + 0.8, 0]]);
    o.sc = 1; void up;
    return o;
  }

  const sunM = new THREE.Vector3(); const tmp = new THREE.Vector3();
  const proj = (v) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * W_, (-p.y * 0.5 + 0.5) * H_]; };
  const setO = (el, o, sc = 1) => { el.style.setProperty('--o', clamp(o).toFixed(3)); el.style.setProperty('--s', sc.toFixed(3)); };
  const fade = (t, a, b, f = 0.18) => clamp((t - a) / f) * clamp((b - t) / f);

  // ---- altyazı (1-3 kelime, söylenen kelime vurgulu)
  const GROUPS = LINES.map((l) => { const n = l.words.length, g = Math.ceil(n / 3), out = []; let k = 0; for (let j = 0; j < g; j++) { const sz = Math.round((n - k) / (g - j)); out.push(l.words.slice(k, k + sz)); k += sz; } return out; });
  let subKey = '';
  function setSub(t) {
    let li = -1; for (let i = 0; i <= NL; i++) if (t >= S(i) - 0.05 && t < E(i) + 0.28) li = i; if (t < 0.0001) li = 0;
    if (li < 0) { if (subKey !== '') { subEl.innerHTML = ''; subKey = ''; } return; }
    let gi = 0; GROUPS[li].forEach((g, j) => { if (t >= g[0].s - 0.04) gi = j; }); const g = GROUPS[li][gi];
    const act = g.map((w) => t >= w.s - 0.02 && t < w.e + 0.08), key = li + '_' + gi + '_' + act.join();
    if (key === subKey) return; subKey = key;
    subEl.innerHTML = g.map((w, k) => `<span style="color:${act[k] ? '#04141d' : '#fff'};${act[k] ? 'background:#ffc83d;border-radius:18px;padding:0 16px;-webkit-text-stroke:0' : ''};--s:${act[k] ? 1.06 : 1}">${w.w.replace(/[.,!?:;]/g, '').toLocaleUpperCase('tr')}</span>`).join('');
    subEl.style.fontSize = '92px'; const wd = [...subEl.children].reduce((a, c) => a + c.offsetWidth, 0) + 22 * (g.length - 1); if (wd > 980) subEl.style.fontSize = Math.floor(92 * 980 / wd) + 'px';
  }

  // ---- 2D kart: dönen dişliler
  const cs = document.getElementById('cardsvg'); const gearPath = (N, r) => { let p = ''; const w = 2 * PI / N; for (let i = 0; i < N; i++) for (const [rr, f] of [[r * 0.9, 0.12], [r * 1.08, 0.3], [r * 1.08, 0.7], [r * 0.9, 0.88]]) { const a = i * w + f * w; p += (p ? 'L' : 'M') + (Math.cos(a) * rr).toFixed(1) + ' ' + (Math.sin(a) * rr).toFixed(1); } return p + 'Z'; };
  const cGears = [[170, 1640, 30, 120, PAL.bronze], [380, 1650, 20, 80, PAL.patina], [880, 1700, 26, 110, PAL.bronzeD], [980, 130, 22, 90, PAL.patinaD], [120, 120, 28, 100, PAL.bronzeD]].map(([x, y, n, r, c]) => { const g = document.createElementNS(NS, 'path'); g.setAttribute('d', gearPath(n, r)); g.setAttribute('fill', '#' + c.toString(16).padStart(6, '0')); g.setAttribute('stroke', '#04141d'); g.setAttribute('stroke-width', '6'); g.setAttribute('opacity', '0.9'); cs.appendChild(g); return { g, x, y, n }; });

  // ---- sahne sınırları ve yardımcılar
  const gearCount = (t) => popT.reduce((a, p) => a + (t >= p ? 1 : 0), 0);
  const chipSet = (main, small, o, sc = 1) => { chip.innerHTML = main + (small ? `<small>${small}</small>` : ''); setO(chip, o, sc); };
  const hideAll = () => { for (const e of [labF, labB, labL, labR, labSun, labQ]) setO(e, 0); lnF.style.opacity = 0; lnB.style.opacity = 0; bar.style.setProperty('--o', 0); midlab.style.setProperty('--o', 0); };

  const COVER = params.get('cover') === '1';
  let coverEl = null; if (COVER) { coverEl = document.createElement('div'); coverEl.style.cssText = 'position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,20,29,.82) 0,rgba(4,20,29,0) 30%,rgba(4,20,29,0) 62%,rgba(4,20,29,.88) 100%);'; coverEl.innerHTML = '<div style="position:absolute;left:0;right:0;top:110px;text-align:center;font-size:132px;line-height:1.02;color:#fff;-webkit-text-stroke:20px #04141d;paint-order:stroke fill">2000 YILLIK<br><span style="color:#8fefff">BİLGİSAYAR</span></div><div style="position:absolute;left:0;right:0;top:1330px;text-align:center;font-size:230px;line-height:1;color:#ffc83d;-webkit-text-stroke:34px #04141d;paint-order:stroke fill;transform:rotate(-3deg)">KİM<br>YAPTI?</div><div style="position:absolute;left:0;right:0;top:1790px;text-align:center;font-size:44px;color:#fff;-webkit-text-stroke:8px #04141d;paint-order:stroke fill">@kodlumasal1</div>'; ov.appendChild(coverEl); }
  function renderAt(tReal) {
    const t = COVER ? 9.05 : (tReal >= END_CARD ? 0 : tReal); hideAll();
    const ds = devState(t), dr = drive(t), cm = camAt(t);
    // --- cihaz yerleşimi (atölyede ayrı)
    const inWork = t >= B[8] && t < B[9], inTime = t >= B[7] && t < B[8];
    if (inWork) { dev.position.set(OFF.work[0] + 0.05, 1.8, OFF.work[2] + 0.35); dev.scale.setScalar(2.6); dev.rotation.set(0, 0.35 + Math.sin(t * 0.7) * 0.12, 0); }
    else { dev.position.set(0, ds.y, 0); dev.scale.setScalar(1); dev.rotation.set(ds.rx, ds.ry, ds.rz); }
    dev.visible = !inTime; Wd.time.visible = inTime; Wd.work.visible = inWork; Wd.devGlow.visible = false;
    const ghostOn = ds.ghost > 0.02;
    // lump / x-ray
    Wd.crustMat.opacity = ds.crust; Wd.crust.visible = ds.crust > 0.01; for (const c of Wd.crust.children) c.visible = ds.crust > 0.96;
    Wd.xrayBlobMat.uniforms.uOp.value = ds.blob; Wd.xrayBlob.visible = ds.blob > 0.01;
    Wd.xrayBoxMat.uniforms.uOp.value = ds.box; Wd.xbox.visible = ds.box > 0.01; Wd.xbox.children.forEach((c, k) => { if (k > 0) c.visible = ds.box > 0.2; });
    // dişliler
    poseGears(Wd, dr); Wd.ghostGearMat.uniforms.uOp.value = ghostOn ? 1 : 0;
    for (const e of Wd.gm) {
      const gi = e.g.i, isPeek = peek.includes(gi); let sc = 1, solidVis = true, ghostVis = false;
      if (ghostOn) { const f = foundSet.has(gi) && t >= foundT[gi]; solidVis = f || ds.ghost < 0.5; ghostVis = !f && ds.ghost >= 0.5; if (f) sc = 1 + 0.35 * Math.exp(-(t - foundT[gi]) * 6) * 1; e.solid.material = f ? goldMat : e.solid.userData.m0; }
      else { e.solid.material = e.solid.userData.m0; const hidden = ds.crust > 0.97; if (isPeek) sc = 1; else { const k = (t - popT[gi]) / 0.3; sc = t < popT[gi] ? 0.001 : (t < s(10) ? outBack(k) : 1); if (hidden && t >= s(10)) sc = 0.001; } if (hidden && !isPeek) sc = 0.001; }
      e.solid.visible = solidVis && sc > 0.01; e.ghost.visible = ghostVis; e.grp.scale.setScalar(Math.max(0.001, sc));
      const lift = isPeek ? clamp(ds.crust) * 0.058 : 0; e.grp.position.z = e.z0 + lift;
    }
    Wd.stack.position.z = 0;
    // plaka açılımı (ön/arka kadran)
    const pk = ds.plate, ex = ds.ex; Wd.front.visible = pk > 0.01; Wd.back.visible = pk > 0.01;
    Wd.front.scale.set(1, Math.max(0.001, outBack(pk, 1.2)), 1); Wd.back.scale.set(1, Math.max(0.001, outBack(pk, 1.2)), 1);
    Wd.front.position.z = 0.046 + ex * 0.24; Wd.back.position.z = -0.046 - ex * 0.24;
    // kadran göstergeleri
    Wd.sunPtr.rotation.z = -dr * 0.2; Wd.moonPtr.rotation.z = -dr * 2.65; Wd.moonSmall.userData.pv.rotation.y = dr * 1.5; Wd.moonBig.userData.pv.rotation.y = dr * 0.9; Wd.bkPtr.rotation.z = -dr * 0.5;
    // Olimpiyat kadranı: 4 adım
    const stepT = (k) => s(5) + 0.55 + k * 0.5; let oa = 0; for (let k = 0; k < 4; k++) oa += smooth((t - stepT(k)) / 0.2) * (PI / 2); Wd.olPtr.rotation.z = -oa;
    Wd.olSect.forEach((m, k) => { const act = Math.floor(oa / (PI / 2) + 0.001) % 4 === k && t > stepT(0) - 0.05; const z = 1 + (act ? 0.06 : 0); m.scale.set(z, z, 1); });
    // oklar
    const ak = fade(t, s(3) + 1.0, s(4) + 0.1, 0.25); Wd.arrows.forEach((a, k) => { a.visible = ak > 0.02; a.scale.set(a.userData.g.w > 0 ? ak : -ak, ak, ak); a.rotation.z = dr * 0.0 + t * (a.userData.g.w > 0 ? -1.2 : 1.2) * 0 + 0; a.position.z = 0.034 + ex * 0.0; a.position.x = a.userData.g.x; });
    // tutulma maketi (S4 ikinci yarı)
    const dioK = fade(t, s(4) + d(4) * 0.4, E(4) + 0.15, 0.25); Wd.dio.visible = dioK > 0.02; Wd.dio.scale.setScalar(Math.max(0.001, outBack(dioK, 1.1)) * 1.1);
    { const ph = lerp(PI + 1.7, PI, smooth((t - (s(4) + d(4) * 0.42)) / (d(4) * 0.48))), R = 0.095; Wd.dioMoon.position.set(0.14 + R * Math.cos(ph), 0, R * Math.sin(ph)); Wd.dioMoon.rotation.y = t * 0.8; Wd.dioEarth.rotation.y = t * 1.2; Wd.dioSun.scale.setScalar(1 + 0.04 * Math.sin(t * 6));
      const sh = Math.max(0, 1 - Math.abs(ph - PI) / 0.5); Wd.dioShadow.position.copy(Wd.dioMoon.position); Wd.dioShadow.scale.set(Math.max(0.001, 0.14 - Wd.dioMoon.position.x + 0.14), 1, 1); Wd.dioShadow.scale.x = Math.max(0.001, 0.14 - Wd.dioMoon.position.x); Wd.dioShadow.material.opacity = 0.65 * smooth(sh * 1.2 + 0.0001); Wd.dioShadow.visible = sh > 0.03; }
    // gök küresi göstergesi + hayalet kol (S6)
    const armK = fade(t, s(6) + 0.25, E(6) + 0.2, 0.3); Wd.armil.visible = armK > 0.02; Wd.armil.scale.setScalar(Math.max(0.001, outBack(armK, 1.1))); Wd.armil.rotation.y = dr * 0.12; Wd.armil.rotation.x = 0.3;
    Wd.armSun.position.set(Math.cos(dr * 0.55) * 0.07, Math.sin(dr * 0.55) * 0.03, Math.sin(dr * 0.55) * 0.07); Wd.armMoon.position.set(Math.cos(dr * 7) * 0.035, Math.sin(dr * 7) * 0.012, Math.sin(dr * 7) * 0.035);
    const crK = fade(t, s(6) - 0.05, E(6) + 0.25, 0.3); Wd.crank.visible = crK > 0.02; Wd.crank.scale.setScalar(Math.max(0.001, outBack(crK, 1.1)) * 1.5); Wd.crank.rotation.x = -dr * 1.0; Wd.crankMat.uniforms.uOp.value = 0.85 + 0.15 * Math.sin(t * 7);
    // --- ışıklar ve parıltı
    const lumpPhase = t < s(3) ? 1 : 0; Wd.warm.position.set(dev.position.x + 0.15, dev.position.y + 0.3, dev.position.z + 0.5); Wd.warm.intensity = 1.1 + 0.4 * Math.sin(t * 3);
    Wd.devGlow.position.copy(dev.position); Wd.devGlow.scale.setScalar(inWork ? 1.6 : 0.5); Wd.devGlow.material.opacity = inWork ? 0 : (t < s(2) ? 0.16 + 0.07 * Math.sin(t * 5) : 0); Wd.devGlow.visible = !inTime && (inWork || t < s(2)); void lumpPhase;
    // --- deniz ortamı
    for (const sh of Wd.shafts) { sh.rotation.z = 0.28 + 0.05 * Math.sin(t * 0.4 + sh.userData.ph); sh.position.x = sh.userData.x0 + 0.3 * Math.sin(t * 0.25 + sh.userData.ph); sh.material.opacity = 0.035 + 0.02 * Math.sin(t * 0.7 + sh.userData.ph * 2); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(); const cx = cm.p[0], cz = cm.p[2], cyy = cm.p[1];
    Wd.bubD.forEach((b, i) => { const H = 7, y = ((b.y0 + b.sp * t) % H); const yy = cyy - 2.5 + (y / H) * 6; pv.set(cx + b.x + Math.sin(t * 1.3 + b.ph) * 0.06, Math.max(0.03, yy), cz + b.z + Math.cos(t * 1.1 + b.ph) * 0.06); sv.setScalar(b.s); m4.compose(pv, q, sv); Wd.bub.setMatrixAt(i, m4); }); Wd.bub.instanceMatrix.needsUpdate = true;
    Wd.snow.position.set(cx - 8, 0, cz - 8 + 4); Wd.snow.position.y = Math.sin(t * 0.3) * 0.15;
    Wd.pulse.position.x = lerp(-3.5, 3.5, smooth((t - B[7]) / d(7))); Wd.pulse.scale.setScalar(1 + 0.2 * Math.sin(t * 8)); Wd.time.children.forEach(() => 0); Wd.tlGear.forEach((g, k) => { g.rotation.z = (k % 2 ? -1 : 1) * t * 1.2; }); Wd.bgGears.forEach((g, k) => { g.rotation.z = (k % 2 ? -1 : 1) * t * 0.25; });
    Wd.qm.rotation.y = Math.sin(t * 0.6) * 0.12; Wd.qm.position.y = Math.sin(t * 1.1) * 0.1;
    // dalgıç, tekne hortumu, el feneri
    const dvOn = t < B[2]; Wd.diver.visible = dvOn; Wd.beam.visible = dvOn; Wd.hose.visible = dvOn;
    if (dvOn) {
      const dp = new THREE.Vector3(-1.5 + 0.35 * Math.sin(t * 0.5), 2.5 + 0.12 * Math.sin(t * 0.9), -1.3 + 0.15 * Math.cos(t * 0.4)); Wd.diver.position.copy(dp); Wd.diver.rotation.set(0.35, 0.55, 0.1);
      const lamp = dp.clone().add(new THREE.Vector3(0.1, -0.15, 0.2)), to = new THREE.Vector3(0, 0.12, 0), dir = to.clone().sub(lamp), L = dir.length(); dir.normalize();
      Wd.beam.position.copy(lamp).addScaledVector(dir, L / 2); Wd.beam.scale.set(1, L / 3.2, 1); Wd.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); Wd.beam.material.opacity = 0.12 + 0.04 * Math.sin(t * 3);
      const top = Wd.hoseTop, head = dp.clone().add(new THREE.Vector3(0, 0.3, 0)), pts = [head, head.clone().lerp(top, 0.3).add(new THREE.Vector3(0.5 * Math.sin(t * 0.8), 0, 0.3)), head.clone().lerp(top, 0.65).add(new THREE.Vector3(-0.4 * Math.sin(t * 0.7 + 1), 0, -0.2)), top];
      Wd.hose.geometry.dispose(); Wd.hose.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.018, 5);
    }
    // --- kamera
    if (COVER) { cm.p = [0.05, 0.62, 0.36]; cm.l = [0.0, 0.1, 0.0]; cm.fov = 48; }
    const sway = t < B[3] ? 0.012 : 0.0; camera.position.set(cm.p[0] + sway * Math.sin(t * 1.3), cm.p[1] + sway * Math.cos(t * 1.1), cm.p[2]); camera.lookAt(V(cm.l)); camera.fov = cm.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    // --- 2D katmanlar
    const ti = (i) => fade(t, B[i] + 0.0, B[i + 1] - 0.0, 0.2);
    {
      const sc0 = (i, a = 0.14) => clamp((t - B[i]) / a);
      if (t < B[1]) chipSet('İKİ BİN YIL ÖNCE', '', t < 0.05 ? 1 : clamp((B[1] - t) / 0.2));
      else if (t < B[2]) chipSet('ANTİKYTHERA ADASI · 1901', '<svg width="260" height="60" viewBox="0 0 260 60" style="margin-top:4px"><path d="M20 38 L52 22 L96 28 L140 14 L196 26 L236 36 L190 48 L120 44 L60 50 Z" fill="#3fb8a5" stroke="#04141d" stroke-width="4"/></svg>', fade(t, B[1], B[2], 0.2), outBack(sc0(1)));
      else if (t < B[3]) { const n = gearCount(t); chipSet((n >= 30 ? '30+' : n) + ' DİŞLİ', 'x-ray: kabuğun içi', fade(t, B[2], B[3], 0.15)); }
      else if (t < B[4]) chipSet('KADRANLAR + DİŞLİLER', '', fade(t, B[3], B[4], 0.2));
      else if (t < B[5]) chipSet('AY EVRELERİ · TUTULMA', '', fade(t, B[4], B[5], 0.2));
      else if (t < B[6]) chipSet('4 YILDA BİR · OLİMPİYAT', '', fade(t, B[5], B[6], 0.2));
      else if (t < B[7]) chipSet('KOL (VARSAYIM)', 'günümüze ulaşmadı', fade(t, B[6], B[7], 0.2));
      else if (t < B[8]) chipSet('YÜZYILLAR SONRA', '', fade(t, B[7], B[8], 0.2));
      else if (t < B[9]) chipSet('KİM YAPTI?', '', fade(t, B[8], B[9], 0.2));
      else if (t < B[10]) chipSet('YARISINDAN AZI', '', fade(t, B[9], B[10], 0.2));
      else chipSet('', '', 0);
      // 3B'ye bağlı etiketler
      const exK = ds.ex * fade(t, B[3] + 1.2, B[4] + 0.1, 0.2);
      if (t >= B[3] && t < B[4] + 0.2) {
        const a = dev.localToWorld(new THREE.Vector3(0.05, 0.1, 0.046 + 0.24 * ds.ex)), b = dev.localToWorld(new THREE.Vector3(-0.05, -0.1, -0.046 - 0.24 * ds.ex)); const pa = proj(a), pb = proj(b);
        const fa = clamp(exK * 1.4); setO(labF, fa, 0.9 + 0.1 * fa); setO(labB, fa, 0.9 + 0.1 * fa); labF.style.left = '50px'; labF.style.top = '520px'; labB.style.left = 'auto'; labB.style.right = '50px'; labB.style.top = '1010px';
        const setLn = (ln, x0, y0, x1, y1) => { ln.setAttribute('x1', x0); ln.setAttribute('y1', y0); ln.setAttribute('x2', x1); ln.setAttribute('y2', y1); ln.style.opacity = fa; };
        const fr = labF.getBoundingClientRect(), br = labB.getBoundingClientRect(); setLn(lnF, fr.left + fr.width / 2, fr.top + fr.height, pa[0], pa[1]); setLn(lnB, br.left + br.width / 2, br.top, pb[0], pb[1]);
      }
      if (t >= B[7] && t < B[8]) { const k = smooth((t - B[7]) / d(7)); setO(midlab, fade(t, B[7] + 0.3, B[8] - 0.2, 0.25), 1); midlab.style.top = '880px'; setO(labL, clamp((0.45 - k) * 6), 1); labL.style.left = '60px'; labL.style.top = '480px'; setO(labR, clamp((k - 0.55) * 6), 1); labR.style.left = 'auto'; labR.style.right = '60px'; labR.style.top = '480px'; }
      if (t >= B[9] && t < B[10]) { const f = [...foundSet].filter((gi) => t >= foundT[gi]).length / NGG; bar.style.setProperty('--o', fade(t, B[9] + 0.3, B[10] - 0.2, 0.3).toFixed(3)); document.getElementById('fl').style.width = (f * 100).toFixed(1) + '%'; document.getElementById('bt').textContent = 'BULUNAN PARÇALAR'; }
      setSub(t);
    }
    // geçiş perdesi (sert kesme yok): S6→S7, S7→S8, S8→S9
    let dv = 0; for (const b of [B[7], B[8], B[9]]) dv = Math.max(dv, clamp(1 - Math.abs(t - b) / 0.16)); setO(dis, dv * 0.95);
    // son kart (sert kesme burada serbest) + döngü: son 0,5 sn kart solar, altta t=0 karesi
    if (tReal >= END_CARD) {
      card.style.display = 'block'; const tl = TOTAL - 1 / 30 - tReal; card.style.opacity = tl < LOOP_FADE ? clamp(tl / LOOP_FADE).toFixed(3) : 1; const lt = tReal - END_CARD;
      cGears.forEach((c, k) => c.g.setAttribute('transform', `translate(${c.x} ${c.y}) rotate(${(lt * 40 * (k % 2 ? -1 : 1) * 30 / c.n).toFixed(2)})`));
      const q = card.querySelector('.q'), bt = card.querySelectorAll('.btn'), fo = card.querySelector('.follow'), us = card.querySelector('.user');
      const pop = (el, a) => { const k = outBack((lt - a) / 0.3); el.style.opacity = clamp((lt - a) / 0.15); el.style.transform = `scale(${Math.max(0.001, k)})`; };
      pop(q, 0.05); pop(bt[0], 0.45); pop(bt[1], 0.6); pop(fo, 1.1); pop(us, 1.4); us.style.transform += ` scale(${1 + 0.03 * Math.sin(lt * 6)})`;
    } else { card.style.display = 'none'; }
    if (COVER) { for (const e of [chip, subEl, labF, labB, bar, midlab, dis]) e.style.display = 'none'; linesSvg.style.display = 'none'; card.style.display = 'none'; }
    renderer.render(scene, camera);
  }
  window.__gears = Wd.gears.map((g) => ({ i: g.i, x: g.x, y: g.y, l: g.l, N: g.N, r: g.r, kind: g.kind, parent: g.parent ? g.parent.i : -1, w: g.w, rot: g.rot })); window.__renderAt = renderAt; window.__total = TOTAL; window.__END_CARD = END_CARD; window.__B = B; window.__popT = popT; window.__foundT = foundT;
  window.__EV = () => ({ B, popT: [...popT], foundT, end: END_CARD, olSteps: [0, 1, 2, 3].map((k) => s(5) + 0.55 + k * 0.5) });
  renderAt(0); window.__ready = true;
}
