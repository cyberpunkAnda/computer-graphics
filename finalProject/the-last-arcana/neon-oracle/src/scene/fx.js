import * as THREE from 'three';
import { createPuffTexture } from './textures.js';

/**
 * Billboard smoke. Each sprite is born at an emitter, drifts and swells while fading in and out,
 * then respawns. Everything advances by delta time, so speed does not depend on frame rate.
 */
export class SmokeSystem {
  constructor(scene, texture, { emitters, colors, count, spread, size, life, rise, drift, opacity }) {
    this.cfg = { emitters, spread, size, life, rise, drift, opacity };
    this.items = Array.from({ length: count }, (_, i) => {
      const material = new THREE.SpriteMaterial({ map: texture, color: colors[i % colors.length], transparent: true, opacity: 0, depthWrite: false });
      const sprite = new THREE.Sprite(material);
      scene.add(sprite);
      const item = { sprite, origin: new THREE.Vector3(), velocity: new THREE.Vector3(), age: 0, life: 1, spin: 0, seed: Math.random() * 10 };
      this.respawn(item, true);
      return item;
    });
  }

  respawn(item, scatterAge) {
    const { emitters, spread, life, rise, drift } = this.cfg;
    const emitter = emitters[Math.floor(Math.random() * emitters.length)];
    const r = () => Math.random() - 0.5;
    item.origin.set(emitter.x + r() * spread, emitter.y + Math.random() * 0.3, emitter.z + r() * spread);
    item.velocity.set(r() * drift, rise * (0.6 + Math.random() * 0.8), r() * drift);
    item.life = life[0] + Math.random() * (life[1] - life[0]);
    item.age = scatterAge ? Math.random() * item.life : 0;
    item.spin = r() * 0.4;
  }

  update(dt, elapsed) {
    const { size, opacity } = this.cfg;
    for (const item of this.items) {
      item.age += dt;
      if (item.age >= item.life) this.respawn(item, false);
      const k = item.age / item.life;
      item.sprite.position.copy(item.origin).addScaledVector(item.velocity, item.age);
      item.sprite.position.x += Math.sin(elapsed * 0.4 + item.seed) * 0.35 * k;
      item.sprite.scale.setScalar(size[0] + (size[1] - size[0]) * k);
      item.sprite.material.opacity = opacity * Math.sin(Math.PI * k);
      item.sprite.material.rotation = item.spin * item.age;
    }
  }
}

/** Rain streaks falling inside a box around the plaza; each drop wraps to the top when it hits the ground. */
export function createRain() {
  const count = 2600;
  const area = 26;
  const top = 28;
  const positions = new Float32Array(count * 6);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * area * 2;
    const y = Math.random() * top;
    const z = (Math.random() - 0.5) * area * 2 - 3;
    positions.set([x, y, z, x, y + 0.55, z], i * 6);
    speeds[i] = 20 + Math.random() * 8;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const rain = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0x8fb8ff, transparent: true, opacity: 0.22, depthWrite: false }));
  rain.frustumCulled = false;

  return {
    object: rain,
    update(dt) {
      for (let i = 0; i < count; i++) {
        const k = i * 6;
        positions[k + 1] -= speeds[i] * dt;
        positions[k + 4] = positions[k + 1] + 0.55;
        if (positions[k + 1] < 0) {
          positions[k + 1] += top;
          positions[k + 4] = positions[k + 1] + 0.55;
        }
      }
      geometry.attributes.position.needsUpdate = true;
    },
  };
}

export function createSmoke(scene, boothVents, boothPosition) {
  const texture = createPuffTexture();
  const vents = new SmokeSystem(scene, texture, {
    emitters: boothVents,
    colors: [0x7a68c8, 0x68c88a, 0xa878c8],
    count: 46,
    spread: 0.3,
    size: [0.8, 3.6],
    life: [4, 7],
    rise: 0.55,
    drift: 0.25,
    opacity: 0.17,
  });
  // Incense haze hugging the counter, spilling forward over the ritual circle.
  const incense = new SmokeSystem(scene, texture, {
    emitters: [new THREE.Vector3(-1.6, 1.3, boothPosition.z + 1.2), new THREE.Vector3(1.8, 1.3, boothPosition.z + 1.2)],
    colors: [0x78c890, 0x9878c8],
    count: 18,
    spread: 0.2,
    size: [0.5, 2.0],
    life: [3, 5],
    rise: 0.3,
    drift: 0.3,
    opacity: 0.14,
  });
  // Low ground fog drifting around the whole plaza.
  const ground = new SmokeSystem(scene, texture, {
    emitters: [new THREE.Vector3(0, 0.5, -2)],
    colors: [0x4a3a88, 0x388868, 0x782858],
    count: 34,
    spread: 18,
    size: [6, 9],
    life: [9, 14],
    rise: 0.02,
    drift: 0.5,
    opacity: 0.1,
  });
  return {
    update(dt, elapsed) {
      vents.update(dt, elapsed);
      incense.update(dt, elapsed);
      ground.update(dt, elapsed);
    },
  };
}
