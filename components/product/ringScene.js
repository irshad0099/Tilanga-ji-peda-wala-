// The product photo ring drawn with three.js (WebGL). Loaded only on the
// client, after the page has finished loading, by components/product/Gallery3D.js.
//
// The photos stand on a real circle on a glossy floor, seen a little from
// above, so the cards at the back show over the front ones. The first frame
// is drawn straight on (matching the plain first photo, so the swap can't be
// seen); then the camera rises and the ring opens. While turning, the cards
// flex like card stock; the photo that comes to the front gets a ripple and a
// gold sheen; a warm glow sits behind it; haldi-coloured specks and soft
// lights drift through the scene; and on a computer the ring leans towards
// the mouse.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

const TAU = Math.PI * 2;
const H = 1.25; // card height; card width is 1 world unit
const PERSPECTIVE_PX = 1500; // same as the old CSS ring, so the first frame matches
const AUTO_MS = 4500; // how long a photo stays in front when turning by itself
const LIFT = 0.2; // how far the camera rises (radians) once the ring is open
const mod = (a, n) => ((a % n) + n) % n;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const PLAIN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CARD_VERT = /* glsl */ `
  uniform float uBend;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    p.z -= uBend * p.x * p.x; // the card flexes like card stock
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const ROUND_BOX = /* glsl */ `
  float roundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
`;

// One shader for the cards and for their reflections in the floor
// (uReflect = 1: faded towards the bottom, a little dimmer).
const CARD_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uCover;
  uniform float uFog;
  uniform vec3 uFogColor;
  uniform float uSheen;
  uniform float uRipple;
  uniform float uAlpha;
  uniform float uReflect;
  varying vec2 vUv;
  ${ROUND_BOX}
  void main() {
    vec2 uv = vUv;
    // Seen from behind (the far side of the ring): show the photo the right way round.
    if (!gl_FrontFacing && uReflect < 0.5) uv.x = 1.0 - uv.x;
    vec2 p = (vUv - 0.5) * vec2(1.0, ${H.toFixed(2)});
    float d = roundBox(p, vec2(0.5, ${(H / 2).toFixed(3)}), 0.042);
    float aa = max(fwidth(d), 0.0005); // never 0: smoothstep(0, 0, x) is undefined
    float mask = 1.0 - smoothstep(-aa, aa, d);

    // A ripple that runs out from the middle when the photo arrives in front.
    if (uRipple >= 0.0 && uRipple < 1.0) {
      vec2 c = (uv - 0.5) * vec2(1.0, ${H.toFixed(2)});
      float r = length(c);
      float wave = sin(r * 34.0 - uRipple * 22.0) * exp(-r * 2.2) * (1.0 - uRipple) * 0.014;
      uv += (c / max(r, 0.0001)) * wave;
    }
    vec3 col = texture2D(uMap, (uv - 0.5) * uCover + 0.5).rgb;

    // A soft diagonal band of warm light that sweeps across once.
    float band = vUv.x + vUv.y * 0.45 - uSheen;
    col += vec3(1.0, 0.9, 0.66) * 0.26 * exp(-band * band * 34.0);
    col = mix(col, uFogColor, uFog);

    float a = mask * uAlpha;
    if (uReflect > 0.5) {
      a *= (1.0 - smoothstep(0.0, 0.42, vUv.y)) * 0.32;
      col *= 0.85;
    }
    gl_FragColor = vec4(col, a);
  }
`;

const SHADOW_FRAG = /* glsl */ `
  uniform float uAlpha;
  uniform vec2 uSize;
  varying vec2 vUv;
  ${ROUND_BOX}
  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float d = roundBox(p, vec2(0.45, ${(H / 2 - 0.05).toFixed(3)}), 0.06);
    float a = 1.0 - smoothstep(-0.1, 0.12, d);
    gl_FragColor = vec4(0.0, 0.0, 0.0, a * a * 0.5 * uAlpha);
  }
`;

