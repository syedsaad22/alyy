/* ═══════════════════════════════════════════════════════════
   FLAP — WebGL hero
   A murmuration wing: ~12k GPU particles displaced by simplex
   noise + a travelling wing-beat wave, repelled by the cursor.
   ═══════════════════════════════════════════════════════════ */

import * as THREE from "../vendor/three.module.min.js";

const VERT = /* glsl */ `
  // Ashima / Ian McEwan simplex noise (3D)
  vec3 mod289(vec3 x){return x - floor(x * (1.0/289.0)) * 289.0;}
  vec4 mod289(vec4 x){return x - floor(x * (1.0/289.0)) * 289.0;}
  vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
  float snoise(vec3 v){
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  uniform float uTime;
  uniform vec3 uMouse;      // world-space cursor on z=0 plane, z = strength
  uniform float uPixelRatio;
  uniform float uScroll;    // 0..1 hero scroll progress
  attribute float aScale;
  attribute float aSeed;
  varying float vMix;
  varying float vFade;

  void main() {
    vec3 pos = position;
    float t = uTime * 0.28;

    // slow drift along the band
    pos.x += sin(t * 0.6 + aSeed * 6.2831) * 0.35;

    // organic simplex turbulence
    float n1 = snoise(pos * 0.16 + vec3(0.0, 0.0, t));
    float n2 = snoise(pos * 0.16 + vec3(31.7, 15.3, t * 1.12));
    float n3 = snoise(pos * 0.16 + vec3(74.2, 52.9, t * 0.87));
    pos += vec3(n1, n2, n3) * 1.15;

    // travelling wing-beat: a wave that rolls outward from the body
    float beat = sin(uTime * 0.9 - abs(position.x) * 0.55 + aSeed * 1.4);
    pos.y += beat * (0.16 + abs(position.x) * 0.16);

    // cursor repulsion
    vec2 d = pos.xy - uMouse.xy;
    float dist = length(d);
    float force = smoothstep(3.2, 0.0, dist) * uMouse.z;
    pos.xy += normalize(d + 0.0001) * force * 2.4;

    // scroll: lift the flock away as the hero leaves
    pos.y += uScroll * 6.0;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aScale * uPixelRatio * (26.0 / -mv.z);

    vMix = clamp(position.x / 16.0 + 0.5 + n1 * 0.25, 0.0, 1.0);
    vFade = (0.55 + 0.45 * beat) * (1.0 - uScroll);
  }
`;

const FRAG = /* glsl */ `
  precision mediump float;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying float vMix;
  varying float vFade;

  void main() {
    // soft round sprite
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.08, d);
    // violet -> warm white -> lime across the wing
    vec3 col = vMix < 0.5
      ? mix(uColorA, uColorC, vMix * 2.0)
      : mix(uColorC, uColorB, (vMix - 0.5) * 2.0);
    gl_FragColor = vec4(col, alpha * vFade * 0.85);
  }
`;

/* Gaussian-ish random via averaging */
function gauss(rng = Math.random) {
  return (rng() + rng() + rng() - 1.5) / 1.5;
}

export function createHeroScene(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
  } catch (e) {
    return null;
  }

  const isMobile = window.matchMedia("(max-width: 860px)").matches;
  const COUNT = isMobile ? 5500 : 13000;
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
  renderer.setPixelRatio(dpr);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0.4, 15);

  /* ── wing-shaped particle cloud ──
     Two lobes (left/right wing) + a thin connecting body band.  */
  const positions = new Float32Array(COUNT * 3);
  const scales = new Float32Array(COUNT);
  const seeds = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i++) {
    const lobe = Math.random() < 0.5 ? -1 : 1;
    const inBody = Math.random() < 0.14;
    let x, y;
    if (inBody) {
      x = gauss() * 2.2;
      y = gauss() * 0.9 - 0.4;
    } else {
      x = lobe * (2.6 + Math.abs(gauss()) * 6.5);
      // wing sweep: rises then dips toward the tip
      const spread = Math.abs(x) / 9.2;
      y = Math.sin(spread * Math.PI * 0.85) * 2.1 + gauss() * (0.5 + spread * 1.3) - 0.6;
    }
    const z = gauss() * (2.0 + Math.abs(x) * 0.18);
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    scales[i] = 0.6 + Math.random() * 2.4;
    seeds[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector3(0, 0, 0) },
    uPixelRatio: { value: dpr },
    uScroll: { value: 0 },
    uColorA: { value: new THREE.Color("#7b6cff") }, // violet
    uColorB: { value: new THREE.Color("#c8f546") }, // lime
    uColorC: { value: new THREE.Color("#f1eee6") }, // warm white
  };

  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);

  /* ── interaction state ── */
  const mouseTarget = new THREE.Vector3(0, 0, 0);
  const camTarget = new THREE.Vector2(0, 0.4);
  let visible = true;
  let running = true;

  function resize() {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  function onPointer(e) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    // unproject onto z=0 plane (camera looks down -z)
    const fovY = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    mouseTarget.set(nx * fovY * camera.aspect, ny * fovY, 1);
    camTarget.set(nx * 0.7, 0.4 + ny * 0.45);
  }
  window.addEventListener("pointermove", onPointer, { passive: true });

  document.addEventListener("visibilitychange", () => {
    running = document.visibilityState === "visible";
  });

  const io = new IntersectionObserver(
    (entries) => { visible = entries[0].isIntersecting; },
    { threshold: 0 }
  );
  io.observe(canvas);

  const clock = new THREE.Clock();

  return {
    /** hero scroll progress 0..1 — fades/lifts the flock away */
    setScroll(p) { uniforms.uScroll.value = p; },
    tick() {
      if (!running || !visible) return;
      uniforms.uTime.value = clock.getElapsedTime();
      // ease the cursor influence + camera parallax
      uniforms.uMouse.value.lerp(mouseTarget, 0.06);
      camera.position.x += (camTarget.x - camera.position.x) * 0.04;
      camera.position.y += (camTarget.y - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    },
  };
}
