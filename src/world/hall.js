import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import { plasterMaterial } from '../mat/plaster.js';
import { plankMaterial } from '../mat/plank.js';
import { fabricMaterial } from '../mat/fabric.js';
import { metalMaterial, nightGlassMaterial } from '../mat/glass.js';
import { makeCanvas, colorTexture } from '../mat/maps.js';
import { contactShadow } from '../mat/maps.js';
import { seg, smooth, rng } from '../util.js';
import { T } from '../timeline.js';

// ============================================================
// The hallway and the stairs. Darkest place in the site — it should be.
// Entry hall: x -3..+3, z -2..+6, floor 0, ceiling 3.2.
// Stairs: x -1.5..+0.5, z -2 -> -5, 12 treads, rising 0 -> 3.4.
// Landing: y 3.4, around the stairwell. The ajar door is in the x=+3 wall.
// Every framed photo on the climb is a photograph of a house.
// ============================================================

const RISE = 3.4 / 12;
const RUN = 3.0 / 12;

// a small sepia photograph of a house — each one different, seeded.
// the last one on the climb is *this* house, with one window lit.
function housePhotoTexture(spec) {
  const isThisHouse = spec.kind === 'now';
  const [c, g] = makeCanvas(128, 160);
  const rand = rng(spec.seed);
  const jit = () => (rand() - 0.5) * 1.1;   // the hand that drew these wasn't steady

  // aged paper
  g.fillStyle = isThisHouse ? '#1a1b20' : '#d8cdb4';
  g.fillRect(0, 0, 128, 160);
  const ink = isThisHouse ? 'rgba(190,200,215,0.9)' : 'rgba(58,44,30,0.85)';
  g.strokeStyle = ink;
  g.fillStyle = ink;
  g.lineWidth = 1.4;

  if (isThisHouse) {
    // the Nørhus facade — fourteen windows, one of them awake
    g.strokeRect(24, 30, 80, 104);
    g.strokeRect(20, 24, 88, 6); // cornice
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 4; row++) {
        if (row === 3 && (col === 1 || col === 2)) continue;
        const wx = 30 + col * 19;
        const wy = 38 + row * 24;
        if (col === 3 && row === 2) {
          g.save();
          g.fillStyle = '#ffb163';
          g.shadowColor = '#ffb163';
          g.shadowBlur = 8;
          g.fillRect(wx, wy, 11, 15);
          g.restore();
        } else {
          g.strokeRect(wx, wy, 11, 15);
        }
      }
    }
    g.strokeRect(56, 114, 14, 20); // the door
  } else {
    // the same plot, earlier. each photograph is one step of the house growing
    // into the block we're standing in: cottage -> villa -> terrace -> Nørhus.
    const GROUND = 134;
    const { storeys, cols, w: bw, roof, year } = spec;
    const bh = storeys * 24;
    const bx = (128 - bw) / 2;
    const by = GROUND - bh;
    const mid = bx + bw / 2;

    // the neighbours it was eventually built into
    if (spec.neighbours) {
      g.strokeRect(bx - 20, by + 14, 20, bh - 14);
      g.strokeRect(bx + bw, by + 10, 20, bh - 10);
    }

    g.strokeRect(bx + jit(), by + jit(), bw, bh);

    // roof
    g.beginPath();
    if (roof === 'gable') {
      g.moveTo(bx - 6, by);
      g.lineTo(mid, by - 26);
      g.lineTo(bx + bw + 6, by);
    } else if (roof === 'hip') {
      g.moveTo(bx - 5, by);
      g.lineTo(bx + 13, by - 15);
      g.lineTo(bx + bw - 13, by - 15);
      g.lineTo(bx + bw + 5, by);
    } else if (roof === 'parapet') {
      g.rect(bx - 3, by - 7, bw + 6, 7);
    } else {
      // cornice + a string course per floor: this one is already Nørhus
      g.rect(bx - 4, by - 9, bw + 8, 9);
      for (let r = 1; r < storeys; r++) {
        g.moveTo(bx, by + r * 24);
        g.lineTo(bx + bw, by + r * 24);
      }
    }
    g.stroke();

    if (spec.chimneys) {
      for (let i = 0; i < spec.chimneys; i++) {
        g.strokeRect(bx + 10 + i * (bw - 26), by - 15, 7, 9);
      }
    }

    // windows — the ground row opens up for the door
    for (let r = 0; r < storeys; r++) {
      for (let i = 0; i < cols; i++) {
        const wcx = bx + (bw / cols) * (i + 0.5);
        if (r === storeys - 1 && Math.abs(wcx - mid) < 12) continue;
        g.strokeRect(wcx - 5 + jit(), by + 5 + r * 24 + jit(), 10, 13);
      }
    }
    g.strokeRect(mid - 6, GROUND - 20, 12, 20); // the door

    if (spec.tree) {
      g.beginPath();
      g.moveTo(bx - 14, GROUND);
      g.lineTo(bx - 14, GROUND - 22);
      g.stroke();
      g.beginPath();
      g.arc(bx - 14, GROUND - 29, 9, 0, 7);
      g.stroke();
    }
    if (spec.fence) {
      for (let x = 10; x < 120; x += 8) {
        g.beginPath();
        g.moveTo(x, GROUND + 4);
        g.lineTo(x, GROUND - 5);
        g.stroke();
      }
    }

    // ground line
    g.beginPath();
    g.moveTo(8, GROUND + jit());
    g.lineTo(120, GROUND + jit());
    g.stroke();

    // handwritten-ish caption
    g.fillStyle = 'rgba(58,44,30,0.55)';
    g.font = 'italic 10px serif';
    g.textAlign = 'center';
    g.fillText(`${year}`, 64 + jit(), 149);
    g.textAlign = 'left';
  }

  // vignette of age
  const vg = g.createRadialGradient(64, 80, 30, 64, 80, 110);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(40,25,10,0.28)');
  g.fillStyle = vg;
  g.fillRect(0, 0, 128, 160);

  return colorTexture(c);
}

