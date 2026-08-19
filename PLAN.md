# Nørhus → Slate&Code — Build Spec v3

**Status:** planning only. Nothing built. Every number is a starting frame, not gospel — but they're real numbers, so you start from them instead of from zero.

---

## 0. The decisions, locked

| | |
|---|---|
| **Opening** | A **poster**, not a place. Monochrome, impossible angle, paper cutout. It becomes the world in the first three seconds. |
| **Light** | Exterior is **dusk / blue hour**. Time runs continuous: dusk street → 23:47 watch. |
| **Space** | **One continuous world**, street to phone. No dissolve. The camera walks. |
| **Cut** | **Exactly one** — the phone. It's the only lie in the site, so it gets the only cut. |
| **Length** | **13 beats** before the cut, **5** after. |

### The two governing rules

> **1.** Everything before the phone is one unbroken walk through one continuous space. The moment you cut, the viewer stops believing the house exists. You get one cut. Spend it where the house *stops* existing.
>
> **2.** Everything in the intro radiates from the one lit window. The paper retracts *away* from it. The colour blooms *out* of it. The camera's gaze locks onto it and doesn't let go until the door. **It is the origin of the site's coordinate system.**

---

## 1. THE INTRO

### 1.1 What the reference is actually doing

It is **not a photograph of a building.** Look at what it takes to make that frame:

- Camera at the **base** of the tower, tilted almost straight up
- **Wide lens**, very close → verticals converge hard and lean
- **No sky. No ground. No context.** Structure fills the entire cutout
- **Monochrome**, high contrast, near-black
- Frame is **canted** a couple of degrees — nothing is level
- **Cropped by a paper cutout**, with type riding the crop edge
- The building **repeats** — dozens of identical fins, hypnotic

That's not a place. That's a **poster.** A brochure cover. An impossible angle a person could never stand at, printed in ink.

### 1.2 Therefore

**The hero is the listing photo.** And the first thing the scroll does is turn the photograph into a world.

The paper peels. The colour comes back. The lens un-converges. The camera settles onto a real pavement at eye height, and now you're standing in a garden at dusk in front of a house that a moment ago was a graphic.

Your site's thesis is *"the listing was never real."* If the opening frame is a fake listing photo that becomes a real space in three seconds, **you have told them the entire story before a single word of copy** — and they won't know it yet. It'll only land in retrospect, at the reveal, which is exactly where you want it to land.

The peel is also the **only** retreat in the site. From the moment it settles, the camera moves in one direction — toward the house — and never once backs away. Poster → path → door → hall → stairs → room → desk → watch → laptop → phone → into the glass. **Monotonically inward, the entire way down.** That's a formal constraint and it's worth keeping.

Which means: **after the peel, you never see the whole house again.** It stays a fragment you can't take in. The reference never shows you the whole tower either. That's not a limitation — that's the effect.

---

### 1.3 The poster frame (p = 0.000)

#### Camera

| | |
|---|---|
| Position | **(2.60, 0.55, 8.60)** — standing in the flowerbed, at the plinth |
| Look at | **(0.90, 13.50, 0)** — up the facade, past the roof lip |
| FOV | **82°** — very wide. *The convergence comes from the lens + proximity, not from distance.* |
| Roll | **−3°** — the frame is canted. Nothing in this composition is level. |
| Near | 0.1 |

At 2.6 m from an 18 × 14 m facade with an 82° lens, the vertical lines converge hard and the window rows stack into a receding rhythm. That's the reference's drama, produced by lens choice rather than by building a skyscraper.

#### What's in frame

**Structure only.** No sky. No ground. No garden. The facade fills the cutout edge to edge. Anything else in frame is a failure of the composition.

#### The rhythm problem — and the fix

The reference gets its hypnotic quality from **repetition** — dozens of identical balcony fins. Your house has **fourteen windows on four floors.** That will not repeat the same way, and no camera angle fixes it.

**Do not add windows.** ("Fourteen windows, one of them is still awake" is your best line and it is not negotiable.) Instead, give the facade **architectural rhythm that isn't windows:**

- **Window reveals** — recess each window 0.35 m into the wall. Deep reveals throw hard shadow and read as depth, not decals. This alone transforms the facade.
- **Brick courses** — a horizontal string course between floors. Four of them. That's your repeating band.
- **Vertical pilasters** — shallow brick piers between window columns, running the full height. Five of them. Those are your fins.
- **Sills and lintels** — a stone sill under every window, a lintel over. Fourteen of each. *That* is where the repetition count comes from.
- **A cornice** at the roof lip with dentils.

