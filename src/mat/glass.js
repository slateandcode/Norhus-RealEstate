import * as THREE from 'three';

// Dark dusk glass. MeshStandard, NOT MeshPhysical — transmission × 14 windows
// is not a trade we want. The env-map reflection does all the work.
let coldCache = null;

export function coldGlassMaterial() {
  if (coldCache) return coldCache;
  coldCache = new THREE.MeshStandardMaterial({
    color: '#0a0e16',
    metalness: 0.1,
    roughness: 0.05,
    envMapIntensity: 1.4,
    emissive: '#141d30',
    emissiveIntensity: 0.35,
  });
  return coldCache;
}

// the one awake window, seen from the street
export function warmGlassMaterial() {
  return new THREE.MeshStandardMaterial({
    color: '#000000',
    emissive: '#ffb163',
    emissiveIntensity: 3.5,
    roughness: 0.4,
  });
}

// the same window, seen from inside the room — dark. it was never the window.
export function nightGlassMaterial() {
  return new THREE.MeshStandardMaterial({
    color: '#0a0e16',
    metalness: 0.1,
    roughness: 0.08,
    envMapIntensity: 0.25,
    emissive: '#1b2740',
    emissiveIntensity: 0.18,
  });
}

export function metalMaterial(color = '#20221f') {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: 0.9,
    roughness: 0.35,
  });
}
