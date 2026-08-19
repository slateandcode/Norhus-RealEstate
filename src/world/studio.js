import * as THREE from 'three';
import { makeCanvas, colorTexture } from '../mat/maps.js';
import { seg, smooth, rng, makePath } from '../util.js';
import { T } from '../timeline.js';

// ============================================================
// ACT IV — the studio. A dark void where the house you just walked
// through rebuilds itself in wireframe: facade, hall, stairs, the
// photographs, the room, the desk, the watch. Then the name, the
// services as objects in space, the work, and the CTA.
// ============================================================

const CYAN = '#57b8c9';
const AMBER = '#ffb163';

// ---------- line-drawing helpers ----------
function lineSet(segments, color = CYAN, opacity = 1) {
  const pos = new Float32Array(segments.length * 6);
  segments.forEach((s, i) => pos.set(s, i * 6));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.LineSegments(geo, mat);
}

function boxEdges(w, h, d, x, y, z) {
  const out = [];
  const xs = [x - w / 2, x + w / 2];
  const ys = [y - h / 2, y + h / 2];
  const zs = [z - d / 2, z + d / 2];
  for (const yy of ys) for (const zz of zs) out.push([xs[0], yy, zz, xs[1], yy, zz]);
  for (const xx of xs) for (const zz of zs) out.push([xx, ys[0], zz, xx, ys[1], zz]);
  for (const xx of xs) for (const yy of ys) out.push([xx, yy, zs[0], xx, yy, zs[1]]);
  return out;
}

// rectangle on the z = zc plane
function rectXY(cx, cy, w, h, zc) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  return [
    [x0, y0, zc, x1, y0, zc],
    [x1, y0, zc, x1, y1, zc],
    [x1, y1, zc, x0, y1, zc],
    [x0, y1, zc, x0, y0, zc],
  ];
}

function circleSegs(cx, cy, cz, r, n = 24) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    out.push([
      cx + Math.cos(a0) * r, cy, cz + Math.sin(a0) * r,
      cx + Math.cos(a1) * r, cy, cz + Math.sin(a1) * r,
    ]);
  }
  return out;
}

// ---------- panel textures ----------
function servicePanelTexture(num, title, lines) {
  const [c, g] = makeCanvas(512, 300);
  g.fillStyle = '#0e161b';
  g.fillRect(0, 0, 512, 300);
  g.strokeStyle = 'rgba(87,184,201,0.55)';
  g.lineWidth = 2.5;
  g.strokeRect(6, 6, 500, 288);
  g.strokeStyle = 'rgba(87,184,201,0.14)';
  for (let x = 6; x < 506; x += 25) {
    g.beginPath(); g.moveTo(x, 6); g.lineTo(x, 294); g.stroke();
  }
  g.fillStyle = '#c22736';
  g.font = '700 34px monospace';
  g.fillText(num, 36, 70);
  g.fillStyle = '#e9e4d8';
  g.font = '900 88px sans-serif';
  g.fillText(title, 36, 168);
  g.fillStyle = 'rgba(190,184,168,0.95)';
  g.font = '24px monospace';
  lines.forEach((ln, i) => g.fillText(ln, 36, 216 + i * 38));
  return colorTexture(c);
}

