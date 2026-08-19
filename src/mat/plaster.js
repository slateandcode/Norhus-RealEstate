import * as THREE from 'three';
import { makeCanvas, colorTexture, normalFromCanvas } from './maps.js';
import { rng } from '../util.js';

// interior plaster — noise + stains around #cdc6b6
const cache = new Map();

export function plasterMaterial(tint = '#cdc6b6', seed = 7) {
  const key = tint + seed;
  if (cache.has(key)) return cache.get(key);

  const S = 256;
  const [c, g] = makeCanvas(S);
  const rand = rng(seed);
  g.fillStyle = tint;
  g.fillRect(0, 0, S, S);

  // fine tooth
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,255,255'},${0.015 + rand() * 0.03})`;
    g.fillRect(rand() * S, rand() * S, 1, 1);
  }
  // soft stains
  for (let i = 0; i < 14; i++) {
    const gr = g.createRadialGradient(rand() * S, rand() * S, 2, rand() * S, rand() * S, 20 + rand() * 60);
    gr.addColorStop(0, `rgba(80,70,55,${0.04 + rand() * 0.05})`);
    gr.addColorStop(1, 'rgba(80,70,55,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: colorTexture(c, 2),
    normalMap: normalFromCanvas(c, 0.5, 2),
    normalScale: new THREE.Vector2(0.25, 0.25),
    roughness: 0.95,
    metalness: 0.0,
  });
  cache.set(key, mat);
  return mat;
}
