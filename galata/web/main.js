import * as THREE from 'three';
const params = new URLSearchParams(location.search);
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, stencil: false });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
if (params.get('mode') === 'chartest') {
  document.getElementById('ov').style.display = 'none';
  const { buildCharTest } = await import('/galata/web/chartest.js');
  const { scene, camera } = buildCharTest(renderer);
  renderer.render(scene, camera); window.__ready = true;
} else {
  const { startFilm } = await import('./film.js');
  startFilm(renderer, params);
}
