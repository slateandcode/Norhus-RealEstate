import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../util.js';

// A bare tree, ~7 m. No leaves — it's November.
export function makeTree(seed = 5) {
  const rand = rng(seed);
  const parts = [];

  function branch(from, dir, len, radius, depth) {
    const to = from.clone().addScaledVector(dir, len);
    const geo = new THREE.CylinderGeometry(radius * 0.62, radius, len, 5, 1);
    geo.translate(0, len / 2, 0);
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
    geo.applyQuaternion(quat);
    geo.translate(from.x, from.y, from.z);
    parts.push(geo);

    if (depth >= 5 || radius < 0.012) return;
    const kids = depth < 2 ? 3 : 2;
    for (let i = 0; i < kids; i++) {
      const nd = dir
        .clone()
        .applyAxisAngle(
          new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
          0.4 + rand() * 0.55
        )
        .normalize();
      // pull branches upward a little — november trees still reach
      nd.y = Math.abs(nd.y) * 0.7 + 0.3;
      nd.normalize();
      branch(to, nd, len * (0.62 + rand() * 0.18), radius * 0.6, depth + 1);
    }
  }

  branch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 1, 0.02).normalize(), 2.6, 0.22, 0);

  const merged = BufferGeometryUtils.mergeGeometries(parts);
  const mesh = new THREE.Mesh(
    merged,
    new THREE.MeshStandardMaterial({ color: '#191512', roughness: 0.95 })
  );
  mesh.castShadow = false;
  return mesh;
}