// Warm glow behind the front photo, and the pool of light on the floor.
const GLOW_FRAG = /* glsl */ `
  uniform float uAlpha;
  uniform vec3 uColor;
  uniform vec2 uStretch;
  varying vec2 vUv;
  void main() {
    float r = length((vUv - 0.5) * 2.0 * uStretch);
    float a = pow(clamp(1.0 - r, 0.0, 1.0), 2.2) * uAlpha;
    gl_FragColor = vec4(uColor, a);
  }
`;

const DUST_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPx;
  uniform float uSize;
  attribute float aSeed;
  varying float vGlow;
  void main() {
    vec3 p = position;
    float t = uTime * (0.03 + aSeed * 0.05);
    p.y = mod(p.y + t + 1.4, 2.8) - 1.4; // drift upwards, wrap round
    p.x += sin(uTime * 0.4 + aSeed * 30.0) * 0.06;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uPx * uSize * (0.5 + aSeed) * (6.0 / -mv.z);
    float edge = smoothstep(1.4, 0.9, abs(p.y));
    vGlow = edge * (0.4 + 0.6 * (0.5 + 0.5 * sin(uTime * 1.3 + aSeed * 50.0)));
  }
`;

const DUST_FRAG = /* glsl */ `
  uniform float uAlpha;
  uniform float uSoft;
  varying float vGlow;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.5 - uSoft, d);
    gl_FragColor = vec4(vec3(1.0, 0.78, 0.34), a * vGlow * uAlpha);
  }
