// Karakter test sayfası (Teyfik + Bekir): ?mode=chartest&view=front|side|back|q|walk|gest|face&c=T|B
import * as THREE from 'three';
import { Teyfik } from '../../pagoda/karakter/teyfik.js';
import { Bekir } from '../karakter/bekir.js';
import { EXPR } from '../../pagoda/karakter/rig.js';

export function buildCharTest() {
  const q = new URLSearchParams(location.search), view = q.get('view') || 'front', who = q.get('c') || 'TB';
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x26324e);
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x4a3a30, 1.6));
  const dl = new THREE.DirectionalLight(0xfff1dc, 2.4); dl.position.set(3, 6, 6); scene.add(dl);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshToonMaterial({ color: 0xa5723f })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const W = 1.5, H = 2 * W * 1920 / 1080, cam = new THREE.OrthographicCamera(-W, W, H / 2, -H / 2, 0.1, 50);
  const ry = { front: 0, side: Math.PI / 2, back: Math.PI, q: 0.7, walk: 1.1, gest: 0.3, face: 0 }[view];
  const fk = (...a) => ({ fk: a });
  const poses = {
    front: {}, side: {}, back: {}, q: {}, walk: { walkAmt: 1, walkDist: 0.18 },
    gest: { armL: fk(1.5, 0.1, 0.05), handL: 'point', armR: fk(0.5, 0.6, 1.2), handR: 'open' }, face: {},
  }[view];
  const items = [];
  if (who.includes('T')) items.push(new Teyfik());
  if (who.includes('B')) items.push(new Bekir());
  items.forEach((c, i) => { scene.add(c.group); const x = items.length === 1 ? 0 : (i === 0 ? -0.62 : 0.55); c.setPose({ t: 0.4, pos: [x, 0, 0], rotY: ry, expr: view === 'face' ? EXPR.neutral : EXPR.neutral, look: [0, c instanceof Bekir ? 0.12 : 0], lean: c instanceof Bekir && view !== 'back' ? 0.14 : 0, ...poses }); });
  const zoom = parseFloat(q.get('z') || '1'), cy = parseFloat(q.get('cy') || '1.0');
  cam.zoom = zoom; cam.position.set(0, cy, 12); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix();
  return { scene, camera: cam };
}
