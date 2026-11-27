import * as THREE from 'three';
import { createFacadeTexture, createNeonTexture, createWindowTexture, mulberry32, PALETTE } from './textures.js';

const TAU = Math.PI * 2;
const INNER_TOWERS = 52;
const OUTER_TOWERS = 40;
const ALLEY_ANGLES = [0.35, 2.2, 4.1]; // gaps in the ring so fog-filled streets lead away
const SIGN_BRIGHTNESS = 1.2; // above 1 so the neon looks like it emits light
const SIGNS = [
  { lines: ['TAROT'], color: PALETTE.pink },
  { lines: ['占い'], color: PALETTE.cyan },
  { lines: ['ARCANA', '24H'], color: PALETTE.green },
  { lines: ['BAR 404'], color: PALETTE.amber },
  { lines: ['DREAM', 'PARLOR'], color: PALETTE.purple },
  { lines: ['VOID', 'HOTEL'], color: PALETTE.cyan },
  { lines: ['CYBER', 'CLINIC'], color: PALETTE.pink },
  { lines: ['LAST', 'CALL'], color: PALETTE.green },
];
const STRIP_COLORS = [0xff2e93, 0x19e3ff, 0xa455ff, 0x7dff4a];

function isInAlley(angle) {
  // Wrap the angle difference into -PI..PI before comparing.
  return ALLEY_ANGLES.some((alley) => Math.abs(Math.atan2(Math.sin(angle - alley), Math.cos(angle - alley))) < 0.17);
}

/**
 * A ring of towers around the plaza, in two layers: an inner ring with signs and rooftop beacons,
 * and a taller, plainer outer ring that the fog fades out. Everything is placed from a seeded
 * random generator, so the city is the same on every run.
 */
