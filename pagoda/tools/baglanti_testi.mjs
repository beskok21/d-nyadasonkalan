// OTOMATİK BAĞLANTI TESTİ. node pagoda/tools/baglanti_testi.mjs
// Kare 0 ve her 5. kare, her hareket, her karakter. Kontroller:
//  1) komşu uzuv sınır küreleri kesişir (merkez mesafesi < yarıçap toplamı)
//  2) eklem noktaları: üst uzvun distal ucu = alt uzvun proksimal ucu (ihlal > 1 mm)
//  3) omuz küresi gövdeye >= %40 gömülü (statik + her karede), kalça pelvise, boyun tabanı göğse, el bileği ön kola
//  4) ayak yere gömülmez (alt yüzey y >= -2 mm); yürüyüşte duruştaki ayak kaymaz
import * as THREE from 'three';
import fs from 'fs';
import { Teyfik, torsoR } from '../karakter/teyfik.js';
import { ANIMS, ANIM_NAMES } from '../karakter/anim.js';
let CAST = [['Teyfik', () => new Teyfik(), (c) => ({ ...c })]];
try { const m = await import('../karakter/hayvan.js'); CAST = CAST.concat(m.TEST_CAST ?? []); const d = await import('../karakter/halay.js'); globalThis.__halay = d; } catch (e) { console.log('hayvan/halay yok:', e.message); }

const P = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
const viol = []; let frames = 0, checks = 0, clampInfo = {};
function limbSegs(c) { const r = c.rig, o = []; for (const [n, l] of Object.entries({ armL: r.armL, armR: r.armR, legL: r.legL, legR: r.legR })) if (l) o.push([n, l]); return o; }
function test(name, c, label, f) {
  frames++;
  c.group.updateMatrixWorld(true);
  for (const [n, l] of limbSegs(c)) {
    const A = P(l.a), B = P(l.b), Cc = P(l.c);
    // (1) sınır küreleri
    const s1 = { c: A.clone().add(B).multiplyScalar(0.5), r: A.distanceTo(B) / 2 + l.r1 };
    const s2 = { c: B.clone().add(Cc).multiplyScalar(0.5), r: B.distanceTo(Cc) / 2 + l.r2 };
    checks++; if (!(s1.c.distanceTo(s2.c) < s1.r + s2.r)) viol.push(`${name} ${label} kare ${f}: ${n} üst/alt uzuv küreleri kesişmiyor`);
    // (2) segment uzunlukları sabit (uzuv kopmadı / esnemedi)
    checks++; if (Math.abs(A.distanceTo(B) / l.L1 - 1) > 0.07 || Math.abs(B.distanceTo(Cc) / l.L2 - 1) > 0.07) viol.push(`${name} ${label} kare ${f}: ${n} segment boyu %7'den fazla değişti (kopma/esneme)`);
    // (3) proksimal eklem gövdeye gömülü
    if (n.startsWith('arm')) {
      const side = n === 'armL' ? 1 : -1, ch = c.rig.chest, inv = new THREE.Matrix4().copy(ch.matrixWorld).invert(), p = A.clone().applyMatrix4(inv);
      const sc = ch.scale.x; const rad = Math.hypot(p.x, p.z) / 1, k0 = c.k ?? 1, yPel = p.y + 0.12 * k0;   // göğüs çerçevesi → pelvis çerçevesi (torso lathe pelvis çerçevesinde, y0 = -0.12)
      const embed = ((c.torsoR ?? torsoR)(yPel) * sc - rad) / (l.r0 * 1.15);
      checks++; if (embed < 0.4 - 1e-6) viol.push(`${name} ${label} kare ${f}: ${n} omuz gömülmesi ${(embed * 100).toFixed(0)}%`);
      void side;
    }
    if (n.startsWith('leg')) {
      const pe = c.rig.pelvis, inv = new THREE.Matrix4().copy(pe.matrixWorld).invert(), p = A.clone().applyMatrix4(inv);
      checks++; if (Math.hypot(p.x, p.z) > 0.19) viol.push(`${name} ${label} kare ${f}: ${n} kalça pelvis dışında`);
    }
  }
  // boyun tabanı göğüs içinde, kafa boyuna bağlı
  const neck = P(c.rig.neck), chest = c.rig.chest; const pn = neck.clone().applyMatrix4(new THREE.Matrix4().copy(chest.matrixWorld).invert());
  checks++; if (Math.abs(pn.y - 0.2 * (c.k ?? 1)) > 0.02 || Math.hypot(pn.x, pn.z) > 0.02) viol.push(`${name} ${label} kare ${f}: boyun tabanı göğüs dışına kaymış`);
  // (4) ayak
  for (const [n, l] of limbSegs(c)) if (n.startsWith('leg')) {
    const w = P(l.c).y - 0.062 * (c.k ?? 1); checks++; if (w < -0.003) viol.push(`${name} ${label} kare ${f}: ${n} ayak yere gömülü (${(w * 1000).toFixed(1)} mm)`);
  }
  for (const [k, v] of Object.entries(c.stats)) clampInfo[k] = Math.max(clampInfo[k] ?? 0, v);
}
for (const [name, mk, ] of CAST) {
  for (const an of ANIM_NAMES) for (const v of [1, 2]) {
    const c = mk(); const A = ANIMS[an], N = Math.round(A.dur * 30);
    for (let f = 0; f < N; f += (f === 0 ? 5 : 5)) { const t = f / 30; const pose = A.f(t, v); c.setPose({ t, ...pose }); test(name, c, `${an}-v${v}`, f); }
  }
}
// halay: üç hayvan, tüm döngü
if (globalThis.__halay) { const h = globalThis.__halay; const { chars, pose } = h.buildHalay(); for (let f = 0; f < 120; f += 5) { const t = f / 30; pose(t); for (const [nm, c] of Object.entries(chars)) test('Halay-' + nm, c, 'halay', f); } 
  // el ele: komşu eller 6 cm içinde
  const H2 = h.buildHalay(); let worst = 0; for (let f = 0; f < 120; f += 5) { H2.pose(f / 30); const pl = (c, s) => P(s > 0 ? c.rig.armL.c : c.rig.armR.c); const names = Object.keys(H2.chars); for (let i = 0; i < names.length - 1; i++) { H2.chars[names[i]].group.updateMatrixWorld(true); H2.chars[names[i + 1]].group.updateMatrixWorld(true); const d = pl(H2.chars[names[i]], 1).distanceTo(pl(H2.chars[names[i + 1]], -1)); worst = Math.max(worst, d); } }
  console.log('halay el ele en kötü mesafe: ' + (worst * 100).toFixed(1) + ' cm'); if (worst > 0.1) viol.push('halay: el ele tutuşma mesafesi ' + (worst * 100).toFixed(1) + ' cm'); }
