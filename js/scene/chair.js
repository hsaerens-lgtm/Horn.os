// Somewhere to sit: the desk chair, built here, and the soft things that dress
// the lounge chair by the window (its frame is a Poly Haven model).

import * as THREE from "three";
import { roundedBox } from "../lib/shapes.js";

const shadowed = (m) => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  return t;
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296);
}

// A cushion: a superellipsoid, squarer as e falls towards 0. `shape` may push
// each vertex around afterwards (a dish, a curve, quilting).
function pad(a, b, c, { e1 = 0.36, e2 = 0.36, seg = 56, shape = null } = {}) {
  const geo = new THREE.SphereGeometry(1, seg, seg / 2);
  const p = geo.attributes.position;
  const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const ring = Math.hypot(x, z) || 1e-6;
    v.set(a * pw(ring, e1) * pw(x / ring, e2), b * pw(y, e1), c * pw(ring, e1) * pw(z / ring, e2));
    shape?.(v, y);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

const grain = (seed, dots, lo, hi, repeat) =>
  canvasTexture(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = "#808080";
      g.fillRect(0, 0, w, h);
      const r = seeded(seed);
      for (let i = 0; i < dots; i++) {
        const v = lo + Math.floor(r() * (hi - lo));
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.beginPath();
        g.arc(r() * w, r() * h, 0.8 + r() * 2.2, 0, Math.PI * 2);
        g.fill();
      }
    },
    repeat,
  );

/* ------------------------------------------------------------------ *
 *  The desk chair: cognac leather in a walnut shell, on a five-star base
 * ------------------------------------------------------------------ */
export function buildDeskChair(wood) {
  const g = new THREE.Group();
  const leather = new THREE.MeshStandardMaterial({ color: 0x86492c, roughness: 0.5, bumpMap: grain(31, 9000, 96, 160, [5, 5]), bumpScale: 0.5 });
  const alu = new THREE.MeshStandardMaterial({ color: 0xc6c9cd, roughness: 0.28, metalness: 0.9 });
  const black = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.6 });
  const add = (mesh, x, y, z) => {
    mesh.position.set(x, y, z);
    g.add(shadowed(mesh));
    return mesh;
  };

  // the base: five legs falling away from the hub to twin-wheel casters
  const HUB_Y = 0.1;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.065, 24), alu), 0, HUB_Y, 0);
  for (let i = 0; i < 5; i++) {
    const leg = new THREE.Group();
    leg.rotation.y = (i / 5) * Math.PI * 2 + 0.3;
    const beam = shadowed(new THREE.Mesh(roundedBox(0.044, 0.026, 0.29, 0.01), alu));
    beam.position.set(0, HUB_Y - 0.022, 0.165);
    beam.rotation.x = 0.13;
    leg.add(beam);
    const caster = new THREE.Group();
    caster.position.set(0, 0, 0.305);
    caster.rotation.y = i * 1.9;
    const fork = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.04, 10), black));
    fork.position.y = 0.05;
    caster.add(fork);
    for (const s of [-1, 1]) {
      const wheel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.014, 20), black));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(s * 0.012, 0.027, -0.008);
      caster.add(wheel);
    }
    leg.add(caster);
    g.add(leg);
  }
  // the column, its sleeve, and the tilt mechanism under the seat
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 20), alu), 0, 0.26, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.034, 0.15, 20), black), 0, 0.2, 0);
  add(new THREE.Mesh(roundedBox(0.2, 0.034, 0.24, 0.01), black), 0, 0.398, -0.01);

  // the seat: a walnut pan, a leather cushion dished where one sits
  const SEAT_Y = 0.455;
  add(new THREE.Mesh(pad(0.262, 0.026, 0.252, { e1: 0.5, e2: 0.3 }), wood), 0, SEAT_Y - 0.036, 0);
  add(
    new THREE.Mesh(
      pad(0.25, 0.052, 0.24, {
        e2: 0.3,
        shape: (v, up) => {
          if (up > 0) v.y -= 0.014 * (1 - (v.x / 0.25) ** 2) * (1 - (v.z / 0.24) ** 2);
          if (v.z > 0.1) v.y -= 0.05 * ((v.z - 0.1) / 0.14) ** 2; // the front rolls over
        },
      }),
      leather,
    ),
    0,
    SEAT_Y,
    0,
  );

  // the back: curved round the sitter, leaning, quilted in upright channels
  const back = new THREE.Group();
  back.position.set(0, SEAT_Y + 0.06, -0.225);
  back.rotation.x = -0.16;
  g.add(back);
  const curve = (v) => (v.z += 0.75 * v.x * v.x);
  const cushion = shadowed(
    new THREE.Mesh(
      pad(0.235, 0.265, 0.042, {
        e2: 0.3,
        seg: 96,
        shape: (v) => {
          if (v.z > 0.012) v.z -= 0.0075 * (0.5 - 0.5 * Math.cos((v.x / 0.078) * Math.PI * 2)) * (1 - (v.y / 0.265) ** 4);
          curve(v);
        },
      }),
      leather,
    ),
  );
  cushion.position.y = 0.265;
  back.add(cushion);
  const shell = shadowed(new THREE.Mesh(pad(0.25, 0.278, 0.02, { e1: 0.5, e2: 0.3, shape: curve }), wood));
  shell.position.set(0, 0.262, -0.036);
  back.add(shell);
  // two arms of bent aluminium carry the back, each topped with a leather rest
  for (const s of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.2, SEAT_Y - 0.045, 0.1),
      new THREE.Vector3(s * 0.285, SEAT_Y + 0.02, 0.12),
      new THREE.Vector3(s * 0.305, SEAT_Y + 0.19, 0.09),
      new THREE.Vector3(s * 0.305, SEAT_Y + 0.2, -0.12),
      new THREE.Vector3(s * 0.275, SEAT_Y + 0.21, -0.215),
      new THREE.Vector3(s * 0.2, SEAT_Y + 0.215, -0.262),
    ]);
    g.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(path, 48, 0.0115, 10, false), alu)));
    add(new THREE.Mesh(pad(0.03, 0.013, 0.105, { e1: 0.5 }), leather), s * 0.305, SEAT_Y + 0.212, -0.015);
  }
  return g;
}

