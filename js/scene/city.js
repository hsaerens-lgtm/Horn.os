// The view from the window: the office is on the eighth floor of a building
// on a tree-lined street, with a park across it and the city beyond.
//
// Everything out here is real geometry, so the camera's drift gives true
// parallax. Facades draw their windows in a shader, in four styles — brick,
// glass curtain wall, concrete ribbon windows, rendered plaster — with frames,
// blinds, sky reflections and shopfronts; at night each window keeps its own
// clock. Trees are trunks, branches and cards of painted leaves; cars run both
// ways with their lights on, lamps glow, towers blink, clouds drift and birds
// cross the sky by day.

import * as THREE from "three";
import { buildPrecipitation } from "./weather.js";

const GROUND_Y = -24; // the office is on the eighth floor
const STREET_X = -13; // centre line of the street, parallel to the facade
const PARK = { x0: -19, x1: -62 }; // a park across the street, then the city
const POND = { x: -37, z: -7, rx: 8, rz: 13 }; // a pond in the park, below the window

function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296);
}

function canvasTexture(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  t.anisotropy = 8;
  return t;
}

/* ------------------------------------------------------------------ *
 *  Sky dome: gradient, sun, stars
 * ------------------------------------------------------------------ */
function buildSky() {
  const uniforms = {
    uTop: { value: new THREE.Color(0x5d97d6) },
    uHorizon: { value: new THREE.Color(0xdfe9f0) },
    uSunDir: { value: new THREE.Vector3(-0.8, 0.45, 0.15).normalize() },
    uSunColor: { value: new THREE.Color(0xfff2d8) },
    uSunSize: { value: 1 },
    uStars: { value: 0 },
    uTime: { value: 0 },
    uCover: { value: 0.14 },
    uCloudDark: { value: 0 },
    uCloudColor: { value: new THREE.Color(0xffffff) },
    uFlash: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uHorizon, uSunDir, uSunColor, uCloudColor;
      uniform float uSunSize, uStars, uTime, uCover, uCloudDark, uFlash;
      varying vec3 vDir;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + 17.0; a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHorizon, uTop, smoothstep(-0.02, 0.55, h));
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        float open = 1.0 - uCover * 0.92; // how much of the sun and the stars gets through
        // the disc, its glare, and the air glowing round it
        col += uSunColor * (pow(s, 1400.0 / uSunSize) * 6.0 + pow(s, 12.0) * 0.35 + pow(s, 3.0) * 0.12) * open;
        col += uSunColor * pow(s, 2.0) * 0.05 * (1.0 - smoothstep(0.0, 0.5, h)) * open;
        vec3 cell = floor(d * 380.0);
        float st = step(0.9975, hash(cell));
        float tw = 0.6 + 0.4 * sin(uTime * 2.0 + hash(cell + 1.0) * 40.0);
        col += vec3(st * tw * uStars * smoothstep(0.04, 0.3, h)) * open;
        // the cloud deck: noise on a plane overhead, drifting with the wind
        if (h > -0.03) {
          vec2 cuv = d.xz / (h + 0.2) * 1.5 + vec2(uTime * 0.006, uTime * 0.011);
          float n = fbm(cuv) * 0.72 + fbm(cuv * 2.9 + 9.0) * 0.28;
          float edge = 1.02 - uCover * 1.06;
          float dens = smoothstep(edge, edge + 0.3, n + 0.2);
          float body = fbm(cuv * 1.4 + 3.0);
          vec3 cc = uCloudColor * mix(1.0, 0.42, uCloudDark) * mix(0.7, 1.08, body);
          cc += uSunColor * pow(s, 5.0) * 0.3 * (1.0 - uCloudDark);
          cc += vec3(0.85, 0.9, 1.0) * uFlash * (0.5 + 0.8 * body);
          col = mix(col, cc, dens * smoothstep(-0.03, 0.1, h));
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), material);
  mesh.renderOrder = -100;
  return { mesh, uniforms };
}

/* ------------------------------------------------------------------ *
 *  Clouds: cumulus with flat, shaded bases, and high cirrus streaks
 * ------------------------------------------------------------------ */
function cumulusTexture(seed) {
  return canvasTexture(512, 256, (g, w, h) => {
    const r = seeded(seed);
    const base = h * 0.72;
    for (let i = 0; i < 60; i++) {
      const x = 70 + r() * 370;
      const spread = 1 - Math.abs(x - 256) / 200;
      const y = base - r() * 90 * Math.max(0.2, spread);
      const rad = 18 + r() * 42 * Math.max(0.3, spread);
      const grd = g.createRadialGradient(x, y - rad * 0.3, 0, x, y, rad);
      grd.addColorStop(0, "rgba(255,255,255,0.9)");
      grd.addColorStop(0.6, "rgba(245,247,250,0.6)");
      grd.addColorStop(1, "rgba(235,240,246,0)");
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.fill();
    }
    // shade the underside and cut it flat
    g.globalCompositeOperation = "source-atop";
    const sh = g.createLinearGradient(0, base - 70, 0, base + 10);
    sh.addColorStop(0, "rgba(160,172,190,0)");
    sh.addColorStop(1, "rgba(150,162,182,0.75)");
    g.fillStyle = sh;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "destination-out";
    const cut = g.createLinearGradient(0, base, 0, base + 18);
    cut.addColorStop(0, "rgba(0,0,0,0)");
    cut.addColorStop(1, "rgba(0,0,0,1)");
    g.fillStyle = cut;
    g.fillRect(0, base, w, h - base);
  });
}

