import * as THREE from 'three';
import { makeCanvas, colorTexture, normalFromCanvas } from './maps.js';
import { rng } from '../util.js';

// fine weave — bedding, coats, the chair seat
const cache = new Map();

export function fabricMaterial(base = '#b9b2a0', seed = 11) {
  const key = base + seed;
  if (cache.has(key)) return cache.get(key);

  const S = 256;
  const [c, g] = makeCanvas(S);
  const rand = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);

  // weave: alternating warp/weft dashes
  for (let y = 0; y < S; y += 3) {
    for (let x = 0; x < S; x += 3) {
      const over = ((x + y) / 3) % 2 === 0;
      g.fillStyle = over ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
      g.fillRect(x, y, 2, 2);
    }
  }
  // slubs and wear
  for (let i = 0; i < 200; i++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,255,255'},${0.02 + rand() * 0.04})`;
    g.fillRect(rand() * S, rand() * S, 2 + rand() * 10, 1);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: colorTexture(c, 3),
    normalMap: normalFromCanvas(c, 0.7, 3),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 1.0,
    metalness: 0.0,
  });
  cache.set(key, mat);
  return mat;
}
