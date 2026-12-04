import * as THREE from 'three';
import { buildHalay } from '../karakter/halay.js';
const H=buildHalay(); const P=(o)=>new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
for (let f=0;f<120;f+=10){ H.pose(f/30); const n=Object.keys(H.chars); let s=[]; for(let i=0;i<2;i++){ const a=H.chars[n[i]], b=H.chars[n[i+1]]; a.group.updateMatrixWorld(true); b.group.updateMatrixWorld(true); s.push((P(a.rig.armL.c).distanceTo(P(b.rig.armR.c))*100).toFixed(1)+(a.rig.armL.clamped?'c':'')+(b.rig.armR.clamped?'c':'')); } console.log(f, s.join(' ')); }