function workScreenTexture(kind) {
  const [c, g] = makeCanvas(512, 300);
  const rand = rng(kind.seed);
  g.fillStyle = kind.bg;
  g.fillRect(0, 0, 512, 300);

  if (kind.id === 'norhus') {
    // the poster itself — dark facade, one amber window
    g.fillStyle = '#131416';
    g.fillRect(0, 0, 512, 300);
    g.fillStyle = '#1e1f22';
    g.fillRect(150, 20, 212, 280);
    for (let cc = 0; cc < 4; cc++) {
      for (let rr = 0; rr < 4; rr++) {
        if (rr === 3 && (cc === 1 || cc === 2)) continue;
        g.fillStyle = cc === 3 && rr === 2 ? AMBER : '#0b0c0e';
        g.fillRect(170 + cc * 48, 40 + rr * 62, 28, 40);
      }
    }
  } else if (kind.id === 'tide') {
    // commerce — big type, product blocks
    for (let i = 0; i < 4; i++) {
      g.fillStyle = `hsl(${16 + i * 8}, ${34 + rand() * 20}%, ${64 - i * 9}%)`;
      g.fillRect(26 + i * 122, 90, 104, 150);
    }
    g.fillStyle = '#20140c';
    g.font = '900 54px sans-serif';
    g.fillText('TIDE', 26, 64);
  } else if (kind.id === 'mono') {
    // type foundry — glyph wall
    g.fillStyle = '#e6e1d4';
    g.font = '900 200px serif';
    g.fillText('Åa', 40, 220);
    g.font = '900 90px sans-serif';
    g.fillStyle = '#c22736';
    g.fillText('Rg', 330, 150);
    g.fillStyle = '#e6e1d4';
    g.font = '400 26px monospace';
    g.fillText('MONO — 6 axes', 330, 220);
  } else {
    // festival — noise bars
    for (let i = 0; i < 48; i++) {
      g.fillStyle = `hsla(${180 + rand() * 60}, 70%, ${40 + rand() * 30}%, 0.8)`;
      const h = 20 + rand() * 190;
      g.fillRect(10 + i * 10.4, 280 - h, 7, h);
    }
    g.fillStyle = '#eef';
    g.font = '900 44px sans-serif';
    g.fillText('ØRSTED FEST', 24, 60);
  }
  // caption strip
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.fillRect(0, 262, 512, 38);
  g.fillStyle = '#e9e4d8';
  g.font = '16px monospace';
  g.fillText(kind.caption, 14, 286);
  return colorTexture(c);
}

