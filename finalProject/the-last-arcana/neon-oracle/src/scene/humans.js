import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createEmblemTexture, PALETTE } from './textures.js';

const glow = (hex, intensity = 2.2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: hex, emissiveIntensity: intensity });

function part(geometry, material) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** A limb segment that is wider at the joint it hangs from, with a ball at the far joint. */
function limb(topRadius, bottomRadius, length, material) {
  const group = new THREE.Group();
  const shaft = part(new THREE.CylinderGeometry(topRadius, bottomRadius, length, 14), material);
  shaft.position.y = -length / 2;
  const ball = part(new THREE.SphereGeometry(bottomRadius * 1.02, 12, 10), material);
  ball.position.y = -length;
  group.add(shaft, ball);
  return group;
}

/**
 * Stylised street kid built from primitives around joint pivots so the limbs can swing.
 * Feet are at y = 0 and the character faces +z. These are stand-ins for rigged GLB models.
 * `options.decorate` adds the hair and accessories that tell the two characters apart.
 */
function createHuman(options) {
  const root = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: options.skin, roughness: 0.62 });
  const jacket = new THREE.MeshStandardMaterial({ color: options.jacket, roughness: 0.4, metalness: 0.2 });
  const pants = new THREE.MeshStandardMaterial({ color: options.pants, roughness: 0.65 });
  const boots = new THREE.MeshStandardMaterial({ color: 0x0c0b12, roughness: 0.3, metalness: 0.6 });
  const hairMaterial = new THREE.MeshStandardMaterial({ color: options.hair, roughness: 0.5 });
  const trim = glow(options.trim, 2.2);
  const metal = new THREE.MeshStandardMaterial({ color: 0x9aa3b8, metalness: 1, roughness: 0.25 });
  const hipY = 0.94;
  const w = options.shoulderWidth;

  const hips = new THREE.Group();
  hips.position.y = hipY;
  root.add(hips);

  const pelvis = part(new RoundedBoxGeometry(0.3 * w, 0.18, 0.2, 4, 0.05), pants);
  pelvis.position.y = 0.02;
  hips.add(pelvis);

  // Legs: hip pivot → thigh → knee pivot → shin → boot.
  const legs = [1, -1].map((side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.085 * w, -0.04, 0);
    const thigh = limb(0.088, 0.066, 0.43, pants);
    const knee = new THREE.Group();
    knee.position.y = -0.43;
    const shin = limb(0.066, 0.05, 0.4, pants);
    const boot = part(new RoundedBoxGeometry(0.115, 0.17, 0.27, 3, 0.04), boots);
    boot.position.set(0, -0.37, 0.045);
    const sole = part(new THREE.BoxGeometry(0.12, 0.02, 0.285), glow(options.trim, 3));
    sole.position.set(0, -0.455, 0.045);
    const stripe = part(new THREE.BoxGeometry(0.012, 0.8, 0.014), trim);
    stripe.position.set(side * 0.085, -0.2, 0);
    knee.add(shin, boot, sole);
    hip.add(thigh, knee, stripe);
    hips.add(hip);
    return { hip, knee };
  });

  // Torso: a rounded block with shoulders, a high collar and a glowing hem.
  const torso = new THREE.Group();
  hips.add(torso);
  const chest = part(new RoundedBoxGeometry(0.37 * w, 0.5, 0.215, 5, 0.075), jacket);
  chest.position.y = 0.3;
  torso.add(chest);
  const waist = part(new RoundedBoxGeometry(0.3 * w, 0.14, 0.19, 4, 0.05), jacket);
  waist.position.y = 0.04;
  torso.add(waist);
  const hem = part(new RoundedBoxGeometry(0.31 * w, 0.014, 0.195, 2, 0.006), trim);
  hem.position.y = -0.03;
  torso.add(hem);
  const collar = part(new THREE.CylinderGeometry(0.07, 0.095, 0.09, 16, 1, true), jacket);
  collar.material = collar.material.clone();
  collar.material.side = THREE.DoubleSide;
  collar.position.y = 0.58;
  torso.add(collar);
  const collarTrim = part(new THREE.TorusGeometry(0.07, 0.006, 6, 20).rotateX(Math.PI / 2), trim);
  collarTrim.position.y = 0.625;
  torso.add(collarTrim);
  for (const x of [-0.07, 0.07]) {
    const zip = part(new THREE.BoxGeometry(0.008, 0.4, 0.008), trim);
    zip.position.set(x * 0.2, 0.28, 0.11);
    torso.add(zip);
  }

  const emblem = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.28),
    new THREE.MeshBasicMaterial({ map: createEmblemTexture(options.emblem, options.emblemColor), transparent: true, toneMapped: false, depthWrite: false }),
  );
  emblem.material.color.setScalar(1.3);
  emblem.position.set(0, 0.33, -0.113);
  emblem.rotation.y = Math.PI;
  torso.add(emblem);

  // Neck and head: slightly oversized for a stylised, readable face.
  const neck = part(new THREE.CylinderGeometry(0.035, 0.042, 0.1, 10), skin);
  neck.position.y = 0.62;
  torso.add(neck);
  const head = new THREE.Group();
  head.position.y = 0.76;
  torso.add(head);
  const skull = part(new THREE.SphereGeometry(0.115, 28, 20), skin);
  skull.scale.set(0.9, 1.05, 0.98);
  head.add(skull);
  const jaw = part(new THREE.SphereGeometry(0.075, 18, 14), skin);
  jaw.scale.set(1, 0.85, 0.95);
  jaw.position.set(0, -0.06, 0.025);
  head.add(jaw);
  const eyeMaterial = new THREE.MeshStandardMaterial({ color: 0x0a0a10, roughness: 0.2 });
  for (const x of [-0.04, 0.04]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 8, 8), eyeMaterial);
    eye.scale.set(1, 1.3, 0.6);
    eye.position.set(x, 0.005, 0.107);
    head.add(eye);
  }
  const nose = part(new THREE.SphereGeometry(0.015, 8, 8), skin);
  nose.position.set(0, -0.025, 0.116);
  head.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.006, 0.006), new THREE.MeshStandardMaterial({ color: 0x5a2630 }));
  mouth.position.set(0, -0.062, 0.105);
  head.add(mouth);

  // Arms: shoulder pivot → upper arm → elbow pivot → forearm → hand.
  const arms = [1, -1].map((side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (0.185 * w + 0.03), 0.5, 0);
    shoulder.rotation.z = side * 0.09;
    const pad = part(new THREE.SphereGeometry(0.068 * options.sleeve, 14, 12), jacket);
    const upper = limb(0.058 * options.sleeve, 0.05 * options.sleeve, 0.28, jacket);
    upper.position.y = -0.01;
    const elbow = new THREE.Group();
    elbow.position.y = -0.29;
    const isCyber = options.cyberArm === side;
    const forearmMaterial = isCyber ? metal : jacket;
    const forearm = limb(0.05 * options.sleeve, 0.04, 0.25, forearmMaterial);
    const hand = part(new THREE.SphereGeometry(0.048, 12, 10), isCyber ? metal : skin);
    hand.scale.set(0.9, 1.2, 0.8);
    hand.position.y = -0.31;
    const cuff = part(new THREE.TorusGeometry(0.047, 0.007, 6, 16).rotateX(Math.PI / 2), isCyber ? glow(0x19e3ff, 3.5) : trim);
    cuff.position.y = -0.2;
    elbow.add(forearm, hand, cuff);
    shoulder.add(pad, upper, elbow);
    torso.add(shoulder);
    return { shoulder, elbow };
  });

  options.decorate({ head, hips, torso, part, glow, hairMaterial, skin, jacket });

  root.scale.setScalar(options.scale);

  const breathOffset = options.scale * 10;
  return {
    group: root,
    /** walk: 0 = standing, 1 = full stride. */
    update(elapsed, walk) {
      const phase = elapsed * 7.5;
      legs.forEach(({ hip, knee }, i) => {
        const swing = Math.sin(phase + (i ? Math.PI : 0));
        hip.rotation.x = -swing * 0.6 * walk;
        knee.rotation.x = Math.max(0, Math.sin(phase + (i ? Math.PI : 0) + 1.3)) * 0.9 * walk;
      });
      arms.forEach(({ shoulder, elbow }, i) => {
        shoulder.rotation.x = Math.sin(phase + (i ? 0 : Math.PI)) * 0.5 * walk;
        elbow.rotation.x = -0.2 - 0.2 * walk;
      });
      hips.position.y = hipY + Math.abs(Math.sin(phase)) * 0.025 * walk;
      torso.scale.y = 1 + 0.008 * Math.sin(elapsed * 1.6 + breathOffset);
      head.rotation.y = Math.sin(elapsed * 0.4 + breathOffset) * 0.25 * (1 - walk);
      head.rotation.x = 0.05 * Math.sin(elapsed * 0.6) * (1 - walk);
    },
  };
}

