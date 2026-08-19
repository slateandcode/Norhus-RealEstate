import * as THREE from 'three';
import { metalMaterial } from '../mat/glass.js';

// A bike leaning on the facade. Copenhagen without one would be a lie.
export function makeBike() {
  const group = new THREE.Group();
  const steel = metalMaterial('#23262a');
  const rubber = new THREE.MeshStandardMaterial({ color: '#0c0c0c', roughness: 0.9 });

  const wheelGeo = new THREE.TorusGeometry(0.33, 0.028, 8, 24);
  const wheelF = new THREE.Mesh(wheelGeo, rubber);
  wheelF.position.set(0.52, 0.33, 0);
  const wheelB = new THREE.Mesh(wheelGeo, rubber);
  wheelB.position.set(-0.52, 0.33, 0);
  group.add(wheelF, wheelB);

  const tube = (a, b, r = 0.02) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(r, r, len, 6);
    const m = new THREE.Mesh(geo, steel);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  };
  const v = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  group.add(
    tube(v(-0.52, 0.33), v(-0.1, 0.82)),        // seat tube
    tube(v(-0.1, 0.82), v(0.42, 0.72)),         // top tube
    tube(v(-0.52, 0.33), v(0.28, 0.42)),        // down run
    tube(v(0.28, 0.42), v(0.42, 0.72)),         // head tube
    tube(v(0.42, 0.72), v(0.52, 0.33)),         // fork
    tube(v(0.42, 0.78), v(0.58, 0.86), 0.016),  // bars
    tube(v(-0.1, 0.82), v(-0.16, 0.9), 0.016)   // seat post
  );
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.09), rubber);
  seat.position.set(-0.18, 0.93, 0);
  group.add(seat);

  return group;
}