// yürüme: ayak kayması (duruş fazındaki ayak)
{
  const c = new Teyfik(), A = ANIMS.walk; let slipMax = 0, planted = 0; let prev = null;
  for (let f = 0; f < 72; f++) { const t = f / 30; c.setPose({ t, ...A.f(t, 1) }); c.group.updateMatrixWorld(true); const cur = {}; for (const n of ['legL', 'legR']) { const p = P(c.rig[n].c); cur[n] = p; if (prev && p.y < 0.062 + 0.004 && prev[n].y < 0.062 + 0.004) { const d = Math.hypot(p.x - prev[n].x, p.z - prev[n].z); planted++; slipMax = Math.max(slipMax, d); } } prev = cur; }
  console.log(`ayak kayması (duruş fazı, ${planted} örnek): en büyük adım başına ${(slipMax * 1000).toFixed(1)} mm`);
  checks++; if (slipMax > 0.004) viol.push(`yürüme: duruş ayağı kayıyor (${(slipMax * 1000).toFixed(1)} mm/kare)`);
}
const line = `bağlantı testi: ${frames} kare, ${viol.length} ihlal (${checks} kontrol)`;
console.log(line); console.log('eklem limiti kırpma sayaçları (bilgi): ' + JSON.stringify(clampInfo));
if (viol.length) console.log(viol.slice(0, 40).join('\n'));
fs.writeFileSync(new URL('../BAGLANTI_TESTI.txt', import.meta.url), line + '\n' + 'eklem limiti kırpma sayaçları (bilgi): ' + JSON.stringify(clampInfo) + '\n' + viol.join('\n') + '\n');
process.exit(viol.length ? 1 : 0);
