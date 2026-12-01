// The cat asleep on the window sill.
//
// A ginger tabby curled up with its chin on its front paws. The body is not an
// assembly of spheres: it is one skin, found by walking rays in from outside
// onto a signed distance field in which body, head, legs and tail are blended
// the way clay is, so shoulder runs into neck and thigh into flank. The coat is
// painted per vertex from where on the animal the vertex lies (stripes across
// the spine, rings on the tail, cream muzzle and paws), and the fur itself is a
// stack of shells: the same skin drawn a few times, each a little further out,
// each keeping fewer strands.

import * as THREE from "three";

/* ------------------------------------------------------------------ *
 *  Distance field
 * ------------------------------------------------------------------ */
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

// A capsule whose radius goes from r1 at a to r2 at b.
function roundCone(px, py, pz, a, b, r1, r2) {
  const bax = b[0] - a[0];
  const bay = b[1] - a[1];
  const baz = b[2] - a[2];
  const l2 = bax * bax + bay * bay + baz * baz;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const pax = px - a[0];
  const pay = py - a[1];
  const paz = pz - a[2];
  const y = pax * bax + pay * bay + paz * baz;
  const z = y - l2;
  const xx = pax * l2 - bax * y;
  const xy = pay * l2 - bay * y;
  const xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz;
  const y2 = y * y * l2;
  const z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

// An ellipsoid in its own frame: centre c, axes ax/ay/az (unit), radii r.
function ellipsoid(px, py, pz, e) {
  const dx = px - e.c[0];
  const dy = py - e.c[1];
  const dz = pz - e.c[2];
  const qx = (dx * e.ax[0] + dy * e.ax[1] + dz * e.ax[2]) / e.r[0];
  const qy = (dx * e.ay[0] + dy * e.ay[1] + dz * e.ay[2]) / e.r[1];
  const qz = (dx * e.az[0] + dy * e.az[1] + dz * e.az[2]) / e.r[2];
  const k0 = Math.sqrt(qx * qx + qy * qy + qz * qz);
  const k1 = Math.sqrt((qx / e.r[0]) ** 2 + (qy / e.r[1]) ** 2 + (qz / e.r[2]) ** 2);
  return k1 > 0 ? (k0 * (k0 - 1)) / k1 : -Math.min(e.r[0], e.r[1], e.r[2]);
}

const polar = (angle, radial, y) => [Math.cos(angle) * radial, y, Math.sin(angle) * radial];
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ *
 *  The pose
 * ------------------------------------------------------------------ */
const FLAT = 0.82; // the body is a loaf, not a pipe
const RS = 0.072; // radius of the curl
const HEAD_A = 1.1; // where the head lies round the curl
const FACE_A = 0.72; // which way the face points
const A0 = HEAD_A + 0.55; // shoulders
const A1 = A0 + 4.5; // root of the tail

const bodyR = (t) => 0.041 + 0.016 * sstep(0, 0.14, t) + 0.006 * sstep(0.2, 0.55, t) + 0.004 * sstep(0.6, 0.9, t) - 0.012 * sstep(0.92, 1, t);
const SPINE = Array.from({ length: 15 }, (_, i) => {
  const t = i / 14;
  const r = bodyR(t);
  return { t, r, p: polar(lerp(A0, A1, t), RS, r) }; // in the flattened space, resting on the ground
});
const FILL = { c: [0, 0.028 / FLAT, 0], ax: [1, 0, 0], ay: [0, 1, 0], az: [0, 0, 1], r: [0.055, 0.04, 0.055] };
const THIGH = (() => {
  const a = A1 - 0.3;
  return { c: polar(a, 0.094, 0.04 / FLAT), ax: [Math.cos(a), 0, Math.sin(a)], ay: [0, 1, 0], az: [-Math.sin(a), 0, Math.cos(a)], r: [0.044, 0.046, 0.06] };
})();

// head frame: f forward, r to the cat's right, u up, tipped down and rolled a little
const HEAD_C = polar(HEAD_A, 0.118, 0.047);
const HEAD = (() => {
  const f0 = new THREE.Vector3(Math.cos(FACE_A), 0, Math.sin(FACE_A));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), f0);
  q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, 0, 0.2, "XYZ")));
  const m = new THREE.Matrix4().makeRotationFromQuaternion(q);
  const r = new THREE.Vector3().setFromMatrixColumn(m, 0);
  const u = new THREE.Vector3().setFromMatrixColumn(m, 1);
  const f = new THREE.Vector3().setFromMatrixColumn(m, 2);
  return { q, r: r.toArray(), u: u.toArray(), f: f.toArray() };
})();
const headPoint = (x, y, z) => [
  HEAD_C[0] + HEAD.r[0] * x + HEAD.u[0] * y + HEAD.f[0] * z,
  HEAD_C[1] + HEAD.r[1] * x + HEAD.u[1] * y + HEAD.f[1] * z,
  HEAD_C[2] + HEAD.r[2] * x + HEAD.u[2] * y + HEAD.f[2] * z,
];
const inHead = (c, r) => ({ c, ax: HEAD.r, ay: HEAD.u, az: HEAD.f, r });
const SKULL = inHead(HEAD_C, [0.044, 0.037, 0.045]);
const MUZZLE = inHead(headPoint(0, -0.011, 0.034), [0.021, 0.015, 0.02]);
const CHEEKS = [-1, 1].map((s) => inHead(headPoint(s * 0.026, -0.012, 0.014), [0.022, 0.02, 0.024]));
const BROW = inHead(headPoint(0, 0.012, 0.022), [0.03, 0.02, 0.022]);

