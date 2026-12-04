import * as THREE from 'three';
const params = new URLSearchParams(location.search);
const mode = params.get('mode') || 'film';
const canvas = document.getElementById('gl');
canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, stencil: false });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
if (mode === 'chartest') {
  document.getElementById('ov').style.display = 'none';
  const { buildCharTest } = await import('./chartest.js');
  const { scene, camera } = buildCharTest(renderer);
  renderer.render(scene, camera); window.__ready = true;
} else if (mode === 'animdemo') {
  const { startAnimDemo } = await import('./animdemo.js');
  startAnimDemo(renderer, params);
} else {
  const { startFilm } = await import('./film.js');
  startFilm(renderer, params);
}
