// "Ölümsüz denizanası" — 3D açıklayıcı (karaktersiz) 33 sn Shorts. Her kare t'nin saf fonksiyonu: window.__renderAt(t).
import * as THREE from 'three';
import { buildWorld, PAL, OFF, clamp, smooth, lerp } from './world.js';

const W_ = 1080, H_ = 1920, PI = Math.PI, TAU = PI * 2;
const eo = (x) => 1 - Math.pow(1 - clamp(x), 2.4), outBack = (x, c = 1.7) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const LINES = await (await fetch('/olumsuz-denizanasi/timeline_lines.json')).json();
const NL = LINES.length - 1, S = (i) => LINES[i].start, E = (i) => LINES[i].end;
const TOTAL = 33.0, LOOP_FADE = 0.5;
await document.fonts.load('700 96px Pop');
const END_CARD = Math.min(TOTAL - 3.0, Math.ceil((E(NL) + 0.25) * 10) / 10);
const B = LINES.map((_, i) => (i === 0 ? 0 : S(i) - 0.05)); B.push(END_CARD);      // sahne sınırları = konuşma satırları
const s = (i) => B[i], d = (i) => B[i + 1] - B[i];
const V3 = (a) => new THREE.Vector3(...a);
const mixShot = (A, Bb, k) => ({ p: A.p.map((v, i) => lerp(v, Bb.p[i], k)), l: A.l.map((v, i) => lerp(v, Bb.l[i], k)), fov: lerp(A.fov, Bb.fov, k) });
const JP = [0, 1.5, 0];
const CLAB = OFF.cell, RC = [OFF.ring[0], 1.5, OFF.ring[2]];
const orb = (c, az, r, el, fov = 50, dy = 0) => ({ p: [c[0] + Math.sin(az) * r * Math.cos(el), c[1] + r * Math.sin(el) + dy, c[2] + Math.cos(az) * r * Math.cos(el)], l: [c[0], c[1] + dy * 0.2, c[2]], fov });
const labOrb = (az, r, el, fov = 50) => ({ p: [CLAB[0] + Math.cos(az) * r * Math.cos(el), CLAB[1] + r * Math.sin(el), CLAB[2] + Math.sin(az) * r * Math.cos(el)], l: [CLAB[0] - 0.05, CLAB[1] + 0.0, CLAB[2]], fov });

