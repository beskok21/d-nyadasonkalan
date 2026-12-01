// Karakter test sayfası: ?mode=chartest&sheet=pose|face
import * as THREE from 'three';
import { Teyfik } from '../karakter/teyfik.js';
import { Usta } from '../karakter/usta.js';
import { EXPR, mixExpr } from '../karakter/rig.js';

export function buildCharTest(renderer) {
  const sheet = new URLSearchParams(location.search).get('sheet') || 'pose';
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x26324e);
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x4a3a30, 1.6));
  const dl = new THREE.DirectionalLight(0xfff1dc, 2.4); dl.position.set(3, 6, 6); scene.add(dl);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshToonMaterial({ color: 0xa5723f })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const mk = (C, x, y, pose) => { const c = new C(); c.group.position.set(x, y, 0); scene.add(c.group); c.setPose({ t: 0.4, pos: [x, y, 0], ...pose }); return c; };
  let cam;
  if (sheet === 'pose') {
    const W = 3.6, H = W * 1920 / 1080; cam = new THREE.OrthographicCamera(-W, W, H / 2, -H / 2, 0.1, 50);
    const xs = [-1.9, -0.65, 0.65, 1.9];
    const poses = [{ rotY: 0 }, { rotY: Math.PI / 2 }, { rotY: Math.PI }, { rotY: 0.5, walk: 1.3, walkAmt: 1 }];
    for (const [r, C, y] of [[0, Teyfik, 1.5], [1, Usta, -0.5]]) poses.forEach((p, i) => mk(C, xs[i], y, { ...p, expr: EXPR.neutral }));
    // oturma (bacaklar ve ayakkabılar görünür) ve işaret
    mk(Teyfik, -1.9, -2.5, { rotY: 0.4, sit: 1, expr: EXPR.happy }); mk(Teyfik, -0.65, -2.5, { rotY: 0.2, armL: [1.7, 0.1, 0.2], expr: EXPR.curious });
    mk(Usta, 0.65, -2.5, { rotY: 0.2, armL: [1.7, 0.1, 0.2], expr: EXPR.suspicious }); mk(Usta, 1.9, -2.5, { rotY: -0.3, armR: [1.4, 0.2, 0.4], expr: EXPR.happy });
    cam.position.set(0, -0.2, 12); cam.lookAt(0, -0.2, 0);
  } else {
    const W = 1.95, H = W * 1920 / 1080; cam = new THREE.OrthographicCamera(-W, W, H / 2, -H / 2, 0.1, 50);
    const names = ['neutral', 'surprised', 'suspicious', 'happy', 'horror'];
    names.forEach((n, i) => { const x = -1.7 + (i % 3) * 1.7 + (i > 2 ? 0.85 : 0), y0 = i > 2 ? -0.1 : 1.7; });
    const place = (C, hy, base) => names.forEach((n, i) => { const col = i % 3, row = Math.floor(i / 3); const x = (col - 1) * 1.2 + (row ? 0.6 * (i === 3 ? -1 : 1) : 0); const y = base - row * 1.1; mk(C, x, y - hy, { rotY: 0, expr: EXPR[n], talk: n === 'surprised' ? 0 : 0 }); });
    place(Teyfik, 1.07, 3.0); place(Usta, 0.95, 0.8);
    cam.position.set(0, 1.4, 12); cam.lookAt(0, 1.4, 0); cam.zoom = 1.0;
  }
  cam.updateProjectionMatrix();
  return { scene, camera: cam };
}
