import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { stoneMaterial } from '../mat/brick.js';
import { rng } from '../util.js';

// Low garden wall at z = +19 with a gap for the gate (x -1..+1),
// and the hedge just inside it. One merged mesh each.
export function makeWallAndHedge() {
  const group = new THREE.Group();

  // ---- wall: two runs with capstones ----
  const wallParts = [];
  for (const [x0, x1] of [[-14, -1], [1, 14]]) {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    const run = new THREE.BoxGeometry(w, 0.6, 0.3);
    run.translate(cx, 0.3, 0);
    wallParts.push(run);
    const cap = new THREE.BoxGeometry(w, 0.06, 0.38);
    cap.translate(cx, 0.63, 0);
    wallParts.push(cap);
  }
  const wall = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(wallParts), stoneMaterial());
  wall.position.z = 19;
  wall.castShadow = false;
  wall.receiveShadow = true;
  group.add(wall);

  // ---- hedge: lumpy box row inside the wall, 1.2 h ----
  const rand = rng(19);
  const hedgeParts = [];
  for (const [x0, x1] of [[-13.6, -1.4], [1.4, 13.6]]) {
    for (let x = x0; x < x1; x += 0.85) {
      const s = 0.9 + rand() * 0.5;
      const box = new THREE.BoxGeometry(1.0 * s, 1.0 + rand() * 0.4, 0.9);
      box.translate(x + 0.4, (1.0 + rand() * 0.4) / 2 + 0.1, (rand() - 0.5) * 0.18);
      hedgeParts.push(box);
    }
  }
  const hedge = new THREE.Mesh(
    BufferGeometryUtils.mergeGeometries(hedgeParts),
    new THREE.MeshStandardMaterial({ color: '#151d12', roughness: 1 })
  );
  hedge.position.z = 18;
  group.add(hedge);

  return group;
}
