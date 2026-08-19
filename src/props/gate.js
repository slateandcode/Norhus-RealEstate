import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { metalMaterial } from '../mat/glass.js';
import { stoneMaterial } from '../mat/brick.js';

// The gate is open. Nobody says anything about it.
// Posts at x = ±1, z = 19; both leaves swung inward toward the house.
export function makeGate() {
  const group = new THREE.Group();

  // stone posts
  const postGeo = new THREE.BoxGeometry(0.34, 1.5, 0.34);
  for (const x of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, stoneMaterial());
    post.position.set(x, 0.75, 19);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.42), stoneMaterial());
    cap.position.set(x, 1.55, 19);
    group.add(post, cap);
  }

  // one iron leaf = frame + bars, merged
  function leafGeo() {
    const parts = [];
    const W = 0.8;
    const H = 1.1;
    const bar = (w, h, d, x, y) => {
      const b = new THREE.BoxGeometry(w, h, d);
      b.translate(x, y, 0);
      parts.push(b);
    };
    bar(W, 0.05, 0.04, W / 2, H);          // top rail
    bar(W, 0.05, 0.04, W / 2, 0.12);       // bottom rail
    for (let i = 0; i <= 5; i++) {
      bar(0.035, H, 0.035, 0.02 + (W - 0.04) * (i / 5), H / 2 + 0.06);
    }
    return BufferGeometryUtils.mergeGeometries(parts);
  }

  const iron = metalMaterial('#1a1c1a');
  const leafL = new THREE.Mesh(leafGeo(), iron);
  leafL.position.set(-0.83, 0, 19);
  leafL.rotation.y = -1.9;   // swung inward, past 90°
  const leafR = new THREE.Mesh(leafGeo(), iron);
  leafR.scale.x = -1;
  leafR.position.set(0.83, 0, 19);
  leafR.rotation.y = 1.72;   // the other a little less — nobody closed them evenly
  group.add(leafL, leafR);

  return group;
}
