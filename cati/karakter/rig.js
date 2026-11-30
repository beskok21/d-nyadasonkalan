// Shared low-poly toon helpers for Kodlu Masal characters (Teyfik and side characters).
// Units: metres, +Y up, characters face +Z. No skinning: hierarchical groups with pivots.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const ramp = (() => {
  const d = new Uint8Array([120, 120, 120, 255, 255, 255, 255, 255]);   // 2-step toon ramp
  const t = new THREE.DataTexture(d, 2, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
})();
export const TOON_RAMP = ramp;

const matCache = new Map();
export function toon(hex, opts = {}) {
  const k = hex + JSON.stringify(opts);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshToonMaterial({ color: hex, gradientMap: ramp, ...opts }));
  return matCache.get(k);
}

/** Faceted normals: every triangle flat, the low-poly look of the reference. */
export function facet(g) {
  const n = g.index ? g.toNonIndexed() : g.clone();
  n.computeVertexNormals();
  return n;
}

const outlineMats = new Map();
function outlineMat(w) {
  const k = w.toFixed(5);
  if (!outlineMats.has(k)) {
    const m = new THREE.MeshBasicMaterial({ color: 0x17120d, side: THREE.BackSide });
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${k};`); };
    m.customProgramCacheKey = () => 'outline' + k;
    outlineMats.set(k, m);
  }
  return outlineMats.get(k);
}

/** Attach an inverted-hull outline (object-space width w) to a mesh. */
export function addOutline(mesh, geo, w = 0.011) {
  const g2 = geo.clone();
  for (const a of ['uv', 'normal', 'uv1', 'uv2', 'color']) if (g2.getAttribute(a)) g2.deleteAttribute(a);
  const sm = mergeVertices(g2, 1e-4);
  sm.computeVertexNormals();
  const o = new THREE.Mesh(sm, outlineMat(w));
  o.castShadow = false; o.receiveShadow = false; o.userData.outline = true;
  mesh.add(o);
  return mesh;
}

/** Mesh with faceted toon shading plus an inverted-hull outline. */
export function part(geo, hex, { outline = true, cast = true, ow = 0.011, flat = true } = {}) {
  const m = new THREE.Mesh(flat ? facet(geo) : geo, toon(hex));
  m.castShadow = cast; m.receiveShadow = true;
  if (outline) addOutline(m, geo, ow);
  return m;
}

export function pivot(x = 0, y = 0, z = 0, name = '') {
  const g = new THREE.Group(); g.position.set(x, y, z); g.name = name; return g;
}

// ---------------- animation helpers (pure functions of time: frame-exact for recording)
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const inOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const outBack = (x, c = 1.9) => { x = clamp(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
// anticipation -> overshoot -> settle in one curve
export const antic = (x) => { x = clamp(x); if (x < 0.18) return -0.12 * Math.sin((x / 0.18) * Math.PI); return outBack((x - 0.18) / 0.82, 1.6); };
const EASE = { io: inOut, s: smooth, back: outBack, antic, lin: (x) => clamp(x), step: (x) => (x >= 1 ? 1 : 0) };

/**
 * Keyframe track: [[t, value, ease?], ...]. value may be a number or an array.
 * The ease named on a key shapes the segment that ENDS at that key.
 */
export function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e = 'io'] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const k = EASE[e]((t - t0) / Math.max(t1 - t0, 1e-6));
      if (Array.isArray(v0)) return v0.map((a, j) => a + (v1[j] - a) * k);
      return v0 + (v1 - v0) * k;
    }
  }
  return keys[keys.length - 1][1];
}

// deterministic pseudo-random blink times
export function blinkAmount(t, seed = 1) {
  let s = 0.9 + (seed % 7) * 0.13;
  let at = s;
  while (at < t + 1) {
    const d = t - at;
    if (d >= 0 && d < 0.14) return Math.sin((d / 0.14) * Math.PI);
    at += 2.0 + ((Math.sin(at * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1 * 2.0;
  }
  return 0;
}

// expression presets (blended by weight). Fields drive brows, eyes and mouth.
export const EXPR = {
  neutral:    { browUp: 0, browTilt: 0, browAsym: 0, wide: 0, squint: 0, mouth: 0, smile: 0, headTilt: 0, headBack: 0 },
  surprised:  { browUp: 1, browTilt: 0, browAsym: 0, wide: 1, squint: 0, mouth: 0.8, smile: 0, headTilt: 0, headBack: 0.12 },
  suspicious: { browUp: 0.2, browTilt: 0.3, browAsym: 1, wide: 0, squint: 0.55, mouth: 0, smile: -0.2, headTilt: 0.1, headBack: 0 },
  happy:      { browUp: 0.35, browTilt: 0, browAsym: 0, wide: 0, squint: 0.35, mouth: 0.35, smile: 1, headTilt: 0, headBack: 0.05 },
  troubled:   { browUp: 0.2, browTilt: -1, browAsym: 0, wide: 0, squint: 0.15, mouth: 0.15, smile: -0.6, headTilt: -0.08, headBack: 0 },
  curious:    { browUp: 0.5, browTilt: 0.5, browAsym: 0.4, wide: 0.25, squint: 0, mouth: 0.1, smile: 0, headTilt: 0.28, headBack: 0 },
  understood: { browUp: -0.1, browTilt: 0.2, browAsym: 0, wide: 0, squint: 0.25, mouth: 0, smile: 0.4, headTilt: 0, headBack: -0.05 },
  horror:     { browUp: 1.3, browTilt: -0.6, browAsym: 0, wide: 1.4, squint: 0, mouth: 1.35, smile: -0.3, headTilt: 0, headBack: 0.25 },
};
export function mixExpr(list) {   // list: [[name, weight], ...]
  const o = { ...EXPR.neutral };
  let tot = 0;
  for (const [, w] of list) tot += w;
  for (const k of Object.keys(o)) o[k] = list.reduce((s, [n, w]) => s + EXPR[n][k] * w, 0) / Math.max(tot, 1e-6);
  return o;
}
/** Expression track: [[t, name], ...] crossfading over `fade` seconds. */
export function exprAt(keys, t, fade = 0.18) {
  let cur = keys[0][1], prev = keys[0][1], t0 = -9;
  for (const [kt, n] of keys) if (t >= kt) { prev = cur; cur = n; t0 = kt; }
  const k = smooth((t - t0) / fade);
  return mixExpr([[prev, 1 - k], [cur, k]]);
}

/** Mouth openness from word timings: open during words, wider on stressed (long) words. */
export function talkAt(words, t) {
  for (const w of words) {
    if (t >= w.s - 0.03 && t <= w.e) {
      const dur = Math.max(w.e - w.s, 0.08), p = (t - w.s) / dur;
      const syl = Math.max(1, Math.round(dur / 0.16));
      return (0.45 + 0.55 * Math.abs(Math.sin(p * syl * Math.PI))) * (dur > 0.45 ? 1.15 : 1);
    }
  }
  return 0;
}