function cirrusTexture(seed) {
  return canvasTexture(512, 128, (g, w, h) => {
    const r = seeded(seed);
    for (let i = 0; i < 90; i++) {
      const x = r() * w;
      const y = h / 2 + (r() - 0.5) * 50;
      g.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.1})`;
      g.lineWidth = 2 + r() * 6;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 60, y - 8 + r() * 16, x + 120 + r() * 80, y + (r() - 0.5) * 20);
      g.stroke();
    }
  });
}

function buildClouds() {
  const group = new THREE.Group();
  const r = seeded(31);
  const mats = [];
  const add = (tex, w, h, x, y, z, speed, opacity) => {
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity });
    mat.userData.base = opacity;
    mats.push(mat);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.y = Math.PI / 2;
    m.userData.speed = speed;
    group.add(m);
  };
  for (let i = 0; i < 16; i++) {
    const w = 60 + r() * 110;
    add(cumulusTexture(100 + i), w, w * 0.5, -170 - r() * 200, 45 + r() * 70, -260 + r() * 520, 0.6 + r() * 1.2, 0.95);
  }
  for (let i = 0; i < 5; i++) add(cirrusTexture(200 + i), 260, 60, -360, 150 + r() * 40, -240 + r() * 480, 0.3, 0.8);
  return { group, mats };
}

/* ------------------------------------------------------------------ *
 *  Buildings: instanced boxes, facades drawn in the shader
 * ------------------------------------------------------------------ */
const STYLE = { brick: 0, glass: 1, concrete: 2, plaster: 3 };
const TONES = {
  [STYLE.brick]: [0x8e5d4c, 0x7d5346, 0x9c6b58, 0x74504a, 0xb49470, 0x86604f, 0x6e5a55],
  [STYLE.glass]: [0x38444f, 0x2d3943, 0x4f5c66, 0x41505a, 0x3c4c4a],
  [STYLE.concrete]: [0xb4b0a8, 0xa5a19a, 0xc2bdb4, 0x99968f, 0xaeb2b4],
  [STYLE.plaster]: [0xe4dccc, 0xece5d3, 0xd5c9b2, 0xe2d2bc, 0xd4d8d2, 0xdcc4b0],
};

function buildBuildings() {
  const r = seeded(7);
  const boxes = [];
  const pickStyle = (h) => {
    const k = r();
    if (h > 55) return k < 0.7 ? STYLE.glass : STYLE.concrete;
    if (k < 0.35) return STYLE.brick;
    if (k < 0.6) return STYLE.concrete;
    if (k < 0.85) return STYLE.plaster;
    return STYLE.glass;
  };
  const add = (x, z, w, d, h) => boxes.push({ x, z, w, d, h, style: pickStyle(h), tone: r() });

  for (let z = -160; z < 160; ) {
    const w = 12 + r() * 16;
    const d = 14 + r() * 8;
    add(PARK.x1 - d / 2 - r() * 3, z + w / 2, d, w - 0.8, 10 + r() * 13);
    z += w;
  }
  for (let gx = 0; gx < 13; gx++) {
    for (let gz = 0; gz < 20; gz++) {
      if (r() < 0.2) continue;
      const x = PARK.x1 - 50 - gx * 28 - r() * 10;
      const z = -280 + gz * 28 + r() * 10;
      const far = Math.min(1, gx / 5);
      const tower = r() < 0.1 + far * 0.12;
      const h = tower ? 60 + r() * 110 : 12 + r() * 34 * (0.5 + far);
      const w = 14 + r() * 12;
      const d = 14 + r() * 12;
      add(x, z, w, d, h);
      if (tower) {
        // a podium at the foot and a narrower crown, so a tower is not one box
        const style = boxes[boxes.length - 1].style;
        const tone = boxes[boxes.length - 1].tone;
        if (r() < 0.7) boxes.push({ x, z, w: w * 1.4, d: d * 1.4, h: 8 + r() * 8, style: STYLE.concrete, tone: r() });
        if (r() < 0.75) boxes.push({ x: x + (r() - 0.5) * 2, z: z + (r() - 0.5) * 2, w: w * (0.5 + r() * 0.2), d: d * (0.5 + r() * 0.2), h: h + 8 + r() * 16, style, tone });
      } else if (h > 20 && r() < 0.35) {
        // a penthouse set back from the edge
        boxes.push({ x, z, w: w * 0.6, d: d * 0.6, h: h + 3.2, style: boxes[boxes.length - 1].style, tone: r() });
      }
    }
  }

  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const uniforms = {
    uSunDir: { value: new THREE.Vector3(-0.8, 0.45, 0.15).normalize() },
    uSunColor: { value: new THREE.Color(0xfff0d8) },
    uAmbient: { value: new THREE.Color(0x8a9bb0) },
    uNight: { value: 0 },
    uTime: { value: 0 },
    uSky: { value: new THREE.Color(0xa9cbe8) },
    uSkyTop: { value: new THREE.Color(0x4f8fd6) },
    uFogColor: { value: new THREE.Color(0xdfe9f0) },
    uFogDensity: { value: 0.0026 },
    uWet: { value: 0 },
    uSnow: { value: 0 },
    uFlash: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    defines: { GROUND_Y: GROUND_Y.toFixed(1) },
    vertexShader: /* glsl */ `
      attribute vec3 aTone;
      attribute float aStyle;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying vec3 vTone;
      varying float vId;
      varying float vHeight;
      varying float vStyle;
      varying vec2 vRoof;
      varying vec2 vFoot;
      void main() {
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vRoof = position.xz;
        vFoot = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));
        vNormal = normalize(mat3(modelMatrix) * normal);
        vTone = aTone;
        vStyle = aStyle;
        vId = float(gl_InstanceID);
        vHeight = instanceMatrix[1][1];
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir, uSunColor, uAmbient, uSky, uSkyTop, uFogColor;
      uniform float uNight, uTime, uFogDensity, uWet, uSnow, uFlash;
      varying vec2 vRoof;
      varying vec2 vFoot;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying vec3 vTone;
      varying float vId;
      varying float vHeight;
      varying float vStyle;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float box(vec2 f, vec4 r) { return step(r.x, f.x) * step(f.x, r.y) * step(r.z, f.y) * step(f.y, r.w); }
      void main() {
        vec3 n = normalize(vNormal);
        vec3 V = normalize(vWorld - cameraPosition);
        float dist = length(vWorld - cameraPosition);
        float diff = max(dot(n, normalize(uSunDir)), 0.0);
        float yy = vWorld.y - GROUND_Y;
        // the street is a canyon: less sky reaches the lower floors
        float canyon = mix(0.6, 1.0, smoothstep(0.0, 24.0, yy));
        vec3 light = uAmbient * canyon * (0.85 + 0.15 * n.y) + uSunColor * diff * 0.8 + vec3(0.8, 0.88, 1.0) * uFlash;
        float st = floor(vStyle + 0.5);
        bool isBrick = st < 0.5;
        bool isGlass = abs(st - 1.0) < 0.5;
        bool isConcrete = abs(st - 2.0) < 0.5;
        vec3 col;
        if (abs(n.y) > 0.5) {
          // roofs: membrane and gravel inside a pale coping, patched and stained
          vec2 edge = (0.5 - abs(vRoof)) * vFoot;
          float coping = 1.0 - smoothstep(0.35, 0.6, min(edge.x, edge.y));
          float patch_ = hash(vec3(floor(vWorld.xz * 0.22), vId));
          vec3 roof = mix(vTone * 0.42, vec3(0.34, 0.33, 0.32), 0.5) * (0.85 + 0.3 * patch_);
          roof = mix(roof, vTone * 0.95 + 0.06, coping);
          roof = mix(roof, roof * 0.6 + uSky * 0.22, uWet * (1.0 - coping));
          roof = mix(roof, vec3(0.93, 0.95, 0.98), uSnow * (0.82 + 0.18 * patch_));
          col = roof * light;
        } else {
          float u = abs(n.x) > 0.5 ? vWorld.z : vWorld.x;
          float y = vWorld.y - GROUND_Y;
          float face = abs(n.x) > 0.5 ? sign(n.x) : 2.0 + sign(n.z);
          vec2 cs = isGlass ? vec2(1.6, 3.6) : isConcrete ? vec2(4.2, 3.4) : vec2(3.0, 3.4);
          float gy = y - 4.6; // the ground floor is taller
          vec2 cell = floor(vec2(u, gy) / cs);
          vec2 f = fract(vec2(u, gy) / cs);
          vec3 seed = vec3(cell, vId * 7.0 + face);
          vec4 win = isGlass ? vec4(0.03, 0.97, 0.1, 0.98) : isConcrete ? vec4(0.0, 1.0, 0.36, 0.86) : vec4(0.25, 0.75, 0.3, 0.82);
          float upper = step(0.0, gy) * step(y, vHeight - 1.2);
          float inWin = box(f, win) * upper;
          float inFrame = box(f, win + vec4(-0.035, 0.035, -0.03, 0.02)) * (1.0 - box(f, win)) * upper * (isGlass ? 0.0 : 1.0);
          float sill = box(f, vec4(win.x - 0.05, win.y + 0.05, win.z - 0.06, win.z - 0.03)) * upper * (isGlass || isConcrete ? 0.0 : 1.0);

          vec3 wall = vTone;
          if (isBrick) {
            float row = floor(y / 0.075);
            vec2 b = vec2(u / 0.25 + mod(row, 2.0) * 0.5, y / 0.075);
            float fade = 1.0 - smoothstep(18.0, 70.0, dist);
            float mortar = max(step(0.88, fract(b.x)), step(0.8, fract(b.y)));
            wall *= (1.0 - mortar * 0.22 * fade) * (0.9 + 0.2 * hash(vec3(floor(b), vId)) * fade);
          } else if (isConcrete) {
            wall *= 0.93 + 0.07 * step(0.5, fract(gy / cs.y + 0.25));
          } else {
            wall *= 0.97 + 0.03 * hash(vec3(floor(vec2(u, y) * 0.5), vId));
          }
          // weathering: rain streaks down the face, grime towards the street,
          // a string course at each floor and a cornice under the parapet
          wall *= 0.93 + 0.07 * hash(vec3(floor(u * 1.7), vId, 4.0));
          wall *= mix(0.86, 1.0, smoothstep(0.0, 9.0, y));
          if (!isGlass) wall *= 1.0 + 0.07 * step(0.93, f.y) * upper;
          wall *= 1.0 + 0.1 * step(vHeight - 1.2, y) * step(y, vHeight - 0.25);
          wall = mix(wall, wall * 0.78, uWet * 0.6);
          vec3 lit = wall * light;

          // glass: interior, blinds, and a Fresnel reflection of the sky
          vec3 R = reflect(V, n);
          vec3 skyRefl = mix(uSky, uSkyTop, smoothstep(0.0, 0.5, R.y));
          skyRefl += uSunColor * pow(max(dot(R, normalize(uSunDir)), 0.0), 250.0) * 1.5;
          float fres = 0.3 + 0.7 * pow(1.0 - max(dot(-V, n), 0.0), 3.0);
          vec3 interior = vec3(0.05, 0.055, 0.065) * (0.6 + 0.8 * hash(seed + 5.0));
          float wy = (f.y - win.z) / (win.w - win.z);
          float blind = step(0.55, hash(seed + 13.0)) * step(1.0 - hash(seed + 21.0) * 0.7, wy);
          interior = mix(interior, vec3(0.78, 0.74, 0.66) * (uAmbient * 0.7), blind);
          vec3 glassDay = mix(interior, skyRefl * (isGlass ? 0.8 : 0.55), fres);
          float period = 6.0 + hash(seed) * 30.0;
          float epoch = floor((uTime + hash(seed + 3.0) * period) / period);
          // At night about a third of the rooms are lit, each with its own lamp:
          // tungsten to warm white, now and then the blue of a television. A lit
          // pane is not a flat card: it is brighter under the ceiling, it has a
          // mullion, and a drawn blind dims it.
          float mood = 0.55 + 0.9 * hash(vec3(vId, 3.0, 7.0)); // some buildings stay up later than others
          float floorLit = isGlass ? step(0.5, hash(vec3(cell.y, vId, floor((uTime + vId) / 40.0)))) : 1.0;
          float on = step(1.0 - 0.34 * mood, hash(seed + epoch)) * floorLit;
          vec3 warm = mix(vec3(1.0, 0.7, 0.38), vec3(1.0, 0.86, 0.62), hash(seed + 9.0));
          warm = mix(warm, vec3(0.55, 0.7, 1.0), step(0.93, hash(seed + 9.5)));
          vec2 wp = vec2((f.x - win.x) / (win.y - win.x), wy);
          float room = mix(0.5, 1.0, smoothstep(0.0, 0.9, wp.y)) * (0.82 + 0.18 * sin(wp.x * 3.14159));
          float bars = isGlass ? 1.0 : 1.0 - 0.7 * step(abs(wp.x - 0.5), isConcrete ? 0.012 : 0.04) - 0.7 * step(min(wp.x, 1.0 - wp.x), isConcrete ? 0.02 : 0.0);
          vec3 litPane = warm * (0.16 + 0.3 * hash(seed + 11.0)) * room * bars * mix(1.0, 0.45, blind);
          vec3 glassNight = mix(skyRefl * 0.12 + 0.006, litPane, on);
          vec3 glass = mix(glassDay, glassNight, uNight);
          // the reveal shades the top of the pane
          glass *= mix(0.62, 1.0, smoothstep(0.0, 0.3, 1.0 - wy) * (1.0 - uNight) + uNight);

          vec3 frame = (abs(st - 3.0) < 0.5 ? vec3(0.92) : vec3(0.16, 0.16, 0.17)) * light;
          col = lit;
          col = mix(col, mix(wall * 1.15, vec3(0.94, 0.96, 0.99), uSnow) * light, sill);
          col = mix(col, frame, inFrame);
          col = mix(col, glass, inWin);
          // Far away a window is smaller than a pixel and the grid turns to
          // crawling noise: there the face takes the average of its windows.
          vec2 grain = fwidth(vec2(u, gy) / cs);
          float detail = 1.0 - smoothstep(0.22, 0.6, max(grain.x, grain.y));
          float winArea = (win.y - win.x) * (win.w - win.z) * upper;
          vec3 glassFar = mix(mix(vec3(0.055), skyRefl * (isGlass ? 0.8 : 0.55), fres), vec3(1.0, 0.78, 0.5) * 0.1 * mood * (isGlass ? 0.5 : 1.0), uNight);
          col = mix(mix(lit, glassFar, winArea), col, detail);

          // shopfronts along the street, lit warm at night
          float bay = fract(u / 6.0);
          float shop = step(0.6, y) * step(y, 3.9) * step(0.08, bay) * step(bay, 0.92);
          vec3 shopDay = mix(vec3(0.07), skyRefl * 0.5, fres);
          // by night half the shops are shut; the open ones glow behind their mullions
          float shopId = hash(vec3(floor(u / 6.0), vId, 2.0));
          float shopBars = 1.0 - 0.6 * step(abs(fract(bay * 3.0) - 0.5), 0.03);
          vec3 shopNight = mix(vec3(0.012, 0.014, 0.02), vec3(1.0, 0.78, 0.5) * (0.13 + 0.17 * shopId) * shopBars * mix(0.6, 1.0, smoothstep(0.6, 3.9, y)), step(0.5, shopId));
          col = mix(col, mix(shopDay, shopNight, uNight), shop * mix(0.5, 1.0, detail));
          col *= mix(1.0, 0.8, step(y, 0.4)); // plinth
        }
        // the air: thicker near the ground, and glowing towards the sun
        float air = uFogDensity * mix(1.25, 0.7, smoothstep(0.0, 110.0, yy));
        float fogF = 1.0 - exp(-air * air * dist * dist);
        vec3 fogC = uFogColor + uSunColor * pow(max(dot(V, normalize(uSunDir)), 0.0), 8.0) * 0.07 * (1.0 - uNight);
        col = mix(col, fogC, fogF);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  const mesh = new THREE.InstancedMesh(geo, material, boxes.length);
  const tones = new Float32Array(boxes.length * 3);
  const styles = new Float32Array(boxes.length);
  const m4 = new THREE.Matrix4();
  const tmp = new THREE.Color();
  boxes.forEach((b, i) => {
    m4.compose(new THREE.Vector3(b.x, GROUND_Y, b.z), new THREE.Quaternion(), new THREE.Vector3(b.w, b.h, b.d));
    mesh.setMatrixAt(i, m4);
    const list = TONES[b.style];
    tmp.set(list[Math.floor(b.tone * list.length)]);
    tones.set([tmp.r, tmp.g, tmp.b], i * 3);
    styles[i] = b.style;
  });
  geo.setAttribute("aTone", new THREE.InstancedBufferAttribute(tones, 3));
  geo.setAttribute("aStyle", new THREE.InstancedBufferAttribute(styles, 1));
  mesh.frustumCulled = false;

  // Rooftop plant: air-handling units and water tanks on the lower roofs.
  const unitGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const tankGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 12).translate(0, 0.5, 0);
  const units = [];
  const tanks = [];
  for (const b of boxes) {
    if (b.style === STYLE.glass || r() < 0.3) continue;
    const n = 1 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const x = b.x + (r() - 0.5) * b.w * 0.6;
      const z = b.z + (r() - 0.5) * b.d * 0.6;
      const y = GROUND_Y + b.h;
      if (r() < 0.25) tanks.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(2.4, 3, 2.4)));
      else units.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(2 + r() * 3, 1.2 + r(), 1.5 + r() * 2)));
    }
  }
  const plantMat = new THREE.MeshStandardMaterial({ color: 0x9a9da0, roughness: 0.7, metalness: 0.3 });
  const unitMesh = new THREE.InstancedMesh(unitGeo, plantMat, units.length);
  units.forEach((m, i) => unitMesh.setMatrixAt(i, m));
  const tankMesh = new THREE.InstancedMesh(tankGeo, new THREE.MeshStandardMaterial({ color: 0x6d5a48, roughness: 0.9 }), tanks.length);
  tanks.forEach((m, i) => tankMesh.setMatrixAt(i, m));
  unitMesh.frustumCulled = tankMesh.frustumCulled = false;

  // Aircraft warning lights on the towers.
  const tops = boxes.filter((b) => b.h > 55);
  const pos = new Float32Array(tops.length * 3);
  const phase = new Float32Array(tops.length);
  tops.forEach((b, i) => {
    pos.set([b.x, GROUND_Y + b.h + 1, b.z], i * 3);
    phase[i] = r() * 6.28;
  });
  const beaconGeo = new THREE.BufferGeometry();
  beaconGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  beaconGeo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  const beaconUniforms = { uTime: { value: 0 }, uNight: { value: 0 } };
  const beacons = new THREE.Points(
    beaconGeo,
    new THREE.ShaderMaterial({
      uniforms: beaconUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aPhase;
        varying float vA;
        uniform float uTime, uNight;
        void main() {
          vA = step(0.55, fract(uTime * 0.5 + aPhase)) * (0.25 + 0.75 * uNight);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = 900.0 / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(1.0, 0.15, 0.1, vA * smoothstep(0.5, 0.0, d));
        }`,
    }),
  );
  const group = new THREE.Group();
  group.add(mesh, unitMesh, tankMesh, beacons);
  return { group, uniforms, beaconUniforms };
}

/* ------------------------------------------------------------------ *
 *  Ground textures, painted
 * ------------------------------------------------------------------ */
function grassTexture() {
  return canvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = "#6a8a4a";
      g.fillRect(0, 0, w, h);
      const r = seeded(3);
      for (let i = 0; i < 60; i++) {
        const grd = g.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 40 + r() * 90);
        grd.addColorStop(0, `rgba(${r() < 0.5 ? "90,120,60" : "120,140,70"},0.35)`);
        grd.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = grd;
        g.fillRect(0, 0, w, h);
      }
      for (let i = 0; i < 26000; i++) {
        const v = r();
        g.fillStyle = v < 0.33 ? "rgba(60,90,40,0.5)" : v < 0.66 ? "rgba(140,165,85,0.45)" : "rgba(100,130,60,0.5)";
        g.fillRect(r() * w, r() * h, 1, 2 + r() * 3);
      }
    },
    { repeat: [120, 120] },
  );
}

function paverTexture() {
  return canvasTexture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = "#8f8a82";
      g.fillRect(0, 0, w, h);
      const r = seeded(8);
      const pw = 64;
      const ph = 32;
      for (let y = 0; y < h; y += ph) {
        const off = (y / ph) % 2 ? pw / 2 : 0;
        for (let x = -pw; x < w + pw; x += pw) {
          const v = 170 + r() * 30;
          g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
          g.fillRect(x + off + 2, y + 2, pw - 4, ph - 4);
        }
      }
      for (let i = 0; i < 3000; i++) {
        g.fillStyle = `rgba(0,0,0,${r() * 0.08})`;
        g.fillRect(r() * w, r() * h, 2, 2);
      }
    },
    { repeat: [8, 600] },
  );
}

function asphaltTexture() {
  return canvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = "#3a3c3f";
      g.fillRect(0, 0, w, h);
      const r = seeded(12);
      for (let i = 0; i < 30000; i++) {
        const v = 40 + r() * 50;
        g.fillStyle = `rgba(${v},${v},${v + 3},0.5)`;
        g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
      for (let i = 0; i < 12; i++) {
        g.fillStyle = `rgba(20,20,22,${0.15 + r() * 0.2})`;
        g.fillRect(r() * w, r() * h, 30 + r() * 120, 20 + r() * 60);
      }
    },
    { repeat: [2, 90] },
  );
}

function gravelTexture() {
  return canvasTexture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = "#c2b59c";
      g.fillRect(0, 0, w, h);
      const r = seeded(15);
      for (let i = 0; i < 9000; i++) {
        const v = 150 + r() * 70;
        g.fillStyle = `rgba(${v},${v - 10},${v - 30},0.6)`;
        g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
    },
    { repeat: [2, 160] },
  );
}

/* ------------------------------------------------------------------ *
 *  Trees: trunk, branches, and cards of painted leaves
 * ------------------------------------------------------------------ */
function foliageTexture() {
  // A spray of small leaves gathered in clumps, so a card's outline is lumpy
  // like a bough rather than a disc.
  return canvasTexture(512, 512, (g, w, h) => {
    const r = seeded(21);
    const clumps = Array.from({ length: 9 }, () => {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * w * 0.27;
      return [w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d * 0.9, w * (0.1 + r() * 0.09)];
    });
    for (let i = 0; i < 12000; i++) {
      const [cx, cy, cr] = clumps[Math.floor(r() * clumps.length)];
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * cr;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      const shade = 0.5 + 0.5 * (1 - y / h) * (0.7 + 0.3 * r()); // lighter on top
      const base = [
        [78, 112, 52],
        [96, 132, 60],
        [62, 96, 44],
        [112, 144, 70],
      ][Math.floor(r() * 4)];
      g.fillStyle = `rgb(${Math.round(base[0] * shade)},${Math.round(base[1] * shade)},${Math.round(base[2] * shade)})`;
      g.save();
      g.translate(x, y);
      g.rotate(r() * Math.PI);
      g.beginPath();
      g.ellipse(0, 0, 3 + r() * 4, 1.6 + r() * 2.2, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  });
}

function buildTrees(r) {
  const spots = [];
  for (const side of [-1, 1]) for (let z = -130; z < 130; z += 8 + r() * 3) spots.push([STREET_X + side * 6.8 + (r() - 0.5) * 0.6, z, 0.9 + r() * 0.35]);
  for (let i = 0; i < 170; i++) {
    const x = PARK.x0 - 3 - r() * (PARK.x0 - PARK.x1 - 6);
    const z = -150 + r() * 300;
    const size = 0.8 + r() * 0.6;
    if (((x - POND.x) / (POND.rx + 3)) ** 2 + ((z - POND.z) / (POND.rz + 3)) ** 2 > 1) spots.push([x, z, size]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.24, 5, 8).translate(0, 2.5, 0);
  const branchGeo = new THREE.CylinderGeometry(0.03, 0.09, 2.6, 6).translate(0, 1.3, 0);
  const cardGeo = new THREE.PlaneGeometry(1, 1);
  const trunks = [];
  const branches = [];
  const cards = [];
  const cardTint = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (const [x, z, s] of spots) {
    trunks.push(new THREE.Matrix4().compose(new THREE.Vector3(x, GROUND_Y, z), q.identity(), new THREE.Vector3(s, s, s)));
    const crown = new THREE.Vector3(x, GROUND_Y + 6.6 * s, z);
    for (let k = 0; k < 4; k++) {
      e.set(0.55 + r() * 0.35, r() * Math.PI * 2, 0, "YXZ");
      branches.push(new THREE.Matrix4().compose(new THREE.Vector3(x, GROUND_Y + (3.4 + r() * 1.2) * s, z), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(s, s, s)));
    }
    const n = 46;
    // every tree a little different: yellower, bluer, darker
    const hue = [0.82 + r() * 0.3, 0.88 + r() * 0.22, 0.62 + r() * 0.4];
    for (let k = 0; k < n; k++) {
      // points in a squashed ellipsoid, denser towards the outside
      const a = r() * Math.PI * 2;
      const up = r() * 2 - 1;
      const rad = 0.55 + 0.45 * Math.sqrt(r());
      const dir = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - up * up), up, Math.sin(a) * Math.sqrt(1 - up * up));
      const p = crown.clone().add(new THREE.Vector3(dir.x * 2.4 * s * rad, dir.y * 1.8 * s * rad, dir.z * 2.4 * s * rad));
      e.set((r() - 0.5) * 1.2, r() * Math.PI * 2, (r() - 0.5) * 0.6, "YXZ");
      const size = (1.55 + r() * 1.0) * s;
      cards.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(size, size, size)));
      // darker inside and underneath: a cheap ambient occlusion
      const k2 = 0.62 + 0.38 * (0.5 + 0.5 * dir.y) * (0.7 + 0.3 * rad) + (r() - 0.5) * 0.1;
      cardTint.push([k2 * hue[0], k2 * hue[1], k2 * hue[2]]);
    }
  }
  const bark = new THREE.MeshStandardMaterial({ color: 0x5a4a3c, roughness: 1 });
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, bark, trunks.length);
  trunks.forEach((m, i) => trunkMesh.setMatrixAt(i, m));
  const branchMesh = new THREE.InstancedMesh(branchGeo, bark, branches.length);
  branches.forEach((m, i) => branchMesh.setMatrixAt(i, m));
  const leafMat = new THREE.MeshStandardMaterial({ map: foliageTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
  const cardMesh = new THREE.InstancedMesh(cardGeo, leafMat, cards.length);
  const c = new THREE.Color();
  cards.forEach((m, i) => {
    cardMesh.setMatrixAt(i, m);
    cardMesh.setColorAt(i, c.setRGB(cardTint[i][0], cardTint[i][1] * (0.98 + r() * 0.06), cardTint[i][2]));
  });
  for (const im of [trunkMesh, branchMesh, cardMesh]) im.frustumCulled = false;
  return [trunkMesh, branchMesh, cardMesh];
}

/* ------------------------------------------------------------------ *
 *  The street: road, pavements, park, trees, lamps, traffic
 * ------------------------------------------------------------------ */
function buildStreet() {
  const group = new THREE.Group();
  const r = seeded(19);
  const flat = (w, d, mat, x, y, z, rotZ = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rotZ;
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };

  const grassMat = new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTexture(), roughness: 0.92 });
  flat(900, 900, grassMat, -200, GROUND_Y - 0.02, 0);
  flat(9, 400, asphaltMat, STREET_X, GROUND_Y, 0);
  const pavers = new THREE.MeshStandardMaterial({ map: paverTexture(), roughness: 0.95 });
  for (const side of [-1, 1]) flat(4, 400, pavers, STREET_X + side * 6.5, GROUND_Y + 0.12, 0);
  // Under the city the ground is city: blocks of paving cut by streets, on the
  // buildings' own grid (it was lawn all the way to the horizon).
  const blockTex = canvasTexture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = "#3d3f43";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#8d8a84";
      g.fillRect(44, 44, w - 88, h - 88);
      g.fillStyle = "#77746f";
      g.fillRect(52, 52, w - 104, h - 104);
      g.fillStyle = "rgba(225,222,212,0.8)";
      for (let i = 0; i < 6; i++) {
        g.fillRect(i * 44 + 8, 19, 22, 3);
        g.fillRect(19, i * 44 + 8, 3, 22);
      }
    },
    { repeat: [420 / 28, 616 / 28] },
  );
  blockTex.offset.set(0.32, 0.18);
  const cityFloor = new THREE.MeshStandardMaterial({ map: blockTex, roughness: 0.95 });
  flat(420, 616, cityFloor, PARK.x1 - 6 - 210, GROUND_Y - 0.01, 0);
  // the pond: it shows the sky, so it takes the sky's colour
  const pondMat = new THREE.MeshBasicMaterial({
    color: 0x9fc3e6,
    // deeper towards the middle, with a few rings where something touched the water
    map: canvasTexture(256, 256, (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grd.addColorStop(0, "#8a9aa6");
      grd.addColorStop(0.75, "#c9d6de");
      grd.addColorStop(1, "#ffffff");
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(255,255,255,0.35)";
      g.lineWidth = 1.5;
      for (const [x, y, r0] of [[90, 110, 10], [90, 110, 18], [170, 150, 8], [170, 150, 15], [130, 70, 6]]) {
        g.beginPath();
        g.ellipse(x, y, r0, r0, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }),
  });
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 48), pondMat);
  pond.rotation.x = -Math.PI / 2;
  pond.scale.set(POND.rx, POND.rz, 1);
  pond.position.set(POND.x, GROUND_Y + 0.05, POND.z);
  group.add(pond);
  const stone = new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.9 });
  const rim = new THREE.Mesh(new THREE.RingGeometry(1, 1.06, 64), stone);
  rim.rotation.x = -Math.PI / 2;
  rim.scale.copy(pond.scale);
  rim.position.set(POND.x, GROUND_Y + 0.06, POND.z);
  group.add(rim);
  const walk = new THREE.Mesh(new THREE.RingGeometry(1.22, 1.42, 64), new THREE.MeshStandardMaterial({ map: gravelTexture(), roughness: 1 }));
  walk.material.map.repeat.set(10, 10);
  walk.rotation.x = -Math.PI / 2;
  walk.scale.copy(pond.scale);
  walk.position.set(POND.x, GROUND_Y + 0.03, POND.z);
  group.add(walk);
  // flower beds along the walk
  const beds = [0xb9574f, 0xcfa64a, 0xa9668f, 0xd9cfbb];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const bed = new THREE.Mesh(new THREE.CircleGeometry(0.5 + (i % 3) * 0.14, 14), new THREE.MeshStandardMaterial({ color: beds[i % beds.length], roughness: 1 }));
    bed.rotation.x = -Math.PI / 2;
    bed.position.set(POND.x + Math.cos(a) * POND.rx * 1.62, GROUND_Y + 0.04, POND.z + Math.sin(a) * POND.rz * 1.62);
    group.add(bed);
  }
  // kerbs
  const kerbMat = new THREE.MeshStandardMaterial({ color: 0xb8b3aa, roughness: 0.9 });
  for (const side of [-1, 1]) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 400), kerbMat);
    k.position.set(STREET_X + side * 4.6, GROUND_Y + 0.05, 0);
    group.add(k);
  }
  // the park: a gravel path, low hedges along its edge
  flat(3, 400, new THREE.MeshStandardMaterial({ map: gravelTexture(), roughness: 1 }), (PARK.x0 + PARK.x1) / 2, GROUND_Y + 0.01, 0, 0.12);
  const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 400), new THREE.MeshStandardMaterial({ color: 0x3f5f32, roughness: 1 }));
  hedge.position.set(PARK.x0 - 3.2, GROUND_Y + 0.5, 0);
  group.add(hedge);
  // lane markings
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.15, 2.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xdedbd2 }), 80);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 80; i++) dash.setMatrixAt(i, m4.makeTranslation(STREET_X, GROUND_Y + 0.02, -200 + i * 5));
  group.add(dash);

  const trees = buildTrees(r);
  group.add(...trees);
  const leafMat = trees[2].material;

  // Street lamps on the near pavement, with glows that come on in the evening.
  const lampPos = [];
  for (let z = -100; z < 100; z += 18) lampPos.push(new THREE.Vector3(STREET_X + 5, GROUND_Y, z + 4));
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 5.5, 6).translate(0, 2.75, 0), new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.6 }), lampPos.length);
  lampPos.forEach((p, i) => pole.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)));
  group.add(pole);
  // glows: the street's own lamps, lamps round the pond, and one at every
  // crossing of the city's grid (those have no pole: they are too far to see one)
  const glowAt = lampPos.map((p) => [p.x - 0.4, p.y + 5.5, p.z]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    glowAt.push([POND.x + Math.cos(a) * POND.rx * 1.3, GROUND_Y + 3.6, POND.z + Math.sin(a) * POND.rz * 1.3]);
  }
  for (let gx = 0; gx < 14; gx++) for (let gz = 0; gz < 22; gz++) glowAt.push([PARK.x1 - 6 - 13 - gx * 28, GROUND_Y + 7, -294 + gz * 28]);
  const glowPos = new Float32Array(glowAt.flat());
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute("position", new THREE.BufferAttribute(glowPos, 3));
  const glowUniforms = { uOn: { value: 0 }, uColor: { value: new THREE.Color(0xffc47a) }, uSize: { value: 1400 } };
  group.add(
    new THREE.Points(
      glowGeo,
      new THREE.ShaderMaterial({
        uniforms: glowUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          uniform float uSize;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = uSize / -mv.z;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uOn;
          uniform vec3 uColor;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.0, d);
            gl_FragColor = vec4(uColor, uOn * a * a);
          }`,
      }),
    ),
  );

  // Traffic: cars both ways, with headlights and tail lights.
  const N = 26;
  const cars = [];
  for (let i = 0; i < N; i++) {
    const dir = i % 2 ? 1 : -1;
    cars.push({ dir, lane: STREET_X + dir * -1.9, z: -180 + r() * 360, speed: 7 + r() * 6, colour: [0x2c3e50, 0xc0392b, 0xecf0f1, 0x7f8c8d, 0x1e1e1e, 0x2e86c1, 0xd4ac0d][Math.floor(r() * 7)] });
  }
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 1.1, 4.2).translate(0, 0.75, 0), new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.5 }), N);
  const cabin = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.6, 2.2).translate(0, 1.55, -0.2), new THREE.MeshStandardMaterial({ color: 0x1c2228, roughness: 0.2, metalness: 0.6 }), N);
  cars.forEach((c, i) => body.setColorAt(i, new THREE.Color(c.colour)));
  const lightUniforms = [];
  const lightMat = (hex) => {
    const uniforms = { uNight: { value: 0 }, uColor: { value: new THREE.Color(hex) } };
    lightUniforms.push(uniforms);
    return new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uNight;
        void main() { gl_FragColor = vec4(uColor * (0.4 + 2.2 * uNight), 1.0); }`,
    });
  };
  const heads = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 0.22).translate(0, 0.8, 2.12), lightMat(0xfff4dc), N);
  const tails = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 0.18).rotateY(Math.PI).translate(0, 0.85, -2.12), lightMat(0xff2a1a), N);
  group.add(body, cabin, heads, tails);
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const place = () => {
    cars.forEach((c, i) => {
      q.setFromAxisAngle(up, c.dir > 0 ? 0 : Math.PI);
      m4.compose(new THREE.Vector3(c.lane, GROUND_Y, c.z), q, new THREE.Vector3(1, 1, 1));
      body.setMatrixAt(i, m4);
      cabin.setMatrixAt(i, m4);
      heads.setMatrixAt(i, m4);
      tails.setMatrixAt(i, m4);
    });
    for (const im of [body, cabin, heads, tails]) im.instanceMatrix.needsUpdate = true;
  };
  place();
  for (const im of [body, cabin, heads, tails, dash, pole]) im.frustumCulled = false;

  return {
    group,
    glowUniforms,
    lightUniforms,
    /** Wet streets shine and darken; snow settles on grass, paving and leaves. */
    weather(w, night, sky) {
      pondMat.color.copy(sky).multiplyScalar(0.82 - 0.25 * w.wet);
      cityFloor.roughness = 0.95 - 0.55 * w.wet;
      cityFloor.color.setScalar(1 - 0.3 * w.wet).lerp(new THREE.Color(1.9, 1.95, 2.1), w.white * 0.6);
      grassMat.color.setRGB(1, 1, 1).lerp(new THREE.Color(0x8a8f86), w.wet * 0.25);
      grassMat.color.lerp(new THREE.Color(2.4, 2.6, 3.4), w.white * 0.8);
      asphaltMat.roughness = 0.92 - 0.62 * w.wet;
      asphaltMat.color.setScalar(1 - 0.35 * w.wet).lerp(new THREE.Color(2.6, 2.7, 2.9), w.white * 0.55);
      pavers.roughness = 0.95 - 0.5 * w.wet;
      pavers.color.setScalar(1 - 0.25 * w.wet).lerp(new THREE.Color(1.5, 1.55, 1.65), w.white * 0.7);
      // snow lying on the leaves: lit by nothing in particular, so it is added, dimmer at night
      leafMat.emissive.setRGB(0.3, 0.32, 0.36).multiplyScalar(w.white * (1 - 0.88 * night));
      grassMat.emissive.setRGB(0.32, 0.34, 0.38).multiplyScalar(w.white * (1 - 0.88 * night));
    },
    update(dt) {
      for (const c of cars) {
        c.z += c.dir * c.speed * dt;
        if (c.z > 190) c.z = -190;
        if (c.z < -190) c.z = 190;
      }
      place();
    },
  };
}

/* ------------------------------------------------------------------ *
 *  Birds: two small flocks crossing the sky by day
 * ------------------------------------------------------------------ */
function buildBirds() {
  const group = new THREE.Group();
  const r = seeded(51);
  const mat = new THREE.MeshBasicMaterial({ color: 0x2a2c30, side: THREE.DoubleSide, fog: true });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0.9, 0.05, -0.15, 0.15, 0, 0.35], 3));
  const flocks = [];
  for (let f = 0; f < 2; f++) {
    const flock = { birds: [], x: -60 - r() * 60, y: GROUND_Y + 40 + r() * 25, z: -150 + r() * 100, speed: 7 + r() * 3 };
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Group();
      const left = new THREE.Mesh(wingGeo, mat);
      const right = new THREE.Mesh(wingGeo, mat);
      right.scale.x = -1;
      b.add(left, right);
      b.scale.setScalar(0.9);
      b.userData = { left, right, off: new THREE.Vector3((r() - 0.5) * 4, (r() - 0.5) * 2, -Math.abs(i - 3) * 2.2), phase: r() * 6 };
      group.add(b);
      flock.birds.push(b);
    }
    flocks.push(flock);
  }
  return {
    group,
    update(t, dt) {
      for (const fl of flocks) {
        fl.z += fl.speed * dt;
        if (fl.z > 220) fl.z = -220;
        for (const b of fl.birds) {
          const u = b.userData;
          b.position.set(fl.x + u.off.x, fl.y + u.off.y + Math.sin(t * 0.6 + u.phase) * 0.8, fl.z + u.off.z);
          const flap = Math.sin(t * 9 + u.phase) * 0.6;
          u.left.rotation.z = flap;
          u.right.rotation.z = -flap;
        }
      }
    },
  };
}

/* ------------------------------------------------------------------ *
 *  The whole view
 * ------------------------------------------------------------------ */
export function buildCity(scene) {
  const sky = buildSky();
  const clouds = buildClouds();
  const buildings = buildBuildings();
  const street = buildStreet();
  const birds = buildBirds();
  const falling = buildPrecipitation(GROUND_Y);
  const root = new THREE.Group();
  root.add(sky.mesh, clouds.group, buildings.group, street.group, birds.group, falling.group);
  root.traverse((o) => {
    o.castShadow = false;
    o.receiveShadow = false;
  });
  scene.add(root);
  scene.fog = new THREE.FogExp2(0xdfe9f0, 0.0026);

  const grey = new THREE.Color();
  const horizon = new THREE.Color();
  const top = new THREE.Color();
  const luma = (c) => c.r * 0.3 + c.g * 0.55 + c.b * 0.15;
  let weather = null;
  return {
    falling,
    /** The sky colours once the weather has had its say (the room's light uses them too). */
    horizon,
    /** `p` is the current mix of the day-cycle presets, `w` the current weather. */
    apply(p, w) {
      weather = w;
      // an overcast sky: the phase's own brightness, without its colour
      const l = luma(p.skyHorizon);
      grey.setRGB(l * 0.96, l * 0.99, l * 1.04).multiplyScalar(1 - 0.5 * w.dark).lerp(new THREE.Color(l * 1.1, l * 1.12, l * 1.16), w.white * 0.5);
      horizon.copy(p.skyHorizon).lerp(grey, w.grey);
      top.copy(p.skyTop).lerp(grey.clone().multiplyScalar(0.78), w.grey);
      const flash = falling.flash;
      p = { ...p, skyTop: top, skyHorizon: horizon };
      sky.uniforms.uCover.value = w.cover;
      sky.uniforms.uCloudDark.value = w.dark;
      sky.uniforms.uCloudColor.value.copy(p.cloudColor).lerp(grey, 0.35 * w.grey);
      sky.uniforms.uFlash.value = flash;
      sky.uniforms.uTop.value.copy(p.skyTop);
      sky.uniforms.uHorizon.value.copy(p.skyHorizon);
      sky.uniforms.uSunDir.value.copy(p.sunPos).normalize();
      sky.uniforms.uSunColor.value.copy(p.sunDisc);
      sky.uniforms.uSunSize.value = p.sunSize;
      sky.uniforms.uStars.value = p.stars;
      const bu = buildings.uniforms;
      bu.uSunDir.value.copy(p.sunPos).normalize();
      bu.uSunColor.value.copy(p.sunColor).multiplyScalar(p.sunI * 0.22 * w.sun);
      bu.uAmbient.value.copy(p.cityAmbient).lerp(grey, 0.5 * w.grey).multiplyScalar(0.55 + 0.45 * w.sky);
      bu.uFogDensity.value = w.fog;
      bu.uWet.value = w.wet;
      bu.uSnow.value = w.white;
      bu.uFlash.value = flash;
      bu.uNight.value = p.night;
      bu.uSky.value.copy(p.skyHorizon);
      bu.uSkyTop.value.copy(p.skyTop);
      bu.uFogColor.value.copy(p.skyHorizon);
      scene.fog.color.copy(p.skyHorizon);
      scene.fog.density = w.fog;
      street.weather(w, p.night, horizon);
      falling.apply(w, horizon);
      buildings.beaconUniforms.uNight.value = p.night;
      street.glowUniforms.uOn.value = Math.max(0, p.night * 1.1 - 0.1);
      for (const u of street.lightUniforms) u.uNight.value = p.night;
      // the painted cumulus belong to fair weather; the deck replaces them
      const fair = 1 - Math.min(1, Math.max(0, (w.cover - 0.3) / 0.5));
      for (const m of clouds.mats) {
        m.color.copy(p.cloudColor);
        m.opacity = p.cloudOpacity * m.userData.base * fair;
      }
      birds.group.visible = p.night < 0.6 && w.rain < 0.2 && w.snow < 0.2;
    },
    update(t, dt) {
      sky.uniforms.uTime.value = t;
      buildings.uniforms.uTime.value = t;
      buildings.beaconUniforms.uTime.value = t;
      street.update(dt);
      birds.update(t, dt);
      if (weather) falling.update(t, dt, weather);
      for (const c of clouds.group.children) {
        c.position.z += c.userData.speed * dt;
        if (c.position.z > 280) c.position.z = -280;
      }
    },
  };
}