export function createGuy() {
  return createHuman({
    scale: 1.04,
    shoulderWidth: 1.12,
    sleeve: 1,
    skin: 0xa8734f,
    hair: 0x1b6dff,
    jacket: 0x232f55,
    pants: 0x1c1c28,
    trim: 0x19e3ff,
    emblem: 'VOID',
    emblemColor: PALETTE.cyan,
    cyberArm: -1,
    decorate({ head, torso, part: make, glow: glowMaterial, hairMaterial }) {
      // Spiky electric-blue hair and goggles pushed up onto the forehead.
      const cap = make(new THREE.SphereGeometry(0.12, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMaterial);
      cap.scale.set(0.93, 1.08, 1.04);
      cap.position.set(0, 0.012, -0.006);
      head.add(cap);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const spike = make(new THREE.ConeGeometry(0.026, 0.1, 6), hairMaterial);
        spike.position.set(Math.cos(a) * 0.06, 0.125, Math.sin(a) * 0.06);
        spike.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
        head.add(spike);
      }
      const strap = make(new THREE.TorusGeometry(0.112, 0.011, 6, 28), new THREE.MeshStandardMaterial({ color: 0x0b0b12 }));
      strap.rotation.x = Math.PI / 2;
      strap.position.y = 0.05;
      strap.scale.set(0.93, 1, 1.02);
      head.add(strap);
      for (const x of [-0.045, 0.045]) {
        const lens = make(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 16).rotateX(Math.PI / 2), glowMaterial(0x19e3ff, 1.6));
        lens.position.set(x, 0.075, 0.1);
        lens.rotation.x = -0.35;
        head.add(lens);
      }
      // Small antenna backpack module.
      const pack = make(new RoundedBoxGeometry(0.18, 0.26, 0.07, 3, 0.02), new THREE.MeshStandardMaterial({ color: 0x15151f, metalness: 0.7, roughness: 0.35 }));
      pack.position.set(0, 0.32, -0.15);
      torso.add(pack);
      const led = make(new THREE.BoxGeometry(0.1, 0.012, 0.01), glowMaterial(0x19e3ff, 4));
      led.position.set(0, 0.4, -0.188);
      torso.add(led);
    },
  });
}

