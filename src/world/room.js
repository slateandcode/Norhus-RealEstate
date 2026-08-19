import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { plasterMaterial } from '../mat/plaster.js';
import { plankMaterial } from '../mat/plank.js';
import { fabricMaterial } from '../mat/fabric.js';
import { nightGlassMaterial, metalMaterial } from '../mat/glass.js';
import { makeCanvas, colorTexture, contactShadow } from '../mat/maps.js';
import { seg, rng } from '../util.js';

// ============================================================
// The room. x +3..+9, z -5..+6, floor 3.4, ceiling 6.6.
// The window you chased for the whole first act is the one at (6.3, 5.2) —
// and from in here it's dark. It was never the window. It was a desk lamp,
// and somebody was sitting at it at 23:47, rendering the house you're in.
// ============================================================

const FLOOR = 3.4;

// ---------- screen textures ----------

function laptopScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#0c1013';
  g.fillRect(0, 0, 512, 320);

  // ---- left: 3D viewport — the house outside, mid-render ----
  g.fillStyle = '#080b0e';
  g.fillRect(14, 14, 306, 264);
  g.strokeStyle = 'rgba(70, 110, 125, 0.10)';
  g.lineWidth = 1;
  for (let gx = 14; gx <= 320; gx += 24) {
    g.beginPath(); g.moveTo(gx, 14); g.lineTo(gx, 278); g.stroke();
  }
  for (let gy = 14; gy <= 278; gy += 24) {
    g.beginPath(); g.moveTo(14, gy); g.lineTo(320, gy); g.stroke();
  }
  // wireframe building — same block, same FOURTEEN windows
  g.strokeStyle = '#57b8c9';
  g.lineWidth = 1.4;
  g.strokeRect(70, 44, 168, 196); // front face
  g.beginPath();
  g.moveTo(238, 44); g.lineTo(284, 62); g.lineTo(284, 232); g.lineTo(238, 240);
  g.stroke();
  g.beginPath();
  g.moveTo(64, 44); g.lineTo(244, 44); g.lineTo(290, 62);
  g.stroke();
  // 4 cols × 4 rows, minus the two bottom-centre bays = 14
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      if (row === 3 && (col === 1 || col === 2)) continue;
      const wx = 80 + col * 39;
      const wy = 54 + row * 46;
      // the awake window — right column, second row from the bottom
      if (col === 3 && row === 2) {
        g.save();
        g.shadowColor = '#ffb163';
        g.shadowBlur = 12;
        g.fillStyle = '#ffb163';
        g.fillRect(wx, wy, 24, 32);
        g.restore();
      } else {
        g.strokeRect(wx, wy, 24, 32);
      }
    }
  }
  g.strokeRect(140, 198, 28, 42); // the door
  // status line
  g.fillStyle = 'rgba(180, 200, 205, 0.6)';
  g.font = '700 13px monospace';
  g.fillText('noerhus_14.scene — RENDERING', 24, 300);
  g.strokeStyle = 'rgba(180, 200, 205, 0.35)';
  g.strokeRect(250, 291, 60, 8);
  g.fillStyle = '#57b8c9';
  g.fillRect(251, 292, 44, 6); // 73%

  // ---- right: code column ----
  const colors = ['#3f4a52', '#56636c', '#7b5a4b', '#57b8c9'];
  let y = 24;
  const rand = rng(7);
  while (y < 300) {
    let x = 334 + Math.floor(rand() * 2) * 18;
    const n = 1 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      const w = 20 + rand() * 60;
      g.fillStyle = colors[Math.floor(rand() * colors.length)];
      g.fillRect(x, y, Math.min(w, 498 - x), 8);
      x += w + 10;
      if (x > 480) break;
    }
    y += 18;
  }
  return colorTexture(c);
}

