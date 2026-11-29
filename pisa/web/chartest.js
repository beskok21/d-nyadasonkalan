// Character test sheet. ?cam=face shows the 8 expression close-ups, otherwise the body sheet.
import * as THREE from 'three';
import { Teyfik } from '../karakter/teyfik.js';
import { Engineer } from '../karakter/engineer.js';
import { EXPR, part } from '../karakter/rig.js';

export function buildCharTest(renderer) {
  const faceMode = new URLSearchParams(location.search).get('cam') === 'face';
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xdedede);
  const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(3, 6, 5);
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x999999, 1.4));
  const mk = (geo, col, x, y, z) => { const m = part(geo, col); m.position.set(x, y, z); return m; };
  const add = (c, x, y, pose) => { c.setPose({ t: 1, pos: [x, y, 0], ...pose }); scene.add(c.group); return c; };
  const asp = innerWidth / innerHeight;
  if (faceMode) {
    const names = ['neutral', 'surprised', 'suspicious', 'happy', 'troubled', 'curious', 'understood', 'horror'];
    names.forEach((n, i) => { const c = add(new Teyfik(), -1.35 + (i % 4) * 0.9, i < 4 ? 0 : -0.7, { expr: EXPR[n], blink: 0, talk: n === 'happy' ? 0.5 : 0 }); c.group.position.z = i < 4 ? 0 : 0.6; });
    const cam = new THREE.PerspectiveCamera(12, asp, 0.1, 100); cam.position.set(0, 0.72, 9.5); cam.lookAt(0, 0.72, 0);
    return { scene, camera: cam };
  }
  const y1 = 1.55, y2 = -0.15;
  add(new Teyfik(), -2.6, y1, { rotY: 0 });
  add(new Teyfik(), -1.3, y1, { rotY: Math.PI });
  add(new Teyfik(), 0, y1, { rotY: Math.PI / 2 });
  add(new Teyfik(), 1.3, y1, { rotY: -Math.PI / 4 });
  add(new Engineer(), 2.6, y1, { rotY: -0.25 });
  add(new Teyfik(), -3.9, y2, { rotY: Math.PI / 2 - 0.25, walk: 1.2, walkAmt: 1 });
  const bench = new THREE.Group();
  bench.add(mk(new THREE.BoxGeometry(0.8, 0.05, 0.34), 0xa8743e, 0, 0.43, -0.02));
  for (const x of [-0.35, 0.35]) bench.add(mk(new THREE.BoxGeometry(0.05, 0.43, 0.25), 0x8a5a2e, x, 0.21, -0.02));
  bench.add(mk(new THREE.BoxGeometry(0.8, 0.25, 0.04), 0xa8743e, 0, 0.68, -0.2));
  bench.position.set(-2.4, y2, 0); scene.add(bench);
  add(new Teyfik(), -2.4, y2, { rotY: 0, sit: 1, armL: [0.55, 0.05, 0.7], armR: [0.55, 0.05, 0.7], pos: [-2.4, y2, 0.02] });
  for (let k = 0; k < 4; k++) scene.add(mk(new THREE.BoxGeometry(0.3, 0.14 * (k + 1), 0.7), 0xcdbfa6, -1.3 + k * 0.3, y2 + 0.07 * (k + 1), 0));
  add(new Teyfik(), -0.1, y2, { rotY: Math.PI / 2, pos: [-0.85, y2 + 0.28, 0], legL: [0.75, 1.15], legR: [-0.1, 0.2], lean: 0.18, armL: [0.4, 0.1, 0.4], armR: [-0.3, 0.1, 0.3] });
  add(new Teyfik(), 0.8, y2, { rotY: 0.45, armL: [1.5, 0.25, 0.05], expr: EXPR.curious });
  add(new Teyfik(), 2.2, y2, { armL: [0.2, 1.1, 1.9], armR: [0.2, 1.1, 1.9], expr: EXPR.troubled, nod: -0.1 });
  add(new Teyfik(), 3.6, y2, { hop: 0.12, squash: -0.04, armL: [0.2, 1.6, 0.1], armR: [0.2, 1.6, 0.1], expr: EXPR.happy });
  const cam = new THREE.PerspectiveCamera(30, asp, 0.1, 100); cam.position.set(0, 1.0, 13.4); cam.lookAt(0, 0.9, 0);
  return { scene, camera: cam };
}
