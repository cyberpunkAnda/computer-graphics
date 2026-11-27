import * as THREE from 'three';
import { FOG_COLOR } from '../core/setup.js';
import { createMoonTexture, createSkyTexture } from './textures.js';

/**
 * Reflection environment, built procedurally: a dark dome with a few very bright coloured panels.
 * PMREMGenerator pre-filters it so rough materials get blurry reflections and smooth ones sharp.
 */
export function createEnvironmentMap(renderer) {
  const envScene = new THREE.Scene();
  envScene.add(
    new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: 0x0a0716, side: THREE.BackSide })),
  );
  const panels = [
    { color: 0xff2e93, pos: [-20, 10, -10], size: [10, 14] },
    { color: 0x19e3ff, pos: [18, 8, 6], size: [10, 12] },
    { color: 0x7dff4a, pos: [0, 12, -24], size: [14, 6] },
    { color: 0xa455ff, pos: [8, 18, 20], size: [16, 6] },
    { color: 0xffb347, pos: [-16, 6, 18], size: [6, 10] },
  ];
  for (const p of panels) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...p.size), new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).multiplyScalar(3.5), side: THREE.DoubleSide }));
    mesh.position.set(...p.pos);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return target.texture;
}

/** Gradient sky dome plus a sickly green moon. Both ignore fog and tone mapping. */
export function createSky() {
  const group = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(120, 32, 16),
    new THREE.MeshBasicMaterial({ map: createSkyTexture(), side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  dome.renderOrder = -2;
  group.add(dome);

  const moonMaterial = new THREE.SpriteMaterial({ map: createMoonTexture(), fog: false, toneMapped: false, color: new THREE.Color(1.3, 1.3, 1.3) });
  const moon = new THREE.Sprite(moonMaterial);
  moon.scale.setScalar(26);
  moon.position.set(-38, 62, -88);
  group.add(moon);
  return group;
}

export function createFog() {
  return new THREE.FogExp2(FOG_COLOR, 0.022);
}