function phoneScreenTexture() {
  const [c, g] = makeCanvas(384, 768);
  // the screen plane lies face-up and the top-down camera sees it rotated
  // 180° — draw the whole thing flipped on both axes so the two cancel out
  g.translate(384, 768);
  g.scale(-1, -1);
  g.fillStyle = '#030304';
  g.fillRect(0, 0, 384, 768);
  g.fillStyle = 'rgba(233,228,216,0.4)';
  g.font = '600 22px monospace';
  g.fillText('23:47', 30, 48);
  g.shadowColor = '#c22736';
  g.shadowBlur = 40;
  g.fillStyle = '#cfc9bc';
  g.font = '900 140px sans-serif';
  g.textAlign = 'center';
  g.fillText('S&C', 192, 400);
  g.shadowBlur = 0;
  g.fillStyle = '#c22736';
  g.font = '700 22px monospace';
  g.fillText('1 NEW SIGNAL', 192, 484);
  g.fillStyle = 'rgba(233,228,216,0.4)';
  g.font = '16px monospace';
  g.fillText('slide to answer', 192, 700);
  g.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < 768; y += 4) g.fillRect(0, y, 384, 1);
  return colorTexture(c);
}

// analog wristwatch face frozen at 23:47
function watchFaceTexture() {
  const S = 256;
  const [c, g] = makeCanvas(S);
  // face-up disc, same 180° situation as the phone
  g.translate(S, S);
  g.scale(-1, -1);
  const cx = S / 2;
  g.fillStyle = '#0e0f11';
  g.beginPath();
  g.arc(cx, cx, S / 2, 0, 7);
  g.fill();
  // dial
  g.fillStyle = '#1c1d20';
  g.beginPath();
  g.arc(cx, cx, S / 2 - 10, 0, 7);
  g.fill();
  // markers
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r0 = i % 3 === 0 ? 86 : 96;
    g.strokeStyle = 'rgba(220,215,200,0.75)';
    g.lineWidth = i % 3 === 0 ? 5 : 2.5;
    g.beginPath();
    g.moveTo(cx + Math.sin(a) * r0, cx - Math.cos(a) * r0);
    g.lineTo(cx + Math.sin(a) * 108, cx - Math.cos(a) * 108);
    g.stroke();
  }
  // 23:47 -> hour hand just shy of 12, minute hand at 47
  const minA = (47 / 60) * Math.PI * 2;
  const hrA = ((11 + 47 / 60) / 12) * Math.PI * 2;
  g.strokeStyle = '#e6e0d2';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx, cx);
  g.lineTo(cx + Math.sin(hrA) * 52, cx - Math.cos(hrA) * 52);
  g.stroke();
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(cx, cx);
  g.lineTo(cx + Math.sin(minA) * 86, cx - Math.cos(minA) * 86);
  g.stroke();
  // seconds — crimson, stopped dead on the minute
  const secA = 0;
  g.strokeStyle = '#c22736';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx, cx);
  g.lineTo(cx + Math.sin(secA) * 92, cx - Math.cos(secA) * 92);
  g.stroke();
  g.fillStyle = '#e6e0d2';
  g.beginPath();
  g.arc(cx, cx, 6, 0, 7);
  g.fill();
  // tiny date window: a 23:47 digital inset — the one anachronism, deliberate
  g.fillStyle = '#0a0a0c';
  g.fillRect(cx - 26, cx + 40, 52, 20);
  g.fillStyle = '#ffb163';
  g.font = '700 15px monospace';
  g.textAlign = 'center';
  g.fillText('23:47', cx, cx + 55);
  return colorTexture(c);
}

const box = (w, h, d, x, y, z) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
};