const atY = (p, y) => [p[0], y, p[2]];
const FRONT_PAWS = [-1, 1].map((s) => ({ a: atY(headPoint(s * 0.02, 0, -0.03), 0.02), b: atY(headPoint(s * 0.023, 0, 0.07), 0.015), r1: 0.019, r2: 0.0155 }));
const HIND_PAW = { a: polar(A1 + 0.02, 0.1, 0.022), b: polar(A1 + 0.5, 0.128, 0.016), r1: 0.021, r2: 0.015 };
const TAIL = Array.from({ length: 11 }, (_, i) => {
  const t = i / 10;
  return { t, r: lerp(0.019, 0.0125, t), p: polar(lerp(A1 - 0.25, A1 + 0.82, t), lerp(0.1, 0.168, sstep(0, 0.45, t)), lerp(0.03, 0.017, sstep(0, 0.4, t))) };
});

// Distances to each part, and the blended skin.
const D = new Float64Array(4); // body, head, paws, tail
function field(px, py, pz) {
  const fy = py / FLAT;
  let body = ellipsoid(px, fy, pz, FILL);
  for (let i = 0; i < SPINE.length - 1; i++) body = Math.min(body, roundCone(px, fy, pz, SPINE[i].p, SPINE[i + 1].p, SPINE[i].r, SPINE[i + 1].r));
  body = smin(body, ellipsoid(px, fy, pz, THIGH), 0.02) * FLAT;
  let head = smin(ellipsoid(px, py, pz, SKULL), ellipsoid(px, py, pz, MUZZLE), 0.012);
  head = smin(head, ellipsoid(px, py, pz, BROW), 0.012);
  for (const c of CHEEKS) head = smin(head, ellipsoid(px, py, pz, c), 0.014);
  let paws = roundCone(px, py, pz, HIND_PAW.a, HIND_PAW.b, HIND_PAW.r1, HIND_PAW.r2);
  for (const p of FRONT_PAWS) paws = Math.min(paws, roundCone(px, py, pz, p.a, p.b, p.r1, p.r2));
  let tail = 1;
  for (let i = 0; i < TAIL.length - 1; i++) tail = Math.min(tail, roundCone(px, py, pz, TAIL[i].p, TAIL[i + 1].p, TAIL[i].r, TAIL[i + 1].r));
  D[0] = body;
  D[1] = head;
  D[2] = paws;
  D[3] = tail;
  return smin(smin(smin(body, head, 0.022), paws, 0.012), tail, 0.012);
}

// Where a ray coming in from outside towards `o` first meets the skin.
const ORIGIN = [0.012, 0.024, 0.012];
function hit(dx, dy, dz, o = ORIGIN, start = 0.32) {
  let t = start;
  for (let i = 0; i < 64; i++) {
    const d = field(o[0] + dx * t, o[1] + dy * t, o[2] + dz * t);
    if (d < 0.0002) break;
    t -= d * 0.85;
    if (t < 0.004) {
      t = 0.004;
      break;
    }
  }
  return t;
}

