import * as THREE from 'three';

export const clamp01 = (v) => Math.min(1, Math.max(0, v));

// normalized progress of p through [a, b]
export const seg = (p, a, b) => (a === b ? (p >= a ? 1 : 0) : clamp01((p - a) / (b - a)));

export const smooth = (x) => x * x * (3 - 2 * x);

export const lerp = THREE.MathUtils.lerp;

// keyframed camera rail — keys = [{ t, pos:[x,y,z], look:[x,y,z], fov, roll, ...anyScalar }]
// Every numeric field beyond t/pos/look is interpolated as its own channel, so the
// rail can own fov, roll, shake, grain, vignette, exposure, near — anything.
//
// MOTION: cubic Hermite with Catmull-Rom tangents, C1-continuous across keys.
//
// This used to smoothstep *within each segment*, which meant the camera decelerated
// to a dead stop at every keyframe and accelerated away from it again — 19 keys, 19
// stop-and-go pulses. Easing per segment is the classic mistake: it eases the wrong
// thing. Velocity must be continuous *through* a key; the only place easing belongs
// is the scroll damper (see the spring in main.js), which owns how the whole rail
// accelerates and settles.
//
// Vector channels (pos/look) get plain Catmull-Rom tangents — they arc, which is what
// you want a camera to do. Scalar channels get Fritsch–Carlson monotone tangents, so
// fov/near/grain can never overshoot past a key value. An overshooting FOV is a visible
// lens punch that nobody authored.
export function makePath(keys) {
  const n = keys.length;

  // collect every scalar channel present on any key, then backfill holes so
  // each key has a value for each channel (carry the previous one forward)
  const channels = [];
  for (const k of keys) {
    for (const name of Object.keys(k)) {
      if (name !== 't' && name !== 'pos' && name !== 'look' && !channels.includes(name)) {
        channels.push(name);
      }
    }
  }
  for (const name of channels) {
    let last = keys.find((k) => k[name] !== undefined)?.[name] ?? 0;
    for (const k of keys) {
      if (k[name] === undefined) k[name] = last;
      else last = k[name];
    }
  }

  const at = (i) => keys[Math.min(Math.max(i, 0), n - 1)];

  // Catmull-Rom tangent, non-uniform in t. Endpoints use a one-sided difference.
  const crTangent = (i, get) => {
    const t0 = at(i - 1).t;
    const t2 = at(i + 1).t;
    const dt = t2 - t0;
    return dt > 1e-9 ? (get(at(i + 1)) - get(at(i - 1))) / dt : 0;
  };

  // Fritsch–Carlson: clamp tangents so the curve stays monotone between keys.
  // No overshoot, ever — the price is a slightly less springy scalar, which for
  // fov and exposure is exactly the trade you want.
  const monoTangents = (get) => {
    const m = [];
    const slope = [];
    for (let i = 0; i < n - 1; i++) {
      const h = at(i + 1).t - at(i).t;
      slope[i] = h > 1e-9 ? (get(at(i + 1)) - get(at(i))) / h : 0;
    }
    for (let i = 0; i < n; i++) {
      if (i === 0) m[i] = slope[0] ?? 0;
      else if (i === n - 1) m[i] = slope[n - 2] ?? 0;
      else if (slope[i - 1] * slope[i] <= 0) m[i] = 0; // local extremum — flatten it
      else m[i] = (slope[i - 1] + slope[i]) / 2;
    }
    for (let i = 0; i < n - 1; i++) {
      if (Math.abs(slope[i]) < 1e-9) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / slope[i];
      const b = m[i + 1] / slope[i];
      const s = a * a + b * b;
      if (s > 9) {
        const f = 3 / Math.sqrt(s);
        m[i] = f * a * slope[i];
        m[i + 1] = f * b * slope[i];
      }
    }
    return m;
  };

  // precompute every tangent once
  const posT = [0, 1, 2].map((axis) => keys.map((_, i) => crTangent(i, (k) => k.pos[axis])));
  const lookT = [0, 1, 2].map((axis) => keys.map((_, i) => crTangent(i, (k) => k.look[axis])));
  const chanT = {};
  for (const name of channels) chanT[name] = monoTangents((k) => k[name]);

  // cubic Hermite basis
  const hermite = (pa, pb, ma, mb, h, u) => {
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * pa +
      (u3 - 2 * u2 + u) * h * ma +
      (-2 * u3 + 3 * u2) * pb +
      (u3 - u2) * h * mb
    );
  };

  return function (p) {
    p = clamp01(p);
    let i = 0;
    while (i < n - 2 && p > keys[i + 1].t) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const h = b.t - a.t;
    const u = seg(p, a.t, b.t); // LINEAR inside the segment — the spline does the shaping

    const out = {
      pos: [0, 1, 2].map((ax) =>
        hermite(a.pos[ax], b.pos[ax], posT[ax][i], posT[ax][i + 1], h, u)
      ),
      look: [0, 1, 2].map((ax) =>
        hermite(a.look[ax], b.look[ax], lookT[ax][i], lookT[ax][i + 1], h, u)
      ),
    };
    for (const name of channels) {
      out[name] = hermite(a[name], b[name], chanT[name][i], chanT[name][i + 1], h, u);
    }
    return out;
  };
}

// fade window helper: 1 inside [in], eases 0 outside via [out]
// smoothed on both edges — a linear ramp on opacity reads as a pop, because the eye
// is far more sensitive to the *start* of a fade than to the middle of one
export const fade = (p, r) =>
  smooth(seg(p, r.in[0], r.in[1])) * (1 - smooth(seg(p, r.out[0], r.out[1])));

// deterministic pseudo-random stream — world building must not flicker between reloads
export function rng(seed = 1) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
