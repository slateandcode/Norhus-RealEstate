import * as THREE from 'three';

// ============================================================
// The composer. Two scenes render into targets; a mix pass carries the
// one cut in the site (the noise dissolve at the phone), then a real
// bloom chain (¼ res bright-pass + separable gaussian), then the final
// pass: mono + warm window mask, RGB split, scanline tear, chromatic
// aberration, grain, vignette.
//
// NOTE for whoever touches the renderer: `antialias: false` on the
// WebGLRenderer is NOT a bug — the render targets carry samples: 4,
// so MSAA is live. Leave it alone.
// ============================================================

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// ---- pass 1: dissolve world -> studio ----
const mixFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tA;
  uniform sampler2D tB;
  uniform float uMix;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec3 a = texture2D(tA, vUv).rgb;
    vec3 b = texture2D(tB, vUv).rgb;
    float n = noise(vUv * 6.0 + 13.7) * 0.7 + noise(vUv * 24.0) * 0.3;
    float m = smoothstep(n - 0.16, n + 0.16, uMix * 1.32 - 0.16);
    gl_FragColor = vec4(mix(a, b, m), 1.0);
  }
`;

// ---- pass 2: bright pass for bloom ----
const brightFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tSrc;
  uniform float uThreshold;

  void main() {
    vec3 col = texture2D(tSrc, vUv).rgb;
    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float k = smoothstep(uThreshold, uThreshold + 0.35, lum);
    gl_FragColor = vec4(col * k, 1.0);
  }
`;

// ---- pass 3/4: separable gaussian ----
const blurFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tSrc;
  uniform vec2 uDir;   // (texel, 0) or (0, texel) * radius

  void main() {
    vec3 acc = texture2D(tSrc, vUv).rgb * 0.227027;
    vec2 off1 = uDir * 1.3846153846;
    vec2 off2 = uDir * 3.2307692308;
    acc += texture2D(tSrc, vUv + off1).rgb * 0.3162162162;
    acc += texture2D(tSrc, vUv - off1).rgb * 0.3162162162;
    acc += texture2D(tSrc, vUv + off2).rgb * 0.0702702703;
    acc += texture2D(tSrc, vUv - off2).rgb * 0.0702702703;
    gl_FragColor = vec4(acc, 1.0);
  }