Net: the facade reads as **dense repeating structure** at the poster angle, and still resolves to exactly fourteen windows when you step back. You get the reference's rhythm and you keep your line.

Cost: it's all boxes. Merge it into one geometry.

#### Monochrome

The poster is **greyscale, high contrast.** New post uniform:

```
uMono   1.0 at p=0  →  0.0 by p=0.085
```

```glsl
float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
col = mix(col, vec3(lum), uMono);
col = (col - 0.5) * (1.0 + uMono * 0.35) + 0.5;   // crush the contrast up while grey
```

#### The one exception

**The awake window keeps its colour.** In a monochrome frame, one amber rectangle. It is the only colour on the screen, and it's the subject of the entire site.

Implement as a **screen-space radial mask** in the post shader, centred on the window's projected position:

```glsl
uniform vec2  uWarmC;      // window position in screen UV
uniform float uWarmR;      // mask radius
float m = 1.0 - smoothstep(uWarmR * 0.35, uWarmR, distance(vUv, uWarmC));
col = mix(colGrey, colFull, max(m, 1.0 - uMono));
```

Then **grow `uWarmR` from 0.06 → 1.6 across p 0.020 → 0.085.** The colour doesn't fade in. **It blooms out of the window** and floods the frame.

That's the beat. The first colour in your site is the light in that window, and it spreads until it's swallowed the world.

---

### 1.4 The paper shell

#### The cutout path

Current path is a lopsided blob. The reference is an **S-wave** — two inflection points. Enters top-left, bulges right, sweeps back left, flares out at the bottom.

**Closed (p = 0), `viewBox="0 0 1440 800"`, `fill-rule="evenodd"`:**

```
M0,0 H1440 V800 H0 Z
M0,150
C 210,60   470,30   660,95
C 830,153  905,270  880,380
C 858,478  700,540  640,640
C 596,714  622,760  690,800
L0,800 Z
```

#### The peel

**The hole doesn't fade. It grows** — and it grows *outward from the awake window*.

Focal point **F** = the window's projected screen position at p=0 (roughly **(620, 430)** in viewBox units; compute it live so it stays true if the camera moves).

Push every one of the 26 control points **radially away from F by 2.6×**:

```
M0,-400
C 300,-500  900,-520  1300,-380
C 1700,-240 1900,120  1850,420
C 1800,700  1500,900  1400,1150
C 1330,1330 1380,1500 1500,1700
L0,1700 Z
```

Interpolate all 26 numbers with a single eased `t` over **p 0.010 → 0.095**, ease `cubic-bezier(0.22, 1, 0.36, 1)` (you already have it as `--ease`).

Identical command structure between the two `d` strings → **zero morph artifacts.** No SMIL, no library, just `setAttribute('d', ...)` per frame with lerped numbers.

#### Edge

- `.shell-edge`: 1.4 px, `vector-effect: non-scaling-stroke`, `rgba(20,20,20,0.22)` — **keep it crisp.** The reference edge is a die-cut, not a feather.
- Fade the stroke opacity 1 → 0 over p 0.030 → 0.090, slightly *ahead* of the paper, so the line dissolves before the shape does.

#### Portrait

An S-curve running left→right does not survive a 9:16 viewport. Don't squish it — **author a second path.**

Portrait: paper occupies the **bottom ~38%**, single arcing top edge, 3D fills the top 62%, arc type rides that edge. Swap the `d` on `aspect < 0.8`. The `preserveAspectRatio` switch already in `resize()` becomes unnecessary — kill it and pick a real path instead.

---

### 1.5 The arc type

| | Current | Target |
|---|---|---|
| Size | enormous, collides with everything | **30 px**, `letter-spacing 0.06em` |
| `startOffset` | `p * 900` → starts at 0, runs off the left edge | **`220 + p * 2600`** — starts mid-curve, reads L→R along the top of the S |
| Repeats | 2 | **3+**, `·` separated, so it never runs dry |
| Exit | just slides | **fades out over p 0.040 → 0.085.** It's printed on the paper. **It leaves with the paper.** |

The arc is brochure furniture. It has no business existing once the brochure is gone.

---

### 1.6 Hero UI — from the reference

| Element | Spec |
|---|---|
| **Logo** | Top-left, **over the dark building**. Reference is white. Yours is currently `var(--ink)` on a black facade → **invisible.** Make the hero logo `var(--bone)` `#e9e4d8`. Fix. |
| **Pill** | Top-right, on the paper. Black fill, bone text, full radius. `padding 14px 26px`, Space Mono `11px`, `uppercase`, `tracking 0.12em`. Copy stays **"Book a viewing"**. |
| **Side nav** | Vertical, right. Reference shows essentially **only "HOME"** — the rest is near-invisible. Drop the others to `opacity 0.18`. |
| **Scroll cue** | Bottom-right. **Filled circle**, 68 px, `var(--crimson)`, bone mono "SCROLL", arrow **below and outside** the circle, thin, long. Add a slow 2.4 s pulse ring. |
| **Intro paragraph** | **Cut it from the hero.** It currently collides with the arc, and the reference has nothing like it. Move the copy to the listing beat. Bug #3 solved by deletion. |