/* ------------------------------------------------------------------ *
 *  The coat
 * ------------------------------------------------------------------ */
const lin = (hex) => new THREE.Color(hex);
const GINGER = lin(0xd98a42);
const STRIPE = lin(0xa9541f);
const DEEP = lin(0x8f4416);
const CREAM = lin(0xf7e6cc);
const tmp = new THREE.Color();

// Colour, fur length and animation weights of the skin at p. `out` receives
// [r, g, b, fur, breath, tail].
function coat(px, py, pz, out) {
  field(px, py, pz);
  const w = [0, 0, 0, 0];
  let sum = 0;
  for (let i = 0; i < 4; i++) sum += w[i] = Math.exp(-Math.max(D[i], 0) / 0.006);
  for (let i = 0; i < 4; i++) w[i] /= sum;

  // body: mackerel stripes across the spine, a darker saddle, pale underneath
  const ang = Math.atan2(pz, px);
  const radial = Math.hypot(px, pz);
  const arc = ((ang - A0 + Math.PI * 4) % (Math.PI * 2)) * RS;
  const wob = Math.sin(py * 70 + radial * 40) * 0.5 + Math.sin(arc * 180) * 0.2;
  const band = Math.sin((arc / 0.021) * Math.PI * 2 + wob);
  const up = sstep(0.02, 0.085, py);
  const stripe = sstep(0.25, 0.75, band * 0.5 + 0.5) * (0.35 + 0.65 * up);
  tmp.copy(GINGER).lerp(STRIPE, stripe * 0.8).lerp(DEEP, sstep(0.07, 0.105, py) * 0.25);
  tmp.lerp(CREAM, (1 - sstep(0.012, 0.04, py)) * 0.5);
  let r = tmp.r * w[0];
  let g = tmp.g * w[0];
  let b = tmp.b * w[0];

  // head: cream muzzle and chin, the tabby M on the forehead, lines back from the eyes
  const hx = (px - HEAD_C[0]) * HEAD.r[0] + (py - HEAD_C[1]) * HEAD.r[1] + (pz - HEAD_C[2]) * HEAD.r[2];
  const hy = (px - HEAD_C[0]) * HEAD.u[0] + (py - HEAD_C[1]) * HEAD.u[1] + (pz - HEAD_C[2]) * HEAD.u[2];
  const hz = (px - HEAD_C[0]) * HEAD.f[0] + (py - HEAD_C[1]) * HEAD.f[1] + (pz - HEAD_C[2]) * HEAD.f[2];
  const muzzle = sstep(0.012, 0.03, hz) * (1 - sstep(-0.004, 0.008, hy + Math.abs(hx) * 0.25));
  const forehead = sstep(0.012, 0.026, hy) * sstep(-0.035, 0.0, hz) * (1 - sstep(0.02, 0.034, Math.abs(hx)));
  const mLines = sstep(0.35, 0.8, Math.sin((hx / 0.0085) * Math.PI) * 0.5 + 0.5) * forehead;
  const cheekLine = sstep(0.5, 0.9, Math.sin(((hy + 0.004) / 0.011) * Math.PI) * 0.5 + 0.5) * sstep(0.022, 0.034, Math.abs(hx)) * (1 - sstep(0.02, 0.035, hz));
  tmp.copy(GINGER).lerp(STRIPE, Math.max(mLines, cheekLine * 0.8) * 0.85).lerp(CREAM, muzzle);
  r += tmp.r * w[1];
  g += tmp.g * w[1];
  b += tmp.b * w[1];

  // paws: cream socks
  tmp.copy(CREAM).lerp(GINGER, 0.12);
  r += tmp.r * w[2];
  g += tmp.g * w[2];
  b += tmp.b * w[2];

  // tail: rings, darker towards the tip
  const tAng = (ang - (A1 - 0.25) + Math.PI * 6) % (Math.PI * 2);
  const tt = Math.min(1, tAng / 1.07);
  const ring = sstep(0.3, 0.7, Math.sin(tt * 9.5 * Math.PI) * 0.5 + 0.5);
  tmp.copy(GINGER).lerp(STRIPE, ring * 0.85).lerp(DEEP, sstep(0.85, 1, tt) * 0.6);
  r += tmp.r * w[3];
  g += tmp.g * w[3];
  b += tmp.b * w[3];

  out[0] = r;
  out[1] = g;
  out[2] = b;
  // fur: long on the body and the tail, short on the face and the paws
  out[3] = w[0] * 0.0075 + w[1] * lerp(0.004, 0.0018, sstep(0.0, 0.03, hz)) + w[2] * 0.0022 + w[3] * 0.0085;
  out[4] = w[0] * sstep(0.03, 0.08, py);
  out[5] = w[3] * tt * tt;
}

