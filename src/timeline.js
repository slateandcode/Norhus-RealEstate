// T — every beat range in the site, one file. §2 of the build spec.
// p is total scroll progress 0..1. Before the cut: one unbroken walk.
// After the cut: the studio. The cut itself is at .700–.740.

export const T = {
  // ---- the intro ----
  poster:      [0.000, 0.030],   // held monochrome frame
  peel:        [0.010, 0.095],   // paper retracts from the window outward
  mono:        [0.000, 0.085],   // greyscale -> colour
  warmBloom:   [0.020, 0.085],   // colour radius blooming out of the window
  arcOut:      [0.040, 0.085],   // arc type leaves with the paper
  edgeOut:     [0.030, 0.090],   // cutout stroke dissolves slightly ahead of the paper
  heroOut:     [0.060, 0.110],   // topbar / cue / side-nav leave

  // ---- ACT I — the listing ----
  plot:        { in: [0.100, 0.118], out: [0.140, 0.155] },
  agent:       { in: [0.152, 0.170], out: [0.185, 0.200] },
  window:      { in: [0.198, 0.216], out: [0.228, 0.244] },
  threshold:   { in: [0.242, 0.256], out: [0.268, 0.282] },
  doorSwing:   [0.262, 0.292],

  // ---- ACT II — the house ----
  hallway:     { in: [0.300, 0.320], out: [0.336, 0.352] },
  landing:     { in: [0.418, 0.432], out: [0.446, 0.458] },
  room:        { in: [0.462, 0.480], out: [0.496, 0.512] },
  desk:        { in: [0.514, 0.530], out: [0.546, 0.560] },
  ajarSwing:   [0.470, 0.505],   // the bedroom door opens as you reach it
  // beat 10, the watch: silence. no copy range on purpose.

  // ---- ACT III — the screens ----
  laptop:      { in: [0.612, 0.630], out: [0.648, 0.662] },
  phone:       { in: [0.668, 0.680], out: [0.692, 0.702] },
  cut:         [0.700, 0.740],
  cutFlash:    { in: [0.700, 0.712], out: [0.728, 0.742] },

  // ---- ACT IV — the studio ----
  rebuild:     { in: [0.748, 0.768], out: [0.800, 0.815] },   // the copy beat
  // the geometry runs ahead of the copy: it has to be arriving *inside* the
  // dissolve (0.700–0.740), or the cut lands on an empty void.
  rebuildGeo:  [0.705, 0.830],
  name:        { in: [0.818, 0.838], out: [0.856, 0.872] },
  services:    [0.860, 0.910],
  work:        [0.910, 0.960],
  cta:         { in: [0.955, 0.975], out: [1.10, 1.20] },

  // ---- rails ----
  walk:        [0.000, 0.740],   // the world camera
  studioCam:   [0.740, 1.000],   // the void camera
};
