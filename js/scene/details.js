// The things round the computer and on the bookcase that make the desk a
// place somebody works at: a pair of speakers, a light bar on the monitor, the
// PC itself under the desk, and a small lamp on top of the bookcase.

import * as THREE from "three";
import { roundedBox } from "../lib/shapes.js";

const shadowed = (m) => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

const M = {
  felt: new THREE.MeshStandardMaterial({ color: 0x26282b, roughness: 0.98 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.75 }),
  cone: new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.55, metalness: 0.1 }),
  dome: new THREE.MeshStandardMaterial({ color: 0xc9c2b4, roughness: 0.25, metalness: 0.9 }),
  graphite: new THREE.MeshStandardMaterial({ color: 0x232427, roughness: 0.4, metalness: 0.4 }),
  cream: new THREE.MeshStandardMaterial({ color: 0xebe4d6, roughness: 0.55 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb08a4a, roughness: 0.3, metalness: 0.85 }),
};

/* ------------------------------------------------------------------ *
 *  A bookshelf speaker: a wooden box, a felt baffle, two drivers
 * ------------------------------------------------------------------ */
export function buildSpeaker(wood) {
  const g = new THREE.Group();
  const W = 0.112;
  const H = 0.178;
  const D = 0.13;
  const box = shadowed(new THREE.Mesh(roundedBox(W, H, D, 0.008), wood));
  box.position.y = H / 2 + 0.004;
  g.add(box);
  // (the rounded box swells by its bevel, so the front sits 8 mm proud of D / 2)
  const FRONT = D / 2 + 0.008;
  const baffle = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W - 0.014, H - 0.014, 0.004), M.felt));
  baffle.position.set(0, H / 2 + 0.004, FRONT);
  g.add(baffle);
  // a driver: a rubber surround, a cone dished inwards, a dust cap
  const driver = (r, y) => {
    const z = FRONT + 0.003;
    const surround = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.13, 10, 40), M.rubber);
    surround.position.set(0, y, z);
    g.add(surround);
    const pts = [new THREE.Vector2(r * 0.22, -r * 0.3), new THREE.Vector2(r * 0.6, -r * 0.14), new THREE.Vector2(r * 0.94, 0)];
    const cone = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), M.cone);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, y, z);
    cone.material.side = THREE.DoubleSide;
    g.add(cone);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.rubber);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(0, y, z - r * 0.3);
    g.add(cap);
  };
  driver(0.037, 0.066);
  const tweeterRing = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.003, 8, 32), M.graphite);
  tweeterRing.position.set(0, 0.138, FRONT + 0.003);
  g.add(tweeterRing);
  const tweeter = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.dome);
  tweeter.rotation.x = Math.PI / 2;
  tweeter.position.set(0, 0.138, FRONT + 0.001);
  g.add(tweeter);
  // rubber feet
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 12), M.rubber);
      foot.position.set(sx * (W / 2 - 0.016), 0.002, sz * (D / 2 - 0.016));
      g.add(foot);
    }
  }
  return g;
}

/* ------------------------------------------------------------------ *
 *  The light bar that sits on top of the monitor
 * ------------------------------------------------------------------ */
export function buildLightBar(width) {
  const g = new THREE.Group();
  const bar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, width, 20), M.graphite));
  bar.rotation.z = Math.PI / 2;
  g.add(bar);
  const glow = new THREE.MeshStandardMaterial({ color: 0xfff1d8, emissive: 0xffc98a, emissiveIntensity: 0, roughness: 0.4 });
  const strip = new THREE.Mesh(new THREE.BoxGeometry(width - 0.03, 0.0015, 0.008), glow);
  strip.position.set(0, -0.0085, 0.005);
  strip.rotation.x = -0.5;
  g.add(strip);
  // the clip that hooks over the back of the screen
  const clip = shadowed(new THREE.Mesh(roundedBox(0.05, 0.022, 0.03, 0.004), M.graphite));
  clip.position.set(0, -0.012, -0.016);
  g.add(clip);
  return { group: g, glow };
}

/* ------------------------------------------------------------------ *
 *  The PC: a cream case with a slatted wooden front and a glass side,
 *  and behind the glass everything a visitor expects to find there
 * ------------------------------------------------------------------ */
function canvasTexture(w, h, draw, repeat = null) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