/* ------------------------------------------------------------------ *
 *  The lounge chair: oat bouclé in place of black leather, a velvet
 *  pillow, and a knitted throw over one arm
 * ------------------------------------------------------------------ */
export function dressArmchair(chair) {
  chair.traverse((o) => {
    if (!o.isMesh || !/pillow/.test(o.material.name)) return;
    // keep the scan's folds (its normal map), lose its black hide
    const m = o.material.clone();
    m.map = null;
    m.roughnessMap = null;
    m.metalnessMap = null;
    m.metalness = 0;
    m.roughness = 0.97;
    m.color.set(0xe9dcc5);
    m.bumpMap = grain(37, 5200, 70, 220, [9, 9]);
    m.bumpScale = 1.6;
    o.material = m;
  });

  // where things are, asked of the model itself: straight down onto it
  chair.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const topAt = (x, z) => {
    ray.set(chair.localToWorld(new THREE.Vector3(x, 3, z)), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(chair, true)[0];
    return hit ? chair.worldToLocal(hit.point).y : 0;
  };
  // (local units are the model's own metres: the wrap carries the scale)
  const size = chair.userData.size.clone().divideScalar(chair.scale.x);
  const half = size.x / 2;

  const velvet = new THREE.MeshStandardMaterial({ color: 0x2b625c, roughness: 0.85, bumpMap: grain(41, 7000, 100, 156, [6, 6]), bumpScale: 0.4 });
  const pillow = shadowed(new THREE.Mesh(pad(0.19, 0.19, 0.06, { e1: 0.5, e2: 0.32 }), velvet));
  const seat = topAt(0.08, 0.1);
  pillow.position.set(0.09, seat + 0.165, -0.2);
  pillow.rotation.set(-0.5, -0.2, 0.1);
  chair.add(pillow);

  // the throw: a knitted strip laid over the arm, hanging further outside
  // (the arm on the room's side, the one the camera sees)
  const armX = -(half - 0.04);
  const armY = topAt(armX, 0.05);
  if (armY > 0.2) {
    const knit = canvasTexture(
      64,
      64,
      (g, w, h) => {
        g.fillStyle = "#6a6a6a";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "#d0d0d0";
        g.lineWidth = 5;
        for (let y = 4; y < h; y += 16) {
          for (let x = 0; x < w; x += 16) {
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + 8, y + 8);
            g.lineTo(x + 16, y);
            g.stroke();
          }
        }
      },
      [9, 16],
    );
    const wool = new THREE.MeshStandardMaterial({ color: 0xcf9d3e, roughness: 1, side: THREE.DoubleSide, bumpMap: knit, bumpScale: 2.5 });
    const NU = 14;
    const NV = 40;
    const LEN = 0.44; // along the arm
    const IN = 0.13; // hanging inside
    const OVER = 0.085; // across the top of the arm
    const OUT = 0.36; // hanging outside
    const total = IN + OVER + OUT;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let j = 0; j <= NV; j++) {
      const d = (j / NV) * total;
      for (let i = 0; i <= NU; i++) {
        const u = i / NU;
        const fold = 0.007 * Math.sin(u * 9 + d * 14) + 0.004 * Math.sin(u * 23);
        let x;
        let y;
        if (d < IN) [x, y] = [-OVER / 2 - fold, -(IN - d)];
        else if (d < IN + OVER) [x, y] = [-OVER / 2 + (d - IN), 0.004 + 0.006 * Math.sin(((d - IN) / OVER) * Math.PI)];
        else [x, y] = [OVER / 2 + fold + (d - IN - OVER) * 0.1, -(d - IN - OVER)];
        pos.push(armX - x, armY + y + 0.004, (u - 0.5) * LEN - 0.02 + 0.03 * Math.sin(d * 5));
        uv.push(u, d / total);
      }
    }
    for (let j = 0; j < NV; j++) {
      for (let i = 0; i < NU; i++) {
        const a = j * (NU + 1) + i;
        const b = a + NU + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    chair.add(shadowed(new THREE.Mesh(geo, wool)));
  }
}
