import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { brickMaterial, stoneMaterial } from '../mat/brick.js';
import { coldGlassMaterial, warmGlassMaterial, metalMaterial } from '../mat/glass.js';
import { makeGrass } from '../props/grass.js';
import { makeTree } from '../props/tree.js';
import { makeWallAndHedge } from '../props/fence.js';
import { makeGate } from '../props/gate.js';
import { makeStreetlamp } from '../props/streetlamp.js';
import { makeBike } from '../props/bike.js';
import { makeMailbox } from '../props/mailbox.js';
import { seg, smooth, rng } from '../util.js';
import { T } from '../timeline.js';

// ============================================================
// The house and the plot. Origin = centre of the house footprint,
// +Z toward the street. Facade plane at z = +6.
//
// Fourteen windows: columns x ±2.1 / ±6.3, rows y 1.8 / 5.2 / 8.6 / 12.
// 4×4 = 16 minus the two bottom-centre bays (door + blind panel) = 14.
// The awake one: (+6.3, 5.2) — right column, second row.
// ============================================================

export const AWAKE = { x: 6.3, y: 5.2, z: 6.0 };

const WIN_W = 1.6;
const WIN_H = 2.2;
const COLS = [-6.3, -2.1, 2.1, 6.3];
const ROWS = [1.8, 5.2, 8.6, 12.0];
const WALL_T = 0.4;       // facade thickness: z 5.6 .. 6.0
const REVEAL = 0.32;      // glass sits this deep behind the wall face
const BRICK_TILE = 1.7;   // metres of wall per brick-texture tile

// a box with UVs scaled so brick courses stay the same size on every piece
function facadeBox(w, h, d, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * (w / BRICK_TILE), uv.getY(i) * (h / BRICK_TILE));
  }
  geo.translate(x, y, z);
  return geo;
}

const plainBox = (w, h, d, x, y, z) => {
  const geo = new THREE.BoxGeometry(w, h, d);
  geo.translate(x, y, z);
  return geo;
};

