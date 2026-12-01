// The wall clock that tells the room what time it is. (The cat and the guitar
// have their own modules, cat.js and guitar.js.)

import * as THREE from "three";

function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const shadowed = (m) => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/* ------------------------------------------------------------------ *
 *  The wall clock — shows the visitor's real time; clicking it moves the
 *  room on to the next part of the day.
 * ------------------------------------------------------------------ */
export function buildClock() {
  const g = new THREE.Group();
  g.userData.kind = "clock";
  const face = canvasTexture(512, 512, (c, w) => {
    c.fillStyle = "#f7f3ea";
    c.beginPath();
    c.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#1d1f21";
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const long = i % 5 === 0;
      c.lineWidth = long ? 10 : 3;
      const r0 = w / 2 - (long ? 64 : 44);
      const r1 = w / 2 - 28;
      c.beginPath();
      c.moveTo(w / 2 + Math.sin(a) * r0, w / 2 - Math.cos(a) * r0);
      c.lineTo(w / 2 + Math.sin(a) * r1, w / 2 - Math.cos(a) * r1);
      c.stroke();
    }
  });
  const R = 0.15;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 }));
  dial.position.z = 0.012;
  dial.receiveShadow = true;
  g.add(dial);
  const rim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 10, 48), new THREE.MeshStandardMaterial({ color: 0x1d1f21, roughness: 0.4, metalness: 0.5 })));
  rim.position.z = 0.012;
  g.add(rim);
  const back = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.02, 48), new THREE.MeshStandardMaterial({ color: 0x1d1f21, roughness: 0.5 })));
  back.rotation.x = Math.PI / 2;
  g.add(back);

  const handMat = new THREE.MeshStandardMaterial({ color: 0x1d1f21, roughness: 0.4 });
  const hand = (len, wid, z) => {
    const pivot = new THREE.Group();
    const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(wid, len, 0.003), handMat));
    m.position.y = len / 2 - 0.012;
    pivot.add(m);
    pivot.position.z = z;
    g.add(pivot);
    return pivot;
  };
  const hourHand = hand(0.075, 0.009, 0.016);
  const minuteHand = hand(0.115, 0.006, 0.019);
  const secondHand = hand(0.12, 0.002, 0.022);
  secondHand.children[0].material = new THREE.MeshStandardMaterial({ color: 0xc0462f, roughness: 0.4 });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 16), handMat);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.024;
  g.add(cap);

  return {
    group: g,
    update(date) {
      const s = date.getSeconds() + date.getMilliseconds() / 1000;
      const m = date.getMinutes() + s / 60;
      const h = (date.getHours() % 12) + m / 60;
      secondHand.rotation.z = -(s / 60) * Math.PI * 2;
      minuteHand.rotation.z = -(m / 60) * Math.PI * 2;
      hourHand.rotation.z = -(h / 12) * Math.PI * 2;
    },
  };
}
