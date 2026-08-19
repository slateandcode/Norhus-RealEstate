import * as THREE from 'three';
import { metalMaterial } from '../mat/glass.js';

// Mailbox on a post, 1.1 m.
export function makeMailbox() {
  const group = new THREE.Group();
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8),
    metalMaterial('#1c1e1c')
  );
  post.position.y = 0.425;
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.26, 0.2),
    new THREE.MeshStandardMaterial({ color: '#5a1f26', roughness: 0.5, metalness: 0.3 })
  );
  box.position.y = 0.98;
  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.02, 0.015),
    metalMaterial('#0e0e0e')
  );
  slot.position.set(0, 1.03, 0.105);
  group.add(post, box, slot);
  return group;
}