export function createExterior({ mobile = false } = {}) {
  const group = new THREE.Group();
  group.name = 'exterior';

  // ================= THE FACADE =================
  const brick = [];
  const stone = [];
  const zMid = 6 - WALL_T / 2; // 5.8

  // --- vertical wall strips between window columns ---
  // window x-spans: 5.5..7.1 and 1.3..2.9 (both signs)
  const strips = [
    [-9, -7.1],
    [-5.5, -2.9],
    [2.9, 5.5],
    [7.1, 9],
  ];
  for (const [x0, x1] of strips) {
    brick.push(facadeBox(x1 - x0, 14, WALL_T, (x0 + x1) / 2, 7, zMid));
  }
  // centre strip [-1.3, 1.3] is interrupted by the door (1.8 × 3.0 at x = 0):
  brick.push(facadeBox(0.4, 3.2, WALL_T, -1.1, 1.6, zMid));  // left of door
  brick.push(facadeBox(0.4, 3.2, WALL_T, 1.1, 1.6, zMid));   // right of door
  brick.push(facadeBox(2.6, 14 - 3.2, WALL_T, 0, 3.2 + (14 - 3.2) / 2, zMid)); // above door

  // --- horizontal spandrels inside each window column ---
  // window y-spans: r ± 1.1  ->  gaps: 0..0.7, 2.9..4.1, 6.3..7.5, 9.7..10.9, 13.1..14
  const bands = [
    [0, 0.7],
    [2.9, 4.1],
    [6.3, 7.5],
    [9.7, 10.9],
    [13.1, 14],
  ];
  for (const cx of COLS) {
    for (const [y0, y1] of bands) {
      brick.push(facadeBox(WIN_W, y1 - y0, WALL_T, cx, (y0 + y1) / 2, zMid));
    }
    // the two bottom-centre bays are blind — flush brick, so nobody counting
    // windows from the street gets sixteen
    if (Math.abs(cx) < 3) {
      brick.push(facadeBox(WIN_W, WIN_H, WALL_T, cx, ROWS[0], zMid));
    }
  }

  // --- window reveals: recessed 0.32 m, hard shadow, reads as depth ---
  const windows = [];
  for (const cx of COLS) {
    for (const ry of ROWS) {
      if (Math.abs(cx) < 3 && ry === ROWS[0]) continue; // door + blind panel
      windows.push([cx, ry]);
      const zGlass = 6 - REVEAL;
      // reveal lining — four thin boxes framing the recess
      brick.push(facadeBox(0.08, WIN_H, REVEAL + 0.08, cx - WIN_W / 2 + 0.04, ry, 6 - (REVEAL + 0.08) / 2));
      brick.push(facadeBox(0.08, WIN_H, REVEAL + 0.08, cx + WIN_W / 2 - 0.04, ry, 6 - (REVEAL + 0.08) / 2));
      brick.push(facadeBox(WIN_W, 0.08, REVEAL + 0.08, cx, ry + WIN_H / 2 - 0.04, 6 - (REVEAL + 0.08) / 2));
      brick.push(facadeBox(WIN_W, 0.08, REVEAL + 0.08, cx, ry - WIN_H / 2 + 0.04, 6 - (REVEAL + 0.08) / 2));
      // sill + lintel — fourteen of each. That's where the repetition lives.
      stone.push(plainBox(WIN_W + 0.24, 0.09, 0.22, cx, ry - WIN_H / 2 - 0.045, 6.02));
      stone.push(plainBox(WIN_W + 0.16, 0.14, 0.12, cx, ry + WIN_H / 2 + 0.07, 6.0));
    }
  }

  // --- pilasters: five shallow brick piers, full height. the fins. ---
  for (const px of [-8.55, -4.2, 0, 4.2, 8.55]) {
    const y0 = px === 0 ? 3.6 : 0.8;   // the centre one starts above the door
    brick.push(facadeBox(0.52, 14 - y0, 0.1, px, y0 + (14 - y0) / 2, 6.05));
  }

  // --- string courses: four horizontal bands, one per floor line ---
  for (const cy of [3.5, 6.9, 10.3]) {
    stone.push(plainBox(18.3, 0.16, 0.1, 0, cy, 6.06));
  }

  // --- cornice with dentils at the roof lip ---
  stone.push(plainBox(18.7, 0.4, 12.7, 0, 14.1, 0));
  stone.push(plainBox(18.9, 0.14, 12.9, 0, 14.36, 0));
  for (let dx = -8.85; dx <= 8.85; dx += 0.45) {
    stone.push(plainBox(0.16, 0.16, 0.14, dx, 13.82, 6.05));
  }

  // --- plinth ---
  stone.push(plainBox(18.4, 0.8, 12.4, 0, 0.4, 0));

  // --- body: sides, back, roof (never seen closely — plain brick) ---
  brick.push(facadeBox(WALL_T, 14, 12, -8.8, 7, 0));
  brick.push(facadeBox(WALL_T, 14, 12, 8.8, 7, 0));
  // back wall sits BEHIND the hall's own lit north wall (z -6.0..-6.2), not in
  // front of it. At its old z -5.8 this dark brick slab occluded the hall wall
  // and the framed photos on the climb, so culling the exterior chapter at p .36
  // uncovered the whole lit backdrop in one frame — the hard cut into the house.
  // The camera never goes behind the house, so the back wall is free to move.
  brick.push(facadeBox(18, 14, WALL_T, 0, 7, -6.45));
  brick.push(facadeBox(18.6, 0.3, 12.6, 0, 14.5, 0));

  const facade = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(brick), brickMaterial());
  facade.castShadow = true;
  facade.receiveShadow = true;
  group.add(facade);

  const stonework = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(stone), stoneMaterial());
  stonework.receiveShadow = true;
  group.add(stonework);

  // ================= THE WINDOWS =================
  const zGlass = 6 - REVEAL;
  const frameGeos = [];
  const coldGeos = [];
  let awakeGlass = null;

  for (const [cx, ry] of windows) {
    const isAwake = cx === AWAKE.x && ry === AWAKE.y;
    // frame: thin cross + border
    const fw = 0.06;
    frameGeos.push(plainBox(WIN_W, fw, 0.07, cx, ry + WIN_H / 2 - fw / 2, zGlass + 0.02));
    frameGeos.push(plainBox(WIN_W, fw, 0.07, cx, ry - WIN_H / 2 + fw / 2, zGlass + 0.02));
    frameGeos.push(plainBox(fw, WIN_H, 0.07, cx - WIN_W / 2 + fw / 2, ry, zGlass + 0.02));
    frameGeos.push(plainBox(fw, WIN_H, 0.07, cx + WIN_W / 2 - fw / 2, ry, zGlass + 0.02));
    frameGeos.push(plainBox(fw * 0.8, WIN_H, 0.06, cx, ry, zGlass + 0.02));           // mullion
    frameGeos.push(plainBox(WIN_W, fw * 0.8, 0.06, cx, ry + WIN_H * 0.18, zGlass + 0.02)); // transom

    const glassGeo = new THREE.PlaneGeometry(WIN_W - 0.08, WIN_H - 0.08);
    glassGeo.translate(cx, ry, zGlass);
    if (isAwake) {
      awakeGlass = new THREE.Mesh(glassGeo, warmGlassMaterial());
      group.add(awakeGlass);
    } else {
      coldGeos.push(glassGeo);
    }
  }
  const frames = new THREE.Mesh(
    BufferGeometryUtils.mergeGeometries(frameGeos),
    new THREE.MeshStandardMaterial({ color: '#242220', roughness: 0.55 })
  );
  const coldGlass = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(coldGeos), coldGlassMaterial());
  group.add(frames, coldGlass);

  // warm spill from the awake window — onto the facade and down to the grass
  const spill = new THREE.RectAreaLight('#ffb163', 8, WIN_W, WIN_H);
  spill.position.set(AWAKE.x, AWAKE.y, 6.2);
  spill.lookAt(AWAKE.x, AWAKE.y - 2.4, 30);
  group.add(spill);
  const spillPoint = new THREE.PointLight('#ffb163', 5, 9, 2);
  spillPoint.position.set(AWAKE.x, AWAKE.y, 6.8);
  group.add(spillPoint);

  // ================= THE DOOR =================
  // frame + a leaf on a hinge group; it's ajar from the first frame,
  // and swings fully open as the camera reaches the threshold
  const doorGroup = new THREE.Group();
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#26231e', roughness: 0.6 });
  const df = [];
  df.push(plainBox(0.12, 3.1, 0.46, -0.95, 1.55, 0));
  df.push(plainBox(0.12, 3.1, 0.46, 0.95, 1.55, 0));
  df.push(plainBox(2.02, 0.12, 0.46, 0, 3.11, 0));
  const doorFrame = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(df), doorFrameMat);
  doorGroup.add(doorFrame);
  // stone surround + step
  const surround = new THREE.Mesh(plainBox(2.6, 0.16, 1.2, 0, 0.08, 0.55), stoneMaterial());
  doorGroup.add(surround);

  const hinge = new THREE.Group();
  hinge.position.set(-0.88, 0, -0.05);
  const leaf = new THREE.Group();
  const leafBody = new THREE.Mesh(
    plainBox(1.74, 2.98, 0.09, 0.88, 1.5, 0),
    new THREE.MeshStandardMaterial({ color: '#38332b', roughness: 0.5 })
  );
  leafBody.castShadow = false;
  // small glass pane in the upper third — the cold rim you'll see from the hall
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.6),
    coldGlassMaterial()
  );
  pane.position.set(0.88, 2.35, 0.05);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    metalMaterial('#6a5c3a')
  );
  knob.position.set(1.6, 1.45, 0.09);
  leaf.add(leafBody, pane, knob);
  hinge.add(leaf);
  doorGroup.add(hinge);
  doorGroup.position.set(0, 0, 5.8);
  group.add(doorGroup);

  // ================= THE PLOT =================
  // soil / grass base
  const gardenGround = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 15),
    new THREE.MeshStandardMaterial({ color: '#20251a', roughness: 1 })
  );
  gardenGround.rotation.x = -Math.PI / 2;
  gardenGround.position.set(0, 0, 12.5);
  gardenGround.receiveShadow = true;
  group.add(gardenGround);

  // pavement z 20..23, then road, then fog
  const pavement = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 3.2),
    new THREE.MeshStandardMaterial({ color: '#20211f', roughness: 0.95 })
  );
  pavement.rotation.x = -Math.PI / 2;
  pavement.position.set(0, 0.02, 21.5);
  pavement.receiveShadow = true;
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 26),
    new THREE.MeshStandardMaterial({ color: '#101210', roughness: 1 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, 36);
  group.add(pavement, road);
  const kerb = new THREE.Mesh(plainBox(60, 0.14, 0.24, 0, 0.07, 23.1), stoneMaterial());
  group.add(kerb);

  // stone path: nine slabs, slightly irregular, gate -> door
  const slabRand = rng(9);
  const slabGeos = [];
  for (let i = 0; i < 9; i++) {
    const z = 17.9 - i * 1.32;
    const g = plainBox(
      1.6 + slabRand() * 0.14,
      0.07,
      1.14 + slabRand() * 0.1,
      (slabRand() - 0.5) * 0.12,
      0.035,
      z + (slabRand() - 0.5) * 0.08
    );
    g.rotateY((slabRand() - 0.5) * 0.05);
    slabGeos.push(g);
  }
  const path = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(slabGeos), stoneMaterial());
  path.receiveShadow = true;
  group.add(path);

  // wall, hedge, gate
  group.add(makeWallAndHedge());
  group.add(makeGate());

  // bare tree — it's November
  const tree = makeTree();
  tree.position.set(-8, 0, 13);
  group.add(tree);

  // streetlamp on the pavement
  const lamp = makeStreetlamp();
  lamp.position.set(10, 0, 21);
  group.add(lamp);

  // mailbox, bike
  const mailbox = makeMailbox();
  mailbox.position.set(2.2, 0, 18.2);
  mailbox.rotation.y = -0.2;
  group.add(mailbox);
  const bike = makeBike();
  bike.position.set(-6, 0.02, 6.75);
  bike.rotation.z = 0.13; // leaning on the facade
  group.add(bike);

  // grass — the front garden
  const grass = makeGrass({ mobile });
  group.add(grass.mesh);

  // ================= THE NEIGHBOURS =================
  // The street doesn't stop at our plot. The two blocks that flank the house are
  // real buildings: brick, sills, cornice, a door, cold glass. They read at 45 m
  // through the fog, so they get the rhythm of the main facade, not its detail.
  const bgMat = new THREE.MeshStandardMaterial({ color: '#101216', roughness: 1 });

  // no lit windows out here: the whole site rests on exactly one window being awake
  function makeBgBuilding({ w, h, d, x, z, cols, rows }) {
    const b = new THREE.Group();
    const front = d / 2;   // local +z face — the one that looks at the street

    b.add(new THREE.Mesh(plainBox(w, h, d, 0, h / 2, 0), bgMat));  // stands on the ground

    const stone = [
      plainBox(w + 0.4, 0.7, d + 0.4, 0, 0.35, 0),          // plinth
      plainBox(w + 0.5, 0.35, d + 0.5, 0, h - 0.4, 0),      // cornice
      plainBox(1.9, 0.3, 0.5, 0, 0.15, front + 0.2),        // step
      plainBox(2.3, 3.3, 0.16, 0, 1.65, front + 0.06),      // door surround
    ];
    const panes = [];
    for (const cx of cols) {
      for (const ry of rows) {
        if (Math.abs(cx) < 1.6 && ry === rows[0]) continue;  // the door's bay
        stone.push(plainBox(1.64, 0.08, 0.18, cx, ry - 1.14, front + 0.04)); // sill
        stone.push(plainBox(1.56, 0.10, 0.10, cx, ry + 1.14, front + 0.02)); // lintel
        // the body is a solid box: glass sits just proud of its face, not inside it
        const pane = new THREE.PlaneGeometry(1.4, 2.0);
        pane.translate(cx, ry, front + 0.03);
        panes.push(pane);
      }
    }
    // the doorway itself, dark, in the mouth of the stone surround
    const doorHole = new THREE.PlaneGeometry(1.5, 2.7);
    doorHole.translate(0, 1.35, front + 0.15);
    b.add(new THREE.Mesh(doorHole, new THREE.MeshBasicMaterial({ color: '#07080a' })));

    b.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(stone), stoneMaterial()));
    b.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(panes), coldGlassMaterial()));

    b.position.set(x, 0, z);
    return b;
  }

  // the two that flank the house from the street: detailed, grassed
  group.add(makeBgBuilding({
    w: 12, h: 17, d: 10, x: -26, z: -16,
    cols: [-3.9, 0, 3.9], rows: [2.6, 6.4, 10.2, 14.0],
  }));
  group.add(makeBgBuilding({
    w: 9, h: 12, d: 9, x: 31, z: -18,
    cols: [-2.2, 2.2], rows: [2.6, 6.0, 9.4],
  }));

  // the far pair stay silhouettes — they're 45 m of fog away
  for (const [w, h, d, x, z] of [
    [14, 11, 10, -32, 28],
    [10, 15, 9, 32, 32],
  ]) {
    const bg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bgMat);
    bg.position.set(x, h / 2, z);
    group.add(bg);
  }

  // ground for them to stand on — the neighbourhood behind and beside the plot.
  // Sits just under gardenGround so the two never fight over the same pixels.
  // runs far enough back that the fog eats its edge before the sky can show under it
  const farGround = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 200),
    new THREE.MeshStandardMaterial({ color: '#20251a', roughness: 1 })
  );
  farGround.rotation.x = -Math.PI / 2;
  farGround.position.set(0, -0.04, -60);
  group.add(farGround);

  // and grass at their feet, like the house has
  const grassA = makeGrass({
    mobile, count: 2600, seed: 3301, scale: 1.4,
    bounds: { x: [-33, -19], z: [-11, -7.6] }, filter: () => true,
  });
  const grassB = makeGrass({
    mobile, count: 2000, seed: 3302, scale: 1.4,
    bounds: { x: [26, 36], z: [-13.5, -10.2] }, filter: () => true,
  });
  group.add(grassA.mesh, grassB.mesh);

  // ================= SKY =================
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(110, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {},
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 zenith = vec3(0.063, 0.102, 0.180);   // #101a2e
          vec3 horizon = vec3(0.227, 0.290, 0.408);  // #3a4a68
          vec3 col = mix(horizon, zenith, pow(h, 0.62));
          // the bruise of a just-gone sun, low in the west
          float west = max(dot(normalize(vDir.xz), vec2(-0.94, 0.34)), 0.0);
          float low = smoothstep(0.30, 0.02, vDir.y);
          col += vec3(0.79, 0.42, 0.25) * pow(west, 6.0) * low * 0.55;
          // below the horizon: city dark
          col = mix(col, vec3(0.03, 0.035, 0.05), smoothstep(0.02, -0.12, vDir.y));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  sky.name = 'sky';
  group.add(sky);

  // ================= EXTERIOR LIGHT RIG =================
  const hemi = new THREE.HemisphereLight('#2b3a55', '#181712', 0.45);
  group.add(hemi);

  // the poster's print-key: a hard rake across the facade, left to right,
  // that exists only while the frame is monochrome. It sculpts the reveals,
  // sills and pilasters into the reference's repeating greys, then dies as
  // the colour blooms out of the window and the dusk world takes over.
  const posterKey = new THREE.DirectionalLight('#cdd3de', 0);
  posterKey.position.set(-26, 9, 30);
  posterKey.target.position.set(9, 9, 0);
  group.add(posterKey, posterKey.target);

  const moon = new THREE.DirectionalLight('#8fa8d8', 0.5);
  moon.position.set(-24, 22, 26);
  moon.target.position.set(2, 6, 4);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.left = -24;
  moon.shadow.camera.right = 24;
  moon.shadow.camera.top = 24;
  moon.shadow.camera.bottom = -8;
  moon.shadow.camera.near = 2;
  moon.shadow.camera.far = 90;
  moon.shadow.bias = -0.001;
  group.add(moon, moon.target);

  // ================= UPDATE =================
  const flickerRand = rng(147);
  function update(p, t) {
    // the print-key leaves with the monochrome
    posterKey.intensity = (1 - seg(p, T.mono[0], T.mono[1])) * 6.0;

    // the front door: ajar from frame one, swings as you reach it
    const swing = smooth(seg(p, T.doorSwing[0], T.doorSwing[1]));
    hinge.rotation.y = -(0.30 + swing * 1.55);

    // the awake window breathes like tungsten, brightens as you stare
    if (awakeGlass) {
      const gaze = seg(p, 0.15, 0.27);
      awakeGlass.material.emissiveIntensity =
        3.5 + Math.sin(t * 1.35) * 0.22 + Math.sin(t * 7.1) * 0.05 + gaze * 1.3;
      spill.intensity = 8 + Math.sin(t * 1.35) * 0.5;
    }
    grass.update(t);
  }

  return { group, update, awake: AWAKE };
}