/* ------------------------------------------------------------------ *
 *  Geometry
 * ------------------------------------------------------------------ */
function skinGeometry(NU = 280, NV = 96) {
  const n = (NU + 1) * (NV + 1);
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const fur = new Float32Array(n);
  const anim = new Float32Array(n * 2);
  const out = new Float64Array(6);
  const e = 0.0008;
  let k = 0;
  for (let j = 0; j <= NV; j++) {
    const el = lerp(-0.16, Math.PI / 2, j / NV);
    for (let i = 0; i <= NU; i++) {
      const az = (i / NU) * Math.PI * 2;
      const dx = Math.cos(el) * Math.cos(az);
      const dy = Math.sin(el);
      const dz = Math.cos(el) * Math.sin(az);
      const t = hit(dx, dy, dz);
      const x = ORIGIN[0] + dx * t;
      const y = Math.max(0, ORIGIN[1] + dy * t);
      const z = ORIGIN[2] + dz * t;
      pos[k * 3] = x;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = z;
      let nx = field(x + e, y, z) - field(x - e, y, z);
      let ny = field(x, y + e, z) - field(x, y - e, z);
      let nz = field(x, y, z + e) - field(x, y, z - e);
      const nl = Math.hypot(nx, ny, nz) || 1;
      nor[k * 3] = nx / nl;
      nor[k * 3 + 1] = ny / nl;
      nor[k * 3 + 2] = nz / nl;
      coat(x, y, z, out);
      col[k * 3] = out[0];
      col[k * 3 + 1] = out[1];
      col[k * 3 + 2] = out[2];
      fur[k] = out[3];
      anim[k * 2] = out[4];
      anim[k * 2 + 1] = out[5];
      k++;
    }
  }
  const idx = [];
  for (let j = 0; j < NV; j++) {
    for (let i = 0; i < NU; i++) {
      const a = j * (NU + 1) + i;
      const b = a + NU + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aFur", new THREE.BufferAttribute(fur, 1));
  geo.setAttribute("aAnim", new THREE.BufferAttribute(anim, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

// An ear: a cupped triangle. `inner` paints the pink hollow with a furred rim.
function earGeometry(inner) {
  const NS = 14;
  const NA = 12;
  const W = 0.0215;
  const H = 0.043;
  const pos = [];
  const col = [];
  const idx = [];
  const pink = lin(0xe3a39a);
  const c = new THREE.Color();
  for (let j = 0; j <= NS; j++) {
    const s = j / NS;
    const w = W * Math.pow(1 - s, 0.82) * (1 - 0.15 * Math.sin(s * Math.PI));
    for (let i = 0; i <= NA; i++) {
      const a = (i / NA) * 2 - 1;
      // leaning back a little, cupped forwards at the edges
      pos.push(a * w, s * H, -0.012 * s * s + 0.011 * a * a * (1 - s * 0.6) - 0.004);
      if (inner) c.copy(pink).lerp(GINGER, sstep(0.45, 0.9, Math.max(Math.abs(a), s * 0.9)));
      else c.copy(GINGER).lerp(STRIPE, 0.25 + 0.3 * s);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < NS; j++) {
    for (let i = 0; i < NA; i++) {
      const a = j * (NA + 1) + i;
      const b = a + NA + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// A plump oval cushion with a piped seam.
function cushionGeometry(a, b, h) {
  const geo = new THREE.SphereGeometry(1, 72, 36);
  const p = geo.attributes.position;
  const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const ring = Math.hypot(x, z) || 1e-6;
    const flat = Math.pow(ring, 0.42); // a pillow: flat across the top, round at the edge
    p.setXYZ(i, (x / ring) * flat * b, pw(y, y > 0 ? 0.62 : 0.3) * (h / 2), (z / ring) * flat * a);
    geo.attributes.uv.setXY(i, p.getX(i) / 0.4 + 0.5 + p.getY(i), p.getZ(i) / 0.4 + 0.5 + p.getY(i));
  }
  geo.computeVertexNormals();
  return geo;
}

function canvasTexture(w, h, draw, { srgb = true, repeat = null, mips = true } = {}) {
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
  if (!mips) {
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
  }
  return t;
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296);
}

/* ------------------------------------------------------------------ *
 *  The cat
 * ------------------------------------------------------------------ */
export function buildCat() {
  const g = new THREE.Group();
  g.userData.kind = "cat";

  // the cushion: mustard bouclé
  const CUSHION_H = 0.07;
  const boucle = canvasTexture(
    256,
    256,
    (c, w, h) => {
      c.fillStyle = "#808080";
      c.fillRect(0, 0, w, h);
      const r = seeded(17);
      for (let i = 0; i < 5200; i++) {
        const v = 70 + Math.floor(r() * 150);
        c.fillStyle = `rgb(${v},${v},${v})`;
        c.beginPath();
        c.arc(r() * w, r() * h, 1.2 + r() * 2.6, 0, Math.PI * 2);
        c.fill();
      }
    },
    { srgb: false, repeat: [5, 5] },
  );
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xd3a23c, roughness: 1, bumpMap: boucle, bumpScale: 2.2, roughnessMap: boucle });
  const cushion = new THREE.Mesh(cushionGeometry(0.215, 0.172, CUSHION_H), cushionMat);
  cushion.position.y = CUSHION_H / 2 - 0.006;
  cushion.castShadow = cushion.receiveShadow = true;
  g.add(cushion);
  const piping = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0045, 8, 96), new THREE.MeshStandardMaterial({ color: 0xb4832a, roughness: 0.9 }));
  piping.rotation.x = Math.PI / 2;
  piping.scale.set(0.172, 0.215, 1);
  piping.position.y = CUSHION_H / 2 - 0.006;
  g.add(piping);

  // the animal, sunk a little into the cushion
  const cat = new THREE.Group();
  cat.position.set(-0.012, CUSHION_H - 0.015, -0.004);
  g.add(cat);

  const strands = canvasTexture(
    256,
    256,
    (c, w, h) => {
      const img = c.createImageData(w, h);
      const r = seeded(5);
      for (let i = 0; i < w * h; i++) {
        const v = Math.floor(r() * 256);
        img.data.set([v, v, v, 255], i * 4);
      }
      c.putImageData(img, 0, 0);
    },
    { srgb: false, repeat: [1, 1] },
  );
  strands.wrapS = strands.wrapT = THREE.RepeatWrapping;

  const shared = { uBreath: { value: 0 }, uTail: { value: 0 }, uStrands: { value: strands } };
  const furMaterial = (shell) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uShell = { value: shell };
      Object.assign(s.uniforms, shared);
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
          attribute float aFur;
          attribute vec2 aAnim;
          uniform float uShell, uBreath, uTail;
          varying vec3 vBase;
          varying vec3 vBaseN;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vBase = position;
          vBaseN = normal;
          transformed += normal * (uBreath * aAnim.x * 0.0035);
          transformed.xz += vec2(-position.z, position.x) * (aAnim.y * uTail);
          // each shell stands further out, and the tips droop
          transformed += normalize(normal + vec3(0.0, -0.45, 0.0) * uShell) * (aFur * uShell);`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          uniform float uShell;
          uniform sampler2D uStrands;
          varying vec3 vBase;
          varying vec3 vBaseN;`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          if (uShell > 0.0) {
            vec3 an = abs(vBaseN);
            vec2 suv = an.y > an.x && an.y > an.z ? vBase.xz : (an.x > an.z ? vBase.zy : vBase.xy);
            float strand = texture2D(uStrands, suv * 9.0).r;
            if (strand < uShell * 0.82 + 0.1) discard;
          }
          // dark at the roots, bright at the tips
          diffuseColor.rgb *= mix(0.6, 1.1, uShell);`,
        );
    };
    return m;
  };

  const geo = skinGeometry();
  const skin = new THREE.Mesh(geo, furMaterial(0));
  skin.castShadow = skin.receiveShadow = true;
  cat.add(skin);
  const SHELLS = 8;
  for (let i = 1; i <= SHELLS; i++) {
    const shell = new THREE.Mesh(geo, furMaterial(i / SHELLS));
    shell.receiveShadow = true;
    shell.raycast = () => {};
    cat.add(shell);
  }

  // the face lives in the head's own frame: x to the cat's right, y up, z forward
  const face = new THREE.Group();
  face.position.fromArray(HEAD_C);
  face.quaternion.copy(HEAD.q);
  cat.add(face);
  // a point on the fur, seen from the middle of the head along (x, y, z)
  const onFace = (x, y, z, lift = 0.0016) => {
    const d = new THREE.Vector3(x, y, z).normalize();
    const w = d.clone().applyQuaternion(HEAD.q);
    const t = hit(w.x, w.y, w.z, HEAD_C, 0.12);
    return d.multiplyScalar(t + lift);
  };
  const line = (pts, radius, mat) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, radius, 5, false), mat);
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a1f12, roughness: 0.6 });
  const pink = new THREE.MeshStandardMaterial({ color: 0xd9857f, roughness: 0.45 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x8a5a3c, roughness: 0.7 });

  // ears
  const ears = [];
  const earBack = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.BackSide });
  const earFront = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.FrontSide });
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(s * 0.027, 0.022, -0.006);
    ear.rotation.set(-0.12, s * 0.32, s * -0.42);
    const front = new THREE.Mesh(earGeometry(true), earFront);
    const back = new THREE.Mesh(earGeometry(false), earBack);
    front.castShadow = back.castShadow = true;
    ear.add(front, back);
    face.add(ear);
    ears.push(ear);
  }

  // closed eyes: two contented curves, higher at the outer corner
  for (const s of [-1, 1]) {
    const pts = [-1, -0.5, 0, 0.5, 1].map((k) => onFace(s * (0.017 + k * 0.0075), 0.0075 + k * 0.0022 - (1 - k * k) * 0.0028, 0.036));
    face.add(line(pts, 0.0011, dark));
  }
  // nose and mouth
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 14, 10), pink);
  nose.position.copy(onFace(0, -0.0085, 0.05, -0.0008));
  nose.scale.set(1.25, 0.8, 0.7);
  face.add(nose);
  const mouthTop = onFace(0, -0.0125, 0.05, 0.0012);
  for (const s of [-1, 1]) {
    face.add(line([mouthTop, onFace(s * 0.0015, -0.0152, 0.05, 0.001), onFace(s * 0.0048, -0.0166, 0.05, 0.001), onFace(s * 0.0078, -0.0158, 0.05, 0.001)], 0.00045, mouthMat));
  }
  // whiskers and brow hairs
  const hair = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.4 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const root = onFace(s * 0.013, -0.011 - i * 0.0028, 0.046, 0);
      const end = root.clone().add(new THREE.Vector3(s * 0.05, 0.008 - i * 0.008, 0.012 - i * 0.004));
      const mid = root.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0.004, 0.003));
      face.add(line([root, mid, end], 0.00032, hair));
    }
    for (let i = 0; i < 2; i++) {
      const root = onFace(s * (0.012 + i * 0.005), 0.02, 0.034, 0);
      face.add(line([root, root.clone().add(new THREE.Vector3(s * 0.006, 0.014, 0.01)), root.clone().add(new THREE.Vector3(s * (0.016 + i * 0.006), 0.026, 0.012))], 0.00028, hair));
    }
  }

  let twitch = -1;
  let nextIdle = 6;
  const EAR_REST = ears.map((e) => e.rotation.x);
  return {
    group: g,
    poke(now) {
      twitch = now;
    },
    update(t, now) {
      // asleep: a slow breath through the ribs; now and then an ear listens
      shared.uBreath.value = Math.sin(t * 1.5) * 0.5 + 0.5;
      if (t > nextIdle && twitch < 0) {
        twitch = now;
        nextIdle = t + 9 + ((t * 7.3) % 8);
      }
      if (twitch >= 0) {
        const k = (now - twitch) / 1200;
        if (k > 1) {
          twitch = -1;
          ears[1].rotation.x = EAR_REST[1];
          shared.uTail.value = 0;
        } else {
          ears[1].rotation.x = EAR_REST[1] + Math.sin(k * Math.PI * 6) * 0.35 * (1 - k);
          shared.uTail.value = Math.sin(k * Math.PI * 2) * 0.12 * (1 - k);
        }
      }
    },
  };
}
