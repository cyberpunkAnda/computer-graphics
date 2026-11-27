import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createCamera() {
  const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 250);
  camera.position.set(0, 2.5, 11);
  return camera;
}

export function createControls(camera, domElement) {
  const controls = new OrbitControls(camera, domElement);
  // Orbiting around a point above the plaza lets you circle 360 degrees and look up at the towers.
  controls.target.set(0, 7, -2);
  controls.enableDamping = true; // smooth stop after a drag; needs controls.update() every frame
  controls.minDistance = 3;
  controls.maxDistance = 16; // stay inside the ring of towers
  controls.maxPolarAngle = Math.PI * 0.62; // allow dropping below the target, but never under the ground
  return controls;
}

/** Keeps the canvas and the projection correct when the window changes size. */
export function handleResize(renderer, camera) {
  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  });
}