const box = (w, h, d, x, y, z) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
};

// a worn brass name plate on an apartment door
function doorPlateTexture(label) {
  const [c, g] = makeCanvas(128, 64);
  g.fillStyle = '#241d13';
  g.fillRect(0, 0, 128, 64);
  const gr = g.createLinearGradient(0, 4, 0, 60);
  gr.addColorStop(0, '#8a7442');
  gr.addColorStop(0.45, '#6d5a33');
  gr.addColorStop(1, '#7f6c3e');
  g.fillStyle = gr;
  g.fillRect(4, 4, 120, 56);
  g.fillStyle = 'rgba(30,24,14,0.85)';
  g.font = `700 ${label.length > 7 ? 15 : 21}px Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 64, 34);
  return colorTexture(c);
}

export function createHall() {
  const group = new THREE.Group();
  group.name = 'hall';

  const plaster = plasterMaterial('#8f887a', 21);      // dim hallway plaster
  const plasterDark = plasterMaterial('#6e6759', 22);
  const floorMat = plankMaterial('#584231', 4, 4);

  // ================= SHELL =================
  // ground floor — the full footprint z -6..+6, so there is boards, not sky,
  // beside and behind the stairs
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 12), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.01, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const walls = [];
  // west wall — full height, both floors
  walls.push(box(0.2, 6.6, 12, -3.1, 3.3, 0));
  // east wall — ground floor solid; upstairs has the door opening z -3.8..-2.5, y 3.4..5.5
  walls.push(box(0.2, 3.4, 12, 3.1, 1.7, 0));                    // ground run
  walls.push(box(0.2, 3.2, 6.2, 3.1, 5.0, 2.9));                 // upstairs, hall side (z -0.2..6)
  walls.push(box(0.2, 3.2, 2.2, 3.1, 5.0, -4.9));                // upstairs, north of opening (z -6..-3.8)
  walls.push(box(0.2, 3.2, 2.3, 3.1, 5.0, -1.35));               // between opening and hall run (z -2.5..-0.2)
  walls.push(box(0.2, 1.1, 1.3, 3.1, 6.05, -3.15));              // header above the door
  // north wall (the wall you face on the climb)
  walls.push(box(6.2, 6.6, 0.2, 0, 3.3, -6.1));
  // interior face of the facade, around the front door
  walls.push(box(2.1, 3.2, 0.1, -1.95, 1.6, 5.62));
  walls.push(box(2.1, 3.2, 0.1, 1.95, 1.6, 5.62));
  walls.push(box(6, 0.25, 0.1, 0, 3.32, 5.62));
  // upstairs, the same facade from inside — the corridor. two dark windows at
  // x ±2.1: these are the two middle columns the street sees, answered.
  walls.push(box(0.1, 3.2, 0.1, -2.95, 5.0, 5.62));
  walls.push(box(2.6, 3.2, 0.1, 0, 5.0, 5.62));
  walls.push(box(0.1, 3.2, 0.1, 2.95, 5.0, 5.62));
  for (const cx of [-2.1, 2.1]) {
    walls.push(box(1.6, 0.7, 0.1, cx, 3.75, 5.62)); // under the sill
    walls.push(box(1.6, 0.3, 0.1, cx, 6.45, 5.62)); // over the head
  }
  const wallMesh = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(walls), plaster);
  wallMesh.receiveShadow = true;
  group.add(wallMesh);

  // the corridor windows: reveal, frame, and the night behind them
  const corridorWinMat = new THREE.MeshStandardMaterial({ color: '#242220', roughness: 0.55 });
  const corridorWin = [];
  for (const cx of [-2.1, 2.1]) {
    corridorWin.push(box(0.07, 2.2, 0.3, cx - 0.76, 5.2, 5.75));
    corridorWin.push(box(0.07, 2.2, 0.3, cx + 0.76, 5.2, 5.75));
    corridorWin.push(box(1.6, 0.07, 0.3, cx, 6.27, 5.75));
    corridorWin.push(box(1.6, 0.1, 0.34, cx, 4.13, 5.75)); // sill
    corridorWin.push(box(0.05, 2.1, 0.05, cx, 5.2, 5.7));  // mullion
    corridorWin.push(box(1.5, 0.05, 0.05, cx, 5.6, 5.7));  // transom
  }
  group.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(corridorWin), corridorWinMat));
  for (const cx of [-2.1, 2.1]) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.1), nightGlassMaterial());
    g.rotation.y = Math.PI;
    g.position.set(cx, 5.2, 5.72);
    group.add(g);
  }

  // hall ceiling at 3.2 (over z -2..6) — double-sided, it is also a floor's underside.
  // clone: plasterMaterial caches by tint+seed and the other walls share that instance.
  const hallCeilMat = plasterDark.clone();
  hallCeilMat.side = THREE.DoubleSide;
  const hallCeil = new THREE.Mesh(new THREE.PlaneGeometry(6, 8), hallCeilMat);
  hallCeil.rotation.x = Math.PI / 2;
  hallCeil.position.set(0, 3.2, 2);
  group.add(hallCeil);

  // landing floor at 3.4 — U-shape around the stairwell (x -1.5..0.5, z -5..-2),
  // plus the corridor slab that carries it over the front hall (z -2..6)
  const landing = [];
  landing.push(box(6, 0.2, 1.0, 0, 3.3, -5.5));      // full strip z -6..-5
  landing.push(box(1.5, 0.2, 3.0, -2.25, 3.3, -3.5)); // west strip
  landing.push(box(2.5, 0.2, 3.0, 1.75, 3.3, -3.5));  // east strip
  landing.push(box(6, 0.19, 8, 0, 3.305, 2));         // corridor floor over the hall
  const landingMesh = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(landing), floorMat);
  landingMesh.receiveShadow = true;
  group.add(landingMesh);

  // upstairs ceiling — high, at 6.6, over the landing AND the corridor
  const landCeil = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 12.2), plasterDark);
  landCeil.rotation.x = Math.PI / 2;
  landCeil.position.set(0, 6.6, 0);
  group.add(landCeil);

  // ================= STAIRS =================
  const stairParts = [];
  for (let i = 0; i < 12; i++) {
    const y = (i + 1) * RISE;
    const z = -2 - (i + 0.5) * RUN;
    stairParts.push(box(2.0, 0.045, RUN + 0.04, -0.5, y, z));            // tread
    stairParts.push(box(2.0, RISE, 0.03, -0.5, y - RISE / 2, z + RUN / 2)); // riser
  }
  const stairs = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(stairParts), floorMat);
  stairs.receiveShadow = true;
  group.add(stairs);

  // closed stringer under the run
  const stringer = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.3, 4.4), plasterDark);
  stringer.position.set(-0.5, 1.52, -3.5);
  stringer.rotation.x = Math.atan2(3.4, 3.0);
  group.add(stringer);

  // handrail on the west side of the run
  const railMat = metalMaterial('#151311');
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.9, 8), railMat);
  rail.position.set(-1.45, 2.5, -3.5);
  rail.rotation.x = Math.PI / 2 - Math.atan2(3.4, 3.0);
  group.add(rail);
  for (let i = 0; i < 5; i++) {
    const z = -2.2 - i * 0.65;
    const y = ((-z - 2) / 3) * 3.4;
    const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.85, 6), railMat);
    bal.position.set(-1.45, y + 0.48, z);
    group.add(bal);
  }
  // landing guard rail along the stairwell east edge
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.0, 8), railMat);
  guard.rotation.x = Math.PI / 2;
  guard.position.set(0.55, 4.3, -3.5);
  group.add(guard);

  // ================= SET DRESSING =================
  // runner rug, slightly crooked
  const runner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 6.4),
    fabricMaterial('#43222a', 31)
  );
  runner.rotation.x = -Math.PI / 2;
  runner.rotation.z = 0.012;
  runner.position.set(0, 0.02, 2.4);
  runner.receiveShadow = true;
  group.add(runner);

  // two coats on wall pegs. one pair of shoes. Placed mid-hall, ahead of the
  // camera during the whisper beat — set dressing nobody sees doesn't exist.
  const peg = metalMaterial('#3a3226');
  for (const [z, col, sag] of [[1.5, '#2e3138', 0.05], [0.85, '#3d3226', -0.04]]) {
    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6), peg);
    hook.rotation.z = Math.PI / 2;
    hook.position.set(-2.94, 2.05, z);
    group.add(hook);
    const coat = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.05, 0.42),
      fabricMaterial(col, 33 + z)
    );
    coat.position.set(-2.82, 1.52, z + 0.02);
    coat.rotation.x = sag;
    coat.rotation.y = (z * 7) % 0.2 - 0.1;
    group.add(coat);
  }
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#241c14', roughness: 0.7 });
  for (const dx of [-0.1, 0.12]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.27), shoeMat);
    shoe.position.set(-2.5 + dx, 0.04, 2.1 + (dx > 0 ? 0.06 : 0));
    shoe.rotation.y = dx > 0 ? 0.35 : 0.1;
    group.add(shoe);
  }
  group.add((() => { const s = contactShadow(0.8, 0.6, 0.4); s.position.set(-2.45, 0.015, 2.12); return s; })());

  // a slim console table with a bowl (keys — someone lives here)
  const console1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.3), plankMaterial('#4a3826', 8, 1));
  console1.position.set(2.55, 0.9, 1.3);
  const legG = new THREE.CylinderGeometry(0.02, 0.02, 0.9, 8);
  for (const [dx, dz] of [[-0.4, -0.1], [0.4, -0.1], [-0.4, 0.1], [0.4, 0.1]]) {
    const leg = new THREE.Mesh(legG, shoeMat);
    leg.position.set(2.55 + dx, 0.45, 1.3 + dz);
    group.add(leg);
  }
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.06, 0.05, 12),
    new THREE.MeshStandardMaterial({ color: '#7a6a4a', roughness: 0.4, metalness: 0.5 })
  );
  bowl.position.set(2.55, 0.95, 1.3);
  group.add(console1, bowl);
  group.add((() => { const s = contactShadow(1.1, 0.5, 0.45); s.position.set(2.55, 0.015, 1.3); return s; })());

  // ================= THE PHOTOGRAPHS =================
  // framed photos climbing the north wall — every one a house. not family. houses.
  const frameMat = new THREE.MeshStandardMaterial({ color: '#16130f', roughness: 0.45 });
  const matMat = new THREE.MeshStandardMaterial({ color: '#cfc6b2', roughness: 0.95 });
  // one plot, one century. you climb past it in order.
  const photos = [
    // [x, y, w, h, spec]  on the north wall (z = -6), rising with the climb
    [-1.60, 2.55, 0.50, 0.62, { kind: 'history', seed: 51, year: 1912, storeys: 1, cols: 2, w: 52, roof: 'gable', tree: true }],
    [-0.74, 3.14, 0.44, 0.55, { kind: 'history', seed: 52, year: 1938, storeys: 2, cols: 3, w: 66, roof: 'hip', fence: true }],
    [0.12, 3.72, 0.55, 0.68, { kind: 'history', seed: 53, year: 1954, storeys: 3, cols: 3, w: 74, roof: 'parapet', chimneys: 2, neighbours: true }],
    [0.99, 4.31, 0.46, 0.58, { kind: 'history', seed: 54, year: 1971, storeys: 4, cols: 4, w: 88, roof: 'cornice' }],
    [1.85, 4.90, 0.58, 0.72, { kind: 'now', seed: 56 }],   // the last one is this house
  ];
  for (const [x, y, w, h, spec] of photos) {
    const isThis = spec.kind === 'now';
    const tex = housePhotoTexture(spec);
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.045), frameMat);
    f.position.set(x, y, -5.97);
    f.rotation.z = ((spec.seed * 13) % 5 - 2) * 0.008;  // not quite level — lived in
    const mat2 = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.07, h - 0.07), matMat);
    mat2.position.set(x, y, -5.944);
    mat2.rotation.z = f.rotation.z;
    const print = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.16, h - 0.16),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.9,
        // lifted just enough to read in the dark of the climb
        emissive: '#ffffff',
        emissiveMap: tex,
        emissiveIntensity: isThis ? 0.3 : 0.16,
      })
    );
    print.position.set(x, y, -5.94);
    print.rotation.z = f.rotation.z;
    group.add(f, mat2, print);
  }

  // ================= LIGHT — the held breath =================
  const ambient = new THREE.AmbientLight('#1a1f2b', 0.9);
  group.add(ambient);

  // somebody left the hall lamp on, dim — the coats and the runner must read
  const hallLamp = new THREE.PointLight('#c9a06a', 7, 8, 2);
  hallLamp.position.set(0, 2.9, 2.0);
  group.add(hallLamp);
  const hallShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.13, 0.14, 14, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#3a332a',
      roughness: 1,
      side: THREE.DoubleSide,
      emissive: '#ffb877',
      emissiveIntensity: 0.9,
    })
  );
  hallShade.position.set(0, 3.02, 2.0);
  group.add(hallShade);

  // the only reason to keep climbing: warm spill at the top of the stairs,
  // leaking through the ajar door
  const climbLight = new THREE.PointLight('#ffb163', 7, 10, 2);
  climbLight.position.set(1.5, 4.9, -3.3);
  group.add(climbLight);

  // a faint warm wash down the stairwell so the photographs read on the climb
  const stairWash = new THREE.PointLight('#c9955c', 2.2, 6, 2);
  stairWash.position.set(0, 3.4, -4.4);
  group.add(stairWash);

  // cold rim from the door glass behind you — the street you just left
  const doorRim = new THREE.PointLight('#8fa8d8', 2.2, 9, 2);
  doorRim.position.set(0, 2.3, 5.2);
  group.add(doorRim);

  // ================= THE OTHER FLATS =================
  // Closed doors on both hallway walls, and one on the landing. Without these the
  // building has no neighbours — and the flat we walk into makes no sense.
  // Danish plates: TV = til venstre, TH = til højre, MF = midt for, as you face
  // the stairs. Our room is 1. TH — behind the far-right lit window.
  const leafMat = new THREE.MeshStandardMaterial({ color: '#4a4038', roughness: 0.55 });
  const knobMat = metalMaterial('#6a5c3a');
  const matMatDark = new THREE.MeshStandardMaterial({ color: '#1a1713', roughness: 1 });

  // [wallCentreX, wallFaceX, z, floorY, knobSide, plate]
  const flats = [
    [-3.1, -3.0, -1.09, 0, 1, 'ST. TV.'],
    [-3.1, -3.0, 3.41, 0, -1, 'ST. MF.'],
    [3.1, 3.0, 0.16, 0, -1, 'ST. TH.'],
    [3.1, 3.0, 3.66, 0, 1, 'VICEVÆRT'],
    // the neighbour across our own landing: the other second-floor flat, the one
    // behind the window left of ours. Their light is off.
    [-3.1, -3.0, -4.4, 3.4, 1, '1. TV.'],
  ];
  const flatLeaves = [];
  const flatJambs = [];
  const flatMats = [];
  for (const [wx, fx, zc, by, ks, label] of flats) {
    const inward = fx < 0 ? 1 : -1; // from the wall face into the hallway
    flatLeaves.push(box(0.05, 2.05, 1.24, fx, by + 1.025, zc));
    flatJambs.push(box(0.26, 2.15, 0.08, wx, by + 1.075, zc - 0.68));
    flatJambs.push(box(0.26, 2.15, 0.08, wx, by + 1.075, zc + 0.68));
    flatJambs.push(box(0.26, 0.09, 1.44, wx, by + 2.15, zc));
    flatMats.push(box(0.38, 0.015, 0.9, fx + inward * 0.19, by + 0.018, zc));

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), knobMat);
    knob.position.set(fx + inward * 0.06, by + 1.02, zc + ks * 0.5);
    group.add(knob);

    const plateTex = doorPlateTexture(label);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.07),
      new THREE.MeshStandardMaterial({
        map: plateTex,
        roughness: 0.4,
        metalness: 0.5,
        emissive: '#ffffff',
        emissiveMap: plateTex,
        emissiveIntensity: 0.1,
      })
    );
    plate.position.set(fx + inward * 0.03, by + 1.62, zc);
    plate.rotation.y = inward > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(plate);
  }
  const flatLeafMesh = new THREE.Mesh(BufferGeometryUtils.mergeGeometries(flatLeaves), leafMat);
  flatLeafMesh.receiveShadow = true;
  group.add(flatLeafMesh);
  group.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(flatJambs), frameMat));
  group.add(new THREE.Mesh(BufferGeometryUtils.mergeGeometries(flatMats), matMatDark));

  // our own door, named — on the wall beside the ajar opening, facing the landing
  const ourPlateTex = doorPlateTexture('1. TH.');
  const ourPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 0.07),
    new THREE.MeshStandardMaterial({
      map: ourPlateTex,
      roughness: 0.4,
      metalness: 0.5,
      emissive: '#ffffff',
      emissiveMap: ourPlateTex,
      emissiveIntensity: 0.18,
    })
  );
  ourPlate.position.set(2.99, 5.02, -2.3);
  ourPlate.rotation.y = -Math.PI / 2;
  group.add(ourPlate);

  // ================= THE AJAR DOOR =================
  const ajar = new THREE.Group();
  const ajarHinge = new THREE.Group();
  const ajarLeaf = new THREE.Mesh(
    box(0.05, 2.05, 1.24, 0, 1.025, 0.62),
    new THREE.MeshStandardMaterial({ color: '#4a4038', roughness: 0.55 })
  );
  const ajarKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 10, 8),
    metalMaterial('#6a5c3a')
  );
  ajarKnob.position.set(-0.05, 1.02, 1.12);
  ajarHinge.add(ajarLeaf, ajarKnob);
  // hinged on the north jamb of the opening (z = -3.8), swinging into the room
  ajarHinge.position.set(0, 0, 0);
  ajar.add(ajarHinge);
  ajar.position.set(3.1, 3.4, -3.8);
  group.add(ajar);
  // door frame
  const jamb = new THREE.Mesh(
    BufferGeometryUtils.mergeGeometries([
      box(0.26, 2.15, 0.08, 0, 1.075, -0.02),
      box(0.26, 2.15, 0.08, 0, 1.075, 1.34),
      box(0.26, 0.09, 1.44, 0, 2.15, 0.66),
    ]),
    frameMat
  );
  jamb.position.set(3.1, 3.4, -3.8);
  group.add(jamb);

  // ================= UPDATE =================
  function update(p, t) {
    // ajar at 22°, opens to 74° as you reach the landing
    const swing = smooth(seg(p, T.ajarSwing[0], T.ajarSwing[1]));
    ajarHinge.rotation.y = 0.38 + swing * 0.92;
    // the climb light breathes very slightly — someone's lamp, not a fixture
    climbLight.intensity = 6 + Math.sin(t * 1.35) * 0.35;
  }

  return { group, update };
}