export function createRoom() {
  const group = new THREE.Group();
  group.name = 'room';

  const plaster = plasterMaterial('#b9ac95', 41);
  const floorMat = plankMaterial('#5f4936', 6, 5);

  // ================= SHELL =================
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 11), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(6, FLOOR + 0.005, 0.5);
  floor.receiveShadow = true;
  group.add(floor);

  // ceiling — bug #6: the room has one now
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, 11), plasterMaterial('#847a66', 42));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(6, 6.6, 0.5);
  group.add(ceil);

  const walls = [];
  // south wall (facade, interior face at z 5.6) around the window (x 5.5..7.1, y 4.1..6.3)
  walls.push(box(2.5, 3.2, 0.12, 4.25, 5.0, 5.56));
  walls.push(box(1.9, 3.2, 0.12, 8.05, 5.0, 5.56));
  walls.push(box(1.6, 0.7, 0.12, 6.3, 3.75, 5.56));
  walls.push(box(1.6, 0.3, 0.12, 6.3, 6.45, 5.56));
  // north wall
  walls.push(box(6.2, 3.2, 0.16, 6, 5.0, -5.05));
  // east wall
  walls.push(box(0.16, 3.2, 11.2, 9.05, 5.0, 0.5));
  // west wall (shared with the hall) with the door opening z -3.8..-2.5, y..5.5
  walls.push(box(0.14, 3.2, 8.6, 2.95, 5.0, 1.9));      // z -2.4..6
  walls.push(box(0.14, 3.2, 1.16, 2.95, 5.0, -4.45));   // z -5..-3.87
  walls.push(box(0.14, 1.1, 1.4, 2.95, 6.05, -3.15));   // header
  const wallMesh = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(walls), plaster);
  wallMesh.receiveShadow = true;
  group.add(wallMesh);

  // skirting
  const skirt = new THREE.Mesh(
    BufferGeometryUtils.mergeGeometries([
      box(6.1, 0.12, 0.03, 6, FLOOR + 0.06, 5.5),
      box(6.1, 0.12, 0.03, 6, FLOOR + 0.06, -4.96),
      box(0.03, 0.12, 10.9, 8.97, FLOOR + 0.06, 0.4),
      box(0.03, 0.12, 10.9, 3.03, FLOOR + 0.06, 0.4),
    ]),
    new THREE.MeshStandardMaterial({ color: '#8c8272', roughness: 0.9 })
  );
  group.add(skirt);

  // ---- the window, from inside: dark. reveal + frame + night glass ----
  const winMat = new THREE.MeshStandardMaterial({ color: '#242220', roughness: 0.55 });
  const winParts = [];
  winParts.push(box(0.07, 2.2, 0.3, 5.54, 5.2, 5.75));
  winParts.push(box(0.07, 2.2, 0.3, 7.06, 5.2, 5.75));
  winParts.push(box(1.6, 0.07, 0.3, 6.3, 6.27, 5.75));
  winParts.push(box(1.6, 0.1, 0.34, 6.3, 4.13, 5.75)); // interior sill
  winParts.push(box(0.05, 2.1, 0.05, 6.3, 5.2, 5.7));  // mullion
  winParts.push(box(1.5, 0.05, 0.05, 6.3, 5.6, 5.7));  // transom
  const winFrame = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(winParts), winMat);
  group.add(winFrame);
  const nightGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1), nightGlassMaterial());
  nightGlass.rotation.y = Math.PI;
  nightGlass.position.set(6.3, 5.2, 5.72);
  group.add(nightGlass);
  // the faintest cold wash from the night outside
  const nightWash = new THREE.RectAreaLight('#1b2740', 0.4, 1.5, 2.1);
  nightWash.position.set(6.3, 5.2, 5.6);
  nightWash.lookAt(6.3, 4.4, -5);
  group.add(nightWash);

  // half-drawn curtain on one side — why the street sees a soft amber block
  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 2.5),
    fabricMaterial('#6e5c48', 44)
  );
  curtain.position.set(5.75, 5.15, 5.42);
  curtain.rotation.y = 0.06;
  group.add(curtain);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.2, 8), metalMaterial('#2a241c'));
  rod.rotation.z = Math.PI / 2;
  rod.position.set(6.3, 6.44, 5.42);
  group.add(rod);

  // ================= THE BED — unmade =================
  const bed = new THREE.Group();
  const bedFrame = new THREE.Mesh(box(1.7, 0.22, 2.1, 0, 0.26, 0), plankMaterial('#4a3826', 9, 1));
  const headboard = new THREE.Mesh(box(1.7, 0.75, 0.07, 0, 0.72, -1.06), plankMaterial('#4a3826', 9, 1));
  const mattress = new THREE.Mesh(box(1.6, 0.2, 2.0, 0, 0.47, 0), fabricMaterial('#cfc8b8', 45));
  // duvet thrown back — not made, not styled
  const duvet = new THREE.Mesh(box(1.5, 0.12, 1.25, -0.06, 0.6, 0.32), fabricMaterial('#a89e8a', 46));
  duvet.rotation.z = 0.05;
  duvet.rotation.y = -0.07;
  const duvetFold = new THREE.Mesh(box(1.1, 0.14, 0.5, 0.18, 0.64, -0.42), fabricMaterial('#b5ab96', 47));
  duvetFold.rotation.z = -0.09;
  duvetFold.rotation.y = 0.14;
  const pillow = new THREE.Mesh(box(0.6, 0.13, 0.38, -0.35, 0.6, -0.75), fabricMaterial('#d8d1c2', 48));
  pillow.rotation.y = 0.22;
  pillow.rotation.z = 0.05;
  bed.add(bedFrame, headboard, mattress, duvet, duvetFold, pillow);
  // clear of the ajar door: its leaf sweeps to x 4.30 at the full 74° swing
  bed.position.set(5.25, FLOOR, -3.6);
  group.add(bed);
  group.add((() => { const s = contactShadow(2.1, 2.5, 0.5); s.position.set(5.25, FLOOR + 0.012, -3.6); return s; })());

  // nightstand — lamp on it, OFF
  const stand = new THREE.Group();
  stand.add(new THREE.Mesh(box(0.42, 0.45, 0.36, 0, 0.225, 0), plankMaterial('#42311f', 10, 1)));
  const nsLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.02, 12), metalMaterial('#1c1a16'));
  nsLampBase.position.set(0, 0.46, 0);
  const nsLampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8), metalMaterial('#1c1a16'));
  nsLampPole.position.set(0, 0.58, 0);
  const nsShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.1, 0.12, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: '#4a4034', roughness: 1, side: THREE.DoubleSide })
  );
  nsShade.position.set(0, 0.72, 0);
  stand.add(nsLampBase, nsLampPole, nsShade);
  // pushed east, since the bed moved out of the door's way
  stand.position.set(6.75, FLOOR, -4.6);
  group.add(stand);
  group.add((() => { const s = contactShadow(0.55, 0.5, 0.45); s.position.set(6.75, FLOOR + 0.012, -4.6); return s; })());

  // rug
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 36), fabricMaterial('#5b5344', 49));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(5.4, FLOOR + 0.015, 0.6);
  rug.receiveShadow = true;
  group.add(rug);

  // framed prints — houses again, if you look
  const frameMat = new THREE.MeshStandardMaterial({ color: '#16130f', roughness: 0.45 });
  const printMat = new THREE.MeshStandardMaterial({ color: '#c9c1ae', roughness: 0.9 });
  for (const [x, w, h] of [[7.4, 0.55, 0.7], [8.2, 0.42, 0.55]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), frameMat);
    f.position.set(x, 5.35, -4.95);
    const pr = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1), printMat);
    pr.position.set(x, 5.35, -4.92);
    group.add(f, pr);
  }

  // ================= THE DESK — under the awake window =================
  const desk = new THREE.Group();
  const deskTopMat = plankMaterial('#6a4f36', 12, 1);
  desk.add(new THREE.Mesh(box(1.6, 0.05, 0.75, 0, 0.725, 0), deskTopMat));
  const legMat = metalMaterial('#191a1c');
  for (const [dx, dz] of [[-0.74, -0.32], [0.74, -0.32], [-0.74, 0.32], [0.74, 0.32]]) {
    desk.add(new THREE.Mesh(box(0.045, 0.7, 0.045, dx, 0.35, dz), legMat));
  }
  // slim drawer front
  desk.add(new THREE.Mesh(box(0.7, 0.1, 0.02, -0.3, 0.63, 0.375), deskTopMat));
  desk.position.set(6.3, FLOOR, 4.5);
  group.add(desk);
  group.add((() => { const s = contactShadow(1.9, 1.05, 0.5); s.position.set(6.3, FLOOR + 0.012, 4.5); return s; })());

  const TOP = FLOOR + 0.75; // 4.15 — the desk surface

  // chair — pushed back and turned. someone stood up.
  const chair = new THREE.Group();
  const chairFab = fabricMaterial('#3a3d42', 50);
  chair.add(new THREE.Mesh(box(0.46, 0.06, 0.44, 0, 0.46, 0), chairFab));
  const chairBack = new THREE.Mesh(box(0.44, 0.52, 0.05, 0, 0.78, -0.22), chairFab);
  chairBack.rotation.x = -0.1;
  chair.add(chairBack);
  chair.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8).translate(0, 0.24, 0), legMat));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(box(0.04, 0.03, 0.26, 0, 0.045, 0.14), legMat);
    spoke.rotation.y = a;
    chair.add(spoke);
  }
  chair.position.set(6.05, FLOOR, 3.25);
  chair.rotation.y = 0.85; // turned away from the desk
  group.add(chair);
  group.add((() => { const s = contactShadow(0.7, 0.7, 0.4); s.position.set(6.05, FLOOR + 0.012, 3.25); return s; })());

  // ---- desk lamp: ON. the only light in the room. the light everyone saw. ----
  const lampGroup = new THREE.Group();
  const lampMetal = metalMaterial('#141311');
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.025, 14), lampMetal);
  const lampArm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.45, 8), lampMetal);
  lampArm1.position.set(0.06, 0.22, 0.02);
  lampArm1.rotation.z = -0.35;
  const lampArm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.42, 8), lampMetal);
  lampArm2.position.set(0.1, 0.55, -0.05);
  lampArm2.rotation.z = 0.55;
  lampArm2.rotation.x = 0.2;
  const lampHead = new THREE.Mesh(
    new THREE.ConeGeometry(0.09, 0.14, 16, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#1a1815',
      roughness: 0.5,
      side: THREE.DoubleSide,
      emissive: '#ffb163',
      emissiveIntensity: 0.35,
    })
  );
  lampHead.position.set(-0.04, 0.72, -0.12);
  lampHead.rotation.x = 0.5;
  lampHead.rotation.z = 0.4;
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 12, 8),
    new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffcf9a', emissiveIntensity: 6 })
  );
  lampBulb.position.set(-0.07, 0.68, -0.16);
  lampGroup.add(lampBase, lampArm1, lampArm2, lampHead, lampBulb);
  // the base stands ON the desk, not off the back edge (z 4.875)
  lampGroup.position.set(6.65, TOP + 0.0125, 4.72);
  lampGroup.rotation.y = -2.2; // aimed back across the desk
  group.add(lampGroup);

  const deskSpot = new THREE.SpotLight('#ffb163', 9.5, 8, 0.82, 0.55, 2);
  deskSpot.position.set(6.75, 4.96, 4.78);
  deskSpot.target.position.set(6.5, TOP, 4.35);
  deskSpot.castShadow = true;
  deskSpot.shadow.mapSize.set(1024, 1024);
  deskSpot.shadow.bias = -0.002;
  deskSpot.shadow.camera.near = 0.2;
  deskSpot.shadow.camera.far = 9;
  group.add(deskSpot, deskSpot.target);

  // room ambient — barely
  const ambient = new THREE.AmbientLight('#241d18', 0.6);
  group.add(ambient);

  // ================= THE OBJECTS =================
  // laptop — open, mid-render
  const laptop = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({ color: '#2c2d30', roughness: 0.35, metalness: 0.7, envMapIntensity: 1.2 });
  laptop.add(new THREE.Mesh(box(0.34, 0.012, 0.23, 0, 0.006, 0), alu));
  // keyboard hint
  const keys = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.11),
    new THREE.MeshStandardMaterial({ color: '#1a1b1e', roughness: 0.8 })
  );
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(0, 0.013, 0.028);
  laptop.add(keys);
  const lid = new THREE.Group();
  lid.add(new THREE.Mesh(box(0.34, 0.225, 0.007, 0, 0.1125, 0), alu));
  const lapScreenMat = new THREE.MeshStandardMaterial({
    color: '#000000',
    emissive: '#ffffff',
    emissiveMap: laptopScreenTexture(),
    emissiveIntensity: 1.6,
    roughness: 0.9,
  });
  const lapScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.315, 0.2), lapScreenMat);
  lapScreen.position.set(0, 0.1125, 0.005);
  lid.add(lapScreen);
  lid.position.z = -0.115;
  lid.rotation.x = -0.42;
  laptop.add(lid);
  laptop.position.set(6.0, TOP + 0.008, 4.4);
  // hinge toward the window: the screen faces the chair — and the camera
  laptop.rotation.y = Math.PI + 0.28;
  group.add(laptop);

  // cold screen light against the lamp's warm — the reveal in two colours
  const lapLight = new THREE.RectAreaLight('#6fd0e0', 4, 0.32, 0.2);
  lapLight.position.set(6.0, TOP + 0.13, 4.32);
  lapLight.lookAt(6.05, TOP, 4.85);
  group.add(lapLight);

  // ---- the wristwatch: 23:47 ----
  const watch = new THREE.Group();
  const watchBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.011, 24),
    metalMaterial('#6a6d72')
  );
  const watchFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.0275, 24),
    new THREE.MeshStandardMaterial({
      map: watchFaceTexture(),
      roughness: 0.25,
      emissive: '#ffffff',
      emissiveMap: watchFaceTexture(),
      emissiveIntensity: 0.32,
    })
  );
  watchFace.rotation.x = -Math.PI / 2;
  watchFace.position.y = 0.006;
  const strapMat = new THREE.MeshStandardMaterial({ color: '#33261b', roughness: 0.65 });
  const strapA = new THREE.Mesh(box(0.021, 0.005, 0.055, 0, -0.004, 0.058), strapMat);
  strapA.rotation.x = -0.22;
  const strapB = new THREE.Mesh(box(0.021, 0.005, 0.055, 0, -0.004, -0.058), strapMat);
  strapB.rotation.x = 0.25;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.007, 8), metalMaterial('#4a4b4e'));
  crown.rotation.z = Math.PI / 2;
  crown.position.set(0.034, 0, 0);
  watch.add(watchBody, watchFace, strapA, strapB, crown);
  watch.scale.setScalar(1.45);
  watch.position.set(6.9, TOP + 0.018, 4.5);
  // face up — the camera comes to it from above, like the phone will
  watch.rotation.set(0.1, -0.55, -0.05);
  group.add(watch);
  group.add((() => { const s = contactShadow(0.16, 0.16, 0.5); s.position.set(6.9, TOP + 0.003, 4.5); return s; })());

  // ---- the phone: face-up, one new signal ----
  const phone = new THREE.Group();
  phone.add(new THREE.Mesh(
    box(0.078, 0.008, 0.16, 0, 0, 0),
    new THREE.MeshStandardMaterial({ color: '#0c0c0e', roughness: 0.3, metalness: 0.6, envMapIntensity: 1.3 })
  ));
  const phoneScreenMat = new THREE.MeshStandardMaterial({
    color: '#000000',
    emissive: '#ffffff',
    emissiveMap: phoneScreenTexture(),
    emissiveIntensity: 1.2,
    roughness: 0.85,
  });
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.15), phoneScreenMat);
  phoneScreen.rotation.x = -Math.PI / 2;
  phoneScreen.position.y = 0.0045;
  phone.add(phoneScreen);
  // squarely on the wood — the front edge of the desk is z 4.125
  phone.position.set(7.0, TOP + 0.012, 4.26);
  phone.rotation.y = -0.35;
  group.add(phone);
  group.add((() => { const s = contactShadow(0.13, 0.2, 0.45); s.position.set(7.0, TOP + 0.003, 4.26); return s; })());

  const phoneLight = new THREE.RectAreaLight('#d8dcff', 2, 0.07, 0.15);
  phoneLight.position.set(7.0, TOP + 0.03, 4.26);
  phoneLight.lookAt(7.0, TOP + 1, 4.26);
  group.add(phoneLight);

  // papers, scattered. the mug is empty and it's cold.
  const paperMat = new THREE.MeshStandardMaterial({ color: '#a89f8d', roughness: 0.95 });
  const paperRand = rng(23);
  for (let i = 0; i < 4; i++) {
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), paperMat);
    paper.rotation.x = -Math.PI / 2;
    paper.rotation.z = (paperRand() - 0.5) * 1.4;
    paper.position.set(
      5.75 + paperRand() * 0.9,
      TOP + 0.004 + i * 0.0012,
      4.62 + (paperRand() - 0.5) * 0.3
    );
    group.add(paper);
  }
  const mug = new THREE.Group();
  // a real vessel: you can see down into it, and it has a bottom
  const mugMat = new THREE.MeshStandardMaterial({
    color: '#5b6258',
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  mug.add(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.033, 0.095, 20, 1, true), mugMat));
  // the inside floor — sits above the base, so the cup has depth
  const mugFloor = new THREE.Mesh(new THREE.CircleGeometry(0.0339, 20), mugMat);
  mugFloor.rotation.x = -Math.PI / 2;
  mugFloor.position.y = -0.030;
  mug.add(mugFloor);
  // the underside, so it isn't hollow from below
  const mugBase = new THREE.Mesh(new THREE.CircleGeometry(0.033, 20), mugMat);
  mugBase.rotation.x = Math.PI / 2;
  mugBase.position.y = -0.0475;
  mug.add(mugBase);
  // the lip
  const mugRim = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0022, 6, 24), mugMat);
  mugRim.rotation.x = Math.PI / 2;
  mugRim.position.y = 0.0475;
  mug.add(mugRim);
  // the handle: a vertical C, both ends buried in the wall, bulging out along +x
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.007, 8, 20, Math.PI), mugMat);
  handle.position.set(0.033, 0, 0);
  handle.rotation.set(0, 0, -Math.PI / 2);
  mug.add(handle);
  mug.position.set(5.62, TOP + 0.048, 4.18);
  // turn the handle side-on to the camera that comes over the desk
  mug.rotation.y = -1.4;
  group.add(mug);

  // ================= UPDATE =================
  function update(p, t) {
    // the lamp is tungsten: it breathes, barely
    deskSpot.intensity = 9.5 + Math.sin(t * 1.35) * 0.4 + Math.sin(t * 9.7) * 0.12;
    lampBulb.material.emissiveIntensity = 6 + Math.sin(t * 1.35) * 0.4;
    // the phone brightens as the camera commits to it
    const closing = seg(p, 0.63, 0.72);
    phoneScreenMat.emissiveIntensity = 1.2 + closing * 0.6 + Math.sin(t * 2.2) * 0.05;
    phoneLight.intensity = 2 + closing * 1.5;
  }

  return { group, update };
}
