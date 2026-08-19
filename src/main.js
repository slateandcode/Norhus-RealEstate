import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createExterior, AWAKE } from './world/exterior.js';
import { createHall } from './world/hall.js';
import { createRoom } from './world/room.js';
import { createStudio } from './world/studio.js';
import { createComposer } from './post.js';
import { makeDuskEnv } from './mat/env.js';
import { createShell } from './ui/shell.js';
import { createCopy } from './ui/copy.js';
import { createChapters } from './chapters.js';
import { seg, smooth, makePath } from './util.js';
import { T } from './timeline.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE =
  Math.min(window.screen.width, window.screen.height) < 768 ||
  /Mobi|Android/i.test(navigator.userAgent);

// one dial over every grain value the rail and the void ask for
const GRAIN = 0.7;

// ---------- renderer ----------
const canvas = document.getElementById('scene');
// antialias: false is intentional — the composer's targets carry samples: 4
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, MOBILE ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;                       // bug #9, closed
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

RectAreaLightUniformsLib.init();

// ---------- the world: one continuous space, street to phone ----------
const world = new THREE.Scene();
world.background = new THREE.Color('#12182a');
world.fog = new THREE.FogExp2('#12182a', 0.012);         // bug #11, closed
world.environment = makeDuskEnv(renderer);               // bug #10, closed

const exterior = createExterior({ mobile: MOBILE });
const hall = createHall();
const room = createRoom();
world.add(exterior.group, hall.group, room.group);

// dark void behind the ajar front door while the hall doesn't exist yet
const hallVoid = new THREE.Mesh(
  new THREE.PlaneGeometry(2.4, 3.3),
  new THREE.MeshBasicMaterial({ color: '#040303' })
);
hallVoid.position.set(0, 1.6, 5.45);
hallVoid.rotation.y = Math.PI;
exterior.group.add(hallVoid);

const studio = createStudio();

const post = createComposer(renderer);

// ---------- chapter gating ----------
const chapters = createChapters([
  { group: exterior.group, range: [-0.01, 0.36] },
  // hall lives to .60: the ajar door and its jamb frame the room shot until the
  // camera is locked down on the watch. cutting at .50 popped them mid-view.
  { group: hall.group, range: [0.24, 0.60] },
  { group: room.group, range: [0.42, 0.76] },
]);

// ---------- the camera rail — §3.1, with scalar channels ----------
const camera = new THREE.PerspectiveCamera(82, 1, 0.05, 240);

const rail = makePath([
  //     pos                     look                 fov  roll  shake grain  vig  exp   near
  { t: 0.000, pos: [8.20, 0.70, 9.60], look: [6.00, 12.60, -1.2], fov: 82, roll: -3.0, shake: 0.35, grain: 0.030, vig: 0.34, exp: 1.25, near: 0.05 },
  { t: 0.030, pos: [8.05, 0.80, 9.90], look: [5.90, 12.20, -1.1], fov: 81, roll: -2.6, shake: 0.35 },
  { t: 0.055, pos: [5.60, 1.30, 13.6], look: [3.60, 10.00, 0.0], fov: 74, roll: -1.6, shake: 0.5 },
  { t: 0.080, pos: [1.70, 1.95, 18.2], look: [1.00, 7.60, 0.5], fov: 64, roll: -0.6, shake: 0.7 },
  { t: 0.100, pos: [0.00, 2.30, 23.6], look: [0.00, 5.70, 0.0], fov: 62, roll: 0, shake: 1.0, grain: 0.022, vig: 0.28, exp: 1.00 },
  { t: 0.150, pos: [0.00, 2.00, 20.6], look: [0.50, 6.00, 4.0], fov: 56, roll: 0 },
  { t: 0.195, pos: [0.20, 1.72, 16.5], look: [AWAKE.x, AWAKE.y, AWAKE.z], fov: 52, roll: 0 },
  { t: 0.240, pos: [0.30, 1.70, 12.0], look: [AWAKE.x, AWAKE.y, AWAKE.z], fov: 48, roll: 0 },
  { t: 0.275, pos: [0.10, 1.66, 8.5], look: [0.00, 2.00, 6.0], fov: 58, roll: 0, grain: 0.026 },
  { t: 0.290, pos: [0.00, 1.65, 5.2], look: [0.00, 1.70, 0.0], fov: 62, roll: 0, grain: 0.032, vig: 0.36 },
  { t: 0.350, pos: [0.00, 1.65, 1.5], look: [0.00, 1.60, -4.0], fov: 62, roll: 0, grain: 0.045, vig: 0.45, exp: 1.02 },
  { t: 0.415, pos: [0.00, 3.20, -3.2], look: [0.00, 4.20, -6.0], fov: 60, roll: 0, shake: 0.7 },
  { t: 0.455, pos: [0.00, 5.00, -5.0], look: [2.20, 5.00, -4.0], fov: 58, roll: 0, shake: 0.55 },
  { t: 0.510, pos: [2.60, 5.00, -3.6], look: [5.50, 4.60, 2.0], fov: 55, roll: 0, shake: 0.4, grain: 0.038, vig: 0.4, exp: 1.08 },
  { t: 0.560, pos: [5.00, 4.75, 1.2], look: [6.40, 4.30, 4.5], fov: 50, roll: 0, shake: 0.2 },
  // the watch: arrive, then dwell. locked-off — no handheld left.
  { t: 0.585, pos: [6.70, 4.74, 4.02], look: [6.90, 4.18, 4.50], fov: 44, roll: 0, shake: 0.0, grain: 0.03, vig: 0.42, exp: 1.15, near: 0.03 },
  { t: 0.605, pos: [6.83, 4.62, 4.22], look: [6.90, 4.18, 4.50], fov: 42, roll: 0, shake: 0.0 },
  // the laptop: arrive by .632, hold through .665
  { t: 0.632, pos: [6.38, 4.52, 3.88], look: [6.02, 4.27, 4.40], fov: 40, roll: 0 },
  { t: 0.665, pos: [6.32, 4.49, 3.94], look: [6.00, 4.27, 4.40], fov: 40, roll: 0 },
  // straight down over the phone
  { t: 0.692, pos: [7.00, 4.37, 4.14], look: [7.00, 4.16, 4.26], fov: 38, roll: 0, near: 0.02 },
  { t: 0.700, pos: [7.00, 4.34, 4.13], look: [7.00, 4.16, 4.26], fov: 38, roll: 0 },
  { t: 0.740, pos: [7.00, 4.21, 4.24], look: [7.00, 4.16, 4.26], fov: 30, roll: 0, grain: 0.10, vig: 0.55, near: 0.012 },
]);

