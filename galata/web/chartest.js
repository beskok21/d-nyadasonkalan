// Teyfik test sheet for this video (portrait): front, side, back, 3/4, walk, props-free; ?cam=face -> 5 expressions.
import * as THREE from 'three';
import { Teyfik } from '/pisa/karakter/teyfik.js';
import { EXPR, mixExpr } from '/pisa/karakter/rig.js';
export function buildCharTest(renderer) {
  const faceMode = new URLSearchParams(location.search).get('cam') === 'face';
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xdedede);
  const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(3, 6, 5);
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0x999999, 1.4));
  const add = (x, y, z, pose) => { const c = new Teyfik(); c.setPose({ t: 1, pos: [x, y, z], ...pose }); scene.add(c.group); return c; };
  const asp = 1080 / 1920;
  if (faceMode) {
    const E = [['curious', EXPR.curious], ['surprised', EXPR.surprised], ['squeezed', mixExpr([['troubled', 0.55], ['horror', 0.45]])], ['uncomfortable', EXPR.troubled], ['relieved', mixExpr([['understood', 0.5], ['happy', 0.5]])]];
    E.forEach(([n, e], i) => { const r = Math.floor(i / 2), c = i % 2; add(-0.36 + c * 0.72, -0.62 * r - 0.0, 0.25 * r, { expr: e, blink: 0 }); });
    const cam = new THREE.PerspectiveCamera(20, asp, 0.1, 100); cam.position.set(0, 0.6, 6.5); cam.lookAt(0, 0.3, 0);
    return { scene, camera: cam };
  }
  add(-0.75, 0.8, 0, { rotY: 0 }); add(0.0, 0.8, 0, { rotY: Math.PI / 2 }); add(0.75, 0.8, 0, { rotY: Math.PI });
  add(-0.55, -0.8, 0, { rotY: -Math.PI / 4 }); add(0.45, -0.8, 0, { rotY: Math.PI / 2 - 0.25, walk: 1.2, walkAmt: 1 });
  const cam = new THREE.PerspectiveCamera(30, asp, 0.1, 100); cam.position.set(0, 0.8, 7.2); cam.lookAt(0, 0.75, 0);
  return { scene, camera: cam };
}
