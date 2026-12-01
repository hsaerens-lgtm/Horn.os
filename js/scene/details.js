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
 *  The PC: a small cream tower with a glass side and two slow fans
 * ------------------------------------------------------------------ */
export function buildTower() {
  const g = new THREE.Group();
  const W = 0.2;
  const H = 0.4;
  const D = 0.4;
  const shell = shadowed(new THREE.Mesh(roundedBox(W, H, D, 0.012), M.cream));
  shell.position.y = H / 2 + 0.012;
  g.add(shell);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 14), M.rubber);
      foot.position.set(sx * (W / 2 - 0.03), 0.006, sz * (D / 2 - 0.04));
      g.add(foot);
    }
  }
  // the front: a slatted panel the air comes in through
  const slats = [];
  for (let i = 0; i < 17; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(W - 0.05, 0.008, 0.006), M.graphite);
    s.position.set(0, 0.06 + i * 0.019, D / 2 + 0.013);
    s.rotation.x = 0.5;
    slats.push(s);
    g.add(s);
  }
  const power = new THREE.Mesh(new THREE.CircleGeometry(0.006, 16), new THREE.MeshBasicMaterial({ color: 0xbfe6ff }));
  power.position.set(W / 2 - 0.028, H - 0.012, D / 2 + 0.0175);
  g.add(power);
  // the side facing the room: smoked glass over the inside of the case
  const inside = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.6, emissive: 0xff9a55, emissiveIntensity: 0 });
  const cavity = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.05, H - 0.05), inside);
  cavity.rotation.y = Math.PI / 2;
  cavity.position.set(W / 2 - 0.004, H / 2 + 0.012, 0);
  g.add(cavity);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.4, emissive: 0xffa860, emissiveIntensity: 0 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.5, side: THREE.DoubleSide });
  const fans = [];
  for (const [y, z] of [
    [H * 0.72, 0.06],
    [H * 0.3, 0.06],
  ]) {
    const fan = new THREE.Group();
    fan.position.set(W / 2 - 0.002, y + 0.012, z);
    fan.rotation.y = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.005, 8, 40), ringMat);
    fan.add(ring);
    const rotor = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.044), bladeMat);
      blade.position.y = 0.03;
      blade.rotation.y = 0.5;
      const arm = new THREE.Group();
      arm.rotation.z = (i / 7) * Math.PI * 2;
      arm.add(blade);
      rotor.add(arm);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 16), M.graphite);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    fan.add(rotor);
    fans.push(rotor);
    g.add(fan);
  }
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(D - 0.03, H - 0.03),
    new THREE.MeshPhysicalMaterial({ color: 0x20242a, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.32, clearcoat: 1, envMapIntensity: 1.4 }),
  );
  glass.rotation.y = Math.PI / 2;
  glass.position.set(W / 2 + 0.0015, H / 2 + 0.012, 0);
  g.add(glass);
  return {
    group: g,
    /** `on` 0..1: how much the case lights show (they read by night, barely by day). */
    update(t, on) {
      for (const [i, f] of fans.entries()) f.rotation.z = t * (4.2 + i * 0.9);
      // the lights breathe slowly between amber and coral
      const k = 0.5 + 0.5 * Math.sin(t * 0.35);
      ringMat.emissive.setRGB(1, 0.5 + 0.18 * k, 0.22 + 0.16 * (1 - k));
      ringMat.emissiveIntensity = (0.5 + 1.6 * on) * (0.85 + 0.15 * Math.sin(t * 0.9));
      inside.emissiveIntensity = 0.04 + 0.22 * on;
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
