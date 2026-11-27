import * as THREE from 'three';
import { createAsphaltTextures, createRitualTexture, PALETTE } from './textures.js';

const GROUND_RADIUS = 70;
const TILE_SIZE = 4; // metres covered by one repeat of the asphalt texture

export function createGround(renderer) {
  const group = new THREE.Group();

  const textures = createAsphaltTextures(renderer, (GROUND_RADIUS * 2) / TILE_SIZE);
  const asphalt = new THREE.Mesh(
    new THREE.CircleGeometry(GROUND_RADIUS, 64).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      ...textures,
      metalness: 0.15,
      normalScale: new THREE.Vector2(0.9, 0.9),
      envMapIntensity: 0.9,
    }),
  );
  asphalt.receiveShadow = true;
  group.add(asphalt);

  // Glowing ritual circle under the visitors' feet. Additive blending so it reads as light, not paint.
  const ritualMaterial = new THREE.MeshBasicMaterial({
    map: createRitualTexture(PALETTE.green),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.75,
  });
  const ritual = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), ritualMaterial);
  ritual.position.set(0, 0.02, -1.2);
  group.add(ritual);

  return {
    group,
    setDread(dread) {
      ritualMaterial.color.setRGB(1 + 3 * dread, 1 - 0.9 * dread, 1 - 0.9 * dread);
    },
    update(elapsed) {
      ritual.rotation.y = elapsed * 0.05;
      ritualMaterial.opacity = 0.6 + 0.15 * Math.sin(elapsed * 1.3);
    },
  };
}