---

### 1.7 Loading — the shell *is* the loader

No spinner. No progress bar.

The paper shell is SVG. It paints on the **first frame**, instantly, before WebGL has drawn a pixel. So:

1. Paper + logo + pill + arc + scroll cue render immediately. **The cutout is solid black.**
2. Preload in the background: Archivo, Space Mono, the env map, the procedural canvases.
3. When ready, the 3D **fades up inside the hole** over 600 ms.

The composition holds from millisecond zero. The load *is* the reveal of the photograph. Nothing pops.

---

## 2. Beat sheet

### ACT I — THE LISTING (0.000 → 0.290)

| # | Beat | p | What happens | Copy |
|---|---|---|---|---|
| 0 | **THE POSTER** | .000–.030 | Held. Monochrome. Impossible angle. One amber window. | arc: `REAL ESTATE IN COPENHAGEN ·` |
| — | **THE PEEL** | .030–.100 | Paper retracts from the window outward · colour blooms out of the window · lens un-converges 82° → 55° · camera rises and pulls back through the open gate | *(arc fades out with the paper)* |
| 1 | **THE PLOT** | .100–.150 | Settled on the pavement. **The only time you see the whole thing:** wall, gate, path, grass, tree, streetlamp, house, one window lit. | `Sag nr. 2205-114 · DKK 8.450.000` / `Løvsangervej 14 · 2100 København Ø` / 4 værelser · 142 m² · 1931 · C / *"A house is never just a house."* |
| 2 | **THE AGENT** | .150–.195 | Through the gate, onto the path | **"Which window would be yours?"** / Mette Sørensen. Fourteen years in Østerbro. / `Viewing confirmed — tonight · 23:47` |
| 3 | **THE AWAKE WINDOW** | .195–.240 | Walking the path, **gaze locked**, lens squeezing | **Fourteen windows. One of them is still awake.** |
| 4 | **THE THRESHOLD** | .240–.275 | Eyes fall from the window to the door | **The door is open. It shouldn't be.** |
| — | *door swings* | .275–.290 | | |

**Beats 2–3 are the best camera move in the site.** The `look` target stays **locked on the awake window** while the body walks forward and the FOV squeezes 52° → 48°. That's a person walking up a path who cannot stop staring at a lit window. And because the lens tightens *while* you approach, the window grows faster than the walk should allow. It's subtly wrong. Subtly wrong is exactly right.

### ACT II — THE HOUSE (0.290 → 0.605)

| # | Beat | p | What happens | Copy |
|---|---|---|---|---|
| 5 | **The hallway** | .290–.350 | Darkest place in the site. Coats, shoes, runner rug, warm spill at the top of the stairs. | *Two coats. One pair of shoes.* (small, low, almost a whisper) |
| 6 | **The stairs** | .350–.415 | Climbing. Framed photos on the wall — **and every one is a photograph of a house.** Not family. Houses. | **(silent)** |
| 7 | **The landing** | .415–.455 | A door, ajar. Warm light through the gap. | *A door left ajar.* |
| 8 | **The room** | .455–.510 | It opens. Bed unmade. A lamp on, across the room. | **Somebody just left the room.** |
| 9 | **The desk** | .510–.560 | Chair pushed back and turned | **Mid-thought.** |
| 10 | **THE WATCH** | .560–.605 | Close on the face. **23:47.** | **NOTHING. NO COPY. NO EYEBROW. SILENCE.** |

### ACT III — THE SCREENS (0.605 → 0.740)

| # | Beat | p | What happens | Copy |
|---|---|---|---|---|
| 11 | **The laptop** | .605–.665 | The wireframe. Three floors, fourteen windows, one lit. **This house.** | **Still rendering.** |
| 12 | **The phone** | .665–.700 | Straight down. `S&C · 1 NEW SIGNAL · 23:47` | **Look closer.** |
| — | **THE CUT** | .700–.740 | RGB tear, scanline shred, camera pushes **into the glass** | `SIGNAL // FOUND` / `rendering… nørhus.dk — source unknown` |

### ACT IV — THE STUDIO (0.740 → 1.000)

