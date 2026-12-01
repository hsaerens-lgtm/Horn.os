// Day → sunset → night. Each phase is a set of light values and a painted sky;
// a transition interpolates every value from one phase to the next, so the sun
// is seen going down rather than the room cutting to a new state.

import * as THREE from "three";

export const PHASES = ["day", "sunset", "night"];

// Local time → phase. The same hours Horn.os uses for its dark theme.
export function phaseFor(date) {
  const h = date.getHours();
  if (h >= 7 && h < 18) return "day";
  if (h >= 18 && h < 21) return "sunset";
  return "night";
}

const C = (hex) => new THREE.Color(hex);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Light values per phase. `sun` doubles as the moon at night: cool, faint,
// still shadowed, so the window frame still lands on the floor.
export const PRESETS = {
  // A golden afternoon: the sun is low enough to reach the desk and the wall
  // behind it, and what it lands on bounces back warm.
  day: {
    sunColor: C(0xffdfae), sunI: 5.0, sunPos: V(-7.8, 3.7, 2.3),
    hemiSky: C(0xeef1f5), hemiGround: C(0xdab088), hemiI: 0.55,
    env: 0.3, skyLightColor: C(0xf4f2f2), skyLightI: 2.7,
    lampI: 0, glowI: 0.35, fillI: 0, dust: 0.6, exposure: 1.04,
    bulb: 0, bounceI: 0.9, bounceColor: C(0xffc48a), shelfI: 0, biasI: 0, stringI: 0,
    skyTop: C(0x3a83dd), skyHorizon: C(0xcfe4f6), sunDisc: C(0xfff4de), sunSize: 1,
    stars: 0, night: 0, cityAmbient: C(0xa9a8ac), cloudColor: C(0xffffff), cloudOpacity: 0.9,
  },
  sunset: {
    sunColor: C(0xff8648), sunI: 3.8, sunPos: V(-8.0, 1.5, 3.0),
    hemiSky: C(0xf2b894), hemiGround: C(0x7a4a34), hemiI: 0.3,
    env: 0.16, skyLightColor: C(0xffa878), skyLightI: 1.7,
    lampI: 3.2, glowI: 0.7, fillI: 0.5, dust: 0.75, exposure: 1.0,
    bulb: 1, bounceI: 0.55, bounceColor: C(0xff9a5c), shelfI: 0.45, biasI: 0.35, stringI: 1,
    skyTop: C(0x3b4c86), skyHorizon: C(0xf6a56a), sunDisc: C(0xffb870), sunSize: 2.4,
    stars: 0.15, night: 0.45, cityAmbient: C(0x8a6a74), cloudColor: C(0xffa98a), cloudOpacity: 0.85,
  },
  // Night is lit from inside: the desk lamp, the shelves, the fairy lights and
  // the glow behind the screen, with only a little moon left on the floor.
  night: {
    sunColor: C(0x8fa6e8), sunI: 0.38, sunPos: V(-7.0, 5.5, -1.5),
    hemiSky: C(0x2c3454), hemiGround: C(0x2a1a10), hemiI: 0.1,
    env: 0.05, skyLightColor: C(0x5b6fa8), skyLightI: 0.22,
    lampI: 6.5, glowI: 0.6, fillI: 1.3, dust: 0, exposure: 1.2,
    bulb: 1, bounceI: 0, bounceColor: C(0xff9a5c), shelfI: 0.9, biasI: 0.7, stringI: 1,
    skyTop: C(0x050918), skyHorizon: C(0x1c2748), sunDisc: C(0xc8d4ff), sunSize: 0.8,
    stars: 1, night: 1, cityAmbient: C(0x1a2030), cloudColor: C(0x3a4466), cloudOpacity: 0.35,
  },
};

export function mixPreset(a, b, w) {
  const out = {};
  for (const k of Object.keys(a)) {
    const va = a[k];
    const vb = b[k];
    if (va instanceof THREE.Color) out[k] = va.clone().lerp(vb, w);
    else if (va instanceof THREE.Vector3) out[k] = va.clone().lerp(vb, w);
    else out[k] = va + (vb - va) * w;
  }
  return out;
}