export function startFilm(renderer, params) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, W_ / H_, 0.05, 200);
  const Wd = buildWorld(scene);
  const ov = document.getElementById('ov'), chip = document.getElementById('chip'), subEl = document.getElementById('sub'), card = document.getElementById('card'), dis = document.getElementById('dis');
  const zoom = document.getElementById('zoom'), zv = document.getElementById('zv'), fastB = document.getElementById('fast'), clockS = document.getElementById('clock'), qEl = document.getElementById('q'), vig = document.getElementById('vig');
  const mk = (cls, txt = '') => { const e = document.createElement('div'); e.className = cls; e.textContent = txt; ov.insertBefore(e, dis); return e; };
  const labA = mk('lab', 'POLİP'), labB = mk('lab g', 'YAŞLILIK'), labC = mk('lab', '4,5 MM'), labD = mk('lab g', 'YIRTICI'), labE = mk('lab g', 'HASTALIK');
  const proj = (v) => { const p = v.clone().project(camera); return [(p.x * 0.5 + 0.5) * W_, (-p.y * 0.5 + 0.5) * H_]; };
  const setO = (el, o, sc = 1) => { el.style.setProperty('--o', clamp(o).toFixed(3)); el.style.setProperty('--s', sc.toFixed(3)); };
  const fade = (t, a, b, f = 0.18) => clamp((t - a) / f) * clamp((b - t) / f);
  const putLab = (el, v, dx, dy, o) => { const [x, y] = proj(v); if (y + dy > 1150) o = 0; setO(el, o, 0.92 + 0.08 * clamp(o)); el.style.left = Math.min(860, Math.max(220, x + dx)).toFixed(0) + 'px'; el.style.top = (y + dy).toFixed(0) + 'px'; };

  // ---- altyazı (1-3 kelime, söylenen kelime vurgulu)
  const GROUPS = LINES.map((l) => { const n = l.words.length, g = Math.ceil(n / 3), out = []; let k = 0; for (let j = 0; j < g; j++) { const sz = Math.round((n - k) / (g - j)); out.push(l.words.slice(k, k + sz)); k += sz; } return out; });
  let subKey = '';
  function setSub(t) {
    let li = -1; for (let i = 0; i <= NL; i++) if (t >= S(i) - 0.05 && t < E(i) + 0.28) li = i; if (t < 0.0001) li = 0;
    if (li < 0) { if (subKey !== '') { subEl.innerHTML = ''; subKey = ''; } return; }
    let gi = 0; GROUPS[li].forEach((g, j) => { if (t >= g[0].s - 0.04) gi = j; }); const g = GROUPS[li][gi];
    const act = g.map((w) => t >= w.s - 0.02 && t < w.e + 0.08), key = li + '_' + gi + '_' + act.join();
    if (key === subKey) return; subKey = key;
    subEl.innerHTML = g.map((w, k) => `<span style="color:${act[k] ? '#03101f' : '#fff'};${act[k] ? 'background:#ffc83d;border-radius:18px;padding:0 16px;-webkit-text-stroke:0' : ''};--s:${act[k] ? 1.06 : 1}">${w.w.replace(/[.,!?:;]/g, '').toLocaleUpperCase('tr')}</span>`).join('');
    subEl.style.fontSize = '92px'; const wd = [...subEl.children].reduce((a, c) => a + c.offsetWidth, 0) + 22 * (g.length - 1); if (wd > 900) subEl.style.fontSize = Math.floor(92 * 900 / wd) + 'px';
  }
  const chipSet = (txt, o, sc = 1) => { if (chip.dataset.k !== txt) { chip.dataset.k = txt; chip.style.fontSize = '62px'; chip.innerHTML = txt; const w = chip.offsetWidth; if (w > 1000) chip.style.fontSize = Math.floor(62 * 1000 / w) + 'px'; } setO(chip, o, sc); };

  // ---- saat HUD (sahne 5)
  const NS = 'http://www.w3.org/2000/svg'; const hudC = [190, 180], hudR = 110; const gp = (a, r) => [hudC[0] + Math.sin(a) * r, hudC[1] - Math.cos(a) * r];
  clockS.innerHTML = ''; const mkS = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); clockS.appendChild(e); return e; };
  mkS('circle', { cx: hudC[0], cy: hudC[1], r: hudR + 18, fill: 'rgba(5,22,44,.88)', stroke: '#8fefff', 'stroke-width': 6 });
  { const a0 = TAU * 24 / 36, a1 = TAU; const p0 = gp(a0, hudR), p1 = gp(a1 - 0.001, hudR); mkS('path', { d: `M${p0[0]} ${p0[1]} A${hudR} ${hudR} 0 0 1 ${p1[0]} ${p1[1]}`, fill: 'none', stroke: '#ffc83d', 'stroke-width': 16, 'stroke-linecap': 'butt' }); }
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, r0 = hudR - (i % 6 === 0 ? 28 : 14), p0 = gp(a, r0), p1 = gp(a, hudR - 2); mkS('line', { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: i >= 24 ? '#06203a' : '#8fefff', 'stroke-width': i % 6 === 0 ? 7 : 4 }); }
  const handL = mkS('line', { x1: hudC[0], y1: hudC[1], x2: hudC[0], y2: hudC[1] - hudR + 18, stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round' }); mkS('circle', { cx: hudC[0], cy: hudC[1], r: 11, fill: '#ffc83d' });
  const tSaat = mkS('text', { x: 340, y: 118, fill: '#fff', 'font-size': 48, 'font-family': 'Pop', 'stroke': '#03101f', 'stroke-width': 10, 'paint-order': 'stroke fill' }); tSaat.textContent = 'SAAT';
  const tNum = mkS('text', { x: 330, y: 250, fill: '#ffc83d', 'font-size': 150, 'font-family': 'Pop', 'stroke': '#03101f', 'stroke-width': 18, 'paint-order': 'stroke fill' });
  const tOf = mkS('text', { x: 500, y: 118, fill: '#8fefff', 'font-size': 48, 'font-family': 'Pop', 'stroke': '#03101f', 'stroke-width': 12, 'paint-order': 'stroke fill' }); tOf.textContent = '/ 36';

  const hS = () => s(5) + 0.2, hE = () => s(6) - 0.3;
  const hOf = (t) => 36 * clamp((t - hS()) / (hE() - hS()));

  // ---- kamera
  const C0 = { p: [0.0, 0.75, 4.1], l: [0, 1.55, 0], fov: 50 }, C0b = { p: [0.35, 1.25, 3.9], l: [0, 1.5, 0], fov: 50 };
  const camAt = (t) => {
    let i = 0; while (i < NL + 1 && t >= B[i + 1]) i++; const u = clamp((t - B[i]) / (B[i + 1] - B[i])); let c;
    switch (i) {
      case 0: c = mixShot(C0, C0b, eo(u)); break;
      case 1: c = mixShot(C0b, { p: [2.0, 1.4, 6.4], l: [0.1, 1.2, 0], fov: 50 }, smooth(u * 1.3)); break;
      case 2: c = mixShot({ p: [2.0, 1.4, 6.4], l: [0.1, 1.2, 0], fov: 50 }, { p: [-1.4, 1.3, 3.4], l: [0, 1.25, 0], fov: 50 }, smooth(Math.min(1, u * 1.15))); break;
      case 3: c = mixShot({ p: [-1.4, 1.3, 3.4], l: [0, 1.25, 0], fov: 50 }, { p: [0.9, 0.9, 2.6], l: [0, 0.35, 0], fov: 50 }, smooth(u)); break;
      case 4: { const a = 0.55 - 0.9 * smooth(u), r = lerp(6.2, 4.4, smooth(u)); c = labOrb(a, r, 0.12 + 0.1 * u, 50); break; }
      case 5: c = mixShot({ p: [2.4, 1.0, 6.6], l: [-0.95, 0.82, 0], fov: 50 }, { p: [2.0, 1.0, 6.0], l: [-0.9, 0.9, 0], fov: 50 }, smooth(u)); break;
      case 6: c = mixShot({ p: [3.6, 1.0, 2.8], l: [0, 0.9, 0], fov: 50 }, { p: [3.4, 1.5, 3.0], l: [0, 1.3, 0], fov: 50 }, smooth(u)); break;
      case 7: c = orb(RC, lerp(-0.5, 0.9, smooth(u)), 9.6, 0.95, 52); break;
      case 8: { const u8 = t - B[8]; const a = { p: [0.3, 1.7, 6.0], l: [0, 1.5, 0], fov: 50 }, b = { p: [2.7, 1.6, 4.0], l: [2.4, 1.3, 0], fov: 50 }; c = mixShot(a, b, smooth((u8 - 1.9) / 0.8)); break; }
      case 9: c = orb(RC, lerp(0.9, -0.2, smooth(u)), 10.0, 0.42, 52); break;
      default: c = mixShot({ p: [0.9, 1.1, 2.5], l: [0, 1.5, 0], fov: 50 }, C0, smooth(u)); break;
    }
    return c;
  };

  const tmpV = new THREE.Vector3(), qCam = new THREE.Quaternion();
  const dark = new THREE.Color(0x02101d), deep = new THREE.Color(PAL.deep), cBg = new THREE.Color();
  function setLook(dk) { cBg.copy(deep).lerp(dark, dk); scene.background.copy(cBg); scene.fog.color.copy(cBg); Wd.hemi.intensity = lerp(1.15, 0.45, dk); Wd.key.intensity = lerp(2.2, 0.9, dk); Wd.rimL.intensity = lerp(1.9, 1.2, dk); }

  const hide = (...o) => o.forEach((x) => { (x.root || x).visible = false; });
  const budTimes = () => [0, 1, 2].map((i) => ({ g0: s(6) + 0.15 + i * 0.15, det: s(6) + 0.75 + i * 0.4 }));
  function renderAt(tReal) {
    const inCard = tReal >= END_CARD;
    const t = inCard ? Math.max(0, (TOTAL - 1 / 30 - tReal) * 0.5) : tReal;     // son kart altında dünya t→0 geri sarar (döngü)
    let si = 0; while (si < NL + 1 && t >= B[si + 1]) si++; if (inCard) si = 0;
    const u = clamp((t - B[si]) / (B[si + 1] - B[si])), tt = inCard ? t : t;
    // varsayılanlar
    setLook(0); hide(Wd.polyp, Wd.jelly2, Wd.fish, Wd.cells, Wd.ringG); Wd.cells.root.visible = false; Wd.ringG.visible = false; Wd.ruler.visible = false; Wd.icons.visible = false; Wd.pathos.forEach((p) => { p.visible = false; }); Wd.burst.forEach((b) => { b.visible = false; }); Wd.buds.forEach((b) => hide(b));
    Wd.jelly.root.visible = true; Wd.jelly.root.rotation.set(0, 0, 0); Wd.jelly.root.position.set(JP[0], JP[1], JP[2]);
    let clkO = 0, clkSpin = 0, chipTxt = '', chipO = 0, zoomO = 0, zoomTxt = '', fastO = 0, clockO = 0, qO = 0, dv = 0;
    const jP = { morph: 0, size: 1, glow: 1, gray: 0, droop: 0, tl: 1, rimK: 1 };
    [labA, labB, labC, labD, labE].forEach((e) => setO(e, 0));
    const bob = Math.sin(t * 1.5 * TAU - 0.9) * 0.05;
    const sp = (a) => 6 * Math.pow(clamp(a), 1.6);                                        // hızlı saat
    const inScene = (k) => !inCard && t >= B[k] && t < B[k + 1];

    if (inCard || si === 0) {
      Wd.jelly.root.position.y = JP[1] + bob; clkO = inCard ? 1 : 1; clkSpin = (inCard ? t : t) * 1.2; chipTxt = 'YAŞLANINCA BEBEĞE DÖNEN?'; chipO = fade(t, 0.0, B[1] - 0.05, 0.2) * (t < 0.05 ? 1 : 1);
      if (!inCard && t < 0.2) chipO = 1;
    }
    if (si === 1 && !inCard) {
      Wd.jelly.root.position.y = JP[1] + bob; clkO = clamp(1 - (t - B[1]) / 0.35); clkSpin = t * 1.2;
      chipTxt = 'BOYU: 4,5 MM'; chipO = fade(t, B[1] + 0.05, B[2] - 0.05); Wd.ruler.visible = true; Wd.ruler.position.set(0, 2.17 + 0.02 * Math.sin(t * 2), 0); Wd.ruler.scale.setScalar(Math.max(0.001, outBack((t - B[1] - 0.3) / 0.4)));
      setO(labC, fade(t, B[1] + 0.6, B[2] - 0.1), 1); labC.style.left = '540px'; labC.style.top = '470px';
      zoomO = fade(t, B[1] + 0.2, B[2] - 0.05); zoomTxt = '×' + Math.round(lerp(60, 12, smooth(u)));
    }
    if (si === 2 && !inCard) {
      const k = smooth(u); Wd.jelly.root.position.y = lerp(JP[1], 1.05, k) + bob; Wd.jelly.root.rotation.z = Math.sin(t * 7) * 0.05 * (1 - k * 0.3) + 0.18 * k; jP.glow = lerp(1, 0.32, smooth((u - 0.25) / 0.6)); jP.droop = k; jP.rimK = jP.glow;
      chipTxt = 'YARALANMA · AÇLIK'; chipO = fade(t, B[2] + 0.05, B[3] - 0.05);
      Wd.icons.visible = true; const j = Wd.jelly.root.position; Wd.bolt.position.set(j.x + 0.62, j.y + 0.05, 0.1); Wd.bolt.rotation.set(0, Math.sin(t * 2) * 0.4, 0.2); Wd.bolt.scale.setScalar(Math.max(0.001, outBack((t - B[2] - 0.35) / 0.35)) * 1.2);
      Wd.bowl.position.set(j.x - 0.85, j.y + 0.3 + 0.04 * Math.sin(t * 3), -0.3); Wd.bowl.rotation.set(0.5, Math.sin(t * 1.5) * 0.5, 0); Wd.bowl.scale.setScalar(Math.max(0.001, outBack((t - B[2] - 1.35) / 0.35)) * 0.95);
    }
    if (si === 3 && !inCard) {
      const m = smooth(u / 0.82), y = lerp(1.05, 0.55, smooth(u / 0.9)); Wd.jelly.root.position.y = y + 0.03 * Math.sin(t * 4); jP.morph = m; jP.glow = lerp(0.35, 1, smooth(u)); jP.tl = 1; jP.rimK = 0.6; Wd.jelly.root.rotation.z = lerp(0.18, 0, m); Wd.jelly.root.rotation.y = -m * TAU * 1.5;
      jP.hide = m >= 0.985;
      const pk = smooth((m - 0.45) / 0.5); Wd.polyp.root.visible = pk > 0.01; Wd.polyp.root.scale.setScalar(Math.max(0.001, pk)); Wd.polyp.root.position.set(0, 0, 0); Wd.polyp.update(t, { g: 0 });
      Wd.burst.forEach((b, i) => { const f = (i / Wd.burst.length), a = f * TAU * 2.3 - m * TAU * 2.6, r = (1 - 0.88 * m) * (0.85 + 0.2 * Math.sin(i)), yy = lerp(y + 0.6, 0.3, m) - f * 0.55; b.visible = m > 0.02 && m < 0.97; b.position.set(Math.cos(a) * r, yy, Math.sin(a) * r); b.scale.setScalar(1.5 * (1 - 0.5 * m)); });
      chipTxt = 'POLİP (ÇOCUKLUK EVRESİ)'; chipO = fade(t, B[3] + 0.05, B[4] - 0.05);
    }
    if (si === 4 && !inCard) {
      Wd.cells.root.visible = true; jP.hide = true; Wd.cells.update(t, s(4) + 0.5, d(4) - 1.0);
      chipTxt = 'HÜCRE → BAŞKA HÜCRE'; chipO = fade(t, B[4] + 0.05, B[5] - 0.05); zoomO = fade(t, B[4] + 0.15, B[5] - 0.05); zoomTxt = '×' + Math.round(lerp(100, 400, smooth(u)));
      dv = Math.max(clamp(1 - (t - B[4]) / 0.3), clamp(1 - (B[5] - t) / 0.18));
    }
    if (si === 5 && !inCard) {
      jP.hide = true; Wd.polyp.root.visible = true; Wd.polyp.root.scale.setScalar(1.3); Wd.polyp.root.position.set(0, 0, 0); const h = hOf(t); Wd.polyp.update(t, { g: h / 36 });
      chipTxt = '24-36 SAAT'; chipO = fade(t, B[5] + 0.05, B[6] - 0.05); fastO = fade(t, B[5] + 0.1, B[6] - 0.05); clockO = fade(t, B[5] + 0.05, B[6] - 0.05);
      handL.setAttribute('transform', `rotate(${(h / 36 * 360).toFixed(1)} ${hudC[0]} ${hudC[1]})`); tNum.textContent = String(Math.min(36, Math.floor(h + 1e-6))).padStart(2, '0'); tNum.setAttribute('fill', h >= 24 ? '#ffc83d' : '#fff');
      dv = clamp(1 - (t - B[5]) / 0.18);
    }
    if (si === 6 && !inCard) {
      jP.hide = true; Wd.polyp.root.visible = true; Wd.polyp.root.scale.setScalar(1); Wd.polyp.root.position.set(0, 0, 0);
      const bt = budTimes(), budK = bt.map((b) => clamp((t - b.g0) / (b.det - b.g0))); Wd.polyp.update(t, { g: 1, br: smooth((t - s(6)) / 0.5), budK });
      Wd.buds.forEach((b, i) => { const o = bt[i], k = t - o.det; b.root.visible = k > 0; if (k > 0) { const tip = Wd.polyp.branches[i].tip || [0, 1, 0]; const rise = Math.pow(k, 1.15) * 1.3; b.root.position.set(tip[0] + Math.sin(k * 2.2 + i) * 0.1 + k * 0.12 * (i - 1), tip[1] + rise, tip[2]); b.update(t, { size: Math.min(1, k * 4) * 0.36 }); } });
      chipTxt = 'YENİ DENİZANALARI'; chipO = fade(t, B[6] + 0.05, B[7] - 0.05);
    }
    if (si === 7 && !inCard) {
      jP.hide = true; Wd.ringG.visible = true; Wd.ringG.rotation.x = -PI / 2; Wd.ring.update(t - B[7], { mode: 'skip', spd: 1.0, pop: smooth((t - B[7]) / 0.35) });
      chipTxt = 'YAŞLANMAYI ATLA'; chipO = fade(t, B[7] + 0.03, B[8] - 0.05, 0.12);
      Wd.ringG.updateMatrixWorld(true); const st = Wd.ring.stages, wp = (i) => Wd.ring.root.localToWorld(st[i].clone());
      putLab(labA, wp(1), 0, 90, fade(t, B[7] + 0.15, B[8] - 0.05, 0.12)); putLab(labB, wp(4), 0, 90, fade(t, B[7] + 0.15, B[8] - 0.05, 0.12));
      dv = Math.max(clamp(1 - (t - B[7]) / 0.14), clamp(1 - (B[8] - t) / 0.14));
    }
    if (si === 8 && !inCard) {
      const u8 = t - B[8], dk = smooth(u8 / 0.5) * (1 - smooth((t - (B[9] - 0.25)) / 0.2)); setLook(dk * 0.85);
      const jx = Wd.jelly.root.position; jx.set(0, JP[1] + bob, 0);
      const bite = 1.72, sw = clamp((u8 - bite + 0.25) / 0.3); jP.size = 1 - smooth(sw); jx.x = lerp(0, 1.3, smooth(sw)); jP.glow = 1;
      Wd.fish.root.visible = u8 < 3.0; Wd.fish.root.scale.setScalar(0.72); Wd.fish.root.position.set(u8 < bite ? lerp(-4.4, -1.15, smooth(u8 / bite)) : -1.15 + (u8 - bite) * 3.2 + (u8 - bite) * (u8 - bite) * 7, JP[1] + 0.05, -0.9); Wd.fish.update(t, smooth((u8 - 0.9) / 0.5) * (1 - smooth((u8 - 1.75) / 0.25)));
      Wd.burst.forEach((b, i) => { const k = (u8 - bite) / 0.7, a = i * 2.4; b.visible = k > 0 && k < 1; b.position.set(1.0 + Math.cos(a) * k * 0.9, JP[1] + Math.sin(a) * k * 0.7, 0.2); b.scale.setScalar(1.3 * (1 - k)); });
      // hastalık: ikinci denizanası
      const j2 = Wd.jelly2.root; Wd.jelly2.root.visible = true; const gk = smooth((u8 - 2.9) / 0.7), jy = 1.3 - 0.22 * gk; j2.position.set(2.4, jy + 0.04 * Math.sin(t * 3), 0);
      Wd.jelly2.update(t, { gray: gk, glow: 1, size: 0.95, droop: gk, tl: 1 - 0.3 * gk, rimK: 1 - gk * 0.7 });
      Wd.pathos.forEach((p, i) => { const k = smooth((u8 - 2.4 - i * 0.06) / 0.8), a = i * TAU / 7 + t * 0.8, rr = lerp(1.7, 0.42, k), yy = jy + 0.15 + 0.35 * Math.sin(a * 1.7) * (1 - k * 0.6); p.visible = u8 > 2.35; p.position.set(2.4 + Math.cos(a) * rr, yy, Math.sin(a) * rr * 0.8); p.rotation.set(t * 2 + i, t * 1.4, 0); p.scale.setScalar(1.3 * (0.6 + 0.4 * k)); });
      chipTxt = 'ÖLÜMSÜZ DEĞİL'; chipO = fade(t, B[8] + 0.05, B[9] - 0.05);
      putLab(labD, V3([Wd.fish.root.position.x + 0.6, JP[1] + 1.1, 0]), 0, -30, fade(t, B[8] + 0.35, B[8] + 1.9, 0.15));
      putLab(labE, V3([2.4, jy + 0.9, 0]), 0, -70, fade(t, B[8] + 2.6, B[9] - 0.05, 0.15));
      dv = Math.max(clamp(1 - u8 / 0.14), clamp(1 - (B[9] - t) / 0.14));
    }
    if (si === 9 && !inCard) {
      jP.hide = true; Wd.ringG.visible = true; Wd.ringG.rotation.x = -PI / 2; const cr = smooth((t - (B[9] + d(9) * 0.5)) / 0.9); Wd.ring.update(t - B[9] + 0.3, { mode: 'full', spd: 0.55, pop: 1, cr });
      chipTxt = 'YAŞLANARAK ÖLMEYEBİLİR'; chipO = fade(t, B[9] + 0.05, B[10] - 0.05);
    }
    if (si === 10 && !inCard) {
      const k = smooth(u); Wd.jelly.root.position.y = JP[1] + bob; clkO = clamp((u - 0.55) / 0.4); clkSpin = t * 1.2; qO = fade(t, B[10] + 0.15, B[10] + 5, 0.25) * (1 - clamp((u - 0.85) / 0.15)); zoomO = fade(t, B[10] + 0.05, E(NL) + 0.1); zoomTxt = '×' + Math.round(lerp(400, 12, smooth(Math.min(1, u * 1.2))));
      jP.glow = 1;
    }
    if (inCard) { Wd.jelly.root.position.y = JP[1] + bob; clkO = 1; clkSpin = t * 1.2; }

    // ---- sahneyi güncelle
    Wd.jelly.update(t, jP);
    Wd.clock.update(t, clkO, clkSpin, qCam);
    // kamera
    const cs = camAt(inCard ? 0 : t); camera.position.set(...cs.p); camera.fov = cs.fov; camera.updateProjectionMatrix(); camera.lookAt(...cs.l); camera.updateMatrixWorld(true);
    if (!inCard && si === 0) { /* kanca: hafif el titremesi */ camera.position.x += Math.sin(t * 2.1) * 0.02; }
    qCam.copy(camera.quaternion); Wd.clock.update(t, clkO, clkSpin, qCam); if (Wd.clk) Wd.clk.position.set(Wd.jelly.root.position.x, Wd.jelly.root.position.y + 0.1, Wd.jelly.root.position.z);
    Wd.snowUpdate(t, camera); Wd.shafts.children.forEach((m, i) => { m.rotation.z = 0.28 + 0.05 * Math.sin(t * 0.4 + i); });
    // ---- 2D katmanlar
    chipSet(chipTxt || chip.dataset.k || '', chipTxt ? chipO : 0);
    zoom.style.setProperty('--o', clamp(zoomO).toFixed(3)); zv.textContent = zoomTxt || zv.textContent;
    fastB.style.setProperty('--o', clamp(fastO).toFixed(3)); clockS.style.setProperty('--o', clamp(clockO).toFixed(3)); qEl.style.setProperty('--o', clamp(qO).toFixed(3)); qEl.style.setProperty('--s', (1 + 0.06 * Math.sin(t * TAU * 1.5)).toFixed(3));
    dis.style.setProperty('--o', (clamp(dv) * 0.95).toFixed(3));
    if (inCard) { chipSet('YAŞLANINCA BEBEĞE DÖNEN?', 1); setSub(0); } else setSub(tReal);
    // ---- son kart (sert kesme burada serbest) + döngü: son 0,5 sn kart solar, altta t=0 karesi
    if (inCard) {
      card.style.display = 'block'; const tl = TOTAL - 1 / 30 - tReal; card.style.opacity = tl < LOOP_FADE ? clamp(tl / LOOP_FADE).toFixed(3) : 1; const lt = tReal - END_CARD;
      const q = card.querySelector('.q'), mf = card.querySelector('.mf'), bt = card.querySelectorAll('.btn'), fo = card.querySelector('.follow'), us = card.querySelector('.user');
      const pop = (el, a) => { const k = outBack((lt - a) / 0.3); el.style.opacity = clamp((lt - a) / 0.15); el.style.transform = `scale(${Math.max(0.001, k)})`; };
      pop(q, -0.3); pop(mf, 0.15); pop(bt[0], 0.4); pop(bt[1], 0.55); pop(fo, 0.95); pop(us, 1.15); us.style.transform += ` scale(${1 + 0.03 * Math.sin(lt * 6)})`; const cj = document.getElementById('cjg'), cu = (lt * 1.5) % 1, cc = cu < 0.55 ? Math.pow(Math.sin(PI * cu / 0.55), 1.4) : 0; cj.style.transform = `scale(${1 - 0.1 * cc}, ${1 + 0.14 * cc})`; document.getElementById('cj').style.opacity = clamp((lt - 0.2) / 0.3);
    } else { card.style.display = 'none'; }
    if (params.get('cover') === '1') { for (const e of [chip, subEl, zoom, fastB, clockS, dis, card]) e.style.display = 'none'; }
    renderer.render(scene, camera);
  }
  const EV = () => {
    const bt = budTimes(), cellT = []; const nC = Wd.cells.NC; const t0 = s(4) + 0.5, T = d(4) - 1.0; for (let i = 0; i < 16; i++) cellT.push(+(t0 + T * (0.1 + 0.75 * i / 15)).toFixed(3));
    return { B, end: END_CARD, morph: s(3) + d(3) * 0.82, cells: cellT, hours: [...Array(12)].map((_, k) => +(hS() + (hE() - hS()) * (k * 3 + 3) / 36).toFixed(3)), buds: bt.map((b) => +b.det.toFixed(3)), fish: s(8) + 0.5, bite: s(8) + 1.72, patho: s(8) + 2.9, skip: s(7), crack: s(9) + d(9) * 0.5, damage: [s(2) + 0.35, s(2) + 1.35] };
  };
  window.__renderAt = renderAt; window.__total = TOTAL; window.__END_CARD = END_CARD; window.__B = B; window.__EV = EV;
  renderAt(0); window.__ready = true;
}
