// Animasyon kütüphanesi demosu (video): tüm hareketler, 2 varyasyon. ?mode=animdemo   window.__renderAt(t)
import * as THREE from 'three';
import { Teyfik } from '../karakter/teyfik.js';
import { ANIMS, ANIM_NAMES } from '../karakter/anim.js';
import { buildHalay, BEAT } from '../karakter/halay.js';
import { mixExpr } from '../karakter/rig.js';
const TR = { idle: 'DURMA', walk: 'YÜRÜME', run: 'KOŞMA', point: 'İŞARET ETME', surprise: 'ŞAŞIRMA', think: 'DÜŞÜNME', shrug: 'OMUZ SİLKME', clap: 'EL ÇIRPMA', lookup: 'YUKARI BAKMA', measure: 'ÖLÇÜ ALMA', recoil: 'GERİ ÇEKİLME', peek: 'EĞİLİP BAKMA', bigshow: 'BÜYÜKLÜK GÖSTERME', joy: 'SEVİNÇ ZIPLAMASI', raise: 'EL KALDIRMA', flex: 'KOL BÜKME', swing: 'ZIT YÖNE SALLANMA' };
const ORDER = ['idle', 'walk', 'run', 'point', 'surprise', 'think', 'shrug', 'clap', 'lookup', 'measure', 'recoil', 'peek', 'bigshow', 'joy', 'raise', 'flex', 'swing'];
export function startAnimDemo(renderer) {
  const W = 1080, H = 1920, scene = new THREE.Scene(); scene.background = new THREE.Color(0x26324e);
  const cam = new THREE.PerspectiveCamera(35, W / H, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x6a5040, 1.5));
  const dl = new THREE.DirectionalLight(0xfff1dc, 2.6); dl.position.set(3, 6, 4); dl.castShadow = true; dl.shadow.mapSize.set(2048, 2048);
  Object.assign(dl.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 }); scene.add(dl); scene.add(dl.target);
  const tex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#b4814a'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#a5723f'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 128, 512, 64); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 40); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 200), new THREE.MeshToonMaterial({ map: tex })); floor.rotation.x = -Math.PI / 2; floor.position.z = 80; floor.receiveShadow = true; scene.add(floor);
  const tey = new Teyfik(); scene.add(tey.group);
  const hal = buildHalay(); hal.group.position.set(0, 0, -60); scene.add(hal.group);
  // program
  const prog = []; let T = 0;
  for (const v of [1, 2]) for (const n of ORDER) { const d = ANIMS[n].dur + 0.25; prog.push({ n, v, t0: T, d }); T += d; }
  prog.push({ n: 'halay', v: 1, t0: T, d: 5 }); T += 5;
  const total = T;
  const chip = document.getElementById('chip'); document.getElementById('sig').style.display = 'none'; document.getElementById('sub').style.display = 'none';
  const dur = total;
  window.__total = dur;
  window.__renderAt = (t) => {
    const seg = prog.find((p) => t >= p.t0 && t < p.t0 + p.d) ?? prog[prog.length - 1];
    const lt = Math.min(t - seg.t0, seg.d);
    if (seg.n === 'halay') {
      hal.group.position.set(0, 0, 0); tey.group.position.set(0, -50, 0);
      hal.pose(lt);
      cam.position.set(0.0, 0.9, 3.6); cam.lookAt(0, 0.55, 0); dl.target.position.set(0, 0, 0);
      chip.textContent = 'HALAY: KEDİ · EŞEK · KÖPEK'; 
    } else {
      hal.group.position.set(0, 0, -60);
      const A = ANIMS[seg.n]; const p = A.f(Math.min(lt, A.dur), seg.v);
      tey.setPose({ t: lt, ...p });
      const cp = p.pos ?? [0, 0, 0];
      cam.position.set(cp[0] + 2.1, 1.15, cp[2] + 3.1); cam.lookAt(cp[0], 0.72, cp[2] + (seg.n === 'run' ? 0.2 : 0));
      dl.target.position.set(cp[0], 0, cp[2]); dl.position.set(cp[0] + 3, 6, cp[2] + 4);
      chip.textContent = TR[seg.n] + ' · ' + seg.v + '/2';
    }
    chip.style.setProperty('--o', 1); chip.style.setProperty('--c', '#ffd23f');
    renderer.render(scene, cam);
  };
  window.__ready = true;
}
void mixExpr; void BEAT; void ANIM_NAMES;