| # | Beat | p | What happens | Copy |
|---|---|---|---|---|
| A | **The rebuild** | .740–.815 | The house rebuilds itself in wireframe. Facade. Hall. Stairs. **The photographs.** The room. The desk. **The watch.** Snapping into place as nodes. | **Every room you just walked through, we built.** |
| B | **The name** | .815–.860 | | `The listing was never real` / **SLATE&CODE STUDIO** |
| C | **What we do** | .860–.910 | 3D / Motion / Brand as three objects in space — not `<li>` items | |
| D | **The work** | .910–.960 | 3–4 project screens floating in the void | |
| E | **The CTA** | .960–1.000 | DOM over a dark void — by now the medium has earned the right to calm down | **Start a project →** |

---

## 3. Camera rail

`makePath()` already does keyframed pos/look with per-segment smoothstep. It needs **two extensions** (see §3.2).

### 3.1 The keys

| p | pos (x, y, z) | look (x, y, z) | fov | roll | |
|---|---|---|---|---|---|
| .000 | 2.60, 0.55, 8.6 | 0.9, 13.5, 0.0 | **82** | −3.0° | **the poster** |
| .030 | 2.55, 0.62, 9.0 | 0.9, 13.0, 0.0 | 81 | −2.6° | held — *the paper moves, not the camera* |
| .055 | 1.90, 1.10, 12.5 | 0.7, 10.5, 0.0 | 74 | −1.6° | rising |
| .080 | 0.60, 1.85, 17.5 | 0.4, 8.0, 0.0 | 63 | −0.6° | passing **between the gate posts** |
| .100 | 0.00, 2.05, 22.0 | 0.0, 6.6, 0.0 | 55 | 0 | **the plot.** the only wide frame in the site |
| .150 | 0.00, 1.85, 20.0 | 0.5, 6.0, 4.0 | 55 | 0 | |
| .195 | 0.20, 1.72, 16.5 | **6.3, 5.2, 6.0** | 52 | 0 | through the gate — **gaze locks** |
| .240 | 0.30, 1.70, 12.0 | **6.3, 5.2, 6.0** | **48** | 0 | walking, still staring. lens squeezes. |
| .275 | 0.10, 1.66, 8.5 | 0.0, 2.0, 6.0 | 58 | 0 | eyes fall to the door |
| .290 | 0.00, 1.65, 5.2 | 0.0, 1.7, 0.0 | 62 | 0 | **through it** |
| .350 | 0.00, 1.65, 1.5 | 0.0, 1.6, −4.0 | 62 | 0 | down the hall |
| .415 | 0.00, 3.20, −3.2 | 0.0, 4.2, −6.0 | 60 | 0 | climbing — camera rises **with** the treads |
| .455 | 0.00, 5.00, −5.0 | 2.2, 5.0, −4.0 | 58 | 0 | landing, the ajar door |
| .510 | 2.60, 5.00, −3.6 | 5.5, 4.6, 2.0 | 55 | 0 | into the room |
| .560 | 5.00, 4.75, 1.2 | 6.4, 4.3, 4.5 | 50 | 0 | approaching the desk |
| .605 | 6.60, 4.55, 3.5 | **6.9, 4.17, 4.5** | 42 | 0 | **the watch** |
| .665 | 6.20, 4.55, 3.6 | 6.0, 4.20, 4.4 | 40 | 0 | the laptop screen |
| .700 | 7.00, 4.34, 3.95 | 7.0, 4.16, 4.1 | 38 | 0 | straight down on the phone |
| .740 | 7.00, 4.20, 4.08 | 7.0, 4.16, 4.1 | 30 | 0 | **inside the glass** |

**Two things this rail is doing that the copy never says out loud:**

**The lens closes.** 82° at the poster → 30° in the phone. The world starts impossibly wide and ends impossibly narrow. The site is *tightening* on you for four minutes.

**The camera stops being a person.** Y = 1.65 outside and in the hall — that's someone walking. From beat 8 it drops below eye height and keeps dropping until it's inside a phone screen. **You arrive as a visitor and you leave as a machine looking at a monitor.** The reveal is staged in camera height before a word of copy admits it.

Keep the existing handheld breathe (`sin(t * 0.5) * 0.05`) — but **scale it toward zero as you approach the desk.** Handheld on the street. Locked-off on the watch.

### 3.2 Two code changes `makePath` needs

**(a) Arbitrary scalar channels.** Keys become `{ t, pos, look, fov, roll }` and the return carries interpolated `fov` and `roll`. Same lerp, extra fields. Later you'll want `grain` and `exposure` on there too — build it generic.

**(b) `resize()` currently overwrites FOV.** It hard-assigns `55` / `68` by aspect. The moment FOV is a timeline channel, those two fight and the timeline loses.

