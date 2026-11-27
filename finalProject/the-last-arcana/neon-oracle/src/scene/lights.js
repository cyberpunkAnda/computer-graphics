import * as THREE from 'three';

/**
 * Light rig. Four light types: hemisphere (fills the shadows), directional (cold moonlight,
 * the only one that shadows the whole plaza), spot (the sick green lamp over the booth),
 * and point lights for the neon. `update` makes the neon points flicker.
 */
export function createLights(scene, boothPosition) {
  const hemisphere = new THREE.HemisphereLight(0x5a4aa0, 0x120a1e, 0.75);
  const red = new THREE.Color(0xff1020);
  const lampCalm = new THREE.Color(0x9dff7a);
  let dread = 0;
  let cut = 1; // 1 = normal, 0 = blackout
  scene.add(hemisphere);

  const moon = new THREE.DirectionalLight(0x7f95ff, 0.9);
  moon.position.set(-14, 30, 8);
  moon.target.position.set(0, 0, -3);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  // The shadow camera must wrap the plaza tightly or the 2048 texels get spread too thin.
  Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 5, far: 70 });
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.04;
  scene.add(moon, moon.target);

  const lamp = new THREE.SpotLight(0x9dff7a, 28, 20, 0.62, 0.85, 2);
  lamp.position.set(boothPosition.x, 3.6 + boothPosition.y, boothPosition.z + 2.4);
  lamp.target.position.set(boothPosition.x, 0, boothPosition.z + 6);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.0003;
  lamp.shadow.normalBias = 0.03;
  scene.add(lamp, lamp.target);

  const points = [
    { color: 0xff2e93, intensity: 130, distance: 22, pos: [-7, 4.5, -1], flicker: 0.1 },
    { color: 0x19e3ff, intensity: 110, distance: 22, pos: [7, 4, 1], flicker: 0.05 },
    { color: 0xa455ff, intensity: 38, distance: 12, pos: [0, 2.9, boothPosition.z + 0.2], flicker: 0.25 },
    { color: 0x7dff4a, intensity: 6, distance: 3.5, pos: [0, 1.7, boothPosition.z + 1.15], flicker: 0.5 },
    { color: 0xff2e93, intensity: 900, distance: 50, pos: [-17, 14, -12], flicker: 0.04 },
    { color: 0x19e3ff, intensity: 550, distance: 50, pos: [17, 12, 6], flicker: 0.04 },
    { color: 0xa455ff, intensity: 320, distance: 50, pos: [2, 14, 18], flicker: 0.04 },
  ].map((cfg, i) => {
    const light = new THREE.PointLight(cfg.color, cfg.intensity, cfg.distance, 2);
    light.position.set(...cfg.pos);
    scene.add(light);
    return { light, base: cfg.intensity, baseColor: new THREE.Color(cfg.color), flicker: cfg.flicker, phase: i * 1.7 };
  });

  return {
    lamp,
    /** Dread tints the rig red and makes it flicker harder; `cutFactor` is the blackout multiplier. */
    setState(dreadValue, cutFactor) {
      dread = dreadValue;
      cut = cutFactor;
    },
    update(elapsed) {
      hemisphere.intensity = 0.75 * (1 - 0.55 * dread) * (0.3 + 0.7 * cut);
      lamp.color.copy(lampCalm).lerp(red, dread * 0.85);
      lamp.intensity = 28 * cut;
      for (const p of points) {
        // Two incommensurate sines plus a sharp dropout give an unstable, faulty-wiring flicker.
        const wobble = Math.sin(elapsed * 13 + p.phase) * Math.sin(elapsed * 5.3 + p.phase * 2);
        const dropout = Math.sin(elapsed * 0.7 + p.phase) > 0.97 ? 0.15 : 1;
        const flicker = Math.min(p.flicker * (1 + dread * 3), 1);
        p.light.color.copy(p.baseColor).lerp(red, dread * 0.75);
        p.light.intensity = p.base * dropout * cut * (1 - flicker * 0.5 + flicker * 0.5 * wobble);
      }
    },
  };
}
