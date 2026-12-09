// 2D kesme-kukla motoru (SVG). Her karakter: ileri kinematik (FK) ile hesaplanan, eklemleri ÜST ÜSTE binen kapsül parçalar.
// Kontur: her katmanda önce tüm parçaların koyu "dış çizgi" kopyası, sonra dolgular; böylece eklem birleşimlerinde iç kontur çizilmez.
// Teyfik renkleri karakter/teyfik_2d.png model sayfasından: ten #F4C195, kazak #EDB634, pantolon #4A4A4C, ayakkabı #1D1D1C, kaş-bıyık #1A1A1B.
const NS = 'http://www.w3.org/2000/svg';
export const INK = '#16131c', OL = 3;
const D2R = Math.PI / 180, lerp = (a, b, k) => a + (b - a) * k;
const mk = (n, at = {}) => { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); return e; };

// ---- yüz ifadeleri (sayısal parametreler, ara değer lerp ile yumuşak)
// bl/br: kaş y ofseti ve dönüş (sol/sağ), eye: göz açıklığı (1 nokta), big: beyaz göz, arc: kapalı göz yayı, mw/mh: ağız genişlik/yükseklik, sm: gülümseme
export const EXPR = {
  normal: { bly: 0, blr: 0, bry: 0, brr: 0, big: 0, arc: 0, lid: 0, mw: 22, mh: 4, sm: 0 },
  happy: { bly: -4, blr: -4, bry: -4, brr: 4, big: 0, arc: 1, lid: 0, mw: 46, mh: 18, sm: 1 },
  surprised: { bly: -22, blr: -8, bry: -22, brr: 8, big: 1, arc: 0, lid: 0, mw: 22, mh: 26, sm: 0 },
  horror: { bly: -26, blr: -14, bry: -26, brr: 14, big: 1, arc: 0, lid: 0, mw: 40, mh: 38, sm: 0 },
  angry: { bly: 6, blr: 20, bry: 6, brr: -20, big: 0, arc: 0, lid: 0, mw: 34, mh: 14, sm: -0.5 },
  sad: { bly: -2, blr: -16, bry: -2, brr: 16, big: 0, arc: 0, lid: 0, mw: 30, mh: 6, sm: -1 },
  calm: { bly: 0, blr: 0, bry: 0, brr: 0, big: 0, arc: 0.6, lid: 0.3, mw: 30, mh: 3, sm: 0.3 },
  sleepy: { bly: 4, blr: 6, bry: 4, brr: -6, big: 0, arc: 0.3, lid: 0.7, mw: 28, mh: 10, sm: 0 },
  curious: { bly: -20, blr: -10, bry: 2, brr: 4, big: 0, arc: 0, lid: 0, mw: 18, mh: 6, sm: 0.2 },
  suspicious: { bly: -18, blr: -6, bry: 4, brr: 12, big: 0, arc: 0, lid: 0.45, mw: 22, mh: 3, sm: -0.2 },
  understood: { bly: 2, blr: 4, bry: 2, brr: -4, big: 0, arc: 0.2, lid: 0.1, mw: 34, mh: 8, sm: 0.7 },
};
const mixX = (a, b, k) => { const o = {}; for (const key in EXPR.normal) o[key] = lerp(EXPR[a][key], EXPR[b][key], k); return o; };
// anahtar kare listesi [[t,'ad'],...] → yumuşak ara değer (geçiş 0.18 sn)
export function exprAt(keys, t, fade = 0.18) {
  let cur = keys[0][1], prev = cur, t0 = -1e9;
  for (const [kt, n] of keys) if (t >= kt) { if (n !== cur) { prev = cur; cur = n; t0 = kt; } }
  const k = Math.min(1, Math.max(0, (t - t0) / fade)); const s = k * k * (3 - 2 * k);
  return prev === cur ? { ...EXPR[cur] } : mixX(prev, cur, s);
}
export const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const ease = (a, b, t) => smooth((t - a) / (b - a));
export const outBack = (x, c = 1.7) => { x = Math.min(1, Math.max(0, x)); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export function blink(t, seed = 1) { const p = 3.1 + 0.7 * Math.sin(seed * 7.3), ph = (t + seed * 1.7) % p; return ph < 0.12 ? Math.sin(ph / 0.12 * Math.PI) : 0; }
export function talk(words, t) {   // kelime aralıklarında ağız hızlı açılıp kapanır, genlik kelime ortasında en yüksek
  for (const w of words) if (t >= w.s - 0.02 && t < w.e + 0.04) { const k = (t - w.s) / Math.max(0.05, w.e - w.s); return (0.55 + 0.45 * Math.abs(Math.sin((t - w.s) * 22))) * Math.sin(Math.PI * Math.min(1, Math.max(0, k))) ** 0.5; }
  return 0;
}

// ---- karakter tanımları
export const CFG = {
  teyfik: { name: 'Teyfik', skin: '#F4C195', top: '#EDB634', topShade: '#CF9A22', pants: '#4a4a4e', shoe: '#1D1D1C', headR: 78, ear: 'round',
    body: { cx: 0, cy: -222, rx: 106, ry: 108, hem: -150 }, sh: 64, shY: -292, arm: [74, 66], aw: 40, hip: 34, hipY: -128, leg: [52, 54], lw: 46, hand: 21, headY: -372, brow: true, mustache: true, bald: true, shoeW: 40 },
  kaptan: { name: 'Kaptan Selim', skin: '#E9B88C', top: '#1d2a52', topShade: '#141d3c', pants: '#1d2a52', shoe: '#14120f', headR: 62, ear: 'round',
    body: { cx: 0, cy: -300, rx: 66, ry: 132, hem: -170 }, sh: 42, shY: -380, arm: [88, 80], aw: 30, hip: 24, hipY: -168, leg: [86, 84], lw: 34, hand: 17, headY: -468, brow: true, mustache: false, bald: false, shoeW: 30, kaptan: true },
  riza: { name: 'Rıza Usta', skin: '#E2AE82', top: '#f2751f', shirt: '#2f6fb3', sleeve: '#2f6fb3', topShade: '#c95a12', pants: '#1d2a52', shoe: '#5a3a22', headR: 60, ear: 'round',
    body: { cx: 0, cy: -215, rx: 100, ry: 98, hem: -150 }, sh: 62, shY: -280, arm: [68, 62], aw: 44, hip: 36, hipY: -122, leg: [48, 50], lw: 48, hand: 21, headY: -346, brow: true, mustache: true, mustCol: '#9b9ea6', browCol: '#8b8e96', bald: false, shoeW: 38, riza: true },
  kedi: { name: 'Kedi', skin: '#f4a044', top: '#f4a044', topShade: '#d9822a', pants: '#f4a044', shoe: '#fff4e2', headR: 44, ear: 'cat',
    body: { cx: 0, cy: -100, rx: 40, ry: 52, hem: -60 }, sh: 24, shY: -128, arm: [36, 32], aw: 18, hip: 16, hipY: -58, leg: [28, 28], lw: 20, hand: 10, headY: -170, brow: false, mustache: false, bald: true, shoeW: 20, animal: true },
  esek: { name: 'Eşek', skin: '#9aa0ab', top: '#9aa0ab', topShade: '#7d838e', pants: '#9aa0ab', shoe: '#3a3c42', headR: 46, ear: 'donkey',
    body: { cx: 0, cy: -104, rx: 44, ry: 56, hem: -62 }, sh: 32, shY: -134, arm: [38, 34], aw: 19, hip: 17, hipY: -60, leg: [30, 30], lw: 21, hand: 10, headY: -178, brow: false, mustache: false, bald: true, shoeW: 21, animal: true },
  kopek: { name: 'Köpek', skin: '#b9794a', top: '#b9794a', topShade: '#9a5f36', pants: '#b9794a', shoe: '#f1dcb8', headR: 44, ear: 'dog',
    body: { cx: 0, cy: -100, rx: 40, ry: 52, hem: -60 }, sh: 24, shY: -128, arm: [36, 32], aw: 18, hip: 16, hipY: -58, leg: [28, 28], lw: 20, hand: 10, headY: -170, brow: false, mustache: false, bald: true, shoeW: 20, animal: true },
};

// ---- kukla
export class Puppet {
  constructor(kind, parent) {
    this.c = CFG[kind]; this.kind = kind; const c = this.c;
    this.root = mk('g'); parent.appendChild(this.root);
    this.shadow = mk('ellipse', { cx: 0, cy: 0, rx: c.body.rx * 1.05, ry: 12, fill: 'rgba(30,24,16,.28)' }); this.root.appendChild(this.shadow);
    this.fig = mk('g'); this.root.appendChild(this.fig);
    // z sırası: arka kol, arka bacak, gövde, ön bacak, baş, ön kol
    this.L = {}; for (const n of ['legB', 'legF', 'body', 'head', 'armB', 'armF']) { const g = mk('g'); this.L[n] = { g, o: mk('g'), f: mk('g') }; g.appendChild(this.L[n].o); g.appendChild(this.L[n].f); this.fig.appendChild(g); }
    this.sh = []; this.joint = {};
  }
  // yardımcılar: bir katmana (dış çizgi + dolgu) şekil ekler; döndürülen {o,f}
  add(layer, tag, at, fill, olw) {
    const L = this.L[layer], f = mk(tag, { ...at, fill }), o = mk(tag, { ...at, fill: INK, stroke: INK, 'stroke-width': olw ?? OL * 2, 'stroke-linejoin': 'round' });
    L.o.appendChild(o); L.f.appendChild(f); return { o, f };
  }
  cap(layer, color, w) {  // kapsül (yuvarlak uçlu çizgi): bir uzuv segmenti
    const L = this.L[layer], f = mk('line', { stroke: color, 'stroke-width': w, 'stroke-linecap': 'round' }), o = mk('line', { stroke: INK, 'stroke-width': w + OL * 2, 'stroke-linecap': 'round' });
    L.o.appendChild(o); L.f.appendChild(f); return { o, f, w };
  }
  setCap(s, a, b) { for (const e of [s.o, s.f]) { e.setAttribute('x1', a[0].toFixed(2)); e.setAttribute('y1', a[1].toFixed(2)); e.setAttribute('x2', b[0].toFixed(2)); e.setAttribute('y2', b[1].toFixed(2)); } }
}

// ---- Gövde çizimi: kurulum + her kare güncelleme (tek sınıf, tüm karakterler)
const HAND = { open: 0, fist: 1, point: 2, thumb: 3, relaxed: 4, palm: 5 };
export class Char extends Puppet {
  constructor(kind, parent) {
    super(kind, parent); const c = this.c;
    this.parts = {};
    // bacaklar (ön/arka) ve ayakkabılar
    for (const [side, layer] of [[-1, 'legB'], [1, 'legF']]) {
      const k = side < 0 ? 'L' : 'R';
      this.parts['th' + k] = this.cap(layer, c.pants, c.lw); this.parts['sn' + k] = this.cap(layer, c.pants, c.lw * 0.94);
      this.parts['shoe' + k] = this.add(layer, 'ellipse', { rx: c.shoeW * 0.95, ry: c.shoeW * 0.52 }, c.shoe);
      this.parts['kn' + k] = this.add(layer, 'circle', { r: c.lw * 0.5 }, c.pants, 0.001);
    }
    // gövde: armut elips + hem; pantolon belde
    const B = c.body;
    this.parts.pelvis = this.add('body', 'ellipse', { cx: 0, cy: c.hipY - 6, rx: c.hip * 2.2 + (c.animal ? 4 : 10), ry: 40 }, c.pants);
    this.parts.torso = this.add('body', 'ellipse', { cx: B.cx, cy: B.cy, rx: B.rx, ry: B.ry }, c.shirt || c.top);
    this.parts.shade = mk('path', { d: this.shadePath(), fill: c.topShade, opacity: 0.55 }); this.L.body.f.appendChild(this.parts.shade);
    this.parts.hem = mk('path', { d: `M ${-B.rx * 0.9} ${B.hem - 6} Q 0 ${B.hem + 22} ${B.rx * 0.9} ${B.hem - 6}`, fill: 'none', stroke: c.topShade, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: c.animal ? 0 : 1 }); this.L.body.f.appendChild(this.parts.hem);
    if (c.riza) {   // turuncu reflektif yelek (armasız): mavi gömlek üstüne, iki yansıtıcı şerit
      const id = 'vc' + Math.random().toString(36).slice(2, 7), df = mk('defs'), cp = mk('clipPath', { id }); cp.appendChild(mk('ellipse', { cx: 0, cy: B.cy, rx: B.rx - 3, ry: B.ry - 3 })); df.appendChild(cp); this.L.body.f.appendChild(df);
      const vg = mk('g', { 'clip-path': `url(#${id})` }); const top = B.cy - B.ry;
      vg.append(mk('rect', { x: -B.rx, y: top, width: B.rx * 2, height: B.ry * 2, fill: c.top }), mk('path', { d: `M -30 ${top} L 0 ${top + 80} L 30 ${top} Z`, fill: c.shirt }), mk('rect', { x: -B.rx, y: B.cy + 6, width: B.rx * 2, height: 16, fill: '#e9ecd0' }), mk('rect', { x: -B.rx, y: B.cy + 40, width: B.rx * 2, height: 16, fill: '#e9ecd0' }), mk('rect', { x: -44, y: top, width: 14, height: B.ry * 2, fill: '#e9ecd0' }), mk('rect', { x: 30, y: top, width: 14, height: B.ry * 2, fill: '#e9ecd0' }), mk('line', { x1: 0, y1: top + 80, x2: 0, y2: B.cy + B.ry, stroke: c.topShade, 'stroke-width': 4 }));
      this.L.body.f.appendChild(vg);
    } else if (c.kaptan) {   // beyaz gömlek yakası + düğmeler
      this.parts.shirt = mk('path', { d: `M -22 ${c.shY + 6} L 0 ${c.shY + 70} L 22 ${c.shY + 6} Z`, fill: '#f7f4ee', stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }); this.L.body.f.appendChild(this.parts.shirt);
      for (let i = 0; i < 3; i++) this.L.body.f.appendChild(mk('circle', { cx: 0, cy: c.shY + 100 + i * 36, r: 4, fill: '#e8c34a' }));
    } else if (!c.animal) {
      for (const d of [`M -60 ${B.cy - 20} q 14 10 4 40`, `M 52 ${B.cy - 6} q -12 12 -2 36`, `M -20 ${B.cy + 56} q 18 8 40 0`]) this.L.body.f.appendChild(mk('path', { d, fill: 'none', stroke: c.topShade, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.8 }));
    }
    if (c.animal) { this.parts.belly = mk('ellipse', { cx: 0, cy: B.cy + 8, rx: B.rx * 0.6, ry: B.ry * 0.7, fill: '#fff4e2', opacity: 0.9 }); this.L.body.f.appendChild(this.parts.belly); this.parts.tail = this.add('body', 'path', {}, c.skin, OL * 2); }
    // kollar
    for (const [side, layer] of [[-1, 'armB'], [1, 'armF']]) {
      const k = side < 0 ? 'L' : 'R';
      this.parts['ua' + k] = this.cap(layer, c.sleeve || c.top, c.aw); this.parts['fa' + k] = this.cap(layer, c.sleeve || c.top, c.aw * 0.92);
      this.parts['el' + k] = this.add(layer, 'circle', { r: c.aw * 0.46 }, c.sleeve || c.top, 0.001);
      this.parts['hd' + k] = { g: mk('g') }; const hg = this.parts['hd' + k].g; this.L[layer].g.appendChild(hg);
      this.parts['hd' + k].o = mk('g'); this.parts['hd' + k].f = mk('g'); hg.appendChild(this.parts['hd' + k].o); hg.appendChild(this.parts['hd' + k].f);
      this.parts['cuff' + k] = this.add(layer, 'ellipse', { rx: c.aw * 0.52, ry: c.aw * 0.2 }, c.topShade, 0.001);
      if (c.kaptan) { this.parts['stripes' + k] = [0, 1, 2].map(() => { const l = mk('line', { stroke: '#f2c230', 'stroke-width': 6, 'stroke-linecap': 'butt' }); this.L[layer].f.appendChild(l); return l; }); }
    }
    this.buildHands();
    // baş
    this.head = mk('g'); this.L.head.g.appendChild(this.head);
    const hr = c.headR; this.hr = hr;
    const hd = (tag, at, fill, olw) => { const f = mk(tag, { ...at, fill }), o = mk(tag, { ...at, fill: INK, stroke: INK, 'stroke-width': olw ?? OL * 2, 'stroke-linejoin': 'round' }); return [o, f]; };
    const bgO = mk('g'), bgF = mk('g'), fgG = mk('g'); this.head.appendChild(bgO); this.head.appendChild(bgF); this.head.appendChild(fgG);
    this.earL = this.ears(bgO, bgF, c, -1); this.earR = this.ears(bgO, bgF, c, 1);
    for (const e of hd('circle', { cx: 0, cy: 0, r: hr }, c.skin)) (e.getAttribute('fill') === INK ? bgO : bgF).appendChild(e);
    if (c.kind === 'kaptan' || c.kaptan) {
      // gri kıvırcık saç (yan ve arka) + lacivert düz kasket (armasız)
      for (const [x, y, r] of [[-hr * 0.86, -hr * 0.2, 18], [hr * 0.86, -hr * 0.2, 18], [-hr * 0.78, hr * 0.15, 15], [hr * 0.78, hr * 0.15, 15], [-hr * 0.6, hr * 0.4, 12], [hr * 0.6, hr * 0.4, 12]]) { const [o, f] = hd('circle', { cx: x, cy: y, r }, '#b9bcc4'); bgO.appendChild(o); bgF.appendChild(f); }
      const cap = mk('path', { d: `M ${-hr * 1.02} ${-hr * 0.2} Q ${-hr * 0.9} ${-hr * 1.28} 0 ${-hr * 1.3} Q ${hr * 0.9} ${-hr * 1.28} ${hr * 1.02} ${-hr * 0.2} Q 0 ${-hr * 0.42} ${-hr * 1.02} ${-hr * 0.2} Z`, fill: '#1d2a52', stroke: INK, 'stroke-width': OL, 'stroke-linejoin': 'round' });
      const vis = mk('path', { d: `M ${-hr * 0.9} ${-hr * 0.28} Q 0 ${-hr * 0.05} ${hr * 0.9} ${-hr * 0.28} Q 0 ${-hr * 0.5} ${-hr * 0.9} ${-hr * 0.28} Z`, fill: '#101a3a', stroke: INK, 'stroke-width': OL, 'stroke-linejoin': 'round' });
      this.capTop = [cap, vis];
    }
    if (c.riza) {   // kısa gri sakal (yüzün alt yarısı) — yüz grubunun ilk çocuğu olacak
      this.beard = mk('path', { d: `M ${-hr * 0.84} ${hr * 0.02} Q ${-hr * 0.8} ${hr * 0.92} 0 ${hr * 0.99} Q ${hr * 0.8} ${hr * 0.92} ${hr * 0.84} ${hr * 0.02} Q ${hr * 0.5} ${hr * 0.34} 0 ${hr * 0.3} Q ${-hr * 0.5} ${hr * 0.34} ${-hr * 0.84} ${hr * 0.02} Z`, fill: '#a9acb4', stroke: INK, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
      const dome = mk('path', { d: `M ${-hr * 1.05} ${-hr * 0.25} Q ${-hr * 1.0} ${-hr * 1.4} 0 ${-hr * 1.42} Q ${hr * 1.0} ${-hr * 1.4} ${hr * 1.05} ${-hr * 0.25} Z`, fill: '#f6c21b', stroke: INK, 'stroke-width': OL, 'stroke-linejoin': 'round' });
      const brim = mk('path', { d: `M ${-hr * 1.22} ${-hr * 0.22} Q 0 ${-hr * 0.5} ${hr * 1.22} ${-hr * 0.22} Q ${hr * 1.1} ${-hr * 0.06} 0 ${-hr * 0.12} Q ${-hr * 1.1} ${-hr * 0.06} ${-hr * 1.22} ${-hr * 0.22} Z`, fill: '#d9a40f', stroke: INK, 'stroke-width': OL, 'stroke-linejoin': 'round' });
      const rib = mk('path', { d: `M 0 ${-hr * 1.42} L 0 ${-hr * 0.3}`, stroke: '#d9a40f', 'stroke-width': 10, fill: 'none' });
      this.capTop = [dome, rib, brim];
    }
    // yüz
    this.face = mk('g'); fgG.appendChild(this.face); if (this.beard) this.face.appendChild(this.beard);
    const F = this.f = {};
    const eyes = c.animal ? 11 : 9;
    for (const s of [-1, 1]) {
      const k = s < 0 ? 'L' : 'R'; const gx = s * hr * 0.36, gy = -hr * 0.04;
      F['eg' + k] = mk('g', { transform: `translate(${gx} ${gy})` });
      F['ew' + k] = mk('ellipse', { rx: 20, ry: 22, fill: '#fff', stroke: INK, 'stroke-width': 3, opacity: 0 });
      F['ep' + k] = mk('circle', { r: eyes, fill: INK });
      F['ea' + k] = mk('path', { d: 'M -14 3 Q 0 -13 14 3', fill: 'none', stroke: INK, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0 });
      F['el' + k] = mk('rect', { x: -22, y: -26, width: 44, height: 0, fill: c.skin, stroke: 'none' });
      F['eg' + k].append(F['ew' + k], F['ep' + k], F['el' + k], F['ea' + k]);
      F['bw' + k] = mk('rect', { x: -22, y: -11, width: 44, height: 12, rx: 5, fill: c.browCol || (c.kaptan ? '#6c6f78' : INK) });
      F['bg' + k] = mk('g', { transform: `translate(${s * hr * 0.36} ${-hr * 0.34})` }); F['bg' + k].appendChild(F['bw' + k]);
      this.face.append(F['bg' + k], F['eg' + k]);
    }
    if (c.kaptan) {   // yuvarlak çerçeveli gözlük
      F.glasses = mk('g', { fill: 'none', stroke: '#2b2b33', 'stroke-width': 4 }); F.glasses.append(mk('circle', { cx: -hr * 0.36, cy: -hr * 0.04, r: 26 }), mk('circle', { cx: hr * 0.36, cy: -hr * 0.04, r: 26 }), mk('path', { d: `M -10 ${-hr * 0.06} Q 0 ${-hr * 0.16} 10 ${-hr * 0.06}` }));
    }
    F.nose = mk('ellipse', { cx: 0, cy: hr * 0.12, rx: c.animal ? 11 : 9, ry: c.animal ? 8 : 7, fill: c.animal ? INK : '#e3a876', stroke: INK, 'stroke-width': 2.5 });
    F.mouth = mk('path', { fill: '#7b2a30', stroke: INK, 'stroke-width': 3.5, 'stroke-linejoin': 'round' });
    F.tongue = mk('ellipse', { rx: 10, ry: 6, fill: '#c9515a', opacity: 0 });
    if (c.mustache) F.must = mk('path', { d: `M 0 ${hr * 0.2} C ${-hr * 0.2} ${hr * 0.08} ${-hr * 0.62} ${hr * 0.12} ${-hr * 0.7} ${hr * 0.34} C ${-hr * 0.5} ${hr * 0.3} ${-hr * 0.22} ${hr * 0.42} 0 ${hr * 0.36} C ${hr * 0.22} ${hr * 0.42} ${hr * 0.5} ${hr * 0.3} ${hr * 0.7} ${hr * 0.34} C ${hr * 0.62} ${hr * 0.12} ${hr * 0.2} ${hr * 0.08} 0 ${hr * 0.2} Z`, fill: c.mustCol || '#1A1A1B', stroke: INK, 'stroke-width': 2 });
    this.face.append(F.nose, F.mouth, F.tongue); if (F.must) this.face.appendChild(F.must); if (F.glasses) this.face.appendChild(F.glasses);
    if (this.capTop) for (const e of this.capTop) fgG.appendChild(e);
    this.fgG = fgG; this.sweat = mk('g'); this.head.appendChild(this.sweat);
    for (let i = 0; i < 3; i++) { const d = mk('path', { d: 'M 0 -10 Q 7 2 0 8 Q -7 2 0 -10 Z', fill: '#8fd3ff', stroke: INK, 'stroke-width': 2, opacity: 0 }); this.sweat.appendChild(d); }
    this.extras = mk('g'); this.fig.appendChild(this.extras);
  }
  shadePath() { const B = this.c.body; return `M ${B.rx * 0.2} ${B.cy - B.ry * 0.9} Q ${B.rx * 1.2} ${B.cy} ${B.rx * 0.5} ${B.cy + B.ry * 0.95} Q ${B.rx * 0.95} ${B.cy} ${B.rx * 0.2} ${B.cy - B.ry * 0.9} Z`; }
  ears(bgO, bgF, c, s) {
    const hr = c.headR, mkp = (d, fill) => { const f = mk('path', { d, fill }), o = mk('path', { d, fill: INK, stroke: INK, 'stroke-width': OL * 2, 'stroke-linejoin': 'round' }); bgO.appendChild(o); bgF.appendChild(f); return { f, o }; };
    const g = mk('g'); const wrap = { s, g };
    if (c.ear === 'round') { const f = mk('circle', { cx: s * hr * 0.98, cy: hr * 0.02, r: hr * 0.26, fill: c.skin }), o = mk('circle', { cx: s * hr * 0.98, cy: hr * 0.02, r: hr * 0.26, fill: INK, stroke: INK, 'stroke-width': OL * 2 }); bgO.appendChild(o); bgF.appendChild(f); wrap.els = [f, o]; }
    else if (c.ear === 'cat') { const d = `M ${s * hr * 0.2} ${-hr * 0.8} L ${s * hr * 0.62} ${-hr * 1.38} L ${s * hr * 0.98} ${-hr * 0.4} Z`; wrap.p = mkp(d, c.skin); wrap.inner = mk('path', { d: `M ${s * hr * 0.4} ${-hr * 0.8} L ${s * hr * 0.64} ${-hr * 1.15} L ${s * hr * 0.8} ${-hr * 0.55} Z`, fill: '#f6a8a8' }); bgF.appendChild(wrap.inner); }
    else if (c.ear === 'donkey') { const d = `M ${s * hr * 0.2} ${-hr * 0.8} Q ${s * hr * 0.5} ${-hr * 2.2} ${s * hr * 0.92} ${-hr * 1.9} Q ${s * hr * 1.08} ${-hr * 1.1} ${s * hr * 0.92} ${-hr * 0.4} Z`; wrap.p = mkp(d, c.skin); wrap.inner = mk('path', { d: `M ${s * hr * 0.4} ${-hr * 0.9} Q ${s * hr * 0.6} ${-hr * 1.7} ${s * hr * 0.84} ${-hr * 1.6} Q ${s * hr * 0.9} ${-hr * 1.1} ${s * hr * 0.8} ${-hr * 0.6} Z`, fill: '#e9c9c9' }); bgF.appendChild(wrap.inner); }
    else { const d = `M ${s * hr * 0.7} ${-hr * 0.7} Q ${s * hr * 1.5} ${-hr * 0.5} ${s * hr * 1.2} ${hr * 0.5} Q ${s * hr * 0.95} ${hr * 0.2} ${s * hr * 0.8} ${-hr * 0.1} Z`; wrap.p = mkp(d, '#8a5632'); }
    return wrap;
  }
  buildHands() {
    const c = this.c; this.handShapes = {};
    for (const k of ['L', 'R']) {
      const h = this.parts['hd' + k], r = c.hand, mkl = (tag, at, fill) => ({ f: mk(tag, { ...at, fill }), o: mk(tag, { ...at, fill: INK, stroke: INK, 'stroke-width': OL * 2, 'stroke-linejoin': 'round' }) });
      const skin = c.skin, set = {};
      const palm = mkl('circle', { cx: 0, cy: r * 0.5, r }, skin);
      const fing = [-1, 0, 1].map((i) => mkl('rect', { x: i * r * 0.62 - r * 0.28, y: r * 0.6, width: r * 0.56, height: r * 1.15, rx: r * 0.28 }, skin));
      const thumb = mkl('rect', { x: r * 0.7, y: r * 0.0, width: r * 0.5, height: r * 1.0, rx: r * 0.25 }, skin);
      const thumbU = mkl('rect', { x: -r * 0.28, y: r * 1.0, width: r * 0.56, height: r * 1.2, rx: r * 0.28 }, skin);
      const idx = mkl('rect', { x: -r * 0.22, y: r * 0.7, width: r * 0.44, height: r * 1.6, rx: r * 0.22 }, skin);
      const els = { palm, fing0: fing[0], fing1: fing[1], fing2: fing[2], thumb, thumbU, idx };
      for (const n in els) { h.o.appendChild(els[n].o); h.f.appendChild(els[n].f); }
      this.handShapes[k] = els;
    }
    if (this.c.riza) {   // kapak kancası: kahverengi sap + gri metal kanca
      this.tool = mk('g'); const rod = mk('line', { x1: 0, y1: -40, x2: 0, y2: 150, stroke: INK, 'stroke-width': 13, 'stroke-linecap': 'round' }), rod2 = mk('line', { x1: 0, y1: -40, x2: 0, y2: 150, stroke: '#7a5232', 'stroke-width': 7, 'stroke-linecap': 'round' });
      const hk = mk('path', { d: 'M 0 150 Q 0 176 22 174', fill: 'none', stroke: INK, 'stroke-width': 13, 'stroke-linecap': 'round' }), hk2 = mk('path', { d: 'M 0 150 Q 0 176 22 174', fill: 'none', stroke: '#b9bec9', 'stroke-width': 7, 'stroke-linecap': 'round' });
      this.tool.append(rod, rod2, hk, hk2); this.parts.hdR.g.appendChild(this.tool);
    }
    if (this.c.kaptan) {   // kalem-tablet
      this.tablet = mk('g'); const t = mk('rect', { x: -16, y: 6, width: 32, height: 46, rx: 4, fill: '#dfe6ef', stroke: INK, 'stroke-width': 3 }); const sc = mk('rect', { x: -11, y: 11, width: 22, height: 32, rx: 2, fill: '#5f8fd1' }); this.tablet.append(t, sc);
      this.parts.hdR.g.appendChild(this.tablet);
    }
  }
  // poz: { x,y (taban), sx (ayna), lean, tilt, yaw, squash, armL:[a,e], armR:[a,e], handL, handR, hipL:[a,k], hipR, expr, talk, blink, sweat, scale, bob, look:[dx,dy], mustachePhase }
  setPose(P) {
    const c = this.c, B = c.body, side = (k) => (k === 'L' ? -1 : 1);
    const lean = (P.lean || 0), sq = P.squash || 0, bob = P.bob || 0;
    const sx = 1 + sq * 0.5, sy = 1 - sq, brth = 1 + 0.02 * Math.sin((P.t || 0) * 2.2);
    this.root.setAttribute('transform', `translate(${(P.x || 0).toFixed(1)} ${(P.y || 0).toFixed(1)}) scale(${(P.scale || 1) * (P.flip ? -1 : 1)} ${(P.scale || 1)})`);
    this.shadow.setAttribute('rx', (B.rx * 1.05 * (1 - Math.min(0.5, (P.air || 0) / 180))).toFixed(1)); this.shadow.setAttribute('opacity', P.noShadow ? 0 : Math.max(0.3, 1 - (P.air || 0) / 120).toFixed(2));
    // figür dönüşü: ayaklardan öne eğilme, squash/breath
    const air = P.air || 0;
    this.fig.setAttribute('transform', `translate(0 ${(-air + bob).toFixed(1)}) rotate(${lean.toFixed(2)} 0 ${c.hipY}) translate(0 ${c.hipY}) scale(${sx.toFixed(3)} ${(sy * brth).toFixed(3)}) translate(0 ${-c.hipY})`);
    // bacaklar: kalça pivotu pelvise gömülü (hipY içinde), diz yayı
    const legs = { L: P.hipL || [0, 0], R: P.hipR || [0, 0] };
    for (const k of ['L', 'R']) {
      const s = side(k), hp = [s * c.hip, c.hipY], [ha, ka] = legs[k];
      const a1 = ha * D2R, a2 = (ha + ka) * D2R;
      const kn = [hp[0] + s * Math.sin(a1) * c.leg[0] * 0 + Math.sin(a1) * c.leg[0], hp[1] + Math.cos(a1) * c.leg[0]];
      const an = [kn[0] + Math.sin(a2) * c.leg[1], kn[1] + Math.cos(a2) * c.leg[1]];
      this.setCap(this.parts['th' + k], hp, kn); this.setCap(this.parts['sn' + k], kn, an);
      this.parts['kn' + k].f.setAttribute('cx', kn[0]); this.parts['kn' + k].f.setAttribute('cy', kn[1]); this.parts['kn' + k].o.setAttribute('cx', kn[0]); this.parts['kn' + k].o.setAttribute('cy', kn[1]);
      const sh = this.parts['shoe' + k], fx = an[0] + s * c.shoeW * 0.25 * (P.flip ? 1 : 1), fy = an[1] + c.shoeW * 0.2;
      for (const e of [sh.o, sh.f]) { e.setAttribute('cx', fx.toFixed(1)); e.setAttribute('cy', fy.toFixed(1)); e.setAttribute('transform', `rotate(${(a2 / D2R * 0.3).toFixed(1)} ${fx.toFixed(1)} ${fy.toFixed(1)})`); }
      this.parts['ft' + k] = [fx, fy + c.shoeW * 0.5];
    }
    // hayvan kuyruğu
    if (this.parts.tail) { const w = Math.sin((P.t || 0) * 10) * 14 * (P.tailAmt ?? 1); const d = `M ${B.rx * 0.5} ${B.cy + B.ry * 0.5} Q ${B.rx * 1.3} ${B.cy + B.ry * 0.4 + w} ${B.rx * 1.2} ${B.cy - B.ry * 0.3 + w}`; for (const e of [this.parts.tail.o, this.parts.tail.f]) { e.setAttribute('d', d); e.setAttribute('fill', 'none'); } this.parts.tail.f.setAttribute('stroke', c.skin); this.parts.tail.f.setAttribute('stroke-width', 12); this.parts.tail.f.setAttribute('stroke-linecap', 'round'); this.parts.tail.o.setAttribute('stroke-width', 12 + OL * 2); this.parts.tail.o.setAttribute('stroke-linecap', 'round'); }
    // kollar: omuz pivotu gövdeye gömülü (omuz yarıçapının %40'ı), dirsek %35 biner
    this.joints = [];
    for (const k of ['L', 'R']) {
      const s = side(k), A = P['arm' + k] || [8, 6], a = A[0] * D2R, e = (A[0] + A[1]) * D2R;
      const sp = [s * c.sh, c.shY], elb = [sp[0] + s * Math.sin(a) * c.arm[0], sp[1] + Math.cos(a) * c.arm[0]], wr = [elb[0] + s * Math.sin(e) * c.arm[1], elb[1] + Math.cos(e) * c.arm[1]];
      if (this.parts['stripes' + k]) this.parts['stripes' + k].forEach((l, i) => { const tt = 0.3 + i * 0.13, px = sp[0] + (elb[0] - sp[0]) * tt, py = sp[1] + (elb[1] - sp[1]) * tt, dx = elb[0] - sp[0], dy = elb[1] - sp[1], n = Math.hypot(dx, dy), nx = -dy / n * c.aw * 0.5, ny = dx / n * c.aw * 0.5; l.setAttribute('x1', (px - nx).toFixed(1)); l.setAttribute('y1', (py - ny).toFixed(1)); l.setAttribute('x2', (px + nx).toFixed(1)); l.setAttribute('y2', (py + ny).toFixed(1)); });
      this.setCap(this.parts['ua' + k], sp, elb); this.setCap(this.parts['fa' + k], elb, wr);
      const eo = this.parts['el' + k]; for (const q of [eo.o, eo.f]) { q.setAttribute('cx', elb[0].toFixed(1)); q.setAttribute('cy', elb[1].toFixed(1)); }
      const cf = this.parts['cuff' + k], ang = Math.atan2(wr[1] - elb[1], wr[0] - elb[0]) / D2R - 90; const cp = [wr[0] - (wr[0] - elb[0]) * 0.05, wr[1] - (wr[1] - elb[1]) * 0.05];
      for (const q of [cf.o, cf.f]) { q.setAttribute('cx', cp[0].toFixed(1)); q.setAttribute('cy', cp[1].toFixed(1)); q.setAttribute('transform', `rotate(${ang.toFixed(1)} ${cp[0].toFixed(1)} ${cp[1].toFixed(1)})`); }
      cf.f.setAttribute('opacity', c.animal ? 0 : 1);
      // el: bileğin içinde (manşet altında), uzuv yönünde
      const hg = this.parts['hd' + k].g; hg.setAttribute('transform', `translate(${wr[0].toFixed(1)} ${wr[1].toFixed(1)}) rotate(${(e / D2R * (s < 0 ? -1 : 1) * -1 * (s < 0 ? -1 : 1) + (s < 0 ? 0 : 0)).toFixed(1)}) rotate(${((s < 0 ? 1 : -1) * 0).toFixed(1)}) translate(0 ${(-c.hand * 0.35).toFixed(1)})`);
      // el yönü: öncül segmentin yönü (aşağıdan döndür). yön açısı: s*sin(e), cos(e) → döndürme = -s*e (derece)
      hg.setAttribute('transform', `translate(${wr[0].toFixed(1)} ${wr[1].toFixed(1)}) rotate(${(-s * e / D2R).toFixed(1)}) translate(0 ${(-c.hand * 0.45).toFixed(1)})`);
      this.showHand(k, P['hand' + k] || 'relaxed', s);
      this.joints.push({ name: 'omuz' + k, parent: 'torso', pt: sp, w: c.aw }, { name: 'dirsek' + k, parent: 'ua' + k, pt: elb, w: c.aw }, { name: 'bilek' + k, parent: 'fa' + k, pt: wr, w: c.aw * 0.9 });
      this.parts['w' + k] = wr;
    }
    if (this.tool) { this.tool.setAttribute('transform', `rotate(${(P.toolRot ?? 24).toFixed(1)} 0 8)`); this.tool.style.display = P.tool === false ? 'none' : ''; }
    if (this.tablet) { this.tablet.setAttribute('transform', `translate(${(c.hand * 0.1).toFixed(1)} ${(c.hand * 0.5).toFixed(1)}) rotate(0)`); this.tablet.style.display = P.tablet === false ? 'none' : ''; }
    // baş + yüz
    const hy = c.headY + (P.headDy || 0), tilt = (P.tilt || 0), yaw = (P.yaw || 0);
    this.head.setAttribute('transform', `translate(${(P.headDx || 0) + yaw * 6} ${hy.toFixed(1)}) rotate(${tilt.toFixed(2)} 0 ${(this.hr * 0.9).toFixed(1)}) scale(${(1 + (P.headPop || 0)).toFixed(3)})`);
    this.face.setAttribute('transform', `translate(${(yaw * this.hr * 0.3).toFixed(1)} ${(P.faceDy || 0).toFixed(1)})`);
    const X = P.expr || EXPR.normal, bl = P.blink || 0, tk = P.talk || 0, F = this.f, hr = this.hr;
    for (const k of ['L', 'R']) {
      const s = side(k), big = X.big, lid = Math.min(1, X.lid + bl), arc = Math.min(1, X.arc);
      F['ew' + k].setAttribute('opacity', big.toFixed(2)); F['ep' + k].setAttribute('r', lerp(this.c.animal ? 11 : 9, 6, big).toFixed(1)); F['ep' + k].setAttribute('opacity', (1 - arc).toFixed(2)); F['ea' + k].setAttribute('opacity', arc.toFixed(2));
      const lh = lid * 44 * (1 - big * 0.8); F['el' + k].setAttribute('height', Math.max(0, lh - 26 + 26).toFixed(1)); F['el' + k].setAttribute('y', -26); F['el' + k].setAttribute('opacity', this.c.animal ? 0 : 1);
      F['el' + k].setAttribute('height', Math.max(0, lh * 0.5).toFixed(1));
      const by = k === 'L' ? X.bly : X.bry, br = k === 'L' ? X.blr : X.brr;
      F['bg' + k].setAttribute('transform', `translate(${s * hr * 0.36} ${(-hr * 0.34 + by - (P.browPunch || 0)).toFixed(1)}) rotate(${(s * br).toFixed(1)})`);
      F['bw' + k].setAttribute('opacity', c.brow ? 1 : 0);
      const lk = P.look || [0, 0]; F['ep' + k].setAttribute('cx', (lk[0] * 6).toFixed(1)); F['ep' + k].setAttribute('cy', (lk[1] * 5).toFixed(1));
    }
    // ağız: bıyığın altında; sm gülümseme, mh yükseklik + konuşma genliği
    const my = hr * (this.c.mustache ? 0.5 : 0.34) + (X.mh > 14 ? 2 : 0), mw = X.mw * (this.c.animal ? 0.7 : 1) * (1 + 0.2 * tk), mh = X.mh + tk * 22 * (X.mh > 20 ? 0.6 : 1);
    const cu = X.sm * 10;
    const d = mh < 5 ? `M ${-mw / 2} ${my - cu * 0.4} Q 0 ${my + cu} ${mw / 2} ${my - cu * 0.4}` : `M ${-mw / 2} ${my - cu * 0.3} Q 0 ${my - mh * 0.2} ${mw / 2} ${my - cu * 0.3} Q ${mw * 0.45} ${my + mh * 1.05} 0 ${my + mh * 1.05} Q ${-mw * 0.45} ${my + mh * 1.05} ${-mw / 2} ${my - cu * 0.3} Z`;
    F.mouth.setAttribute('d', d); F.mouth.setAttribute('fill', mh < 5 ? 'none' : '#7b2a30');
    F.tongue.setAttribute('cx', 0); F.tongue.setAttribute('cy', (my + mh * 0.75).toFixed(1)); F.tongue.setAttribute('opacity', mh > 14 ? 0.9 : 0);
    if (F.must) F.must.setAttribute('transform', `translate(${(Math.sin((P.t || 0) * 5.3) * 1.2 + (P.mustX || 0)).toFixed(2)} ${(tk * 4 + (P.mustY || 0)).toFixed(2)}) rotate(${(P.mustR || 0).toFixed(2)} 0 ${hr * 0.25})`);
    // kulak oynaması (eşek/kedi): ritim
    for (const e of [this.earL, this.earR]) if (e.p || e.els) { const r = (P.earBounce || 0) * 9 * e.s; const tr = `rotate(${r.toFixed(1)} ${e.s * hr * 0.5} ${-hr * 0.7})`; if (e.p) { e.p.f.setAttribute('transform', tr); e.p.o.setAttribute('transform', tr); } if (e.inner) e.inner.setAttribute('transform', tr); }
    // ter damlası
    [...this.sweat.children].forEach((d, i) => { const kk = ((P.t || 0) * 1.3 + i / 3) % 1; d.setAttribute('opacity', P.sweat ? (1 - kk).toFixed(2) : 0); d.setAttribute('transform', `translate(${hr * 0.95 + (i - 1) * 16} ${-hr * 0.5 + kk * hr * 0.9}) scale(${(1 - kk * 0.4).toFixed(2)})`); });
  }
  showHand(k, type, s) {
    const H = this.handShapes[k], r = this.c.hand; const show = (names) => { for (const n in H) { const on = names.includes(n); H[n].o.style.display = on ? '' : 'none'; H[n].f.style.display = on ? '' : 'none'; } };
    const flipX = k === 'R' ? 1 : -1;   // başparmak tarafı: ön elde dışa, arka elde dışa
    if (this.c.animal) { show(['palm']); return; }
    if (type === 'open') show(['palm', 'fing0', 'fing1', 'fing2', 'thumb']);
    else if (type === 'fist') show(['palm', 'thumb']);
    else if (type === 'point') show(['palm', 'idx']);
    else if (type === 'thumb') show(['palm', 'thumbU']);
    else if (type === 'palm') show(['palm', 'fing0', 'fing1', 'fing2']);
    else show(['palm', 'fing1']);
    for (const n of ['thumb']) for (const q of [H[n].o, H[n].f]) q.setAttribute('transform', `scale(${flipX} 1)`);
  }
  // 2D bağlantı testi için eklem noktaları (dünya yerine karakter yerel koordinat)
}

// ---- 2D BAĞLANTI TESTİ: her eklemde (omuz, dirsek, bilek, kalça, diz, ayak bileği, baş-gövde) geometrik ölçüm
// (1) çocuk parçanın pivotu ile ebeveynin bağlantı noktası farkı <= 0.5 px; (2) pivot çevresinde uzuv kalınlığının yarısı yarıçaplı çemberde parça pikselleri (kapsül içinde 8 noktadan >=7);
// (3) pivot ebeveyn parçanın içinde, kenardan en az kalınlığın %20'si kadar içeride (omuz: gövde elipsi, diğerleri kapsül ekseni).
export function connCheck(ch) {
  const c = ch.c, out = []; const pf = ch.parts; const read = (s) => { const f = s.f; return [[+f.getAttribute('x1'), +f.getAttribute('y1')], [+f.getAttribute('x2'), +f.getAttribute('y2')], s.w]; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const inCap = (p, a, b, w) => { const ab = [b[0] - a[0], b[1] - a[1]], l2 = ab[0] ** 2 + ab[1] ** 2 || 1e-9; let t = ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / l2; t = Math.max(0, Math.min(1, t)); return dist(p, [a[0] + ab[0] * t, a[1] + ab[1] * t]) <= w / 2 + 1e-6; };
  const inEll = (p, e) => ((p[0] - e.cx) / e.rx) ** 2 + ((p[1] - e.cy) / e.ry) ** 2 <= 1;
  const B = c.body; const insideTorso = (p, m) => ((p[0] - B.cx) / (B.rx - m)) ** 2 + ((p[1] - B.cy) / (B.ry - m)) ** 2 <= 1;
  const ring = (p, r, ok) => { let n = 0; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (ok([p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r])) n++; } return n >= 7; };
  let checks = 0, viol = 0; const bad = (m) => { viol++; out.push(m); };
  for (const k of ['L', 'R']) {
    const ua = read(pf['ua' + k]), fa = read(pf['fa' + k]), th = read(pf['th' + k]), sn = read(pf['sn' + k]);
    // omuz: üst kol başlangıcı gövde içinde, omuz başlığı yarıçapının %40'ı gömülü
    checks++; if (!insideTorso(ua[0], ua[2] * 0.2)) bad(k + ' omuz gövdeye yeterince gömülü değil');
    checks++; if (dist(ua[1], fa[0]) > 0.5) bad(k + ' dirsek ayrık');
    checks++; if (!ring(ua[1], ua[2] / 2, (q) => inCap(q, ua[0], ua[1], ua[2]) || inCap(q, fa[0], fa[1], fa[2]))) bad(k + ' dirsek boşluk');
    checks++; if (!inCap(ua[1], ua[0], ua[1], ua[2])) bad(k + ' dirsek içinde değil');
    checks++; const wr = pf['w' + k]; if (dist(wr, fa[1]) > 0.5) bad(k + ' bilek ayrık');
    checks++; if (!ring(fa[1], fa[2] / 2, (q) => inCap(q, fa[0], fa[1], fa[2]) || dist(q, wr) <= c.hand * 1.1)) bad(k + ' bilek boşluk');
    // kalça: bacak başlangıcı pelvis (elips) içinde; diz/ayak bileği
    checks++; if (!inEll(th[0], { cx: 0, cy: c.hipY - 6, rx: c.hip * 2.2 + (c.animal ? 4 : 10), ry: 40 })) bad(k + ' kalça pelvis dışında');
    checks++; if (dist(th[1], sn[0]) > 0.5) bad(k + ' diz ayrık');
    checks++; if (!ring(th[1], th[2] / 2, (q) => inCap(q, th[0], th[1], th[2]) || inCap(q, sn[0], sn[1], sn[2]))) bad(k + ' diz boşluk');
    const ft = pf['ft' + k]; checks++; if (!(ft[1] >= sn[1][1] - 1)) bad(k + ' ayak bileği: ayakkabı baldırın içinde değil');
  }
  // baş-gövde: baş merkezi gövde üst kenarına binmiş
  checks++; const hy = c.headY + c.headR * 0.55; if (!(hy >= B.cy - B.ry - 4)) bad('baş-gövde ayrık');
  return { checks, viol, msgs: out };
}

// iki kemikli IK: karakter yerel koordinatında (taban 0,0; +y aşağı) hedefe uzanan [omuz, dirsek-bağıl] açıları (derece); dirsek aşağıda kalır
export function ikArm(c, side, tx, ty) {
  const s = side, sx = s * c.sh, sy = c.shY, l1 = c.arm[0], l2 = c.arm[1]; let vx = s * (tx - sx), vy = ty - sy; let D = Math.hypot(vx, vy); const mx = l1 + l2 - 1, mn = Math.abs(l1 - l2) + 1; const k = Math.min(mx, Math.max(mn, D)) / (D || 1); vx *= k; vy *= k; D = Math.hypot(vx, vy);
  const dir = Math.atan2(vx, vy), al = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D)))), be = Math.acos(Math.max(-1, Math.min(1, (l2 * l2 + D * D - l1 * l1) / (2 * l2 * D))));
  return [(dir - al) / D2R, (al + be) / D2R];
}