**Fix:** the rail owns `baseFov`. `resize()` applies a **portrait multiplier on top** (`× 1.2` when `aspect < 0.8`), never an assignment. This one is easy to miss and it'll waste an afternoon if you do.

**Roll:** after `camera.lookAt(...)`, call `camera.rotateZ(roll)`. Don't fight `camera.up`.

---

## 4. World layout

Origin = centre of the house footprint. **+Z points toward the street.** Metres.

### 4.1 The house

| Element | Dimensions | Position |
|---|---|---|
| Body | 18 w × 14 h × 12 d | centre (0, 7, 0) — facade plane at **z = +6** |
| Roof lip + cornice | 18.7 × 0.4 × 12.7 | y = 14.1 |
| Plinth | 18.4 × 0.8 × 12.4 | y = 0.4 |
| Front door | 1.8 × 3.0 | (0, 1.5, 6.05) |
| **Pilasters** | 5 × shallow brick piers, full height | between window columns |
| **String courses** | 4 × horizontal bands | at each floor line |
| **Sills + lintels** | 14 + 14 | one per window |
| **Window reveals** | recessed **0.35 m** | *this is the one that matters* |

### 4.2 The fourteen windows — and an existing bug

The copy says **fourteen.** The facade renders **eleven** (3 cols × 4 rows − 1 door). The laptop wireframe draws eleven too. Someone will count.

- **Columns:** x = −6.3, −2.1, +2.1, +6.3
- **Rows:** y = 1.8, 5.2, 8.6, 12.0
- 4 × 4 = 16, minus the two bottom-centre bays (door + panel) = **14** ✓
- **The awake one:** `(+6.3, 5.2)` — right column, second row. Second floor.

Which puts the room behind it at floor **y = 3.4** and the desk under it at **x ≈ 6.3, z ≈ +4.5.** The geometry and the story now agree.

### 4.3 The plot

| Element | Spec | Position |
|---|---|---|
| Front garden | facade (z +6) → wall (z +19) | grass, either side of the path |
| Low garden wall | 0.6 h, x −14…+14, **gap at x −1…+1** | z = +19 |
| **Gate — open** | posts at x = ±1 | the camera passes **between them** during the peel |
| Stone path | 1.6 w, 9 slabs, slightly irregular | gate → door |
| Hedge | 1.2 h, inside the wall | z = +18 |
| Bare tree | ~7 h, **no leaves** — it's November | (−8, 0, 13) |
| Streetlamp | 5.5 h, sodium | (10, 0, 21) |
| Mailbox | on a post, 1.1 h | (2.2, 0, 18.2) |
| Bike | leaning on the facade | (−6, 0, 6.6) |
| Pavement | z +20 → +23 | then road, then fog |

The gate is **open.** So is the door. Nobody says anything about it.

Background blocks get pushed into the fog and **given ground contact** — the current `bg3` cube visibly floats.

### 4.4 Interior

| Space | Extent | Floor Y |
|---|---|---|
| Entry hall | x −3…+3, z −2…+6 | 0 (ceiling 3.2) |
| Stairs | z −2 → −6, straight run, 12 treads | rising 0 → 3.4 |
| Landing | x −3…+3, z −6…−2 | 3.4 |
| **The room** | x +1…+9, z −5…+6 | 3.4 (ceiling 6.6) |

### 4.5 The living room is retired

You asked for a bed, a study table, a watch. **Don't add those and keep the sofa.** Collapse them into one room.

And then: **the desk goes under the awake window.**

The window you chased for the entire first act is *this* window. You get inside — and **it's dark.** It was never the window. It was a **desk lamp**, and somebody was sitting at it at 23:47, rendering the house you are standing in.

That is the spine of the site. It only exists if the space is continuous and there is one room.

**Salvage from `room.js`:** the lamp, `plankTexture()`, the framed-print geometry, and — critically — `laptopScreenTexture()`, which is the smartest thing in the codebase. All of it migrates. Nothing is wasted.

| Prop | Position | Note |
|---|---|---|
| Bed (unmade) | (2.5, 3.4, −2), 1.6 × 2.0 | duvet thrown back. not made, not styled. |
| Nightstand | (2.5, 3.4, 0.2) | lamp on it, **off** |
| **Study desk** | (6.3, 3.4, 4.5), 1.6 w × 0.75 d, top **y 4.15** | under the window |
| Chair | (6.3, 3.4, 3.2) | pushed back and turned — someone stood up |
| **Desk lamp** | (6.5, 4.15, 5.1) | **on.** the only light in the room. **the light everyone saw from the street.** |
| Laptop | (6.0, 4.16, 4.4) | open, `laptopScreenTexture()`, mid-render |
| **Wristwatch** | (6.9, 4.17, 4.5) | **23:47** |
| Phone | (7.0, 4.16, 4.1) | face-up, 1 new signal |
| Papers, mug | scattered | the mug is empty and it's cold |