// ---------- UI ----------
const shell = createShell({ reducedMotion });
const copy = createCopy({ reducedMotion });

// ---------- scroll: critically damped spring ----------
//
// This was `current += (target - current) * 0.075` — a plain exponential decay. Two
// problems with that, and they're both felt rather than seen:
//
//   1. No ease-IN. Exponential decay moves *fastest on the first frame* and crawls
//      forever after. Every scroll flick starts with a jerk and ends with a slow leak.
//      A spring accelerates from rest, which is what a camera that weighs something does.
//
//   2. Framerate-dependent. A fixed 0.075 per frame converges twice as fast at 120Hz
//      as at 60Hz — the site literally has a different feel on a different monitor.
//
// A critically damped spring fixes both: it eases in, it eases out, it never overshoots,
// and the implicit-Euler form below is unconditionally stable at any dt.
// SPRING_HZ is the one number worth tuning. Lower = heavier, more cinematic, more lag.
const SPRING_HZ = 1.05;

let target = 0;
let current = 0;
let vel = 0;
let elapsed = 0;

function readScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  target = max > 0 ? window.scrollY / max : 0;
}
window.addEventListener('scroll', readScroll, { passive: true });
readScroll();

function spring(dt) {
  const omega = 2 * Math.PI * SPRING_HZ;
  const f = 1 + 2 * dt * omega;
  const oo = omega * omega;
  const hoo = dt * oo;
  const hhoo = dt * hoo;
  const det = 1 / (f + hhoo);
  const x = current;
  const v = vel;
  current = (f * x + dt * v + hhoo * target) * det;
  vel = (v + hoo * (target - x)) * det;

  // park it when it's done, so we're not integrating noise forever
  if (Math.abs(target - current) < 0.00012 && Math.abs(vel) < 0.0004) {
    current = target;
    vel = 0;
  }
}

// test hook: jump straight to a progress point
window.__jump = (p) => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  window.scrollTo(0, p * max);
  target = p;
  current = p;
  vel = 0; // teleport, don't fling
};

// test hook: /#p=0.42 jumps straight to a beat on load
const hashP = parseFloat((location.hash.match(/p=([\d.]+)/) || [])[1]);
if (!Number.isNaN(hashP)) {
  requestAnimationFrame(() => window.__jump(hashP));
}

// test hook: live state probe
window.__debug = () => ({
  p: current,
  target,
  mix: post.uniforms.uMix.value,
  mono: post.uniforms.uMono.value,
  cam: camera.position.toArray().map((v) => +v.toFixed(2)),
  fov: +camera.fov.toFixed(1),
  warm: [+post.uniforms.uWarmC.value.x.toFixed(3), +post.uniforms.uWarmC.value.y.toFixed(3)],
  calls: renderer.info.render.calls,
  tris: renderer.info.render.triangles,
});

// test hook: synchronous canvas capture, downscaled
window.__shot = (w = 960) => {
  advance(current, reducedMotion ? 0 : elapsed);
  const scale = w / canvas.width;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = Math.round(canvas.height * scale);
  off.getContext('2d').drawImage(canvas, 0, 0, off.width, off.height);
  return off.toDataURL('image/jpeg', 0.6);
};

