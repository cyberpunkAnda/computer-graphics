import * as THREE from 'three';
import { damp } from '../animation/easing.js';

const UP = new THREE.Vector3(0, 1, 0);

const skin = new THREE.MeshStandardMaterial({ color: 0x8d9a8a, roughness: 0.6, emissive: 0x0a1a0e, emissiveIntensity: 0.4 });
const cloth = new THREE.MeshStandardMaterial({ color: 0x140b22, roughness: 0.95, side: THREE.DoubleSide });
const hairMaterial = new THREE.MeshStandardMaterial({ color: 0x050308, roughness: 0.9 });
const eyeBlack = new THREE.MeshStandardMaterial({ color: 0x010102, roughness: 0.06, metalness: 0.9 });
const glow = (hex, intensity = 6) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: hex, emissiveIntensity: intensity });

function mesh(geometry, material, castShadow = true) {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = castShadow;
  return m;
}

/** Stretches a unit-height cylinder between two points. */
function placeSegment(segment, a, b) {
  const dir = new THREE.Vector3().subVectors(b, a);
  segment.position.copy(a).addScaledVector(dir, 0.5);
  segment.scale.set(1, dir.length(), 1);
  segment.quaternion.setFromUnitVectors(UP, dir.normalize());
}

/** Two-bone IK by the law of cosines: where does the elbow go for shoulder S, hand H? */
function solveElbow(shoulder, hand, upperLen, lowerLen, pole) {
  const toHand = hand.clone().sub(shoulder);
  const dist = Math.min(toHand.length(), upperLen + lowerLen - 0.001);
  const dir = toHand.normalize();
  const along = (upperLen * upperLen - lowerLen * lowerLen + dist * dist) / (2 * dist);
  const height = Math.sqrt(Math.max(upperLen * upperLen - along * along, 0));
  const perpendicular = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return shoulder.clone().addScaledVector(dir, along).addScaledVector(perpendicular, height);
}

/** A hand with five over-long, double-jointed fingers. */
function createHand(side) {
  const hand = new THREE.Group();
  hand.add(mesh(new THREE.BoxGeometry(0.075, 0.016, 0.085), skin));
  const fingers = [];
  for (let i = 0; i < 5; i++) {
    const splay = (i - 2) * 0.2 * side;
    const root = new THREE.Group();
    root.position.set((i - 2) * 0.016, 0, 0.04);
    root.rotation.y = splay;
    const lengths = i === 0 ? [0.07, 0.08] : [0.1, 0.12];
    const first = mesh(new THREE.CylinderGeometry(0.0055, 0.007, lengths[0], 6).rotateX(Math.PI / 2).translate(0, 0, lengths[0] / 2), skin);
    const joint = new THREE.Group();
    joint.position.z = lengths[0];
    joint.add(mesh(new THREE.CylinderGeometry(0.004, 0.0055, lengths[1], 6).rotateX(Math.PI / 2).translate(0, 0, lengths[1] / 2), skin));
    root.add(first, joint);
    hand.add(root);
    fingers.push({ root, joint, phase: i * 0.9 + (side > 0 ? 0 : 2) });
  }
  return { hand, fingers };
}

/**
 * Madame Vesper. Wrong on purpose: an over-long neck, mismatched jet-black eyes that never blink,
 * a third eye, a grin that reaches too far, and arms with an extra bend. The head tracks the camera.
 * The group origin is the stool position at floor level, facing +z.
 */
