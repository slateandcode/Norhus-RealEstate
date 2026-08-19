import * as THREE from 'three';
import { metalMaterial } from '../mat/glass.js';

// Sodium streetlamp, 5.5 m — one of the two exterior shadow casters.
export function makeStreetlamp() {
  const group = new THREE.Group();
  const iron = metalMaterial('#161816');

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 5.2, 10), iron);
  pole.position.y = 2.6;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 8), iron);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-0.5, 5.28, 0);
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.16, 12), iron);
  hood.position.set(-1.0, 5.3, 0);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 8),
    new THREE.MeshStandardMaterial({
      color: '#000000',
      emissive: '#ffb35c',
      emissiveIntensity: 4.5,
    })
  );
  bulb.position.set(-1.0, 5.2, 0);
  group.add(pole, arm, hood, bulb);

  const light = new THREE.PointLight('#ffb35c', 30, 22, 2);
  light.position.set(-1.0, 5.1, 0);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.002;
  group.add(light);

  return group;
}