---

## 5. Lighting

`shadowMap` is currently **never enabled.** No env map. No bloom. **That is the entire reason it reads as untextured boxes instead of a place** — and it's about two hours of work.

### Exterior — blue hour

| | |
|---|---|
| Sky | zenith `#101a2e` → horizon `#3a4a68`, with a bruise of `#c96a3f` low in the west. The sun is *just* gone. |
| Fog | **`FogExp2`** (currently linear), `#12182a`, density **0.012** |
| Hemisphere | sky `#2b3a55`, ground `#14120f`, **0.35** |
| Moon (key) | directional, `#8fa8d8`, **0.35**, from (−20, 24, −10), **casts shadow.** Cold, soft, barely there. |
| Streetlamp | point, `#ffb35c`, **30**, dist 22, decay 2, at (10, 5.5, 21), **casts shadow** |
| **The awake window** | emissive `#ffb163` @ **3.5** + a `RectAreaLight` 1.6 × 2.2 at (6.3, 5.2, 6.2) facing +z, `#ffb163`, **8** — so it actually **spills onto the facade and down onto the grass** |
| The other 13 | dark glass. `metalness 0.1 / roughness 0.05 / envMapIntensity 1.4`. The sky reflection does all the work. |
| Exposure | **1.0** |

### The hallway — the held breath

The darkest place in the site. It should be. Barely lit.

- Ambient `#1a1f2b` @ 0.4
- One warm point at the top of the stairs (`#ffb163`, 6, dist 9) — the only reason to keep climbing
- Cold rim from the door glass **behind** you (`#8fa8d8`, 1.5) — the street you just left

### The room — the colour story

**Warm lamp vs cold screen.** That's the entire palette, and it's the reveal told in two colours.

| Source | |
|---|---|
| **Desk lamp** | spot at (6.5, 5.0, 5.1), `#ffb163`, **12**, dist 8, decay 2, **casts shadow.** Cone down onto the desk. |
| **Laptop screen** | emissive @ 1.6 + `RectAreaLight` 0.32 × 0.2, `#6fd0e0`, **4** — cold blue, throwing a hard edge across the desk against the lamp's warm |
| Phone | emissive @ 1.2 + tiny `RectAreaLight`, `#d8dcff`, **2** |
| **The window** | **dark.** `#1b2740` @ 0.4. From inside, the awake window is a black rectangle. |
| Ambient | `#241d18` @ 0.6 |
| Exposure | ramp to **1.15** |

### Shadows

`PCFSoftShadowMap`, **1024²**, and a hard rule: **max two shadow casters live at any moment.** Outside: moon + streetlamp. Inside: desk lamp. Never more. Shadow maps are where continuous-world sites die.

---

## 6. Materials

All procedural, canvas-generated. You already do this with `plankTexture()` — the pattern is proven, there's no asset pipeline, the repo stays weightless.

| Module | Recipe |
|---|---|
| `brick.js` | 512², running bond, mortar lines, per-brick hue jitter around `#2a2b2d`. **Derive a normal map from the same canvas** (height → normal). `roughness 0.9`. The facade is 40% of the site's screen time and the poster frame is *nothing but facade* — it earns a real material. |
| `plaster.js` | noise + stains, `#cdc6b6`, `roughness 0.95`, faint normal |
| `plank.js` | **exists.** Keep. Add a normal map. |
| `fabric.js` | fine weave noise, `roughness 1.0` — bedding, coats, chair |
| Glass | `MeshStandardMaterial`, `metalness 0.1 / roughness 0.05 / envMapIntensity 1.4`. **Not** `MeshPhysical` — transmission × 14 windows is not a trade you want. |
| Metal | gate, handrail, lamp post: `metalness 0.9 / roughness 0.35` |

**Env map:** `PMREMGenerator` + a small generated dusk equirect. Five lines. Instantly fixes the phone, the laptop chassis, the gate, and all fourteen windows. **Highest look-per-effort ratio in this entire document.**

**Fake AO:** a radial-gradient shadow decal under every leg, base, the bed, the desk. Costs nothing, and it's the difference between objects *sitting* on the floor and objects *hovering* over it. Do this **instead of** SSAO — cheaper, and it looks better.

---

## 7. Post stack

`post.js` is already a good custom composer. Extend it, don't replace it.

