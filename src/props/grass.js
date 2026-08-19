import * as THREE from 'three';
import { rng } from '../util.js';

// Instanced blades, 3 tris each, wind in the vertex shader. The front garden is
// one patch; the neighbours across the way get their own, smaller ones. Geometry
// and material are shared across every patch — one shader, one clock.

let sharedGeo = null;
let sharedMat = null;
const uTime = { value: 0 };

function bladeGeometry() {
  if (sharedGeo) return sharedGeo;
  const geo = new THREE.BufferGeometry();
  const w = 0.02;
  const h = 0.16;
  const verts = new Float32Array([
    -w, 0, 0,   w, 0, 0,   -w * 0.6, h * 0.6, 0.01,
     w, 0, 0,   w * 0.6, h * 0.6, 0.01,   -w * 0.6, h * 0.6, 0.01,
    -w * 0.6, h * 0.6, 0.01,   w * 0.6, h * 0.6, 0.01,   0, h, 0.03,
  ]);
  const normals = new Float32Array(verts.length);
  for (let i = 0; i < normals.length; i += 3) { normals[i + 2] = 1; }
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  sharedGeo = geo;
  return sharedGeo;
}

function bladeMaterial() {
  if (sharedMat) return sharedMat;
  const mat = new THREE.MeshStandardMaterial({
    color: '#26301f',
    roughness: 1,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         // sway grows with height; phase from the instance's world position
         float ph = instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2] * 2.3;
         float sway = sin(uTime * 1.6 + ph) * 0.35 + sin(uTime * 2.7 + ph * 1.3) * 0.15;
         transformed.x += sway * position.y * 0.45;
         transformed.z += cos(uTime * 1.2 + ph) * position.y * 0.2;`
      );
  };
  sharedMat = mat;
  return sharedMat;
}

// the front garden's exclusions: path down the middle, hedge bed at the wall
const gardenFilter = (x, z) =>
  Math.abs(x) >= 1.1 &&
  !(z > 17.6 && Math.abs(x) > 1.4) &&
  Math.hypot(x, z - 12) <= 22;

export function makeGrass({
  mobile = false,
  count = 18000,
  seed = 2205,
  bounds = { x: [-14, 14], z: [6.4, 18.6] },
  filter = gardenFilter,
  scale = 1,
} = {}) {
  if (mobile) {
    // mid-range phones get a tinted ground pass instead of the instances
    return { mesh: new THREE.Group(), update: () => {} };
  }

  const rand = rng(seed);
  const [x0, x1] = bounds.x;
  const [z0, z1] = bounds.z;

  const mesh = new THREE.InstancedMesh(bladeGeometry(), bladeMaterial(), count);
  mesh.receiveShadow = true;

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const color = new THREE.Color();

  let placed = 0;
  let guard = 0;
  while (placed < count && guard++ < count * 6) {
    const x = x0 + rand() * (x1 - x0);
    const z = z0 + rand() * (z1 - z0);
    if (!filter(x, z)) continue;
    pos.set(x, 0, z);
    e.set(
      (rand() - 0.5) * 0.35,
      rand() * Math.PI * 2,
      (rand() - 0.5) * 0.35
    );
    q.setFromEuler(e);
    const k = (0.7 + rand() * 0.75) * scale;
    s.set(k, k * (0.75 + rand() * 0.6), k);
    m.compose(pos, q, s);
    mesh.setMatrixAt(placed, m);
    color.setHSL(0.24 + rand() * 0.05, 0.28 + rand() * 0.15, 0.15 + rand() * 0.11);
    mesh.setColorAt(placed, color);
    placed++;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  return { mesh, update: (t) => { uTime.value = t; } };
}
