import * as THREE from 'three';

// Large enough to reach under the outer ring of towers.
const GROUND_RADIUS = 60;

export function createGround() {
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(GROUND_RADIUS, 64).rotateX(-Math.PI / 2), // CircleGeometry is vertical by default
    new THREE.MeshStandardMaterial({ color: 0x2c2a3c, roughness: 0.85, metalness: 0.1 }),
  );
  ground.receiveShadow = true;
  return ground;
}