// Local frame: +z is the front (the slats), -x the glass side, y up from the floor.
export function buildTower(wood) {
  const g = new THREE.Group();
  const W = 0.21;
  const H = 0.44;
  const D = 0.43;
  const T = 0.005; // sheet thickness
  const Y0 = 0.016; // on its feet
  const Y1 = Y0 + H;
  const box = (w, h, d, x, y, z, mat, cast = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };

  // what glows: fan rings, memory, the edge of the graphics card, the pump
  const glow = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.4, emissive: 0xffa860, emissiveIntensity: 0 });
  // everything dark inside picks up a little of that glow
  const inner = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.7, emissive: 0xff9a55, emissiveIntensity: 0 });
  const fins = new THREE.MeshStandardMaterial({
    color: 0x9aa0a6,
    roughness: 0.4,
    metalness: 0.7,
    map: canvasTexture(64, 64, (c) => {
      c.fillStyle = "#b9bdc2";
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = "#4a4e54";
      for (let x = 0; x < 64; x += 4) c.fillRect(x, 0, 1.5, 64);
    }, [3, 1]),
  });
  const mesh = new THREE.MeshStandardMaterial({
    color: 0x2a2c30,
    roughness: 0.6,
    metalness: 0.4,
    map: canvasTexture(64, 56, (c, w, h) => {
      c.fillStyle = "#8c9096";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#101114";
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(i * 16 + (j % 2 ? 8 : 0) + 4, j * 14 + 7, 5.4, 0, Math.PI * 2);
        c.fill();
      }
    }, [14, 16]),
  });

  /* --- the shell --- */
  box(W, T, D, 0, Y0 + T / 2, 0, M.cream);
  box(W, T, D, 0, Y1 - T / 2, 0, M.cream);
  box(T, H, D, W / 2 - T / 2, Y0 + H / 2, 0, M.cream);
  box(W, H, T, 0, Y0 + H / 2, -D / 2 + T / 2, M.cream);
  for (const sz of [-1, 1]) box(0.009, H, 0.009, -W / 2 + 0.0045, Y0 + H / 2, sz * (D / 2 - 0.0045), M.cream);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, Y0, 16), M.rubber);
      foot.position.set(sx * (W / 2 - 0.03), Y0 / 2, sz * (D / 2 - 0.045));
      g.add(foot);
    }
  }
  // top: a vent over the radiator, then the buttons and ports towards the front
  const vent = box(W - 0.04, 0.0015, D - 0.13, 0, Y1 + 0.0005, -0.045, mesh, false);
  vent.material = mesh;
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.003, 20), M.cream);
  button.position.set(-0.05, Y1 + 0.0015, D / 2 - 0.035);
  g.add(button);
  const buttonRing = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0012, 6, 24), glow);
  buttonRing.rotation.x = Math.PI / 2;
  buttonRing.position.set(-0.05, Y1 + 0.001, D / 2 - 0.035);
  g.add(buttonRing);
  for (const [x, w] of [
    [-0.012, 0.013],
    [0.012, 0.013],
    [0.036, 0.009],
  ]) box(w, 0.001, 0.005, x, Y1 + 0.0006, D / 2 - 0.035, M.rubber, false);
  const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.001, 12), M.rubber);
  jack.position.set(0.058, Y1 + 0.0006, D / 2 - 0.035);
  g.add(jack);
  // front: wooden slats over a mesh, between two cream caps
  box(W, H, T, 0, Y0 + H / 2, D / 2 - 0.012, mesh);
  for (let i = 0; i < 9; i++) {
    const slat = new THREE.Mesh(roundedBox(0.0135, H - 0.034, 0.011, 0.003), wood);
    slat.position.set(-W / 2 + 0.02 + (i * (W - 0.04)) / 8, Y0 + H / 2, D / 2 - 0.004);
    slat.castShadow = slat.receiveShadow = true;
    g.add(slat);
  }
  for (const y of [Y0 + 0.008, Y1 - 0.008]) box(W, 0.016, 0.018, 0, y, D / 2 - 0.009, M.cream);

  /* --- behind the glass --- */
  const fans = [];
  // a fan facing +z: square frame, lit ring, seven swept blades on a hub
  const fan = (r, x, y, z, ry) => {
    const f = new THREE.Group();
    f.position.set(x, y, z);
    f.rotation.y = ry;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(r * 1.24, r * 0.1, 4, 4), inner);
    frame.rotation.z = Math.PI / 4;
    f.add(frame);
    f.add(new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.07, 8, 40), glow));
    const rotor = new THREE.Group();
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x4a4e55, roughness: 0.45, side: THREE.DoubleSide, emissive: 0xff9a55, emissiveIntensity: 0 });
    for (let i = 0; i < 7; i++) {
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.42, r * 0.7), bladeMat);
      blade.position.y = r * 0.56;
      blade.rotation.set(0, 0.55, 0.35);
      const arm = new THREE.Group();
      arm.rotation.z = (i / 7) * Math.PI * 2;
      arm.add(blade);
      rotor.add(arm);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.26, r * 0.26, r * 0.14, 18), M.graphite);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    f.add(rotor);
    fans.push({ rotor, bladeMat, speed: 3.6 + fans.length * 0.7 });
    g.add(f);
  };

  // the power supply's shroud along the bottom
  const SH = 0.108;
  box(W - 2 * T - 0.004, SH, D - 0.03, 0, Y0 + T + SH / 2, -0.004, inner);
  const shroudTop = Y0 + T + SH;
  // the motherboard on the far wall, drawn: sockets, slots, heatsinks, traces
  const boardTex = canvasTexture(640, 700, (c, w, h) => {
    c.fillStyle = "#15171b";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(120,140,150,0.25)";
    c.lineWidth = 1;
    let s = 11;
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 4294967296);
    for (let i = 0; i < 90; i++) {
      const x = r() * w;
      const y = r() * h;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (r() - 0.5) * 160, y);
      c.lineTo(x + (r() - 0.5) * 160, y + (r() - 0.5) * 160);
      c.stroke();
    }
    // heatsinks round the processor, the socket, the rear ports
    c.fillStyle = "#3a3e45";
    c.fillRect(40, 40, 70, 250);
    c.fillRect(120, 30, 230, 56);
    c.fillStyle = "#2a2d33";
    c.fillRect(150, 120, 170, 170);
    c.fillStyle = "#5a6068";
    c.fillRect(0, 30, 34, 280);
    // memory slots, expansion slots, the chipset's plate
    c.fillStyle = "#0b0c0e";
    for (let i = 0; i < 4; i++) c.fillRect(400 + i * 26, 40, 12, 290);
    for (let i = 0; i < 3; i++) c.fillRect(60, 400 + i * 86, 420, 16);
    c.fillStyle = "#33373e";
    c.fillRect(420, 430, 150, 150);
    c.fillStyle = "#d8b35a";
    for (let i = 0; i < 24; i++) c.fillRect(590, 60 + i * 11, 22, 5);
    c.fillStyle = "rgba(230,235,240,0.55)";
    c.font = "600 22px Arial, sans-serif";
    c.fillText("HORN.OS", 428, 512);
    for (let i = 0; i < 40; i++) {
      c.fillStyle = r() < 0.5 ? "#7a7f86" : "#2f3238";
      c.beginPath();
      c.arc(r() * w, r() * h, 3 + r() * 4, 0, Math.PI * 2);
      c.fill();
    }
  });
  const BX = W / 2 - T - 0.012;
  const BW = 0.25;
  const BH = 0.275;
  const BY = shroudTop + 0.012 + BH / 2;
  const BZ = -D / 2 + 0.02 + BW / 2;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.6, metalness: 0.2, emissive: 0xff9a55, emissiveIntensity: 0 }));
  board.rotation.y = -Math.PI / 2; // facing the glass; the rear ports end up at the back
  board.position.set(BX, BY, BZ);
  g.add(board);
  // liquid cooling: the pump on the processor, two hoses up to a radiator under the top
  const PY = BY + BH * 0.2;
  const PZ = BZ - BW * 0.13;
  const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.03, 32), M.graphite);
  pump.rotation.z = Math.PI / 2;
  pump.position.set(BX - 0.016, PY, PZ);
  g.add(pump);
  const pumpRing = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.003, 8, 36), glow);
  pumpRing.rotation.y = Math.PI / 2;
  pumpRing.position.set(BX - 0.032, PY, PZ);
  g.add(pumpRing);
  box(W - 2 * T - 0.03, 0.027, 0.26, 0, Y1 - T - 0.0145, 0.02, fins);
  for (const dz of [-0.012, 0.012]) {
    const hose = new THREE.CatmullRomCurve3([
      new THREE.Vector3(BX - 0.03, PY + 0.012, PZ + dz),
      new THREE.Vector3(BX - 0.07, PY + 0.03, PZ + 0.05 + dz),
      new THREE.Vector3(BX - 0.075, Y1 - 0.075, PZ + 0.13 + dz),
      new THREE.Vector3(BX - 0.06, Y1 - 0.034, PZ + 0.15 + dz),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(hose, 24, 0.0058, 8, false), M.rubber));
  }
  // four sticks of memory, each with a light bar along its edge
  for (let i = 0; i < 4; i++) {
    const z = BZ + BW * 0.14 + i * 0.0105;
    box(0.034, 0.118, 0.0058, BX - 0.017, BY + BH * 0.17, z, inner);
    box(0.006, 0.118, 0.0066, BX - 0.036, BY + BH * 0.17, z, glow, false);
  }
  // the graphics card stood upright against the glass, fans out
  const GY = shroudTop + 0.014 + 0.058;
  const GX = -W / 2 + 0.052;
  const GZ = -0.035;
  box(0.038, 0.116, 0.255, GX, GY, GZ, inner);
  box(0.003, 0.118, 0.257, GX + 0.02, GY, GZ, M.graphite);
  box(0.004, 0.006, 0.2, GX - 0.018, GY + 0.056, GZ, glow, false);
  fan(0.043, GX - 0.0205, GY - 0.002, GZ - 0.062, -Math.PI / 2);
  fan(0.043, GX - 0.0205, GY - 0.002, GZ + 0.062, -Math.PI / 2);
  // case fans: one out of the back, two in at the front
  fan(0.048, 0.01, PY, -D / 2 + T + 0.016, 0);
  fan(0.052, 0, shroudTop + 0.075, D / 2 - 0.036, Math.PI);
  fan(0.052, 0, shroudTop + 0.2, D / 2 - 0.036, Math.PI);
  // the fat cable from the board down into the shroud
  const loom = new THREE.CatmullRomCurve3([
    new THREE.Vector3(BX - 0.006, BY + 0.03, BZ + BW / 2 + 0.006),
    new THREE.Vector3(BX - 0.03, BY - 0.03, BZ + BW / 2 + 0.03),
    new THREE.Vector3(BX - 0.03, shroudTop + 0.03, BZ + BW / 2 + 0.036),
    new THREE.Vector3(BX - 0.02, shroudTop - 0.004, BZ + BW / 2 + 0.03),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(loom, 20, 0.008, 8, false), M.rubber));

  /* --- the glass, held by four thumbscrews --- */
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(D - 0.014, H - 0.012),
    new THREE.MeshPhysicalMaterial({ color: 0x1c2026, roughness: 0.05, transparent: true, opacity: 0.2, clearcoat: 1, envMapIntensity: 1.5, depthWrite: false }),
  );
  glass.rotation.y = -Math.PI / 2;
  glass.position.set(-W / 2 + 0.001, Y0 + H / 2, 0);
  g.add(glass);
  for (const sy of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.005, 14), M.brass);
      screw.rotation.z = Math.PI / 2;
      screw.position.set(-W / 2 - 0.0015, Y0 + H / 2 + sy * (H / 2 - 0.022), sz * (D / 2 - 0.024));
      g.add(screw);
    }
  }

  return {
    group: g,
    /** `on` 0..1: how much the case lights show (they read by night, barely by day). */
    update(t, on) {
      // the lights breathe slowly between amber and coral
      const k = 0.5 + 0.5 * Math.sin(t * 0.35);
      glow.emissive.setRGB(1, 0.5 + 0.18 * k, 0.22 + 0.16 * (1 - k));
      glow.emissiveIntensity = (0.55 + 1.7 * on) * (0.88 + 0.12 * Math.sin(t * 0.9));
      inner.emissiveIntensity = board.material.emissiveIntensity = 0.008 + 0.03 * on;
      for (const f of fans) {
        f.rotor.rotation.z = t * f.speed;
        f.bladeMat.emissiveIntensity = 0.02 + 0.07 * on;
      }
    },
  };
}

/* ------------------------------------------------------------------ *
 *  A mushroom lamp: a brass stem under a dome of opal glass
 * ------------------------------------------------------------------ */
export function buildMushroomLamp() {
  const g = new THREE.Group();
  const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.012, 32), M.brass));
  base.position.y = 0.006;
  g.add(base);
  const stem = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.13, 16), M.brass));
  stem.position.y = 0.075;
  g.add(stem);
  const opal = new THREE.MeshStandardMaterial({ color: 0xfff4e2, roughness: 0.35, emissive: 0xffb469, emissiveIntensity: 0, side: THREE.DoubleSide });
  const pts = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * (Math.PI / 2);
    pts.push(new THREE.Vector2(0.095 * Math.cos(a) + 0.004, 0.075 * Math.sin(a)));
  }
  const dome = shadowed(new THREE.Mesh(new THREE.LatheGeometry(pts, 40), opal));
  dome.position.y = 0.13;
  g.add(dome);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.099, 0.003, 8, 48), M.brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.13;
  g.add(rim);
  return { group: g, opal };
}