// ---------- frame loop ----------
const clock = new THREE.Clock();
const rendererSize = new THREE.Vector2();
const awakeV = new THREE.Vector3();

function advance(p, t) {
  // some embedded contexts resize the window without firing 'resize'
  renderer.getSize(rendererSize);
  if (rendererSize.x !== window.innerWidth || rendererSize.y !== window.innerHeight) {
    resize();
  }

  const aspect = window.innerWidth / window.innerHeight;
  chapters.update(p);

  // ---- the walk ---- (rail keys are authored in absolute p, 0 → .740)
  const k = rail(Math.min(p, T.walk[1]));
  const breathe = reducedMotion ? 0 : k.shake;
  camera.position.set(
    k.pos[0] + Math.sin(t * 0.35) * 0.03 * breathe,
    k.pos[1] + Math.sin(t * 0.5) * 0.05 * breathe,
    k.pos[2]
  );
  // dev hook: override the current rail frame from the console (__k0 = {pos, look})
  if (window.__k0) {
    if (window.__k0.pos) camera.position.set(...window.__k0.pos);
    if (window.__k0.look) k.look = window.__k0.look;
    if (window.__k0.fov) k.fov = window.__k0.fov;
  }
  camera.lookAt(k.look[0], k.look[1], k.look[2]);
  camera.rotateZ(THREE.MathUtils.degToRad(k.roll));
  // the rail owns baseFov; portrait applies a multiplier, never an assignment
  camera.fov = k.fov * (aspect < 0.8 ? 1.2 : 1);
  camera.near = k.near;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();

  hallVoid.visible = p < 0.25;

  exterior.update(p, t);
  hall.update(p, t);
  room.update(p, t);
  studio.update(p, t, aspect);

  // ---- the cut: the only lie in the site gets the only transition ----
  const cut = smooth(seg(p, T.cut[0], T.cut[1]));
  post.uniforms.uMix.value = cut;

  // rgb split spikes only while the cut is hot
  const spike = seg(p, T.cut[0], T.cut[0] + 0.018) * (1 - seg(p, T.cut[1] - 0.014, T.cut[1] + 0.004));
  const flicker = reducedMotion ? 0.6 : 0.55 + 0.45 * Math.abs(Math.sin(t * 13.0) * Math.sin(t * 7.3));
  post.uniforms.uShift.value = spike * 0.028 * flicker;

  // ---- the poster: mono + the colour blooming out of the window ----
  const mono = 1 - seg(p, T.mono[0], T.mono[1]);
  post.uniforms.uMono.value = mono;
  post.uniforms.uWarmR.value = 0.06 + smooth(seg(p, T.warmBloom[0], T.warmBloom[1])) * 1.54;
  if (mono > 0.001) {
    awakeV.set(AWAKE.x, AWAKE.y, AWAKE.z).project(camera);
    post.uniforms.uWarmC.value.set(awakeV.x * 0.5 + 0.5, awakeV.y * 0.5 + 0.5);
  }

  // ---- grain / vignette / exposure: rail before the cut, void after ----
  const after = seg(p, T.cut[0], T.cut[1]);
  const studioCalm = seg(p, 0.80, 0.96);
  post.uniforms.uGrain.value =
    THREE.MathUtils.lerp(k.grain, 0.10 - studioCalm * 0.055, after) * GRAIN;
  post.uniforms.uVignette.value = THREE.MathUtils.lerp(k.vig, 0.60, after);
  renderer.toneMappingExposure = THREE.MathUtils.lerp(k.exp, 1.0, after);
  post.uniforms.uTime.value = t;

  post.render(world, camera, studio.scene, studio.camera);
  shell.update(p);
  copy.update(p);
}

function frame() {
  // clamp dt so a backgrounded tab doesn't return and fling the spring across the site
  const dt = Math.min(clock.getDelta(), 1 / 30);

  if (reducedMotion) {
    current = target;
    vel = 0;
  } else {
    elapsed += dt;
    spring(dt);
  }

  advance(current, reducedMotion ? 0 : elapsed);
  requestAnimationFrame(frame);
}

// ---------- resize ----------
function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  post.resize();
  // NOTE: fov is a rail channel — resize never assigns it (§3.2b)
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  studio.camera.aspect = w / h;
  studio.camera.updateProjectionMatrix();
  shell.setPortrait(w / h < 0.8);
  readScroll();
}
window.addEventListener('resize', resize);
resize();

// ---------- the shell is the loader ----------
// paper + type are DOM/SVG: they exist from the first paint. The 3D fades
// up inside the cutout once fonts are in and a real frame has rendered.
requestAnimationFrame(frame);
Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]).then(() => {
  requestAnimationFrame(() => shell.markReady());
});
