import * as THREE from 'three';
import { makeCanvas } from './maps.js';

// A small generated dusk equirect through PMREM. Five lines of payoff:
// it fixes the phone, the laptop chassis, the gate and all fourteen windows.
export function makeDuskEnv(renderer) {
  const W = 512;
  const H = 256;
  const [c, g] = makeCanvas(W, H);

  // sky: zenith -> horizon
  const sky = g.createLinearGradient(0, 0, 0, H * 0.55);
  sky.addColorStop(0, '#101a2e');
  sky.addColorStop(0.75, '#2c3a55');
  sky.addColorStop(1, '#3a4a68');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H * 0.55);

  // ground: near-black street bounce
  const ground = g.createLinearGradient(0, H * 0.55, 0, H);
  ground.addColorStop(0, '#20242c');
  ground.addColorStop(0.2, '#12141a');
  ground.addColorStop(1, '#080a0d');
  g.fillStyle = ground;
  g.fillRect(0, H * 0.55, W, H * 0.45);

  // the bruise of a just-gone sun, low in the west
  const bruise = g.createRadialGradient(W * 0.78, H * 0.54, 4, W * 0.78, H * 0.54, W * 0.2);
  bruise.addColorStop(0, 'rgba(201,106,63,0.55)');
  bruise.addColorStop(0.4, 'rgba(160,80,60,0.2)');
  bruise.addColorStop(1, 'rgba(160,80,60,0)');
  g.fillStyle = bruise;
  g.fillRect(0, 0, W, H);

  // a streetlamp's worth of sodium in the east, faint
  const sodium = g.createRadialGradient(W * 0.22, H * 0.58, 2, W * 0.22, H * 0.58, W * 0.08);
  sodium.addColorStop(0, 'rgba(255,179,92,0.5)');
  sodium.addColorStop(1, 'rgba(255,179,92,0)');
  g.fillStyle = sodium;
  g.fillRect(0, 0, W, H);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromEquirectangular(tex).texture;
  tex.dispose();
  pmrem.dispose();
  return envMap;
}
