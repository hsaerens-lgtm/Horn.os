// Weather: what the sky is doing, independent of the time of day.
//
// A weather is a handful of numbers (how much cloud, how much rain, how much of
// the sun gets through); the day cycle's preset is then bent by them, so every
// phase has every weather: a clear night, a wet sunset, snow at noon. Changing
// weather interpolates the numbers, so the clouds are seen to roll in.
//
// This module also builds what falls: rain and snow outside, drops running
// down the panes, and the lightning bolt.

import * as THREE from "three";

export const WEATHERS = ["clear", "cloudy", "rain", "storm", "snow"];

// cover  how much of the sky is cloud        dark   how heavy the cloud is
// sun    share of direct sun that arrives    sky    share of sky light that arrives
// grey   how far the blue is washed out      gloom  how much the room wants its lamps on
// fog    density of the air, per metre       flash  lightning
export const WEATHER = {
  clear: { cover: 0.14, dark: 0, rain: 0, snow: 0, fog: 0.0021, sun: 1, sky: 1, grey: 0, gloom: 0, flash: 0, wet: 0, white: 0 },
  cloudy: { cover: 0.62, dark: 0.22, rain: 0, snow: 0, fog: 0.0036, sun: 0.55, sky: 0.95, grey: 0.45, gloom: 0.18, flash: 0, wet: 0, white: 0 },
  rain: { cover: 1, dark: 0.55, rain: 0.65, snow: 0, fog: 0.0078, sun: 0.07, sky: 0.68, grey: 0.92, gloom: 0.7, flash: 0, wet: 1, white: 0 },
  storm: { cover: 1, dark: 0.85, rain: 1, snow: 0, fog: 0.0098, sun: 0.02, sky: 0.46, grey: 1, gloom: 1, flash: 1, wet: 1, white: 0 },
  snow: { cover: 1, dark: 0.12, rain: 0, snow: 1, fog: 0.0085, sun: 0.14, sky: 1.0, grey: 0.9, gloom: 0.4, flash: 0, wet: 0.2, white: 1 },
};

export function mixWeather(a, b, w) {
  const out = {};
  for (const k of Object.keys(a)) out[k] = a[k] + (b[k] - a[k]) * w;
  return out;
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296);
}

// The volume the rain and snow fall through: outside the window wall, from the
// glass out to where the fog takes over.
const BOX = { x0: -46, x1: -2.5, y0: -22, h: 44, z0: -16, z1: 12 };

/* ------------------------------------------------------------------ *
 *  Rain: streaks that fall, wrap and slant with the wind
 * ------------------------------------------------------------------ */
