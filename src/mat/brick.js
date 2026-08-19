import * as THREE from 'three';
import { makeCanvas, colorTexture, normalFromCanvas } from './maps.js';
import { rng } from '../util.js';

// running-bond brick around #2a2b2d — the facade is 40% of the site's screen
// time and the poster frame is nothing but facade, so it earns a real material.

let cached = null;

export function brickMaterial() {
  if (cached) return cached;

  const S = 512;
  const [c, g] = makeCanvas(S);
  const rand = rng(41);

  // mortar bed
  g.fillStyle = '#1d1e20';
  g.fillRect(0, 0, S, S);

  const rows = 16;
  const bh = S / rows;
  const bw = S / 4;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * bw * 0.5;
    for (let i = -1; i < 5; i++) {
      const x = i * bw + off;
      const y = r * bh;
      // per-brick hue jitter around #2a2b2d, a few warmer strays
      const warm = rand() < 0.06;
      const v = 48 + Math.floor(rand() * 14) - 7;
      const rr = warm ? v + 16 : v + Math.floor(rand() * 4);
      const gg = warm ? v + 6 : v + 1 + Math.floor(rand() * 4);
      const bb = warm ? v : v + 3 + Math.floor(rand() * 5);
      g.fillStyle = `rgb(${rr},${gg},${bb})`;
      g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      // faint tonal streaks inside the brick
      g.fillStyle = `rgba(0,0,0,${0.05 + rand() * 0.08})`;
      g.fillRect(x + 2, y + 2 + rand() * (bh - 8), bw - 4, 1.5);
      if (rand() < 0.3) {
        g.fillStyle = `rgba(255,240,220,0.03)`;
        g.fillRect(x + 2 + rand() * bw * 0.5, y + 2, bw * 0.3, bh - 4);
      }
    }
  }
  // weathering wash
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '210,200,185'},${0.02 + rand() * 0.03})`;
    g.beginPath();
    g.arc(rand() * S, rand() * S, 3 + rand() * 22, 0, 7);
    g.fill();
  }

  cached = new THREE.MeshStandardMaterial({
    map: colorTexture(c),
    normalMap: normalFromCanvas(c, 1.5),
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.9,
    metalness: 0.0,
  });
  return cached;
}

// dressed stone for sills, lintels, string courses, cornice, plinth
let stoneCache = null;
export function stoneMaterial() {
  if (stoneCache) return stoneCache;
  const [c, g] = makeCanvas(128);
  const rand = rng(97);
  g.fillStyle = '#3a3b3c';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,250,240'},${0.03 + rand() * 0.05})`;
    g.fillRect(rand() * 128, rand() * 128, 1 + rand() * 3, 1 + rand() * 3);
  }
  stoneCache = new THREE.MeshStandardMaterial({
    map: colorTexture(c, 2),
    roughness: 0.85,
    metalness: 0.0,
  });
  return stoneCache;
}
