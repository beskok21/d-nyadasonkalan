// Yürüyen merdiven hız çizelgesi (m/s). Hem film.js hem tools/ticks.mjs (SFX "tık-tık") aynı tabloyu kullanır.
export function speedKeys(S, E) {
  return [[0, 0.9], [S(3), 0.9], [S(5) - 0.05, 0.9], [S(5) + 0.35, 0.32], [E(6) - 0.2, 0.32], [E(6) + 0.2, 0.9], [S(8) - 0.05, 0.9], [S(8) + 0.35, 0.3], [E(8) - 0.1, 0.3], [S(9) + 0.05, 1.0],
    [S(9) + 0.6, 5.2], [S(9) + 3.0, 5.2], [E(9) - 0.2, 1.0], [E(9) + 0.4, 0.9], [60, 0.9]];
}
export function buildPhase(keys, dt = 1 / 240, tmax = 40) {
  const n = Math.ceil(tmax / dt) + 1, ph = new Float64Array(n); let t = 0;
  const sp = (tt) => { if (tt <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (tt <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; const k = (tt - a) / Math.max(b - a, 1e-6); return va + (vb - va) * k * k * (3 - 2 * k); } return keys[keys.length - 1][1]; };
  for (let i = 1; i < n; i++) { t = i * dt; ph[i] = ph[i - 1] + sp(t - dt / 2) * dt; }
  return (tt) => { const f = Math.max(0, Math.min(tt, tmax)) / dt, i = Math.min(Math.floor(f), n - 2), k = f - i; return ph[i] + (ph[i + 1] - ph[i]) * k; };
}