export function createGirl() {
  return createHuman({
    scale: 0.97,
    shoulderWidth: 0.92,
    sleeve: 1.18,
    skin: 0xc4977c,
    hair: 0xd1176b,
    jacket: 0x7a2457,
    pants: 0x14121c,
    trim: 0xff2e93,
    emblem: 'ANGEL',
    emblemColor: PALETTE.pink,
    cyberArm: 0,
    decorate({ head, hips, part: make, glow: glowMaterial, hairMaterial }) {
      // Chin-length bob, bangs, a cyan streak, and an AR visor over the eyes.
      const bob = make(new THREE.SphereGeometry(0.128, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.74), hairMaterial);
      bob.scale.set(1, 1.08, 1.06);
      bob.position.set(0, 0.0, -0.014);
      head.add(bob);
      const bangs = make(new THREE.BoxGeometry(0.18, 0.04, 0.03), hairMaterial);
      bangs.position.set(0, 0.078, 0.1);
      bangs.rotation.x = -0.35;
      head.add(bangs);
      const streak = make(new THREE.BoxGeometry(0.02, 0.17, 0.012), glowMaterial(0x19e3ff, 2.5));
      streak.position.set(0.08, -0.01, 0.1);
      streak.rotation.z = -0.1;
      head.add(streak);
      const visor = make(new THREE.BoxGeometry(0.18, 0.034, 0.02), glowMaterial(0x19e3ff, 1.6));
      visor.position.set(0, 0.008, 0.112);
      head.add(visor);
      const earLed = make(new THREE.SphereGeometry(0.012, 8, 8), glowMaterial(0xff2e93, 4));
      earLed.position.set(-0.108, -0.01, 0.0);
      head.add(earLed);

      // Pleated skirt flaring from the hips.
      const skirt = make(new THREE.CylinderGeometry(0.14, 0.22, 0.19, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x1f1236, roughness: 0.8, side: THREE.DoubleSide }));
      skirt.position.y = -0.08;
      hips.add(skirt);
      const skirtTrim = make(new THREE.TorusGeometry(0.22, 0.006, 6, 28).rotateX(Math.PI / 2), glowMaterial(0xa455ff, 2.5));
      skirtTrim.position.y = -0.175;
      hips.add(skirtTrim);
    },
  });
}