export function createFortuneTeller(handTarget) {
  const root = new THREE.Group();

  // Robe leans over the orb. The pivot is at the floor so the hem stays put.
  const body = new THREE.Group();
  body.rotation.x = 0.2;
  root.add(body);
  const profile = [[0.62, 0], [0.55, 0.35], [0.4, 0.8], [0.3, 1.1], [0.35, 1.28], [0.2, 1.45], [0.06, 1.52]].map(([r, y]) => new THREE.Vector2(r, y));
  const robe = mesh(new THREE.LatheGeometry(profile, 28), cloth);
  robe.position.y = 0.0;
  body.add(robe);
  const hem = mesh(new THREE.TorusGeometry(0.6, 0.012, 6, 40).rotateX(Math.PI / 2), glow(0x7dff4a, 1.2), false);
  hem.position.y = 0.04;
  body.add(hem);

  const neck = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.36, 10), skin);
  neck.position.set(0, 1.62, 0.04);
  body.add(neck);

  // --- Head ---
  const head = new THREE.Group();
  head.position.set(0, 1.9, 0.07);
  body.add(head);
  const skull = mesh(new THREE.SphereGeometry(1, 28, 20), skin);
  skull.scale.set(0.16, 0.25, 0.18);
  head.add(skull);

  // Hood: a sphere with a wedge cut out of the front so the face shows.
  const hood = mesh(new THREE.SphereGeometry(1, 28, 20, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9), cloth);
  hood.scale.set(0.3, 0.38, 0.31);
  hood.position.set(0, 0.03, -0.05);
  head.add(hood);

  // Eyes: huge, mismatched, never blinking. Their pupils turn red as dread rises.
  const pupilMaterials = [];
  const pupilCalm = new THREE.Color(0x9dff7a);
  const pupilBlood = new THREE.Color(0xff1020);
  const eyes = [
    { x: 0.078, scale: [0.056, 0.082, 0.032] },
    { x: -0.078, scale: [0.045, 0.062, 0.03] },
  ];
  const socketMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });
  for (const e of eyes) {
    // Dark sunken socket behind each eye makes the face look hollow.
    const socket = mesh(new THREE.SphereGeometry(1, 16, 12), socketMaterial, false);
    socket.scale.set(e.scale[0] * 1.45, e.scale[1] * 1.3, 0.03);
    socket.position.set(e.x, 0.035, 0.135);
    head.add(socket);
    const eye = mesh(new THREE.SphereGeometry(1, 20, 14), eyeBlack, false);
    eye.scale.set(...e.scale);
    eye.position.set(e.x, 0.035, 0.148);
    head.add(eye);
    const pupilMaterial = glow(0x9dff7a, 3.5);
    pupilMaterials.push(pupilMaterial);
    const pupil = mesh(new THREE.SphereGeometry(0.009, 8, 8), pupilMaterial, false);
    pupil.position.set(e.x, 0.035, 0.148 + e.scale[2] * 0.95);
    head.add(pupil);
  }
  const thirdEye = mesh(new THREE.SphereGeometry(1, 14, 10), eyeBlack, false);
  thirdEye.scale.set(0.02, 0.034, 0.015);
  thirdEye.position.set(0, 0.15, 0.142);
  head.add(thirdEye);
  const thirdPupil = mesh(new THREE.SphereGeometry(0.007, 8, 8), glow(0x19e3ff, 4), false);
  thirdPupil.position.set(0, 0.15, 0.155);
  head.add(thirdPupil);

  // Cyber implant ring around the smaller eye.
  const ring = mesh(new THREE.TorusGeometry(0.06, 0.004, 6, 24), glow(0x19e3ff, 5), false);
  ring.position.set(-0.078, 0.035, 0.133);
  head.add(ring);

  // Grin: a dark curve that wraps too far round the face, lined with tiny teeth.
  const surfaceZ = (x, y) => 0.18 * Math.sqrt(Math.max(1 - (x / 0.16) ** 2 - (y / 0.25) ** 2, 0.05));
  const grinPoints = [];
  for (let i = 0; i <= 24; i++) {
    const t = (i / 24) * 2 - 1;
    const x = 0.15 * t;
    const y = -0.14 + 0.12 * t * t;
    grinPoints.push(new THREE.Vector3(x, y, surfaceZ(x, y) + 0.003));
  }
  const grinCurve = new THREE.CatmullRomCurve3(grinPoints);
  head.add(mesh(new THREE.TubeGeometry(grinCurve, 40, 0.0065, 6), new THREE.MeshStandardMaterial({ color: 0x2a0008, roughness: 0.4 }), false));
  const toothMaterial = new THREE.MeshStandardMaterial({ color: 0xe9e6cc, roughness: 0.3, emissive: 0x303020 });
  for (let i = 0; i < 32; i++) {
    const p = grinCurve.getPointAt((i + 0.5) / 32);
    const tooth = mesh(new THREE.BoxGeometry(0.0055, 0.022, 0.005), toothMaterial, false);
    tooth.position.set(p.x, p.y - 0.01, p.z);
    head.add(tooth);
  }
  const nose = mesh(new THREE.ConeGeometry(0.014, 0.045, 6), skin, false);
  nose.position.set(0, -0.045, surfaceZ(0, -0.045) + 0.012);
  nose.rotation.x = Math.PI / 2;
  head.add(nose);

  // Long straggly hair hanging out of the hood.
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const strand = mesh(new THREE.CylinderGeometry(0.003, 0.0015, 0.7 + (i % 5) * 0.05, 4), hairMaterial, false);
    strand.position.set(side * (0.17 + (i % 4) * 0.012), -0.4, 0.02 + (i % 3) * 0.025);
    strand.rotation.z = side * 0.04;
    head.add(strand);
  }

  // --- Arms (two-bone IK recomputed each frame so the hands can drift) ---
  const arms = [1, -1].map((side) => {
    const upper = mesh(new THREE.CylinderGeometry(0.03, 0.026, 1, 8), cloth);
    const lower = mesh(new THREE.CylinderGeometry(0.025, 0.02, 1, 8), skin);
    const { hand, fingers } = createHand(side);
    root.add(upper, lower, hand);
    return { side, upper, lower, hand, fingers, shoulder: new THREE.Vector3(side * 0.26, 1.5, 0.3), lengths: [0.7, 0.72] };
  });

  // Head tracking state (yaw/pitch relative to the leaning body).
  let dread = 0;
  let yaw = 0;
  let pitch = 0;
  const scratch = new THREE.Vector3();

  return {
    group: root,
    setDread(value) {
      dread = value;
      for (const material of pupilMaterials) {
        material.emissive.copy(pupilCalm).lerp(pupilBlood, value);
        material.emissiveIntensity = 3.5 + value * 6;
      }
    },
    update(elapsed, dt, cameraPosition) {
      body.rotation.x = 0.2 + dread * 0.16 + dread * 0.012 * Math.sin(elapsed * 14);
      body.scale.y = 1 + 0.006 * Math.sin(elapsed * 1.3);

      // Aim at the camera, but only within a human-ish (almost) range; ease towards it exponentially.
      head.parent.worldToLocal(scratch.copy(cameraPosition));
      scratch.sub(head.position);
      const targetYaw = THREE.MathUtils.clamp(Math.atan2(scratch.x, scratch.z), -1.1, 1.1);
      const targetPitch = THREE.MathUtils.clamp(-Math.atan2(scratch.y, Math.hypot(scratch.x, scratch.z)), -0.5, 0.55);
      yaw += (targetYaw - yaw) * damp(2.2, dt);
      pitch += (targetPitch - pitch) * damp(2.2, dt);
      // Past half dread her head twitches in sudden jerks.
      const twitch = dread > 0.5 && Math.sin(elapsed * 37) * Math.sin(elapsed * 5.3) > 0.7 ? 0.14 * dread : 0;
      head.rotation.set(pitch, yaw, 0.1 * Math.sin(elapsed * 0.35) + 0.22 + twitch, 'YXZ');

      arms.forEach((arm, i) => {
        const phase = elapsed * 0.9 + i * 2.1;
        const hand = new THREE.Vector3(
          handTarget.x + arm.side * 0.3 + 0.04 * Math.sin(phase),
          handTarget.y + 0.04 * Math.sin(phase * 1.3),
          handTarget.z + 0.03 * Math.cos(phase),
        );
        const elbow = solveElbow(arm.shoulder, hand, arm.lengths[0], arm.lengths[1], new THREE.Vector3(arm.side * 0.5, -1, -0.2));
        placeSegment(arm.upper, arm.shoulder, elbow);
        placeSegment(arm.lower, elbow, hand);
        arm.hand.position.copy(hand);
        arm.hand.rotation.set(0.12, -arm.side * 0.25, arm.side * 0.1);
        for (const f of arm.fingers) {
          const curl = 0.5 + 0.22 * Math.sin(elapsed * 1.7 * (1 + dread * 3) + f.phase);
          f.root.rotation.x = curl;
          f.joint.rotation.x = curl * 1.3;
        }
      });
    },
  };
}