export function createStudio() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050607');
  scene.fog = new THREE.FogExp2('#050607', 0.008);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 260);

  // ================= THE REBUILD =================
  // each fragment: a wireframe piece of the house, snapping into place
  const rebuild = new THREE.Group();
  scene.add(rebuild);

  const fragments = [];
  function addFragment(segs, { color = CYAN, from, rot = 0.6, window: win }) {
    const holder = new THREE.Group();
    const lines = lineSet(segs, color, 0);
    holder.add(lines);
    rebuild.add(holder);
    fragments.push({ holder, mat: lines.material, from, rot, win });
  }

  // the facade — box + cornice. lands as the dissolve finishes, so the cut never
  // opens on an empty void: the house is already arriving through the noise.
  addFragment(
    [...boxEdges(18, 14, 12, 0, 7, 0), ...boxEdges(18.7, 0.4, 12.7, 0, 14.1, 0)],
    { from: [-14, 10, -16], window: [0.0, 0.30] }
  );
  // fourteen windows + the door, on the facade plane
  const winSegs = [];
  for (const cx of [-6.3, -2.1, 2.1, 6.3]) {
    for (const ry of [1.8, 5.2, 8.6, 12.0]) {
      if (Math.abs(cx) < 3 && ry === 1.8) continue;
      winSegs.push(...rectXY(cx, ry, 1.6, 2.2, 6.02));
    }
  }
  winSegs.push(...rectXY(0, 1.5, 1.8, 3.0, 6.02));
  addFragment(winSegs, { from: [30, -12, 24], window: [0.08, 0.42] });
  // the awake one, amber, snapping in last of the facade parts
  addFragment(rectXY(6.3, 5.2, 1.6, 2.2, 6.06), {
    color: AMBER,
    from: [12, 26, 18],
    window: [0.16, 0.52],
  });
  // the hall + stairs
  const stairSegs = [];
  for (let i = 0; i < 12; i++) {
    const y = ((i + 1) * 3.4) / 12;
    const z = -2 - (i + 0.5) * 0.25;
    stairSegs.push(...boxEdges(2.0, 0.06, 0.27, -0.5, y, z));
  }
  addFragment([...boxEdges(6, 3.2, 8, 0, 1.6, 2), ...stairSegs], {
    from: [-30, -16, 20],
    window: [0.22, 0.58],
  });
  // the photographs — five small rectangles climbing
  const photoSegs = [];
  [[-1.6, 2.55], [-0.74, 3.14], [0.12, 3.72], [0.99, 4.31], [1.85, 4.9]].forEach(
    ([px, py]) => photoSegs.push(...rectXY(px, py, 0.5, 0.62, -5.9))
  );
  addFragment(photoSegs, { from: [18, 30, -26], window: [0.30, 0.65] });
  // the room + the bed
  addFragment(
    [...boxEdges(6, 3.2, 11, 6, 5, 0.5), ...boxEdges(1.7, 0.6, 2.1, 5.25, 3.75, -3.6)],
    { from: [34, 16, -20], window: [0.38, 0.72] }
  );
  // the desk, the laptop, the phone
  addFragment(
    [
      ...boxEdges(1.6, 0.75, 0.75, 6.3, 3.78, 4.5),
      ...boxEdges(0.34, 0.24, 0.26, 6.0, 4.28, 4.4),
      ...boxEdges(0.078, 0.02, 0.16, 7.0, 4.17, 4.26),
    ],
    { from: [-18, 28, 28], window: [0.46, 0.84] }
  );
  // the watch — amber circle with two hands. it arrives last.
  addFragment(
    [
      ...circleSegs(6.9, 4.18, 4.5, 0.34, 32),
      [6.9, 4.18, 4.5, 6.9, 4.18, 4.29],
      [6.9, 4.18, 4.5, 7.06, 4.18, 4.62],
    ],
    { color: AMBER, from: [0, 34, 40], rot: 1.6, window: [0.58, 0.96] }
  );

  // node points at snap targets
  const nodeRand = rng(77);
  const NODE_COUNT = 260;
  const nodePos = new Float32Array(NODE_COUNT * 3);
  for (let i = 0; i < NODE_COUNT; i++) {
    nodePos[i * 3] = (nodeRand() - 0.5) * 44;
    nodePos[i * 3 + 1] = nodeRand() * 22;
    nodePos[i * 3 + 2] = (nodeRand() - 0.5) * 60 - 10;
  }
  const nodeGeo = new THREE.BufferGeometry();
  nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
  const nodeMat = new THREE.PointsMaterial({
    color: CYAN,
    size: 0.14,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  scene.add(new THREE.Points(nodeGeo, nodeMat));

  // grid floor
  const grid = new THREE.GridHelper(240, 120, '#20444e', '#101d22');
  grid.material.transparent = true;
  grid.material.opacity = 0;
  scene.add(grid);

  // ================= SERVICES — three objects in space =================
  const services = new THREE.Group();
  const serviceDefs = [
    { num: '01', title: '3D', lines: ['WebGL & interactive sites', 'real-time, real fast'], pos: [-8, 7, -14], ry: 0.45 },
    { num: '02', title: 'MOTION', lines: ['film & animation', 'things that move people'], pos: [8.5, 5.2, -21], ry: -0.45 },
    { num: '03', title: 'BRAND', lines: ['identity systems', 'built to be remembered'], pos: [-11.5, 4.2, -29], ry: 0.42 },
  ];
  const servicePanels = [];
  for (const def of serviceDefs) {
    const panel = new THREE.Group();
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 4.8),
      new THREE.MeshBasicMaterial({
        map: servicePanelTexture(def.num, def.title, def.lines),
        transparent: true,
        opacity: 0,
      })
    );
    const edge = lineSet(rectXY(0, 0, 8.3, 4.9, 0.01), CYAN, 0);
    panel.add(face, edge);
    panel.position.set(...def.pos);
    panel.rotation.y = def.ry;
    services.add(panel);
    servicePanels.push({ panel, face, edgeMat: edge.material, base: def.pos });
  }
  scene.add(services);

  // ================= THE WORK =================
  const work = new THREE.Group();
  const workDefs = [
    { id: 'norhus', seed: 3, bg: '#131416', caption: 'NØRHUS — the listing that never was', pos: [-7.5, 6.5, -36], ry: 0.4 },
    { id: 'tide', seed: 5, bg: '#e8ddca', caption: 'TIDE — commerce, 3D product', pos: [7.5, 5.2, -42], ry: -0.4 },
    { id: 'mono', seed: 9, bg: '#111013', caption: 'MONO — variable type specimen', pos: [-7, 4.2, -48], ry: 0.35 },
    { id: 'fest', seed: 12, bg: '#0a0e14', caption: 'ØRSTED — festival, audio-reactive', pos: [7, 6.8, -54], ry: -0.35 },
  ];
  const workScreens = [];
  for (const def of workDefs) {
    const holder = new THREE.Group();
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(7.4, 4.3),
      new THREE.MeshBasicMaterial({ map: workScreenTexture(def), transparent: true, opacity: 0 })
    );
    const edge = lineSet(rectXY(0, 0, 7.5, 4.4, 0.01), '#2a3b40', 0);
    holder.add(face, edge);
    holder.position.set(...def.pos);
    holder.rotation.y = def.ry;
    work.add(holder);
    workScreens.push({ holder, face, edgeMat: edge.material, base: def.pos });
  }
  scene.add(work);

  // ================= CAMERA RAIL =================
  const rail = makePath([
    // far enough back that the house reads as a house the moment the cut lands —
    // at z 20 / fov 34 the frame was a cropped corner of it, which read as a glitch
    { t: 0.0,  pos: [0, 6.2, 30],   look: [0, 6.4, 0],   fov: 40 },
    { t: 0.28, pos: [-4, 7, 38],    look: [0, 6.5, 0],   fov: 45 },
    { t: 0.46, pos: [3, 6.5, 12],   look: [-2, 6, -26],  fov: 47 },
    { t: 0.66, pos: [1.5, 6, -18],  look: [-1, 5, -44],  fov: 48 },
    { t: 0.85, pos: [-1.5, 5.8, -40], look: [1, 5.5, -62], fov: 50 },
    { t: 1.0,  pos: [0, 5.4, -58],  look: [0, 5, -86],   fov: 52 },
  ]);

  // ================= UPDATE =================
  function update(p, t, aspect) {
    const local = seg(p, T.studioCam[0], T.studioCam[1]);
    const k = rail(local);
    camera.position.set(k.pos[0], k.pos[1], k.pos[2]);
    camera.lookAt(k.look[0], k.look[1], k.look[2]);
    camera.fov = k.fov * (aspect < 0.8 ? 1.18 : 1);
    camera.updateProjectionMatrix();

    // the rebuild — already under way while the world is still dissolving
    const rb = seg(p, T.rebuildGeo[0], T.rebuildGeo[1]);
    for (const f of fragments) {
      const a = smooth(seg(rb, f.win[0], f.win[1]));
      f.holder.position.set(f.from[0] * (1 - a), f.from[1] * (1 - a), f.from[2] * (1 - a));
      f.holder.rotation.set(f.rot * (1 - a) * 0.6, f.rot * (1 - a), f.rot * (1 - a) * 0.3);
      f.mat.opacity = Math.min(1, a * 2.2) * 0.9;
    }
    // wireframe house stays, dims a little once the name has landed
    const housePresence = 1 - seg(p, 0.88, 0.97) * 0.65;
    rebuild.visible = rb > 0.001;
    if (rebuild.visible) {
      for (const f of fragments) f.mat.opacity *= housePresence;
    }

    grid.material.opacity = seg(p, 0.70, 0.76) * 0.5 * (1 - seg(p, 0.96, 1.0) * 0.6);
    nodeMat.opacity = seg(p, 0.695, 0.755) * (0.35 + Math.sin(t * 2.1) * 0.12) * (1 - seg(p, 0.95, 1.0) * 0.7);

    // services drift + fade through their window
    const sv = seg(p, T.services[0] - 0.015, T.services[0] + 0.03) *
               (1 - seg(p, T.services[1], T.services[1] + 0.04));
    servicePanels.forEach((s, i) => {
      s.face.material.opacity = sv;
      s.edgeMat.opacity = sv * 0.8;
      s.panel.position.y = s.base[1] + Math.sin(t * 0.6 + i * 2.1) * 0.25;
      s.panel.rotation.y = (i % 2 ? -0.4 : 0.35) + Math.sin(t * 0.4 + i) * 0.04;
    });

    // work screens — fully out before the CTA earns its calm
    const wk = seg(p, T.work[0] - 0.015, T.work[0] + 0.03) *
               (1 - seg(p, T.work[1] - 0.008, T.work[1] + 0.022));
    workScreens.forEach((s, i) => {
      s.face.material.opacity = wk;
      s.edgeMat.opacity = wk * 0.7;
      s.holder.position.y = s.base[1] + Math.sin(t * 0.5 + i * 1.7) * 0.3;
    });
  }

  return { scene, camera, update };
}
