import * as THREE from 'three';
const params = new URLSearchParams(location.search);
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, stencil: false });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false);
renderer.localClippingEnabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const { startFilm } = await import('./film.js');
startFilm(renderer, params);
