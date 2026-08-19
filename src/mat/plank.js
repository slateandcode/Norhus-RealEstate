import * as THREE from 'three';
import { makeCanvas, colorTexture, normalFromCanvas } from './maps.js';
import { rng } from '../util.js';

// wood planks — survived from v1, now with grain and a normal map
const cache = new Map();

export function plankMaterial(base = '#6a5138', seed = 3, repeat = 3) {
  const key = base + seed + repeat;
  if (cache.has(key)) return cache.get(key);

  const S = 512;
  const [c, g] = makeCanvas(S);
  const rand = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);

  const planks = 8;
  const pw = S / planks;
  for (let i = 0; i < planks; i++) {
    const x = i * pw;
    const shade = -14 + rand() * 28;
    g.fillStyle = `rgba(${shade > 0 ? '255,235,210' : '20,12,6'},${Math.abs(shade) / 90})`;
    g.fillRect(x, 0, pw, S);
    // long grain
    for (let j = 0; j < 22; j++) {
      g.strokeStyle = `rgba(30,18,8,${0.05 + rand() * 0.1})`;
      g.lineWidth = 0.6 + rand();
      g.beginPath();
      const gx = x + 4 + rand() * (pw - 8);
      g.moveTo(gx, 0);
      g.bezierCurveTo(gx + rand() * 8 - 4, S * 0.33, gx + rand() * 8 - 4, S * 0.66, gx + rand() * 6 - 3, S);
      g.stroke();
    }
    // knot, occasionally
    if (rand() < 0.4) {
      const kx = x + pw * (0.3 + rand() * 0.4);
      const ky = rand() * S;
      g.strokeStyle = 'rgba(25,14,6,0.4)';
      g.lineWidth = 1.2;
      for (let r = 2; r < 8; r += 2) {
        g.beginPath();
        g.ellipse(kx, ky, r, r * 1.6, 0, 0, 7);
        g.stroke();
      }
    }
    // seam
    g.fillStyle = 'rgba(12,7,3,0.5)';
    g.fillRect(x, 0, 2, S);
    // board ends at staggered heights
    const endY = ((i * 137) % 4) * (S / 4) + S / 8;
    g.fillRect(x, endY, pw, 2);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: colorTexture(c, repeat),
    normalMap: normalFromCanvas(c, 0.9, repeat),
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.72,
    metalness: 0.0,
  });
  cache.set(key, mat);
  return mat;
}