function buildRain() {
  const N = 5200;
  const pos = new Float32Array(N * 2 * 3);
  const end = new Float32Array(N * 2);
  const seed = new Float32Array(N * 2);
  const r = seeded(41);
  for (let i = 0; i < N; i++) {
    // more of them close to the glass, where a streak is more than a pixel
    const k = r();
    const x = BOX.x1 - k * k * (BOX.x1 - BOX.x0);
    const y = r() * BOX.h;
    const z = BOX.z0 + r() * (BOX.z1 - BOX.z0);
    const s = r();
    for (const e of [0, 1]) {
      pos.set([x, y, z], (i * 2 + e) * 3);
      end[i * 2 + e] = e;
      seed[i * 2 + e] = s;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const uniforms = { uTime: { value: 0 }, uAmount: { value: 0 }, uColor: { value: new THREE.Color(0xcfd8e2) }, uWind: { value: new THREE.Vector2(0.16, 0.1) } };
  const lines = new THREE.LineSegments(
    geo,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aEnd, aSeed;
        uniform float uTime, uAmount;
        uniform vec2 uWind;
        varying float vA;
        void main() {
          float speed = 11.0 + 6.0 * aSeed;
          float y = mod(position.y - uTime * speed, ${BOX.h.toFixed(1)}) + ${BOX.y0.toFixed(1)};
          vec3 fall = normalize(vec3(uWind.x, -1.0, uWind.y));
          vec3 p = vec3(position.x, y, position.z) + fall * (y * -0.18);
          p -= fall * aEnd * (0.45 + 0.55 * aSeed);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          // only the share of the drops this rain calls for
          float on = step(aSeed, uAmount * 1.15);
          vA = on * (1.0 - aEnd * 0.8) * clamp(14.0 / -mv.z, 0.12, 0.6);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uAmount;
        varying float vA;
        void main() {
          if (vA < 0.01) discard;
          gl_FragColor = vec4(uColor, vA * min(1.0, uAmount * 2.0));
        }`,
    }),
  );
  lines.frustumCulled = false;
  lines.visible = false;
  return { object: lines, uniforms };
}

/* ------------------------------------------------------------------ *
 *  Snow: slow flakes that sway
 * ------------------------------------------------------------------ */
function buildSnow() {
  const N = 4200;
  const pos = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  const r = seeded(43);
  for (let i = 0; i < N; i++) {
    const k = r();
    pos.set([BOX.x1 - k * k * (BOX.x1 - BOX.x0), r() * BOX.h, BOX.z0 + r() * (BOX.z1 - BOX.z0)], i * 3);
    seed[i] = r();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const uniforms = { uTime: { value: 0 }, uAmount: { value: 0 }, uColor: { value: new THREE.Color(0xffffff) }, uScale: { value: 900 } };
  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime, uAmount, uScale;
        varying float vA;
        void main() {
          float y = mod(position.y - uTime * (0.9 + 0.8 * aSeed), ${BOX.h.toFixed(1)}) + ${BOX.y0.toFixed(1)};
          vec3 p = vec3(position.x, y, position.z);
          p.x += sin(uTime * 0.6 + aSeed * 40.0) * 0.5;
          p.z += cos(uTime * 0.45 + aSeed * 31.0) * 0.5 + (y * -0.12);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          vA = step(aSeed, uAmount * 1.1) * clamp(30.0 / -mv.z, 0.25, 1.0);
          gl_PointSize = clamp(uScale * (0.035 + 0.05 * fract(aSeed * 7.0)) / -mv.z, 1.2, 14.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uAmount;
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.1, d) * vA * min(1.0, uAmount * 2.0);
          if (a < 0.01) discard;
          gl_FragColor = vec4(uColor, a * 0.9);
        }`,
    }),
  );
  points.frustumCulled = false;
  points.visible = false;
  return { object: points, uniforms };
}

/* ------------------------------------------------------------------ *
 *  Lightning: a forked bolt, redrawn for every strike
 * ------------------------------------------------------------------ */
function buildBolt() {
  const MAX = 220;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX * 2 * 3), 3));
  const mat = new THREE.LineBasicMaterial({ color: 0xf4f7ff, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.visible = false;
  let seed = 1;
  function strike(groundY) {
    const r = seeded((seed += 7919));
    const p = geo.attributes.position;
    let n = 0;
    const seg = (a, b) => {
      if (n >= MAX) return;
      p.setXYZ(n * 2, a.x, a.y, a.z);
      p.setXYZ(n * 2 + 1, b.x, b.y, b.z);
      n++;
    };
    const walk = (from, len, steps, spread, depth) => {
      let a = from.clone();
      for (let i = 0; i < steps; i++) {
        const b = a.clone().add(new THREE.Vector3((r() - 0.5) * spread * 0.4, -len / steps, (r() - 0.5) * spread));
        seg(a, b);
        if (depth > 0 && r() < 0.22) walk(b, len * (0.25 + r() * 0.3), 6, spread * 1.4, depth - 1);
        a = b;
      }
    };
    const top = new THREE.Vector3(-180 - r() * 160, 170, -150 + r() * 260);
    walk(top, top.y - groundY - r() * 40, 26, 16, 2);
    geo.setDrawRange(0, n * 2);
    p.needsUpdate = true;
  }
  return { object: lines, material: mat, strike };
}

/* ------------------------------------------------------------------ *
 *  Drops on the glass
 * ------------------------------------------------------------------ */
// One material for the three panes. Dry, it is the faint sheen the glass had
// before; wet, beads sit on it and runs trickle down, each a tiny lens that
// shows the sky upside down: bright at the bottom, dark at the top.
export function glassMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uRain: { value: 0 },
    uSnow: { value: 0 },
    uLight: { value: new THREE.Color(0xdfe9f0) },
    uSize: { value: new THREE.Vector2(1, 1) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uRain, uSnow;
      uniform vec3 uLight;
      varying vec2 vUv;
      varying vec3 vWorld;
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      // a bead of water at c with radius r: returns (lens shade, coverage)
      vec2 bead(vec2 p, vec2 c, float r) {
        vec2 q = (p - c) / r;
        float d = length(q);
        float cover = smoothstep(1.0, 0.82, d);
        float shade = smoothstep(0.75, -0.6, q.y) * 0.85 + smoothstep(0.35, 0.0, length(q - vec2(-0.3, 0.35))) * 0.6;
        return vec2(shade, cover);
      }
      void main() {
        // metres on the wall: z along it, y up
        vec2 p = vec2(vWorld.z, vWorld.y);
        vec3 col = vec3(1.0);
        float alpha = 0.07;
        if (uRain > 0.01) {
          float shade = 0.0;
          float cover = 0.0;
          // beads that sit still, appearing as the rain builds
          for (int k = 0; k < 2; k++) {
            float cell = k == 0 ? 0.016 : 0.034;
            vec2 id = floor(p / cell);
            vec2 f = (fract(p / cell) - 0.5) * cell;
            float n = h21(id + float(k) * 17.0);
            float life = fract(n * 9.0 + uTime * (0.02 + 0.03 * n));
            float on = step(n, uRain * (k == 0 ? 0.55 : 0.35)) * smoothstep(1.0, 0.85, life);
            vec2 c = (vec2(h21(id + 3.1), h21(id + 7.7)) - 0.5) * cell * 0.5;
            vec2 b = bead(f, c, cell * (0.16 + 0.2 * n));
            shade = mix(shade, b.x, b.y * on);
            cover = max(cover, b.y * on);
          }
          // runs: a drop travelling down each column, leaving a wet track
          for (int k = 0; k < 2; k++) {
            float cw = k == 0 ? 0.045 : 0.075;
            float col_id = floor(p.x / cw);
            float n = h21(vec2(col_id, 5.0 + float(k)));
            float on = step(n, uRain * 0.75);
            float speed = 0.18 + 0.35 * n;
            float span = 2.6;
            float head = span - mod(uTime * speed + n * 31.0, span) + 0.4;
            float cx = (col_id + 0.5) * cw + sin(p.y * 9.0 + n * 40.0) * cw * 0.14;
            vec2 b = bead(p, vec2(cx, head), cw * 0.17);
            float above = smoothstep(0.0, 0.02, p.y - head) * smoothstep(0.75, 0.0, p.y - head);
            float track = smoothstep(cw * 0.07, 0.0, abs(p.x - cx)) * above;
            shade = mix(shade, 0.55, track * 0.45 * on);
            cover = max(cover, track * 0.4 * on);
            shade = mix(shade, b.x, b.y * on);
            cover = max(cover, b.y * on);
          }
          col = mix(vec3(0.08, 0.1, 0.13), uLight * 1.25, clamp(shade, 0.0, 1.0));
          alpha = mix(alpha + 0.05 * uRain, 0.62, cover);
        }
        // frost creeping in from the corners when it snows
        if (uSnow > 0.01) {
          vec2 e = min(vUv, 1.0 - vUv);
          float fern = sin(p.x * 37.0 + sin(p.y * 23.0) * 2.0) * sin(p.y * 41.0 + sin(p.x * 19.0) * 2.0) * 0.03 + sin(p.x * 131.0 + p.y * 97.0) * 0.008;
          float rim = smoothstep(0.15, 0.0, min(e.x, e.y) + fern);
          alpha = max(alpha, rim * 0.55 * uSnow);
          col = mix(col, vec3(0.94, 0.97, 1.0), rim * uSnow);
        }
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return { material, uniforms };
}

/* ------------------------------------------------------------------ *
 *  Everything that falls, as one object the city adds to its view
 * ------------------------------------------------------------------ */
export function buildPrecipitation(groundY) {
  const rain = buildRain();
  const snow = buildSnow();
  const bolt = buildBolt();
  const group = new THREE.Group();
  group.add(rain.object, snow.object, bolt.object);
  let flash = 0; // brightness of the current strike, 0..1
  let nextStrike = 4;
  let boltLife = 0;
  let flickered = true;
  return {
    group,
    get flash() {
      return flash;
    },
    /** `w` is the current weather mix, `light` the colour drops should take. */
    apply(w, light) {
      rain.uniforms.uAmount.value = w.rain;
      rain.uniforms.uColor.value.copy(light).lerp(new THREE.Color(0xffffff), 0.35);
      rain.object.visible = w.rain > 0.01;
      snow.uniforms.uAmount.value = w.snow;
      snow.uniforms.uColor.value.copy(light).lerp(new THREE.Color(0xffffff), 0.75);
      snow.object.visible = w.snow > 0.01;
    },
    update(t, dt, w) {
      rain.uniforms.uTime.value = t;
      snow.uniforms.uTime.value = t;
      // lightning: a strike, a second weaker flicker, then the dark again
      if (w.flash > 0.5) {
        nextStrike -= dt;
        if (nextStrike <= 0) {
          nextStrike = 5 + ((t * 13.7) % 9);
          flash = 1;
          flickered = false;
          boltLife = 0.22;
          bolt.strike(groundY);
        }
      }
      if (flash > 0) {
        flash = Math.max(0, flash - dt * 2.4);
        // the flicker
        if (!flickered && flash < 0.5) {
          flash = 0.8;
          flickered = true;
        }
      }
      boltLife = Math.max(0, boltLife - dt);
      bolt.object.visible = boltLife > 0;
      bolt.material.opacity = Math.min(1, boltLife * 9);
    },
  };
}