`;

function makeDust(count, zFrom, zTo, spreadX) {
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() * 2 - 1) * spreadX;
    pos[i * 3 + 1] = Math.random() * 2.8 - 1.4;
    pos[i * 3 + 2] = zFrom + Math.random() * (zTo - zFrom);
    seed[i] = Math.random();
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new BufferAttribute(seed, 1));
  return geo;
}

/** The URL Next's image optimiser serves for `src` at width `w`. */
const optimised = (src, w) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;

/**
 * Start the ring. Returns { step, pick, hold, destroy } or throws if WebGL
 * can't start. Callbacks: onReady() once the first frame is on screen,
 * onFront(i) when the photo in front changes, onFail() if WebGL dies later.
 */
export function startRing({ canvas, box, measure, images, onReady, onFront, onFail }) {
  const n = images.length;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.matchMedia("(max-width: 1023px)").matches;
  // Ring radius: wide enough that neighbouring cards never touch.
  const R = Math.max(1, 0.64 / Math.sin(Math.PI / n));
  const FLOOR = -H / 2 - 0.03;

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
  // Photos go straight through, untouched, so the first 3D frame matches
  // the plain photo it replaces.
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(25, 1, 0.1, 100);
  const ringGroup = new Group();
  scene.add(ringGroup);

  const transparent = { transparent: true, depthTest: false, depthWrite: false };

  // ---- glow behind the front photo, light pool on the floor -----------------
  const glowGeo = new PlaneGeometry(1, 1);
  const halo = new Mesh(
    glowGeo,
    new ShaderMaterial({
      vertexShader: PLAIN_VERT,
      fragmentShader: GLOW_FRAG,
      uniforms: { uAlpha: { value: 0 }, uColor: { value: new Vector3(1, 0.76, 0.32) }, uStretch: { value: new Vector2(1, 1) } },
      blending: AdditiveBlending,
      ...transparent,
    })
  );
  halo.scale.set(3.2, 3.2, 1);
  halo.position.set(0, 0.1, -R * 0.9);
  halo.renderOrder = -5;
  scene.add(halo);

  const pool = new Mesh(
    glowGeo,
    new ShaderMaterial({
      vertexShader: PLAIN_VERT,
      fragmentShader: GLOW_FRAG,
      uniforms: { uAlpha: { value: 0 }, uColor: { value: new Vector3(0.95, 0.72, 0.3) }, uStretch: { value: new Vector2(1, 1) } },
      blending: AdditiveBlending,
      ...transparent,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.scale.set(R * 3.4, R * 2.6, 1);
  pool.position.set(0, FLOOR - 0.005, -R * 0.75);
  pool.renderOrder = -4;
  ringGroup.add(pool);

  // ---- cards ---------------------------------------------------------------
  const loader = new TextureLoader();
  const cardGeo = new PlaneGeometry(1, H, 32, 1);
  const shadowSize = new Vector2(1.5, H + 0.5);
  const shadowGeo = new PlaneGeometry(shadowSize.x, shadowSize.y);
  const fogColor = new Vector3(0x14 / 255, 0x24 / 255, 0x0b / 255);
  const texW = small ? 828 : 1080;
  const textures = [];

  const cards = images.map((src, i) => {
    const holder = new Group();
    const shadow = new Mesh(
      shadowGeo,
      new ShaderMaterial({
        vertexShader: PLAIN_VERT,
        fragmentShader: SHADOW_FRAG,
        uniforms: { uAlpha: { value: 0 }, uSize: { value: shadowSize } },
        ...transparent,
      })
    );
    shadow.position.set(0, -0.045, -0.012);
    const uniforms = {
      uMap: { value: null },
      uCover: { value: new Vector2(1, 1) },
      uFog: { value: 0 },
      uFogColor: { value: fogColor },
      uSheen: { value: -1 },
      uRipple: { value: -1 },
      uAlpha: { value: i === 0 ? 1 : 0 },
      uBend: { value: 0.06 },
      uReflect: { value: 0 },
    };
    const mat = new ShaderMaterial({ vertexShader: CARD_VERT, fragmentShader: CARD_FRAG, uniforms, side: DoubleSide, ...transparent });
    // The reflection shares every uniform except uReflect.
    const reflMat = new ShaderMaterial({
      vertexShader: CARD_VERT,
      fragmentShader: CARD_FRAG,
      uniforms: { ...uniforms, uReflect: { value: 1 }, uAlpha: { value: 0 } },
      side: DoubleSide,
      ...transparent,
    });
    const mesh = new Mesh(cardGeo, mat);
    mesh.userData.index = i;
    const refl = new Mesh(cardGeo, reflMat);
    refl.scale.y = -1;
    refl.position.y = 2 * FLOOR; // mirrored in the floor
    holder.add(refl, shadow, mesh);
    ringGroup.add(holder);
    return { holder, shadow, mesh, refl, mat, reflMat, src };
  });

  // ---- drifting specks and soft lights --------------------------------------
  const dustUniforms = (size, alpha, soft) => ({
    uTime: { value: 0 },
    uPx: { value: 1 },
    uSize: { value: size },
    uAlpha: { value: alpha },
    uSoft: { value: soft },
  });
  const dustMats = [
    new ShaderMaterial({ vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, uniforms: dustUniforms(7, 0.9, 0.42), blending: AdditiveBlending, ...transparent }),
    new ShaderMaterial({ vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, uniforms: dustUniforms(60, 0.16, 0.5), blending: AdditiveBlending, ...transparent }),
  ];
  const dust = [
    new Points(makeDust(small ? 40 : 70, -2.6 * R, -0.4, 3), dustMats[0]),
    new Points(makeDust(small ? 5 : 9, -2.4 * R, -0.8, 2.6), dustMats[1]),
    new Points(makeDust(small ? 6 : 12, 0.4, 1.4, 1.9), dustMats[0]),
  ];
  dust[0].renderOrder = -10;
  dust[1].renderOrder = -11;
  dust[2].renderOrder = 1000;
  if (!still) scene.add(...dust);

  // ---- motion state ----------------------------------------------------------
  const s = {
    pos: 0, // which photo is in front (2.5 = halfway between the 3rd and 4th)
    vel: 0,
    goal: 0,
    open: 0, // how far the ring is open, 0 to 1 (also lifts the camera)
    openStart: 0,
    front: 0,
    arriveStart: -1, // when the front photo arrived (for the sheen and ripple)
    arriveCard: 0,
    settled: true,
    drag: null,
    auto: !still,
    held: false,
    visible: true,
    tiltX: 0,
    tiltY: 0,
    aimX: 0,
    aimY: 0,
    flex: 0,
    lastAuto: 0,
    raf: 0,
    time: 0,
    last: 0,
    dead: false,
    ready: false,
    loaded: false, // all photos in: nothing is drawn before that
  };

  function setFront(i) {
    if (i === s.front) return;
    s.front = i;
    onFront(i);
  }
  function arrive() {
    if (still) return;
    s.arriveStart = s.time;
    s.arriveCard = mod(s.goal, n);
  }

  // ---- size and camera --------------------------------------------------------
  let cardPx = 400;
  let baseDist = 4;
  const target = new Vector3();
  function resize() {
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (!cw || !ch) return;
    cardPx = measure() || cardPx;
    renderer.setSize(cw, ch, false);
    // Same projection as CSS perspective: 1500px away, 1px = 1px at depth 0.
    baseDist = PERSPECTIVE_PX / cardPx;
    camera.aspect = cw / ch;
    camera.fov = (2 * Math.atan(ch / 2 / PERSPECTIVE_PX) * 180) / Math.PI;
    camera.near = baseDist * 0.05;
    camera.far = baseDist * 6;
    camera.updateProjectionMatrix();
    const px = renderer.getPixelRatio() * (cardPx / 400);
    dustMats.forEach((m) => (m.uniforms.uPx.value = px));
  }
  /** Straight on at t = 0 (matches the plain photo), a little from above at t = 1. */
  function placeCamera(t) {
    const lift = LIFT * t;
    const dist = baseDist * (1 + 0.08 * t);
    target.set(0, -0.06 * t, -0.2 * R * t);
    camera.position.set(0, target.y + Math.sin(lift) * dist, target.z + Math.cos(lift) * dist);
    camera.lookAt(target);
  }

  // ---- placing the cards ------------------------------------------------------
  function place() {
    const { pos, open } = s;
    const flex = 0.06 + s.flex;
    cards.forEach((c, i) => {
      let d = mod(i - pos, n);
      if (d > n / 2) d -= n;
      const a = (d / n) * TAU * open;
      const cos = Math.cos(a);
      c.holder.position.set(Math.sin(a) * R, 0, (cos - 1) * R);
      c.holder.rotation.y = a;
      const back = (1 - cos) / 2; // 0 in front, 1 at the far side
      const order = Math.round((1 - back) * 99);
      c.refl.renderOrder = order * 3;
      c.shadow.renderOrder = order * 3 + 1;
      c.mesh.renderOrder = order * 3 + 2;
      const shown = Math.abs(d) < 0.5 ? 1 : Math.min(1, open * 6);
      c.mat.uniforms.uAlpha.value = shown;
      c.reflMat.uniforms.uAlpha.value = shown * open;
      c.shadow.material.uniforms.uAlpha.value = shown * (1 - back);
      c.mat.uniforms.uFog.value = Math.min(0.8, back * 1.1);
      c.mat.uniforms.uBend.value = flex;
    });
  }

  // ---- loop ------------------------------------------------------------------
  function frame(now) {
    if (s.dead) return;
    s.raf = 0;
    const dt = Math.min(0.05, s.last ? (now - s.last) / 1000 : 0.016);
    s.last = now;
    s.time += dt;

    // Spring towards the goal (unless a finger is holding the ring).
    if (!s.drag) {
      if (still) {
        s.pos = s.goal;
        s.vel = 0;
      } else {
        const k = 30;
        const c = 2 * Math.sqrt(k) * 0.86;
        s.vel += (k * (s.goal - s.pos) - c * s.vel) * dt;
        s.pos += s.vel * dt;
        if (Math.abs(s.goal - s.pos) < 0.0004 && Math.abs(s.vel) < 0.002) {
          s.pos = s.goal;
          s.vel = 0;
        }
      }
    }
    const nowSettled = !s.drag && s.pos === s.goal;
    if (nowSettled && !s.settled) arrive();
    s.settled = nowSettled;

    // The cards flex more the faster the ring turns.
    const speed = s.drag ? Math.abs(s.drag.v) : Math.abs(s.vel);
    s.flex += (clamp(speed * 0.09, 0, 0.32) - s.flex) * Math.min(1, dt * 8);

    // Opening: the ring spreads out and the camera rises.
    if (s.openStart) {
      const t = still ? 1 : Math.min(1, (now - s.openStart) / 1700);
      s.open = easeInOut(t);
      if (t >= 1) {
        s.openStart = 0;
        arrive();
      }
    }
    placeCamera(s.open);

    // Sheen and ripple on the photo that just arrived in front.
    cards.forEach((c, i) => {
      const t = i === s.arriveCard && s.arriveStart >= 0 ? (s.time - s.arriveStart) / 1.3 : 2;
      c.mat.uniforms.uSheen.value = t < 1 ? -0.7 + easeOut(t) * 2.6 : -1;
      c.mat.uniforms.uRipple.value = t < 1 ? t : -1;
    });

    // Lean towards the pointer, a slow float, a breathing glow.
    s.tiltX += (s.aimX - s.tiltX) * Math.min(1, dt * 3.5);
    s.tiltY += (s.aimY - s.tiltY) * Math.min(1, dt * 3.5);
    ringGroup.rotation.y = s.tiltX * 0.16;
    ringGroup.rotation.x = s.tiltY * 0.07;
    ringGroup.position.y = still ? 0 : Math.sin(s.time * 0.9) * 0.012;
    halo.material.uniforms.uAlpha.value = s.open * (0.3 + (still ? 0 : Math.sin(s.time * 1.1) * 0.06));
    pool.material.uniforms.uAlpha.value = s.open * 0.2;
    dustMats.forEach((m) => (m.uniforms.uTime.value = s.time));

    // Turn by itself until the customer takes over.
    if (s.auto && !s.held && s.open >= 1 && n > 1 && s.settled) {
      if (!s.lastAuto) s.lastAuto = now;
      if (now - s.lastAuto > AUTO_MS) {
        s.lastAuto = now;
        s.goal += 1;
        setFront(mod(s.goal, n));
      }
    } else if (!s.settled || s.held) {
      s.lastAuto = now;
    }

    place();
    renderer.render(scene, camera);
    if (!s.ready) {
      s.ready = true;
      onReady();
    }
    if (s.visible) s.raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (s.loaded && !s.raf && !s.dead && s.visible) {
      s.last = 0;
      s.raf = requestAnimationFrame(frame);
    }
  }

  // ---- controls --------------------------------------------------------------
  function turnTo(goal) {
    s.goal = goal;
    setFront(mod(goal, n));
    wake();
  }
  function step(dir) {
    s.auto = false;
    turnTo(Math.round(s.goal) + dir);
  }
  function pick(i) {
    let d = mod(i - s.goal, n);
    if (d > n / 2) d -= n;
    step(d);
  }
  function hold(on) {
    s.held = on;
    if (!on) {
      s.aimX = 0;
      s.aimY = 0;
    }
  }

  const raycaster = new Raycaster();
  const ndc = new Vector2();
  function cardAt(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(cards.map((c) => c.mesh), false).filter((h) => h.object.material.uniforms.uAlpha.value > 0.5);
    hits.sort((a, b) => b.object.renderOrder - a.object.renderOrder);
    return hits.length ? hits[0].object.userData.index : -1;
  }

  function onDown(e) {
    if (s.open < 1 || n < 2 || (e.pointerType === "mouse" && e.button !== 0)) return;
    s.drag = { id: e.pointerId, x: e.clientX, from: s.pos, on: false, lastX: e.clientX, lastT: performance.now(), v: 0 };
  }
  function onMove(e) {
    if (e.pointerType === "mouse" && !s.drag) {
      const r = box.getBoundingClientRect();
      s.aimX = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      s.aimY = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    }
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.on) {
      if (Math.abs(dx) < 8) return;
      d.on = true;
      s.auto = false;
      box.setPointerCapture(e.pointerId);
    }
    const t = performance.now();
    const perPx = 1 / (cardPx * 0.9);
    if (t > d.lastT) d.v = d.v * 0.6 + ((-(e.clientX - d.lastX) * perPx) / ((t - d.lastT) / 1000)) * 0.4;
    d.lastX = e.clientX;
    d.lastT = t;
    s.pos = d.from - dx * perPx;
    s.vel = 0;
    wake();
  }
  function onUp(e) {
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    s.drag = null;
    if (!d.on) {
      // A tap: bring a side card to the front.
      const i = cardAt(e);
      if (i >= 0 && i !== s.front) pick(i);
      return;
    }
    const fresh = performance.now() - d.lastT < 80;
    const v = fresh ? clamp(d.v, -6, 6) : 0;
    const moved = s.pos - d.from;
    // Where the swipe would coast to; a short swipe still moves one photo.
    let goal = Math.round(s.pos + v * 0.22);
    if (goal === Math.round(d.from) && Math.abs(moved) > 0.12) goal = Math.round(d.from) + Math.sign(moved);
    s.vel = v;
    turnTo(goal);
  }
  function onLeave() {
    s.aimX = 0;
    s.aimY = 0;
  }

  box.addEventListener("pointerdown", onDown);
  box.addEventListener("pointermove", onMove);
  box.addEventListener("pointerup", onUp);
  box.addEventListener("pointercancel", onUp);
  box.addEventListener("pointerleave", onLeave);

  const ro = new ResizeObserver(() => {
    resize();
    wake();
  });
  ro.observe(canvas);

  const io = new IntersectionObserver(([entry]) => {
    s.visible = entry.isIntersecting;
    if (s.visible) wake();
  });
  io.observe(canvas);

  function lost(e) {
    e.preventDefault();
    if (!s.dead) onFail();
  }
  canvas.addEventListener("webglcontextlost", lost);

  // ---- load the photos, then show the first frame and open the ring ---------
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  let pending = n;
  function loaded(i, tex) {
    if (s.dead) return tex?.dispose();
    if (tex) {
      tex.colorSpace = NoColorSpace;
      tex.minFilter = LinearMipmapLinearFilter;
      tex.anisotropy = Math.min(8, maxAniso);
      textures.push(tex);
      const img = tex.image;
      // object-fit: cover for a 4:5 card.
      const ratio = img.width / img.height / (1 / H);
      cards[i].mat.uniforms.uCover.value.set(ratio > 1 ? 1 / ratio : 1, ratio > 1 ? 1 : ratio);
      cards[i].mat.uniforms.uMap.value = tex;
    } else if (i === 0) {
      onFail();
      return;
    }
    if (--pending === 0) {
      s.loaded = true;
      resize();
      // The plain photo fades out over the first frame, then the ring opens.
      wake();
      setTimeout(() => {
        if (s.dead) return;
        s.openStart = performance.now();
        wake();
      }, 450);
    }
  }
  cards.forEach((c, i) =>
    loader.load(
      optimised(c.src, texW),
      (tex) => loaded(i, tex),
      undefined,
      () => loaded(i, null) // a side photo that fails just stays a dark card
    )
  );
  resize();

  return {
    step,
    pick,
    hold,
    destroy() {
      s.dead = true;
      cancelAnimationFrame(s.raf);
      ro.disconnect();
      io.disconnect();
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerup", onUp);
      box.removeEventListener("pointercancel", onUp);
      box.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextlost", lost);
      textures.forEach((t) => t.dispose());
      cards.forEach((c) => {
        c.mat.dispose();
        c.reflMat.dispose();
        c.shadow.material.dispose();
      });
      halo.material.dispose();
      pool.material.dispose();
      glowGeo.dispose();
      cardGeo.dispose();
      shadowGeo.dispose();
      dust.forEach((p) => p.geometry.dispose());
      dustMats.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
