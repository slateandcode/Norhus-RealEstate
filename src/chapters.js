// Chapter visibility gating — the lever that makes a continuous world free.
// Each chapter is a Group; it exists only while p is inside its range
// (which already includes one beat of lookahead on each side, so nothing
// pops). The exterior dies the moment you're in the hall. The grass does
// not exist after p 0.30.

export function createChapters(defs) {
  // defs: [{ group, range: [a, b], onEnter?, onExit? }]
  const state = defs.map(() => false);

  function update(p) {
    defs.forEach((d, i) => {
      const inside = p >= d.range[0] && p <= d.range[1];
      if (inside !== state[i]) {
        state[i] = inside;
        d.group.visible = inside;
        if (inside) d.onEnter?.();
        else d.onExit?.();
      }
    });
  }

  // start correct, not all-visible
  defs.forEach((d, i) => {
    d.group.visible = false;
    state[i] = false;
  });

  return { update };
}
