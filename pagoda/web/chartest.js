// Karakter test sayfası: ?mode=chartest&sheet=pose|walk|gest|face|close
import * as THREE from 'three';
import { Teyfik } from '../karakter/teyfik.js';
import { EXPR } from '../karakter/rig.js';
import { DEG } from '../karakter/rig2.js';

export function buildCharTest(renderer) {
  const sheet = new URLSearchParams(location.search).get('sheet') || 'pose';
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x26324e);
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x4a3a30, 1.6));
  const dl = new THREE.DirectionalLight(0xfff1dc, 2.4); dl.position.set(3, 6, 6); scene.add(dl);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshToonMaterial({ color: 0xa5723f })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const mk = (x, y, pose) => { const c = new Teyfik(); scene.add(c.group); c.setPose({ t: 0.4, pos: [x, y, 0], expr: EXPR.neutral, ...pose }); return c; };
  let cam; const W = 1.9, H = 2 * W * 1920 / 1080;
  cam = new THREE.OrthographicCamera(-W, W, H / 2, -H / 2, 0.1, 50);
  const xs = [-1.35, -0.45, 0.45, 1.35];
  const fk = (...a) => ({ fk: a });
  if (sheet === 'pose') {
    const rows = [[0, 0.1, 'ön/yan/arka/3-4'], [-1.6, 0, ''], [-3.2, 0, '']];
    [{ rotY: 0 }, { rotY: Math.PI / 2 }, { rotY: Math.PI }, { rotY: 0.6 }].forEach((p, i) => mk(xs[i], 1.45, p));
    // yürüme (çevrim 4 kare), koşma
    [0, 0.25, 0.5, 0.75].forEach((u, i) => mk(xs[i], -0.1, { rotY: Math.PI / 2 * 0.9, walkAmt: 1, walkDist: u * 0.52 }));
    [0, 0.25, 0.5, 0.75].forEach((u, i) => mk(xs[i], -1.65, { rotY: Math.PI / 2 * 0.9, walkAmt: 1, gait: 'run', walkDist: u * 0.76, lean: 0.12 }));
    // oturma + bank, işaret, el kaldırma, omuz silkme
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.3), new THREE.MeshToonMaterial({ color: 0x8a5a2e })); bench.position.set(xs[0], -3.2 + 0.245, 0); scene.add(bench);
    for (const sx of [-0.25, 0.25]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.3), bench.material); lg.position.set(xs[0] + sx, -3.2 + 0.12, 0); scene.add(lg); }
    mk(xs[0], -3.2, { rotY: 0.5, sit: 1, armL: fk(0.3, 0.1, 0.5), armR: fk(0.3, 0.1, 0.5), handL: 'relaxed', handR: 'relaxed' });
    mk(xs[1], -3.2, { rotY: 0.3, armL: fk(1.57, 0.1, 0.05), handL: 'point', armR: fk(0, 0.2, 0.3) });
    mk(xs[2], -3.2, { rotY: 0, armL: fk(0, 2.6, 0.1), armR: fk(0, 2.6, 0.1), handL: 'open', handR: 'open', expr: EXPR.surprised });
    mk(xs[3], -3.2, { rotY: -0.3, armL: fk(0.2, 0.9, 1.9), armR: fk(0.2, 0.9, 1.9), handL: 'palmUp', handR: 'palmUp' });
    cam.position.set(0, -0.6, 12); cam.lookAt(0, -0.6, 0);
  } else if (sheet === 'face') {
    const W2 = 1.95, H2 = 2 * W2 * 1920 / 1080; cam = new THREE.OrthographicCamera(-W2, W2, H2 / 2, -H2 / 2, 0.1, 50);
    const names = ['neutral', 'surprised', 'suspicious', 'happy', 'horror', 'curious'];
    names.forEach((n, i) => { const col = i % 2, row = Math.floor(i / 2); mk(-0.95 + col * 1.9, 2.15 - row * 1.0 - 0.2 - 1.4 * 0 - 1.07 * 0.5, { rotY: 0, expr: EXPR[n] }); });
    cam.position.set(0, 1.2, 12); cam.lookAt(0, 1.2, 0); cam.zoom = 1;
  } else if (sheet === 'close') {
    // yakın plan: omuz, dirsek, bilek, kalça, boyun; 6 jest
    const W2 = 0.55, H2 = 2 * W2 * 1920 / 1080; cam = new THREE.OrthographicCamera(-W2, W2, H2 / 2, -H2 / 2, 0.1, 50);
    const g = parseInt(new URLSearchParams(location.search).get('g') || '0');
    const gestures = [
      { armL: fk(0, 2.5, 0.1), armR: fk(0, 2.5, 0.1) },                                   // kollar havada
      { armL: fk(0.4, 0.5, 2.3), handL: 'fist', armR: fk(0.2, 0.2, 0.3), look: [0, 0.2] },   // el çenede
      { armL: fk(0, 0.5, 0.2, 0), armR: fk(0, 0.5, 0.2, 0), expr: EXPR.surprised },         // omuz silkme (omuz yukarı: dış 0.5)
      { armL: fk(1.5, 0.1, 0.05), handL: 'point' },                                         // işaret
      { rotY: 0.9, walkAmt: 1, walkDist: 0.3 },                                             // yürüme
      { armL: fk(0.9, 0.7, 1.9), armR: fk(0.9, 0.7, 1.9) },                                 // sarılma/denge
    ];
    const gs = gestures[g];
    const eN = new URLSearchParams(location.search).get('e');
    const c = mk(0, 0, { rotY: eN ? 0.0 : (g === 4 ? 0.9 : 0.5), ...gs, ...(eN ? { expr: EXPR[eN] } : {}) });
    const focus = [new THREE.Vector3(0.19, 0.78, 0), new THREE.Vector3(0.0, 0.42, 0), new THREE.Vector3(0, 0.9, 0)];
    const idx = parseInt(new URLSearchParams(location.search).get('f') || '0');
    const f = [() => c.rig.armL.a, () => c.rig.armL.b, () => c.rig.armL.c, () => c.rig.pelvis, () => c.rig.neck, () => c.rig.head][idx]();
    cam.zoom = idx === 5 ? 1.5 : 2.6;
    const p = new THREE.Vector3(); f.getWorldPosition(p);
    cam.position.set(p.x, p.y, 8); cam.lookAt(p.x, p.y, 0);
    void focus;
  }
  cam.updateProjectionMatrix();
  return { scene, camera: cam };
}