export function createCity() {
  const group = new THREE.Group();
  const rand = mulberry32(7);
  const windowTextures = [createWindowTexture(1), createWindowTexture(2), createWindowTexture(3)];
  const facadeTextures = [createFacadeTexture(11), createFacadeTexture(12)];
  const pick = (list) => list[Math.floor(rand() * list.length)];

  const flickeringSigns = [];
  const beacons = [];

  function addTower({ angle, radius, width, depth, height, withDetails }) {
    // Both textures share one UV repeat so lit windows sit exactly inside the dark glass recesses.
    const repeat = [Math.max(1, Math.round(Math.max(width, depth) / 9)), Math.max(1, Math.round(height / 24))];
    const emissiveMap = pick(windowTextures).clone(); // clone = same image, own repeat setting
    const map = pick(facadeTextures).clone();
    for (const texture of [emissiveMap, map]) {
      texture.repeat.set(...repeat);
      texture.needsUpdate = true;
    }

    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(0.68 + rand() * 0.12, 0.35, 0.55 + rand() * 0.25), // tint of the concrete
      map,
      emissive: 0xffffff, // emissive colour is multiplied by emissiveMap: black pixels stay dark
      emissiveMap,
      emissiveIntensity: 0.8,
      roughness: 0.55,
      metalness: 0.1, // low until an environment map exists (metals need something to reflect)
    });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    tower.position.set(Math.cos(angle) * radius, height / 2, Math.sin(angle) * radius);
    tower.lookAt(0, height / 2, 0); // after this, the tower's local +z axis faces the plaza
    group.add(tower);

    addLedStrips(tower, width, depth, height);
    if (withDetails) {
      addRooftopBeacon(tower, height);
      addSign(tower, width, depth, height);
    }
  }

  /** Vertical LED strips on the plaza-facing corners: they make silhouettes readable in the dark. */
  function addLedStrips(tower, width, depth, height) {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(pick(STRIP_COLORS)).multiplyScalar(1.6), toneMapped: false });
    for (const side of [-1, 1]) {
      if (rand() < 0.35) continue;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, height * 0.92, 0.16), material);
      strip.position.set((side * width) / 2, 0, depth / 2);
      tower.add(strip);
    }
  }

  function addRooftopBeacon(tower, height) {
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.1, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0x111018, roughness: 0.4, metalness: 0.3 }),
    );
    antenna.position.y = height / 2 + 3;

    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.2, 0.2), toneMapped: false });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), material);
    lamp.position.y = height / 2 + 6.1;
    tower.add(antenna, lamp);
    beacons.push({ material, phase: rand() * 6 });
  }

  function addSign(tower, width, depth, height) {
    if (rand() > 0.8) return;
    const spec = pick(SIGNS);
    const vertical = rand() < 0.35;
    const material = new THREE.MeshBasicMaterial({
      map: createNeonTexture(spec.lines, { color: spec.color, width: vertical ? 256 : 512, height: vertical ? 640 : 256 }),
      transparent: true, // the texture is transparent around the letters
      toneMapped: false,
      depthWrite: false,
    });
    material.color.setScalar(SIGN_BRIGHTNESS);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(vertical ? 2.2 : 6, vertical ? 6.5 : 3), material);
    sign.position.set((rand() - 0.5) * width * 0.4, -height / 2 + 6 + rand() * Math.min(18, height - 14), depth / 2 + 0.25);
    tower.add(sign);
    flickeringSigns.push({ material, phase: rand() * 10, unstable: rand() < 0.4 });
  }

  for (let i = 0; i < INNER_TOWERS; i++) {
    const angle = (i / INNER_TOWERS) * TAU;
    if (isInAlley(angle)) continue;
    addTower({ angle, radius: 21 + rand() * 4, width: 6.5 + rand() * 5, depth: 8 + rand() * 5, height: 20 + rand() * 38, withDetails: true });
  }
  for (let i = 0; i < OUTER_TOWERS; i++) {
    const angle = (i / OUTER_TOWERS) * TAU + 0.07;
    addTower({ angle, radius: 33 + rand() * 8, width: 9 + rand() * 6, depth: 10 + rand() * 6, height: 45 + rand() * 50, withDetails: false });
  }

  addCables(group, rand);

  return {
    group,
    update(elapsed) {
      for (const sign of flickeringSigns) {
        // Unstable signs cut out for a moment when two slow sine waves line up; stable ones just hum.
        const cutOut = sign.unstable && Math.sin(elapsed * 17 + sign.phase) * Math.sin(elapsed * 3.1 + sign.phase) > 0.82;
        sign.material.color.setScalar(cutOut ? 0.25 : SIGN_BRIGHTNESS * (0.94 + 0.06 * Math.sin(elapsed * 40 + sign.phase)));
      }
      for (const beacon of beacons) {
        const on = Math.sin(elapsed * 2 + beacon.phase) > 0.55;
        beacon.material.color.setRGB(4, 0.2, 0.2).multiplyScalar(on ? 1 : 0.08);
      }
    },
  };
}

/** Power cables strung between tower walls, sagging in the middle (a quadratic Bezier curve). */
function addCables(group, rand) {
  const material = new THREE.MeshStandardMaterial({ color: 0x08060d, roughness: 0.6 });
  for (let i = 0; i < 16; i++) {
    const angleA = rand() * TAU;
    const angleB = angleA + 0.25 + rand() * 0.5;
    const radius = 15 + rand() * 3;
    const heightA = 12 + rand() * 12;
    const heightB = 12 + rand() * 12;
    const start = new THREE.Vector3(Math.cos(angleA) * radius, heightA, Math.sin(angleA) * radius);
    const end = new THREE.Vector3(Math.cos(angleB) * radius, heightB, Math.sin(angleB) * radius);
    const sagPoint = start.clone().lerp(end, 0.5).setY((heightA + heightB) / 2 - 2.5 - rand() * 2);
    const tube = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(start, sagPoint, end), 28, 0.05, 5);
    group.add(new THREE.Mesh(tube, material));
  }
}
