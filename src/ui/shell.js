import { seg, lerp } from '../util.js';
import { T } from '../timeline.js';

// ============================================================
// The paper. It paints on the first frame — before WebGL has drawn a
// pixel — so the shell IS the loader. The cutout morphs from the S-wave
// to a hole pushed radially away from the awake window, and everything
// printed on the paper (the arc, the edge) leaves with it.
// ============================================================

// landscape: S-wave with two inflection points -> blown open 2.6× from the window
const L_CLOSED = [0, 150, 210, 60, 470, 30, 660, 95, 830, 153, 905, 270, 880, 380,
  858, 478, 700, 540, 640, 640, 596, 714, 622, 760, 690, 800, 0, 800];
const L_OPEN = [0, -400, 300, -500, 900, -520, 1300, -380, 1700, -240, 1900, 120, 1850, 420,
  1800, 700, 1500, 900, 1400, 1150, 1330, 1330, 1380, 1500, 1500, 1700, 0, 1700];

// portrait: paper holds the bottom ~38% behind a single arcing top edge,
// and retracts downward off-screen. Authored, not squished.
const P_CLOSED = [0, 530, 240, 470, 480, 420, 720, 440, 960, 460, 1200, 520, 1440, 490,
  1440, -300, 0, -300];
const P_OPEN = [0, 1160, 240, 1100, 480, 1050, 720, 1070, 960, 1090, 1200, 1150, 1440, 1120,
  1440, -300, 0, -300];

const L_ARC = 'M-80,150 C140,52 400,8 610,26 C780,40 926,116 1000,238 C1064,346 972,442 918,530 C880,592 912,690 1010,800';
const P_ARC = 'M0,604 C240,548 480,506 720,524 C960,542 1200,588 1440,566';

// ~cubic-bezier(0.22, 1, 0.36, 1): hard launch, long settle
const easeOut = (t) => 1 - Math.pow(1 - t, 4);

function buildD(n, portrait) {
  if (portrait) {
    return (
      `M${n[0]},${n[1]} ` +
      `C${n[2]},${n[3]} ${n[4]},${n[5]} ${n[6]},${n[7]} ` +
      `C${n[8]},${n[9]} ${n[10]},${n[11]} ${n[12]},${n[13]} ` +
      `L${n[14]},${n[15]} L${n[16]},${n[17]} Z`
    );
  }
  return (
    `M${n[0]},${n[1]} ` +
    `C${n[2]},${n[3]} ${n[4]},${n[5]} ${n[6]},${n[7]} ` +
    `C${n[8]},${n[9]} ${n[10]},${n[11]} ${n[12]},${n[13]} ` +
    `C${n[14]},${n[15]} ${n[16]},${n[17]} ${n[18]},${n[19]} ` +
    `C${n[20]},${n[21]} ${n[22]},${n[23]} ${n[24]},${n[25]} ` +
    `L${n[26]},${n[27]} Z`
  );
}

// the crisp die-cut line: just the curve, no closing run
function buildEdgeD(n, portrait) {
  if (portrait) {
    return (
      `M${n[0]},${n[1]} ` +
      `C${n[2]},${n[3]} ${n[4]},${n[5]} ${n[6]},${n[7]} ` +
      `C${n[8]},${n[9]} ${n[10]},${n[11]} ${n[12]},${n[13]}`
    );
  }
  return (
    `M${n[0]},${n[1]} ` +
    `C${n[2]},${n[3]} ${n[4]},${n[5]} ${n[6]},${n[7]} ` +
    `C${n[8]},${n[9]} ${n[10]},${n[11]} ${n[12]},${n[13]} ` +
    `C${n[14]},${n[15]} ${n[16]},${n[17]} ${n[18]},${n[19]} ` +
    `C${n[20]},${n[21]} ${n[22]},${n[23]} ${n[24]},${n[25]}`
  );
}

export function createShell({ reducedMotion = false } = {}) {
  const $ = (s) => document.querySelector(s);
  const paper = $('.shell-paper');
  const edge = $('.shell-edge');
  const arc = $('#arc');
  const arcText = $('#arcTextPath');
  const arcPath = $('#arcPath');
  const topbar = $('.topbar');
  const sideNav = $('.side-nav');
  const cue = $('.scroll-cue');
  const hero = $('#hero');

  let portrait = false;
  let lastT = -1;
  const scratch = new Array(L_CLOSED.length);

  function setPortrait(isP) {
    if (isP === portrait) return;
    portrait = isP;
    arcPath.setAttribute('d', portrait ? P_ARC : L_ARC);
    lastT = -1; // force a re-morph with the new path family
  }

  function morph(t) {
    if (t === lastT) return;
    lastT = t;
    const A = portrait ? P_CLOSED : L_CLOSED;
    const B = portrait ? P_OPEN : L_OPEN;
    const n = scratch;
    for (let i = 0; i < A.length; i++) n[i] = Math.round(lerp(A[i], B[i], t) * 10) / 10;
    paper.setAttribute('d', `M0,0 H1440 V800 H0 Z ${buildD(n, portrait)}`);
    edge.setAttribute('d', buildEdgeD(n, portrait));
  }

  function update(p) {
    const t = easeOut(seg(p, T.peel[0], T.peel[1]));
    morph(t);

    // the die-cut line dissolves slightly ahead of the paper
    edge.style.opacity = (1 - seg(p, T.edgeOut[0], T.edgeOut[1])).toFixed(3);

    // arc: printed on the paper, leaves with the paper
    const arcO = 1 - seg(p, T.arcOut[0], T.arcOut[1]);
    arc.style.opacity = arcO.toFixed(3);
    if (arcO > 0 && !reducedMotion) {
      arcText.setAttribute('startOffset', (220 + p * 2600).toFixed(0));
    }

    // hero furniture
    const heroO = 1 - seg(p, T.heroOut[0], T.heroOut[1]);
    topbar.style.opacity = heroO.toFixed(3);
    sideNav.style.opacity = heroO.toFixed(3);
    cue.style.opacity = (1 - seg(p, 0.015, 0.05)).toFixed(3);

    hero.style.visibility = p > T.heroOut[1] + 0.01 ? 'hidden' : 'visible';
  }

  // ---- the shell is the loader ----
  // paper + type render instantly; the 3D fades up inside the hole when ready
  function markReady() {
    document.body.classList.add('scene-ready');
  }

  return { update, setPortrait, markReady };
}
