import * as THREE from 'three';

// Big, distant point lights that wash the towers in neon colour. Intensity is in candela and
// light falls off with the square of the distance, so far-away lights need large values.
const NEON_FILLS = [
  { color: 0xff2e93, intensity: 900, position: [-17, 14, -12] },
  { color: 0x19e3ff, intensity: 550, position: [17, 12, 6] },
  { color: 0xa455ff, intensity: 320, position: [2, 14, 18] },
];

/**
 * Light rig, three types so far:
 * - hemisphere: soft sky/ground fill so the shadows are not pure black;
 * - directional: the cold "moon" that casts shadows;
 * - point: coloured neon fills that give the city its cyberpunk glow.
 * A spot light for the booth comes in the lighting stage.
 */
export function createLights(scene) {
  scene.add(new THREE.HemisphereLight(0x5a4aa0, 0x120a1e, 0.75));

  const moon = new THREE.DirectionalLight(0x7f95ff, 1.1);
  moon.position.set(-14, 30, 8);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  // A directional light renders its shadow with an orthographic camera. Keep that box tight
  // around what must cast shadows, otherwise the shadow map's texels are spread over empty space.
  Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 5, far: 70 });
  moon.shadow.bias = -0.0004; // small offsets that prevent "shadow acne" (self-shadowing stripes)
  moon.shadow.normalBias = 0.04;
  scene.add(moon);

  for (const fill of NEON_FILLS) {
    const light = new THREE.PointLight(fill.color, fill.intensity, 50, 2); // distance 50, decay 2
    light.position.set(...fill.position);
    scene.add(light);
  }
}
