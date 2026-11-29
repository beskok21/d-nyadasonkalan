// "Her hapşırık öncekinden 100 kat güçlü": one continuous seaside town + a space scene.
// Everything is a pure function of the shock-wave radius R and time, so every frame is reproducible.
import * as THREE from 'three';
import { part, toon, clamp, smooth } from '../karakter/rig.js';

export const rnd = (() => { let s = 98765; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })();
const mat = (hex) => toon(hex);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _l = new THREE.Matrix4(), _c = new THREE.Color(), _e = new THREE.Euler();
const _ax = new THREE.Vector3(), _q0 = new THREE.Quaternion(), _qt = new THREE.Quaternion();

// ---------------------------------------------------------------- swarm of instances, knocked over / blown off by R
export class Swarm {
  constructor(parts, items, { cast = false, sway = 0 } = {}) {
    this.items = items; this.sway = sway; this.group = new THREE.Group(); this.meshes = [];
    for (const [geo, material] of parts) {
      const im = new THREE.InstancedMesh(geo, material, items.length); im.castShadow = cast; im.receiveShadow = false; im.frustumCulled = false; this.group.add(im); this.meshes.push(im);
    }
    items.forEach((it, i) => { it.d = it.d ?? (Math.hypot(it.x, it.z) + 1e-3); const col = Array.isArray(it.col) ? it.col : [it.col ?? 0xffffff]; this.meshes.forEach((im, k) => im.setColorAt(i, _c.set(col[k] ?? col[0]))); });
    this.meshes.forEach((im) => { if (im.instanceColor) im.instanceColor.needsUpdate = true; });
    this.last = '';
  }
  update(R, t = 0, shown = 1e9) {
    const key = this.sway ? 'x' + t : Math.round(R * 10) + '_' + shown; if (key === this.last) return; this.last = key;
    const items = this.items;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const vis = i < shown ? 1 : 0;
      const w = it.d * 0.1 + 6, p = clamp((R - it.d) / w);
      const out = p * p * it.d * 0.22, lift = p > 0.25 ? (p - 0.25) * (p - 0.25) * (30 + it.d * 0.2) : 0;
      const dx = it.x / it.d, dz = it.z / it.d;
      const tilt = Math.min(1.35, 1.6 * p) + (this.sway ? this.sway * Math.sin(t * 1.7 + it.ph) : 0);
      const sc = vis * (1 - smooth((p - 0.6) / 0.4));
      _p.set(it.x + dx * out, (it.y0 || 0) + lift, it.z + dz * out);
      _e.set(0, it.ry, 0); _q0.setFromEuler(_e);
      _ax.set(dz, 0, -dx); _qt.setFromAxisAngle(_ax, tilt); _q.copy(_qt).multiply(_q0);
      const k = Math.max(sc, 1e-4); _s.set(it.s * k, (it.sy ?? it.s) * k, it.s * k);
      _m.compose(_p, _q, _s);
      this.meshes.forEach((im) => { _l.copy(_m); im.setMatrixAt(i, _l); });
    }
    this.meshes.forEach((im) => { im.instanceMatrix.needsUpdate = true; });
  }
}

function ring(n, r0, r1, { road = 0, zMin = -1e9, zMax = 1e9, aMin = 0, aMax = Math.PI * 2 } = {}) {
  const out = []; let g = 0;
  while (out.length < n && g++ < n * 40) {
    const a = aMin + rnd() * (aMax - aMin), r = Math.sqrt(r0 * r0 + rnd() * (r1 * r1 - r0 * r0));
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (z < zMin || z > zMax) continue; if (road && z > 0 && Math.abs(x) < road) continue;
    out.push({ x, z, ry: rnd() * Math.PI * 2, ph: rnd() * 6.28 });
  }
  return out;
}
const PAL = [0xf3ddb0, 0xeccb92, 0xe2ae86, 0xefc2a8, 0xcfdcb0, 0xbfd6e6, 0xf6e8c8];
const ROOF = [0xc2573b, 0xa94b3c, 0x8e4c3c, 0xb9633d];