`;

// ---- pass 5: the lot ----
const finalFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tScene;
  uniform sampler2D tBloom;
  uniform float uBloomStrength;
  uniform float uShift;      // rgb split
  uniform float uCA;         // constant chromatic aberration at frame edges
  uniform float uGrain;
  uniform float uVignette;
  uniform float uTime;
  uniform float uMono;       // 1 = the poster print, 0 = the world
  uniform vec2  uWarmC;      // awake window, screen UV
  uniform float uWarmR;      // radius of the colour bloom

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  vec3 grab(vec2 uv) {
    return texture2D(tScene, clamp(uv, 0.001, 0.999)).rgb;
  }

  void main() {
    vec2 uv = vUv;

    // scanline tear — only hot during the cut
    float row = floor(uv.y * 36.0);
    float tear = step(0.955, hash(vec2(row, floor(uTime * 18.0))));
    uv.x += tear * uShift * 3.5 * (hash(vec2(uTime, row)) - 0.5);

    // rgb split + edge CA share a direction
    vec2 fromC = uv - 0.5;
    vec2 dir = vec2(uShift, uShift * 0.3) + fromC * uCA * dot(fromC, fromC) * 4.0;
    vec3 col;
    col.r = grab(uv + dir).r;
    col.g = grab(uv).g;
    col.b = grab(uv - dir).b;

    // bloom
    col += texture2D(tBloom, uv).rgb * uBloomStrength;

    // the poster: monochrome with crushed contrast — except the window.
    // colour blooms out of the awake window as uWarmR grows.
    float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
    vec3 grey = vec3(lum);
    grey = (grey - 0.5) * (1.0 + uMono * 0.35) + 0.5;
    vec2 d2 = vUv - uWarmC;
    d2.x *= 1.4; // screens are wide; keep the bloom roughly round
    float warm = 1.0 - smoothstep(uWarmR * 0.35, uWarmR, length(d2));
    col = mix(grey, col, max(warm, 1.0 - uMono));

    // film grain — sin-less hash; the dot/sin one bands diagonally on ANGLE
    vec2 gp = fract(vUv * vec2(913.7, 527.3) + fract(uTime) * 61.7);
    gp += dot(gp, gp + 45.32);
    float g = fract(gp.x * gp.y * 95.43) - 0.5;
    col += g * uGrain;

    // vignette
    float d = distance(vUv, vec2(0.5));
    col *= 1.0 - uVignette * smoothstep(0.32, 0.85, d);

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createComposer(renderer) {
  const size = new THREE.Vector2();
  renderer.getSize(size);
  const pr = renderer.getPixelRatio();

  const makeTarget = (scale = 1, samples = 0) =>
    new THREE.WebGLRenderTarget(
      Math.max(1, Math.round(size.x * pr * scale)),
      Math.max(1, Math.round(size.y * pr * scale)),
      { type: THREE.HalfFloatType, samples }
    );

  const rtA = makeTarget(1, 4);       // the world
  const rtB = makeTarget(1, 4);       // the studio
  const rtMix = makeTarget(1);        // dissolved scene
  const BLOOM_SCALE = 0.25;
  const rtBloomA = makeTarget(BLOOM_SCALE);
  const rtBloomB = makeTarget(BLOOM_SCALE);

  const mixMat = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: mixFragment,
    uniforms: {
      tA: { value: rtA.texture },
      tB: { value: rtB.texture },
      uMix: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
  });

  const brightMat = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: brightFragment,
    uniforms: {
      tSrc: { value: rtMix.texture },
      uThreshold: { value: 0.85 },
    },
    depthTest: false,
    depthWrite: false,
  });

  const blurMat = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: blurFragment,
    uniforms: {
      tSrc: { value: null },
      uDir: { value: new THREE.Vector2() },
    },
    depthTest: false,
    depthWrite: false,
  });

  const finalMat = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: finalFragment,
    uniforms: {
      tScene: { value: rtMix.texture },
      tBloom: { value: rtBloomA.texture },
      uBloomStrength: { value: 0.6 },
      uShift: { value: 0 },
      uCA: { value: 0.0008 },
      uGrain: { value: 0.03 },
      uVignette: { value: 0.3 },
      uTime: { value: 0 },
      uMono: { value: 1 },
      uWarmC: { value: new THREE.Vector2(0.62, 0.45) },
      uWarmR: { value: 0.06 },
    },
    depthTest: false,
    depthWrite: false,
  });

  // fullscreen triangle, shared by every pass
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(
    new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(
    new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new THREE.Mesh(geo, mixMat);
  quad.frustumCulled = false;
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function pass(material, target) {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(postScene, postCam);
  }

  const BLOOM_RADIUS = 0.8;

  function render(sceneA, camA, sceneB, camB) {
    const mix = mixMat.uniforms.uMix.value;
    if (mix < 0.999) {
      renderer.setRenderTarget(rtA);
      renderer.render(sceneA, camA);
    }
    if (mix > 0.001) {
      renderer.setRenderTarget(rtB);
      renderer.render(sceneB, camB);
    }

    pass(mixMat, rtMix);

    // bloom chain at ¼ res
    brightMat.uniforms.tSrc.value = rtMix.texture;
    pass(brightMat, rtBloomA);
    blurMat.uniforms.tSrc.value = rtBloomA.texture;
    blurMat.uniforms.uDir.value.set(BLOOM_RADIUS / rtBloomA.width, 0);
    pass(blurMat, rtBloomB);
    blurMat.uniforms.tSrc.value = rtBloomB.texture;
    blurMat.uniforms.uDir.value.set(0, BLOOM_RADIUS / rtBloomA.height);
    pass(blurMat, rtBloomA);

    finalMat.uniforms.tBloom.value = rtBloomA.texture;
    pass(finalMat, null);
  }

  function resize() {
    renderer.getSize(size);
    const dpr = renderer.getPixelRatio();
    rtA.setSize(size.x * dpr, size.y * dpr);
    rtB.setSize(size.x * dpr, size.y * dpr);
    rtMix.setSize(size.x * dpr, size.y * dpr);
    rtBloomA.setSize(Math.max(1, size.x * dpr * BLOOM_SCALE), Math.max(1, size.y * dpr * BLOOM_SCALE));
    rtBloomB.setSize(Math.max(1, size.x * dpr * BLOOM_SCALE), Math.max(1, size.y * dpr * BLOOM_SCALE));
  }

  // one uniforms bag for main.js — mix + final, merged
  const uniforms = {
    uMix: mixMat.uniforms.uMix,
    uShift: finalMat.uniforms.uShift,
    uGrain: finalMat.uniforms.uGrain,
    uVignette: finalMat.uniforms.uVignette,
    uTime: finalMat.uniforms.uTime,
    uMono: finalMat.uniforms.uMono,
    uWarmC: finalMat.uniforms.uWarmC,
    uWarmR: finalMat.uniforms.uWarmR,
    uCA: finalMat.uniforms.uCA,
    uBloomStrength: finalMat.uniforms.uBloomStrength,
  };

  return { render, resize, uniforms };
}
