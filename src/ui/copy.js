import { seg, fade } from '../util.js';
import { T } from '../timeline.js';

// ============================================================
// Beat copy. Every DOM overlay fades on its window from timeline.js.
// Beat 10 — the watch — has no entry here. That's the point.
// ============================================================

export function createCopy({ reducedMotion = false } = {}) {
  const $ = (s) => document.querySelector(s);

  const beats = [
    { el: $('#copy-plot'), range: T.plot, drift: 26 },
    { el: $('#copy-agent'), range: T.agent, drift: 26 },
    { el: $('#copy-window'), range: T.window, drift: 26 },
    { el: $('#copy-threshold'), range: T.threshold, drift: 22 },
    { el: $('#copy-hallway'), range: T.hallway, drift: 14 },
    { el: $('#copy-landing'), range: T.landing, drift: 14 },
    { el: $('#copy-room'), range: T.room, drift: 22 },
    { el: $('#copy-desk'), range: T.desk, drift: 18 },
    { el: $('#copy-laptop'), range: T.laptop, drift: 22 },
    { el: $('#copy-phone'), range: T.phone, drift: 16 },
    { el: $('#glitch-flash'), range: T.cutFlash, drift: 0 },
    { el: $('#copy-rebuild'), range: T.rebuild, drift: 20 },
    { el: $('#copy-name'), range: T.name, drift: 24 },
    { el: $('#agency-cta'), range: T.cta, drift: 20 },
  ].filter((b) => b.el);

  const cta = $('#agency-cta');

  function setLayer(el, opacity, drift = 0) {
    const o = Math.max(0, Math.min(1, opacity));
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o <= 0.001 ? 'hidden' : 'visible';
    if (drift && !reducedMotion) {
      el.style.transform = `translateY(${((1 - o) * drift).toFixed(1)}px)`;
    }
  }

  function update(p) {
    for (const b of beats) {
      setLayer(b.el, fade(p, b.range), b.drift);
    }
    if (cta) cta.classList.toggle('active', p > 0.95);
  }

  return { update };
}
