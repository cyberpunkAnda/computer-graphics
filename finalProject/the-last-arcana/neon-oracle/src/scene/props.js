import * as THREE from 'three';
import { createNeonTexture, mulberry32, PALETTE } from './textures.js';

/** Street clutter that frames the booth: a glowing vending machine, barrels, crates and a trash heap. */
export function createProps(boothPosition) {
  const group = new THREE.Group();
  const rand = mulberry32(77);
  const steel = new THREE.MeshStandardMaterial({ color: 0x1c1a26, roughness: 0.4, metalness: 0.8 });
  const crateMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.85 });
  const bagMaterial = new THREE.MeshStandardMaterial({ color: 0x07070b, roughness: 0.35, metalness: 0.2 });
  const shadowed = (mesh) => {
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };

  // Vending machine to the right of the booth.
  const vending = new THREE.Group();
  vending.position.set(boothPosition.x + 5.4, 0, boothPosition.z + 0.8);
  vending.rotation.y = -0.35;
  const cabinet = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.8), steel));
  cabinet.position.y = 1.05;
  vending.add(cabinet);
  const panelMaterial = new THREE.MeshBasicMaterial({ map: createNeonTexture(['SODA', '¥ 3'], { color: PALETTE.cyan, w: 256, h: 512 }), transparent: true, toneMapped: false });
  panelMaterial.color.setScalar(1.6);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.6), panelMaterial);
  panel.position.set(0, 1.15, 0.41);
  vending.add(panel);
  group.add(vending);

  // Barrels with a toxic-green band.
  const band = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x7dff4a, emissiveIntensity: 1.5 });
  [[-5.4, 1.1], [-6.2, 0.2], [-5.6, -0.7]].forEach(([dx, dz]) => {
    const barrel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 16), steel));
    barrel.position.set(boothPosition.x + dx, 0.475, boothPosition.z + dz);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.07, 16), band);
    stripe.position.copy(barrel.position).setY(0.65);
    group.add(barrel, stripe);
  });

  // Crates and trash bags.
  [[-4.6, 2.6, 0.8, 0.3], [-5.2, 2.7, 0.55, 1.1], [4.4, 3.3, 0.7, 0.6]].forEach(([dx, dz, size, rot]) => {
    const crate = shadowed(new THREE.Mesh(new THREE.BoxGeometry(size, size, size), crateMaterial));
    crate.position.set(boothPosition.x + dx, size / 2, boothPosition.z + dz);
    crate.rotation.y = rot;
    group.add(crate);
  });
  for (let i = 0; i < 9; i++) {
    const bag = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.28 + rand() * 0.14, 10, 8), bagMaterial));
    bag.scale.y = 0.75;
    bag.position.set(boothPosition.x - 4.2 - rand() * 1.4, 0.2 + rand() * 0.15, boothPosition.z + 2.8 + rand() * 1.2);
    group.add(bag);
  }

  return group;
}