| Pass | Spec |
|---|---|
| **`uMono`** *(new)* | 1.0 → 0.0 over p .000 → .085. Luminance + contrast crush. |
| **`uWarmC` / `uWarmR`** *(new)* | screen-space radial mask on the window's projected position. Radius **0.06 → 1.6** over p .020 → .085. **The colour blooms out of the window.** |
| **Bloom** *(new)* | bright-pass + separable gaussian, **¼ res**, 2 extra targets. Threshold 0.85, strength 0.6, radius 0.8. The window, the laptop and the phone all currently **clip to flat colour instead of glowing** — and a glowing window is the site's entire premise. |
| Dissolve | **Keep.** It survives for exactly one moment: the phone → studio cut at p .700. That's why the two-target design stays. |
| RGB split | Keep. 0 → 0.028 at the cut. |
| Scanline tear | Keep. Only hot during the cut. |
| Chromatic aberration *(new)* | constant, tiny — **0.0008** at frame edges. One line. Sells "lens." |
| Grain | 0.030 (poster — it's a *print*) → 0.022 (street) → 0.045 (hall) → 0.10 (cut) |
| Vignette | 0.34 (poster) → 0.28 (street) → 0.45 (hall) → 0.60 (studio) |
| SSAO | **No.** Use the contact decals. |

**Note for whoever touches the renderer:** `antialias: false` on the `WebGLRenderer` looks like a bug. It isn't — the render targets carry `samples: 4`, so MSAA is live. **Leave it alone.**

---

## 8. Performance

**Chapter visibility gating** is the lever that makes a continuous world free. Each chapter is a `Group`. `group.visible = false` when out of range, with **one beat of lookahead** so nothing pops. The exterior dies the moment you're in the hall. The grass doesn't exist after p 0.30. Fifteen lines, biggest win available.

| Budget | Target |
|---|---|
| Frame | 60 fps desktop @ DPR ≤ 2 · 30 fps mid-range mobile @ DPR 1.5 |
| Draw calls | **≤ 120.** Merge static geo per chapter (`mergeGeometries`). **The facade — pilasters, courses, sills, lintels, reveals — must be one merged mesh.** |
| Shadow casters | **2 live, max.** 1024² |
| Grass | one `InstancedMesh`, **18k blades**, 3 tris each. Cull beyond r = 22 from the path. Wind in the vertex shader (free). Gone after p 0.30. |
| Textures | all procedural canvases ≤ 512². Total **< 12 MB** |
| Bloom | ¼ res |

### Mobile

- Portrait cutout gets its **own path** (§1.4), not a squeezed landscape one
- Grass → normal-mapped ground plane
- Bloom → ⅛ res · DPR cap 1.5 · shadow 512²
- **Cut beats 1 and 6** (the plot wide, the stairs dwell). Keep the walk; lose the lingering.
- A 13-beat 3D walk on a mid-range Android is a real risk, and pretending otherwise is how this ships broken.

---

## 9. Bugs found in the QA pass

| | |
|---|---|
| 1 | **The site says fourteen windows and renders eleven.** The laptop wireframe draws eleven too. → 4 × 4 − 2 = 14. |
| 2 | **Black copy on a black facade.** At p .38 *"WHICH WINDOW WOULD BE YOURS?"* is black type on the black building. At p .50 *"FOURTEEN WINDOWS"* runs straight through the lit window. → scrim, or pin copy to the light side of frame. |
| 3 | **Arc collides with the logo and the intro paragraph** at p 0. → §1.5 + kill the intro paragraph. |
| 4 | **Hero logo is `var(--ink)` on a black building.** Invisible. → `var(--bone)`. |
| 5 | `bg3` background cube **floats** — no ground contact. |
| 6 | The room has **no ceiling.** Black void at high angles. |
| 7 | The phone glow is **a blown white blob**, not a light. Free fix with bloom + env map. |
| 8 | **No loading state.** → §1.7: the shell *is* the loader. |
| 9 | `renderer.shadowMap` **never enabled.** |
| 10 | **No env map.** |
| 11 | Fog is linear `THREE.Fog` — wants `FogExp2`. |
| 12 | **`resize()` will fight the FOV timeline.** → §3.2(b). |

---

## 10. Code structure

The `T` object in `main.js` — one place, every range — is the right instinct. Keep it, extract it, generalise it.

```
src/
  main.js          renderer · scroll · chapter driver
  timeline.js      T — every beat range, one file
  post.js          composer: mono · warm-bloom · bloom · dissolve · split · tear · grain · vignette
  chapters.js      [{ id, range, group, camKeys, onEnter, onExit }]
  world/
    exterior.js    house shell · facade (pilasters, courses, sills, reveals) · 14 windows · plot
    hall.js        hallway · stairs · the photographs
    room.js        bed · desk · lamp · watch · laptop · phone
    studio.js      act IV
  ui/
    shell.js       the paper · path morph · arc type · hero furniture
    copy.js        beat copy · fade logic
  props/
    grass.js  tree.js  fence.js  gate.js  streetlamp.js  bike.js  mailbox.js
  mat/
    brick.js  plaster.js  plank.js  fabric.js  glass.js  env.js
  util.js          seg · smooth · makePath  (extended — §3.2)
```

---

## 11. Sequence

Ordered by look-gain per hour. **Stop wherever it looks right.**

| # | Phase | Why it's here |
|---|---|---|
| **1** | **Lighting pass** — shadows on, env map, bloom, contact decals | *First.* Everything downstream depends on it. ~2 hours, and it changes how the whole thing feels more than the grass ever will. |
| **2** | **The intro** — poster camera, facade rhythm, mono + warm-bloom, path morph, arc, hero UI, shell-as-loader | The first three seconds decide whether anyone sees the other four minutes. |
| **3** | **Dusk conversion** — sky, `FogExp2`, streetlamp, window spill | The story starts working the moment the window means something. |
| **4** | **Spatial rebuild** — hall + stairs + room as real geometry, delete the dissolve, one continuous rail | The big one. The thing you were feeling. |
| **5** | **Beats + copy** — 13 beats retimed. The watch. The photographs. | |
| **6** | **Environment** — grass, props, the plot | |
| **7** | **Studio act** — into the phone, the wireframe rebuild, services, CTA | |
| **8** | **Polish** — copy legibility, mobile, reduced-motion | |

**Do not start with the grass.** Grass on an unlit, shadowless, AO-less scene is 18,000 blades of nothing. Phase 1 is two hours and it's worth more than phases 6–8 combined.

---

## 12. Sound

**Muted by default. Small toggle, bottom-left, mono type, `SOUND ⏵`.** Browsers will not autoplay audio and you should not want them to — the user turning it on is the user opting into the film.

The point of sound here is **not** ambience. It's that **silence only exists if there was sound to take away.** Beat 10 — the watch — has no copy. If it also drops to *near-total silence*, that beat stops being a shot and becomes a held breath. You cannot buy that with any amount of geometry.

### The stems

Seven files. All loopable or one-shot, all under 200 KB, all `.webm`/`.opus` with an `.mp3` fallback.

| Stem | Where | Behaviour |
|---|---|---|
| `street.loop` | p .000 – .290 | Distant traffic, wind, a far dog. Low-passed and *quiet*. Under the paper it's **heavily muffled** — this is a photograph, it shouldn't sound like anything. Filter opens as the paper peels. |
| `door.oneshot` | p .275 | The swing. A latch. Not a horror creak — a **real door**, heavy, on old hinges. |
| `hall.loop` | p .290 – .350 | Room tone. Almost nothing. A fridge somewhere. The street is now *behind* a wall and audibly so. |
| `stairs.oneshot ×4` | p .350 – .415 | Four footfalls on wood, timed to the tread rise in the camera rail. **Only four.** Not a loop. Four steps, and then whoever it was stopped. |
| `room.loop` | p .455 – .605 | The laptop fan. That's it. That is the only thing in this room making a sound. |
| `phone.oneshot` | p **.700** | **One buzz.** Vibration against a wooden desk. It lands *exactly* on the cut. |
| `studio.loop` | p .740 – 1.000 | Low synth bed. Cold. Comes in under the glitch and never leaves. |

### The move

**Duck everything to near-zero across p .560 – .605.** The fan fades. The tone fades. By the time the lens is on the watch face there is almost nothing left.

Then — silence, `23:47`, four seconds.

Then the fan comes back and you're moving again.

### Wiring

- Web Audio, one `GainNode` master → user toggle
- Each stem's gain is a **timeline channel**, driven from the same `p` as everything else. Same `seg()`/`smooth()` you already have. Sound is not a subsystem — it's another column in the beat table.
- The street loop gets a `BiquadFilterNode` (lowpass) whose **cutoff is also a timeline channel**: ~400 Hz under the paper → 18 kHz once the peel completes. *The photograph is muffled. The world is not.*
- Preload with the fonts and textures (§1.7). Never let a stem arrive late to its beat.

---

## 13. Still open

**Reduced motion.** It's handled properly today (`prefers-reduced-motion` kills the breathe, the drift, the flicker). But a 13-beat spatial walk **is** motion. Does it get a shortened rail, or a static gallery of the 13 frames? Worth a decision rather than a default.