// ---------------------------------------------------------------- ocean shader (waves, fresnel, foam, channel for the split)
function oceanMaterial(sunDir, fogC) {
  return new THREE.ShaderMaterial({
    transparent: false, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uSplit: { value: 0 }, uSun: { value: sunDir.clone() }, uFog: { value: fogC.clone() }, uFogD: { value: 0.0004 }, uDeep: { value: new THREE.Color(0x0a6f93) }, uShallow: { value: new THREE.Color(0x3fcfc6) }, uSky: { value: new THREE.Color(0xffd6a8) } },
    vertexShader: `uniform float uT; uniform float uSplit; varying vec3 vW; varying float vH; varying float vFoam;
      float wave(vec2 p){ return 0.9*sin(p.x*0.045+uT*0.9)+0.7*sin(p.y*0.06-uT*1.1+1.3)+0.4*sin((p.x+p.y)*0.11+uT*1.7); }
      void main(){ vec3 pos = position; vec4 w0 = modelMatrix*vec4(pos,1.0); float h = wave(w0.xz);
        float d = abs(w0.x); float W = 330.0*uSplit; float inCh = smoothstep(W+40.0, W-60.0, d)*step(w0.z, -40.0)*smoothstep(-40.0,-160.0,w0.z);
        float wall = exp(-pow((d-W-36.0)/46.0,2.0))*150.0*uSplit*step(w0.z,-40.0)*smoothstep(-40.0,-160.0,w0.z);
        h = h*(1.0-inCh) - 62.0*inCh + wall; vFoam = clamp(smoothstep(0.82,1.0,wall/150.0)*1.2 + (1.0-inCh)*smoothstep(1.25,1.9,wave(w0.xz))*0.6,0.0,1.0);
        pos.z += 0.0; vec4 w = modelMatrix*vec4(pos.x,pos.y,pos.z,1.0); w.y += h; vW = w.xyz; vH = h; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uSun; uniform vec3 uFog; uniform float uFogD; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; uniform float uT; varying vec3 vW; varying float vH; varying float vFoam;
      void main(){ vec3 V = normalize(cameraPosition - vW); vec3 N = normalize(vec3(-0.18*cos(vW.x*0.045+uT*0.9)-0.05*cos((vW.x+vW.z)*0.11+uT*1.7), 1.0, -0.18*cos(vW.z*0.06-uT*1.1+1.3)-0.05*cos((vW.x+vW.z)*0.11+uT*1.7)));
        float f = pow(1.0-clamp(dot(N,V),0.0,1.0), 3.0); float hh = 0.9*sin(vW.x*0.045+uT*0.9)+0.7*sin(vW.z*0.06-uT*1.1+1.3)+0.4*sin((vW.x+vW.z)*0.11+uT*1.7); vec3 base = mix(uDeep, uShallow, clamp(0.5+hh*0.2,0.0,1.0)); base = mix(base, uDeep*0.8, clamp(vH/120.0,0.0,0.8)); base = mix(base, vec3(0.45,0.36,0.25), clamp(-vH/50.0,0.0,0.8)*step(vH,-30.0));
        vec3 R = reflect(-V, N); float sp = pow(max(dot(R, normalize(uSun)),0.0), 90.0);
        vec3 col = mix(base, uSky, f*0.8) + sp*vec3(1.0,0.85,0.6)*1.4; col = mix(col, vec3(1.0), vFoam*0.85);
        
        float dist = length(cameraPosition - vW); float fg = 1.0-exp(-pow(dist*uFogD,2.0)); gl_FragColor = vec4(mix(col, uFog, fg), 1.0); }` });
}

