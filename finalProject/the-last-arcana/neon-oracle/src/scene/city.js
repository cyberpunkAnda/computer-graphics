import * as THREE from 'three';
import { createFacadeTexture, createNeonTexture, createWindowTexture, mulberry32, PALETTE } from './textures.js';

const TAU = Math.PI * 2;
const ALLEY_ANGLES = [0.35, 2.2, 4.1]; // gaps left in the ring so fog-filled streets lead away
const SIGNS = [
  { lines: ['NEON', 'NOODLE'], color: PALETTE.pink },
  { lines: ['BAR 404'], color: PALETTE.cyan },
  { lines: ['CYBER', 'CLINIC'], color: PALETTE.green },
  { lines: ['24H', 'ヌードル'], color: PALETTE.amber },
  { lines: ['DREAM', 'PARLOR'], color: PALETTE.purple },
  { lines: ['VOID', 'HOTEL'], color: PALETTE.cyan },
  { lines: ['BODY', 'MODS'], color: PALETTE.pink },
  { lines: ['LAST', 'CALL'], color: PALETTE.green },
];

function nearAlley(angle) {
  return ALLEY_ANGLES.some((a) => Math.abs(Math.atan2(Math.sin(angle - a), Math.cos(angle - a))) < 0.17);
}

/**
 * Ring of towers around the plaza. Each tower shares one of three window textures, cloned so it can
 * have its own UV repeat. Signs, rooftop beacons and sagging cables are added on top.
 * Returns `update` for flickering signs and blinking beacons.
 */
export function createCity() {
  const group = new THREE.Group();
  const rand = mulberry32(7);
  const baseWindows = [createWindowTexture(1), createWindowTexture(2), createWindowTexture(3)];
  const baseFacades = [createFacadeTexture(11), createFacadeTexture(12)];
  const stripColors = [0xff2e93, 0x19e3ff, 0xa455ff, 0x7dff4a];
  const flickering = [];
  const beacons = [];

  const addTower = (angle, radius, width, depth, height, withDetails) => {
    // Facade and window textures share one UV repeat so lit windows sit inside the dark glass recesses.
    const repeat = [Math.max(1, Math.round(Math.max(width, depth) / 9)), Math.max(1, Math.round(height / 24))];
    const emissiveMap = baseWindows[Math.floor(rand() * baseWindows.length)].clone();
    const map = baseFacades[Math.floor(rand() * baseFacades.length)].clone();
    for (const tex of [emissiveMap, map]) {
      tex.repeat.set(...repeat);
      tex.needsUpdate = true;
    }

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(0.68 + rand() * 0.12, 0.35, 0.55 + rand() * 0.25),
      map,
      roughness: 0.55,
      metalness: 0.3,
      emissive: 0xffffff,
      emissiveMap,
      emissiveIntensity: 0.8,
    });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    tower.position.set(Math.cos(angle) * radius, height / 2, Math.sin(angle) * radius);
    tower.lookAt(0, height / 2, 0);
    group.add(tower);

    // Vertical LED strips on the plaza-facing corners make the silhouettes readable in the dark.
    const stripMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(stripColors[Math.floor(rand() * stripColors.length)]).multiplyScalar(1.6), toneMapped: false });
    for (const side of [-1, 1]) {
      if (rand() < 0.35) continue;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, height * 0.92, 0.16), stripMaterial);
      strip.position.set((side * width) / 2, 0, depth / 2);
      tower.add(strip);
    }

    if (!withDetails) return;

    // Antenna with a blinking red beacon.
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 6, 6), new THREE.MeshStandardMaterial({ color: 0x111018, metalness: 0.8, roughness: 0.4 }));
    antenna.position.set(0, height / 2 + 3, 0);
    tower.add(antenna);
    const beaconMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.2, 0.2), toneMapped: false });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), beaconMaterial);
    beacon.position.set(0, height / 2 + 6.1, 0);
    tower.add(beacon);
    beacons.push({ material: beaconMaterial, phase: rand() * 6 });

    // Neon sign bolted to the plaza-facing wall (local +z after lookAt).
    // Keep the wall behind the booth clear so the booth's own signs stay legible.
    const behindBooth = Math.abs(angle - Math.PI * 1.5) < 0.45;
    if (!behindBooth && rand() < 0.8) {
      const spec = SIGNS[Math.floor(rand() * SIGNS.length)];
      const vertical = rand() < 0.35;
      const signW = vertical ? 2.2 : 6;
      const signH = vertical ? 6.5 : 3;
      const signMaterial = new THREE.MeshBasicMaterial({
        map: createNeonTexture(spec.lines, { color: spec.color, w: vertical ? 256 : 512, h: vertical ? 640 : 256 }),
        transparent: true,
        toneMapped: false,
        depthWrite: false,
      });
      signMaterial.color.setScalar(1.2);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), signMaterial);
      sign.position.set((rand() - 0.5) * width * 0.4, -height / 2 + 6 + rand() * Math.min(18, height - 14), depth / 2 + 0.25);
      tower.add(sign);
      flickering.push({ material: signMaterial, base: 1.2, phase: rand() * 10, unstable: rand() < 0.4 });
    }
  };

  const inner = 52;
  for (let i = 0; i < inner; i++) {
    const angle = (i / inner) * TAU;
    if (nearAlley(angle)) continue;
    addTower(angle, 21 + rand() * 4, 6.5 + rand() * 5, 8 + rand() * 5, 20 + rand() * 38, true);
  }
  const outer = 40;
  for (let i = 0; i < outer; i++) {
    addTower((i / outer) * TAU + 0.07, 33 + rand() * 8, 9 + rand() * 6, 10 + rand() * 6, 45 + rand() * 50, false);
  }

  // Cables strung between random tower walls, sagging at the middle.
  const cableMaterial = new THREE.MeshStandardMaterial({ color: 0x08060d, roughness: 0.6, metalness: 0.4 });
  for (let i = 0; i < 16; i++) {
    const a0 = rand() * TAU;
    const a1 = a0 + 0.25 + rand() * 0.5;
    const r = 15 + rand() * 3;
    const h0 = 12 + rand() * 12;
    const h1 = 12 + rand() * 12;
    const start = new THREE.Vector3(Math.cos(a0) * r, h0, Math.sin(a0) * r);
    const end = new THREE.Vector3(Math.cos(a1) * r, h1, Math.sin(a1) * r);
    const mid = start.clone().lerp(end, 0.5).setY((h0 + h1) / 2 - 2.5 - rand() * 2);
    const tube = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(start, mid, end), 28, 0.05, 5);
    group.add(new THREE.Mesh(tube, cableMaterial));
  }

  return {
    group,
    update(elapsed) {
      for (const s of flickering) {
        // Unstable signs stutter off for a few frames at a time; stable ones just hum.
        const stutter = s.unstable && Math.sin(elapsed * 17 + s.phase) * Math.sin(elapsed * 3.1 + s.phase) > 0.82;
        s.material.color.setScalar(stutter ? 0.25 : s.base * (0.94 + 0.06 * Math.sin(elapsed * 40 + s.phase)));
      }
      for (const b of beacons) {
        b.material.color.setRGB(4, 0.2, 0.2).multiplyScalar(Math.sin(elapsed * 2 + b.phase) > 0.55 ? 1 : 0.08);
      }
    },
  };
}