// ---------------------------------------------------------------- shatterable ball (planet / moon): faces fly apart
export function buildShatterBall(radius, detail, colorFn, seed) {
  const g = new THREE.IcosahedronGeometry(radius, detail).toNonIndexed();
  const n = g.attributes.position.count / 3, pos = g.attributes.position;
  const ctr = new Float32Array(n * 9), rnd3 = new Float32Array(n * 9), col = new Float32Array(n * 9), nrm = new Float32Array(n * 9);
  const c = new THREE.Color(), cen = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  let sd = seed; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let f = 0; f < n; f++) {
    cen.set(0, 0, 0); for (let k = 0; k < 3; k++) cen.x += pos.getX(f * 3 + k) / 3, cen.y += pos.getY(f * 3 + k) / 3, cen.z += pos.getZ(f * 3 + k) / 3;
    a.fromBufferAttribute(pos, f * 3 + 1).sub(b.fromBufferAttribute(pos, f * 3)); d.fromBufferAttribute(pos, f * 3 + 2).sub(b); a.cross(d).normalize();
    colorFn(cen.clone().normalize(), c); const rr = [r(), r(), r()];
    for (let k = 0; k < 3; k++) { const o = f * 9 + k * 3; ctr[o] = cen.x; ctr[o + 1] = cen.y; ctr[o + 2] = cen.z; rnd3[o] = rr[0]; rnd3[o + 1] = rr[1]; rnd3[o + 2] = rr[2]; col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; nrm[o] = a.x; nrm[o + 1] = a.y; nrm[o + 2] = a.z; }
  }
  g.setAttribute('aC', new THREE.BufferAttribute(ctr, 3)); g.setAttribute('aR', new THREE.BufferAttribute(rnd3, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aN', new THREE.BufferAttribute(nrm, 3));
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uP: { value: 0 }, uSun: { value: new THREE.Vector3(1, 0.5, 0.6).normalize() }, uRad: { value: radius } },
    vertexShader: `attribute vec3 aC; attribute vec3 aR; attribute vec3 aCol; attribute vec3 aN; uniform float uP; uniform float uRad; varying vec3 vCol; varying vec3 vN;
      mat3 rot(vec3 ax, float a){ ax = normalize(ax); float c = cos(a), s = sin(a), t = 1.0-c; return mat3(t*ax.x*ax.x+c, t*ax.x*ax.y+s*ax.z, t*ax.x*ax.z-s*ax.y, t*ax.x*ax.y-s*ax.z, t*ax.y*ax.y+c, t*ax.y*ax.z+s*ax.x, t*ax.x*ax.z+s*ax.y, t*ax.y*ax.z-s*ax.x, t*ax.z*ax.z+c); }
      void main(){ float p = clamp((uP - aR.x*0.35)/0.65, 0.0, 1.0); p = p*p*(3.0-2.0*p);
        vec3 dir = normalize(aC + (aR-0.5)*0.7); float dist = p*uRad*(0.6+2.4*aR.y); mat3 R = rot(vec3(aR.z-0.5, aR.y-0.5, aR.x-0.5)+0.01, p*(2.0+8.0*aR.z));
        vec3 pos = aC + R*(position-aC)*(1.0-0.25*p) + dir*dist; vCol = aCol; vN = normalize(normalMatrix*(R*aN)); gl_Position = projectionMatrix*modelViewMatrix*vec4(pos,1.0); }`,
    fragmentShader: `uniform vec3 uSun; varying vec3 vCol; varying vec3 vN; void main(){ float l = max(dot(normalize(vN), uSun)*0.5+0.5, 0.0); l = floor(l*3.0+0.5)/3.0; gl_FragColor = vec4(vCol*(0.35+0.75*l), 1.0); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
}

export function buildWorld(scene, env) {
  const W = { group: new THREE.Group() }; scene.add(W.group); const L = W.group;
  const sunDir = new THREE.Vector3(-0.9, 0.35, 0.3).normalize();
  // ---- land (top at y=0) with a procedural grass texture, cliff face towards the sea (-z)
  const grassTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#86bd5c'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { g.fillStyle = ['#7ab354', '#93c766', '#6fa84d', '#9fd072'][i % 4]; const x = rnd() * 512, y = rnd() * 512; g.fillRect(x, y, 2 + rnd() * 4, 6 + rnd() * 8); }
    for (let i = 0; i < 90; i++) { g.fillStyle = ['#ffe27a', '#ff9bb0', '#ffffff'][i % 3]; g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 2.5, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(260, 260); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const landMat = new THREE.MeshToonMaterial({ map: grassTex });
  const land = new THREE.Mesh(new THREE.BoxGeometry(6000, 28, 3042), [mat(0xb59a78), mat(0xb59a78), landMat, mat(0x8a7556), mat(0xb59a78), mat(0xa88c68)]); land.position.set(0, -14, 1479); land.receiveShadow = true; L.add(land); W.land = land;
  const scorchMat = mat(0x8a7a66); scorchMat.polygonOffset = true; scorchMat.polygonOffsetFactor = -2; scorchMat.polygonOffsetUnits = -2;
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(1, 64), scorchMat); scorch.rotation.x = -Math.PI / 2; scorch.position.y = 0.05; scorch.scale.setScalar(0.001); scorch.receiveShadow = true; L.add(scorch); W.scorch = scorch;
  // cliff rocks along the edge
  const rockG = new THREE.IcosahedronGeometry(1, 0);
  const rocks = []; for (let i = 0; i < 70; i++) rocks.push({ x: (rnd() - 0.5) * 220, z: -40 - rnd() * 6, ry: rnd() * 6, ph: 0, s: 2 + rnd() * 4, sy: 1.5 + rnd() * 3, y0: -rnd() * 10, col: [0x9c8a72, 0xb09a7c, 0x8a7a64][(rnd() * 3) | 0], d: 1e9 });
  W.rocks = new Swarm([[rockG, mat(0xffffff)]], rocks); L.add(W.rocks.group);
  // ---- sea
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(12000, 6000, 300, 150), oceanMaterial(sunDir, new THREE.Color(0xe8c9a8))); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -26, -3000 - 40); L.add(sea); W.sea = sea;
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(12000, 6000), mat(0x8a7656)); bed.rotation.x = -Math.PI / 2; bed.position.set(0, -92, -3040); L.add(bed);
  // fish
  const fishG = new THREE.ConeGeometry(0.5, 2, 5); fishG.rotateX(Math.PI / 2);
  const fish = []; for (let i = 0; i < 140; i++) fish.push({ x: (rnd() - 0.5) * 560, z: -120 - rnd() * 1400, ry: rnd() * 6.28, ph: rnd() * 6, s: 3 + rnd() * 3, col: [0xffb347, 0xff7a59, 0xffe27a, 0x7ad6ff][i % 4], d: 1e9 });
  W.fish = new THREE.InstancedMesh(fishG, mat(0xffffff), fish.length); W.fish.frustumCulled = false; fish.forEach((f, i) => W.fish.setColorAt(i, _c.set(f.col))); L.add(W.fish); W.fishData = fish;
  // gulls
  const gullG = new THREE.BufferGeometry(); gullG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1.6, 0.25, 0, 0, 0, 0.3, 0, 0, -0.3, 0, 0, 0.3, 1.6, 0.25, 0, 0, 0, -0.3]), 3)); gullG.computeVertexNormals();
  const gulls = []; for (let i = 0; i < 26; i++) gulls.push({ x: (rnd() - 0.5) * 240, z: -80 - rnd() * 260, y: 22 + rnd() * 40, ph: rnd() * 6, sp: 0.1 + rnd() * 0.15 });
  W.gulls = new THREE.InstancedMesh(gullG, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), gulls.length); W.gulls.frustumCulled = false; L.add(W.gulls); W.gullData = gulls;
  // ---- swarms
  const boxG = new THREE.BoxGeometry(1, 1, 1); boxG.translate(0, 0.5, 0);
  const roofG = new THREE.ConeGeometry(0.78, 0.5, 4); roofG.rotateY(Math.PI / 4); roofG.translate(0, 1.25, 0);
  const mkHouses = (n, r0, r1, size, o) => ring(n, r0, r1, o).map((p) => Object.assign(p, { s: size * (0.8 + rnd() * 0.5), sy: size * (0.7 + rnd() * 0.4), col: [PAL[(rnd() * PAL.length) | 0], ROOF[(rnd() * ROOF.length) | 0]] }));
  const nb = mkHouses(120, 18, 260, 5.5, { zMin: -30, road: 8 });
  W.houses = new Swarm([[boxG, mat(0xffffff)], [roofG, mat(0xffffff)]], nb, { cast: true }); L.add(W.houses.group);
  W.town = new Swarm([[boxG, mat(0xffffff)], [roofG, mat(0xffffff)]], mkHouses(260, 260, 620, 7, { zMin: -30 })); L.add(W.town.group);
  const towers = ring(120, 640, 1400, { zMin: 100 }).map((p) => Object.assign(p, { s: 20 + rnd() * 16, sy: 70 + rnd() * 170, col: [[0xc9d6e4, 0xe3d2b8, 0xa9bdd0, 0xf0e4d0][(rnd() * 4) | 0]] }));
  W.towers = new Swarm([[boxG, mat(0xffffff)]], towers); L.add(W.towers.group);
  const trunkG = new THREE.CylinderGeometry(0.2, 0.3, 2, 5); trunkG.translate(0, 1, 0);
  const coneG = new THREE.ConeGeometry(1.3, 4.2, 6); coneG.translate(0, 3.6, 0);
  const trees = ring(900, 12, 520, { zMin: 4, road: 7 }).map((p) => Object.assign(p, { s: 2.2 + rnd() * 1.8, col: [0x6b4a2e, [0x3f8a4c, 0x4c9a55, 0x5aa85a, 0x6fae5a][(rnd() * 4) | 0]] }));
  W.trees = new Swarm([[trunkG, mat(0xffffff)], [coneG, mat(0xffffff)]], trees, { sway: 0.07 }); L.add(W.trees.group);
  // clouds
  const cl = []; for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, r = 100 + rnd() * 1900; for (let k = 0; k < 5; k++) cl.push({ x: Math.sin(a) * r + (k - 2) * 34 + rnd() * 20, z: Math.cos(a) * r + rnd() * 24, ry: 0, ph: 0, s: 46 + rnd() * 34, sy: 15 + rnd() * 10, y0: 240 + rnd() * 240, col: k % 2 ? 0xffe3c4 : 0xffffff }); }
  W.clouds = new Swarm([[new THREE.IcosahedronGeometry(1, 1), mat(0xffffff)]], cl); L.add(W.clouds.group);
  // small people
  const bodyG = new THREE.CapsuleGeometry(0.22, 0.7, 3, 6); bodyG.translate(0, 0.65, 0); const headG = new THREE.IcosahedronGeometry(0.2, 0); headG.translate(0, 1.5, 0);
  const crowd = []; for (let i = 0; i < 700; i++) crowd.push({ x: (rnd() - 0.5) * 120, z: 8 + rnd() * 160, ry: rnd() * 6.28, ph: 0, s: 1.1 + rnd() * 0.3, col: [[0xe35d5b, 0x4a90d9, 0xf2c230, 0x6bbf6b, 0xb06bd9, 0xff9a3c][(rnd() * 6) | 0], [0xf3d1b0, 0xc89972, 0x8d5a3b, 0x5a3825][(rnd() * 4) | 0]] });
  W.crowd = new Swarm([[bodyG, mat(0xffffff)], [headG, mat(0xffffff)]], crowd); L.add(W.crowd.group);
  // road
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 1200), mat(0xa8a49c)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.04, 606); road.receiveShadow = true; L.add(road);
  // bridge over a river at z~560
  const river = new THREE.Mesh(new THREE.PlaneGeometry(3000, 50), new THREE.MeshToonMaterial({ color: 0x4fb8d9 })); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.06, 560); L.add(river); W.river = river;
  W.bridge = []; for (let i = 0; i < 14; i++) { const seg = part(new THREE.BoxGeometry(9, 1.2, 4.2), 0xd8cdb8, { ow: 0.03 }); seg.position.set(0, 1.4, 537 + i * 3.4); L.add(seg); W.bridge.push(seg); }
  for (const sd of [-1, 1]) for (const z of [537, 584]) { const pl = part(new THREE.BoxGeometry(1.2, 14, 1.2), 0xc2b79e, { ow: 0.03 }); pl.position.set(sd * 4.8, 7, z); L.add(pl); }
  // ---- the house
  const H = new THREE.Group(); L.add(H); W.house = H;
  const wallMat = mat(0xf4e3bf), floorMat = mat(0xcaa070);
  const mk = (w, h, d, x, y, z, m, cast = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; H.add(b); return b; };
  mk(5.0, 0.2, 3.2, 0, 0.0, -0.8, floorMat); mk(5.0, 0.22, 3.2, 0, 2.7 - 0.11, -0.8, floorMat);
  W.walls = [];
  // back wall with a window opening (x -0.85..0.85, y 3.45..4.85) -> sea view
  W.walls.push(mk(5.0, 2.7, 0.2, 0, 1.35, -2.3, wallMat, false), mk(1.6, 0.75, 0.2, -1.7 - 0.0, 3.07, -2.3, wallMat, false), mk(1.6, 0.75, 0.2, 1.7, 3.07, -2.3, wallMat, false));
  W.walls.push(mk(0.8, 2.1, 0.2, -2.1, 3.75, -2.3, wallMat, false), mk(0.8, 2.1, 0.2, 2.1, 3.75, -2.3, wallMat, false), mk(5.0, 0.5, 0.2, 0, 4.95, -2.3, wallMat, false), mk(1.7, 0.05, 0.2, 0, 3.4, -2.3, wallMat, false));
  W.walls.push(mk(0.2, 5.2, 3.2, -2.5, 2.6, -0.8, wallMat, false), mk(0.2, 5.2, 3.2, 2.5, 2.6, -0.8, wallMat, false));
  // window frame
  const fr = mat(0x8a5a2e); for (const [w, h, x, y] of [[1.9, 0.08, 0, 3.4], [1.9, 0.08, 0, 4.95 - 0.1], [0.08, 1.6, -0.9, 4.17], [0.08, 1.6, 0.9, 4.17]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), fr); f.position.set(x, y, -2.27); H.add(f); }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.07, 0.35), fr); sill.position.set(0, 3.38, -2.15); H.add(sill);
  // roof
  const roof = new THREE.Group(); const rf = part(new THREE.CylinderGeometry(0.1, 3.9, 1.8, 4, 1), 0xb4553a, { ow: 0.02 }); rf.rotation.y = Math.PI / 4; rf.scale.set(1.0, 1, 0.66); rf.position.set(0, 0.9, 0); roof.add(rf);
  const chim = part(new THREE.BoxGeometry(0.4, 1.0, 0.4), 0x8a8078, { ow: 0.015 }); chim.position.set(1.4, 1.4, -0.4); roof.add(chim); roof.position.set(0, 5.2, -0.8); H.add(roof); W.roof = roof;
  const ceil2 = mk(5.0, 0.2, 3.2, 0, 5.1, -0.8, mat(0xb08a5c), false); W.ceil = ceil2; roof.traverse((o) => { o.castShadow = false; });
  W.tiles = []; { const tg = new THREE.BoxGeometry(0.5, 0.06, 0.34); for (let i = 0; i < 46; i++) { const t = new THREE.Mesh(tg, mat(0xc0553a)); t.visible = false; t.userData = { a: rnd() * 6.28, r: 0.4 + rnd() * 3.0, v: 6 + rnd() * 14, up: 6 + rnd() * 12, sp: rnd() * 6 }; scene.add(t); W.tiles.push(t); } }
  for (const [y, i] of [[3.7, 9], [1.4, 7]]) { const pl = new THREE.PointLight(0xffe2b8, i, 11, 1.6); pl.position.set(0, y, 0.2); H.add(pl); }
  // ground floor
  mk(3.2, 0.03, 2.0, 0, 0.115, -0.7, mat(0xb86a6a), false);
  mk(1.7, 0.45, 0.7, -0.9, 0.35, -1.85, mat(0x5f8fb0)); mk(1.7, 0.5, 0.15, -0.9, 0.75, -2.1, mat(0x5f8fb0)); mk(0.9, 0.55, 0.1, 1.55, 1.2, -2.17, mat(0x222831));
  // upper floor: rug, desk, candle, bookshelf, bed, plant
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.03, 20), mat(0x6fb7b0)); rug.position.set(-0.7, 2.72, -0.2); rug.receiveShadow = true; H.add(rug);
  const rug2 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.035, 20), mat(0xf2c230)); rug2.position.set(-0.7, 2.72, -0.2); H.add(rug2);
  const desk = new THREE.Group(); H.add(desk); W.desk = desk;
  const dt = part(new THREE.BoxGeometry(0.9, 0.07, 1.5), 0xb5865a, { ow: 0.01 }); dt.position.set(0, 0.74, 0); desk.add(dt);
  for (const [lx, lz] of [[-0.4, -0.65], [0.4, -0.65], [-0.4, 0.65], [0.4, 0.65]]) { const lg = part(new THREE.BoxGeometry(0.06, 0.74, 0.06), 0x8a6642, { ow: 0.01 }); lg.position.set(lx, 0.37, lz); desk.add(lg); }
  desk.position.set(1.75, 2.7, -1.0);
  // candle (on the desk)
  const candle = new THREE.Group(); const cw = part(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 10), 0xf6efdc, { ow: 0.004 }); cw.position.y = 0.1; candle.add(cw);
  const dish = part(new THREE.CylinderGeometry(0.085, 0.09, 0.02, 10), 0xc0a060, { ow: 0.004 }); dish.position.y = 0.01; candle.add(dish);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 8), new THREE.MeshBasicMaterial({ color: 0xffc04a })); flame.position.y = 0.27; candle.add(flame); W.flame = flame;
  const flame2 = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.06, 6), new THREE.MeshBasicMaterial({ color: 0xfff3c0 })); flame2.position.y = 0.255; candle.add(flame2); W.flame2 = flame2;
  const glow = new THREE.PointLight(0xffa54a, 3.2, 4.2, 1.8); glow.position.y = 0.3; candle.add(glow); W.candleLight = glow;
  candle.position.set(-0.1, 0.78, 0.2); desk.add(candle); W.candle = candle;
  const mugs = part(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 10), 0xe9556d, { ow: 0.004 }); mugs.position.set(-0.28, 0.83, 0.5); desk.add(mugs);
  const book = part(new THREE.BoxGeometry(0.2, 0.04, 0.28), 0x3f6fb0, { ow: 0.005 }); book.position.set(0.1, 0.8, -0.25); book.rotation.y = 0.5; desk.add(book);
  const lap = part(new THREE.BoxGeometry(0.36, 0.02, 0.26), 0x3a3d48, { ow: 0.005 }); lap.position.set(0.12, 0.79, 0.45); desk.add(lap);
  W.smoke = []; for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 1), new THREE.MeshBasicMaterial({ color: 0xcfcfd4, transparent: true, opacity: 0.0, depthWrite: false })); s.visible = false; H.add(s); W.smoke.push(s); }
  const chair = new THREE.Group(); const cs = part(new THREE.BoxGeometry(0.5, 0.06, 0.5), 0x3a3d48, { ow: 0.01 }); cs.position.y = 0.4; chair.add(cs);
  const cb = part(new THREE.BoxGeometry(0.5, 0.55, 0.06), 0x3a3d48, { ow: 0.01 }); cb.position.set(-0.22, 0.72, 0); cb.rotation.y = Math.PI / 2; chair.add(cb);
  const cp = part(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 6), 0x777777, { outline: false }); cp.position.y = 0.2; chair.add(cp); chair.position.set(0.8, 2.7, -1.0); H.add(chair); W.chair = chair;
  // bookshelf on the left wall
  const shelf = new THREE.Group(); const sh = part(new THREE.BoxGeometry(0.4, 2.2, 1.4), 0x9a6c3f, { ow: 0.012 }); sh.position.set(0, 1.1, 0); shelf.add(sh);
  const bc = [0xe9556d, 0x3f6fb0, 0xf2c230, 0x6bbf6b, 0xb06bd9, 0xff9a3c];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32 + (k % 3) * 0.04, 0.09), mat(bc[(r + k) % 6])); b.position.set(0.04, 0.3 + r * 0.52 + 0.16, -0.58 + k * 0.14); shelf.add(b); }
  shelf.position.set(-2.25, 2.7, -0.9); H.add(shelf);
  mk(1.4, 0.4, 0.95, -1.3, 2.9, -1.7, mat(0x7da9c9)); mk(0.5, 0.12, 0.35, -1.65, 3.16, -1.85, mat(0xffffff), false);
  // plant + frames
  const pot = part(new THREE.CylinderGeometry(0.12, 0.09, 0.2, 8), 0xc0553a, { ow: 0.006 }); pot.position.set(2.0, 3.55, -2.0); H.add(pot); // on a small shelf
  const shf = part(new THREE.BoxGeometry(0.5, 0.04, 0.3), 0x8a5a2e, { ow: 0.005 }); shf.position.set(2.0, 3.43, -2.05); H.add(shf);
  for (let k = 0; k < 5; k++) { const lf = part(new THREE.ConeGeometry(0.05, 0.3, 4), 0x4c9a55, { outline: false }); lf.position.set(2.0 + Math.sin(k * 1.3) * 0.08, 3.8, -2.0 + Math.cos(k * 1.3) * 0.06); lf.rotation.set(Math.cos(k * 1.3) * 0.5, 0, -Math.sin(k * 1.3) * 0.5); H.add(lf); }
  W.poster = (() => { const p = part(new THREE.BoxGeometry(0.55, 0.7, 0.03), 0xe9556d, { ow: 0.01 }); p.position.set(-1.75, 4.2, -2.17); H.add(p); return p; })();
  W.lamp = (() => { const g = new THREE.Group(); const s = part(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 5), 0x555555, { outline: false }); s.position.y = 0.6; g.add(s); const shd = part(new THREE.ConeGeometry(0.2, 0.3, 7), 0xf2c230, { ow: 0.008 }); shd.position.y = 1.3; g.add(shd); g.position.set(-2.1, 2.7, 0.3); H.add(g); return g; })();
  // curtains (animated cloth)
  const cgeo = new THREE.PlaneGeometry(0.85, 1.7, 10, 16); cgeo.translate(0, -0.85, 0);
  const curtains = [];
  for (const sd of [-1, 1]) { const m = new THREE.Mesh(cgeo.clone(), new THREE.MeshToonMaterial({ color: 0xe0536b, side: THREE.DoubleSide })); m.castShadow = false; m.userData = { sd, base: m.geometry.attributes.position.array.slice() }; H.add(m); curtains.push(m); }
  W.curtains = curtains;
  const rod = part(new THREE.CylinderGeometry(0.02, 0.02, 2.3, 6), 0x5a3a20, { outline: false }); rod.rotation.z = Math.PI / 2; rod.position.set(0, 4.95, -2.1); H.add(rod);
  // light shafts through the window
  W.shafts = []; for (let i = 0; i < 5; i++) { const sf = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 6.5), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); sf.position.set(-0.6 + i * 0.3, 3.9, -0.6); sf.rotation.set(-1.05, 0, 0.18 * (i - 2)); sf.renderOrder = 4; H.add(sf); W.shafts.push(sf); }
  // dust motes
  { const n = 120, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (rnd() - 0.5) * 4.4; a[i * 3 + 1] = 2.8 + rnd() * 2.2; a[i * 3 + 2] = -2 + rnd() * 3.0; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); W.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff0c8, size: 0.03, transparent: true, opacity: 0.7, depthWrite: false })); W.dust.userData.base = a.slice(); H.add(W.dust); }
  // shock-wave shell
  W.shellMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uO: { value: 0 }, uC: { value: new THREE.Color(0xd8fbff) } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float uO; uniform vec3 uC; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.2); gl_FragColor = vec4(uC, (0.10+0.7*f)*uO); }' });
  W.shell = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), W.shellMat); W.shell.visible = false; W.shell.renderOrder = 5; W.shell.frustumCulled = false; L.add(W.shell);
  W.sunDir = sunDir;
  return W;
}

export function updateWorld(W, R, t, o = {}) {
  W.houses.update(R); W.town.update(R); W.towers.update(R); W.trees.update(R, t); W.clouds.update(R * 0.8);
  W.crowd.update(R, o.crowdN ?? 0);
  const sr = Math.min(R, 3100); W.scorch.scale.setScalar(Math.max(0.001, sr)); W.scorch.position.y = 0.05 + 0.0004 * sr; W.scorch.visible = R > 12;
  W.sea.material.uniforms.uT.value = t; W.sea.material.uniforms.uSplit.value = o.split ?? 0;
}
