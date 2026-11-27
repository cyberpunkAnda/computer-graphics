import * as THREE from 'three';
import { damp } from '../animation/easing.js';
import { FOG_COLOR } from '../core/setup.js';

const FOG_COLOR_BASE = new THREE.Color(FOG_COLOR);
const BLOOD_FOG = new THREE.Color(0x2e0509);
const BASE_FOG_DENSITY = 0.022;
const JOLT_SECONDS = 0.75;
const MOON_CALM = new THREE.Color(1.3, 1.3, 1.3);
const MOON_BLOOD = new THREE.Color(2.6, 0.2, 0.15);
const RAIN_CALM = new THREE.Color(0x8fb8ff);
const RAIN_BLOOD = new THREE.Color(0xff3040);

/**
 * "Dread" is a 0..1 value that rises as cards are revealed. Every system that should look worse
 * as it rises is driven from here: fog, lights, moon, rain, the post-processing pass, the
 * fortune teller, the orb, the ritual circle and the sound. `jolt` is the scare on a reveal:
 * a blackout with flicker, a red flash and camera shake.
 */
export function createHorror({ scene, sky, lights, film, rain, teller, booth, ground, audio }) {
  const moonMaterial = sky.children[1].material;
  const shake = new THREE.Vector3();
  let dread = 0;
  let target = 0;
  let jolt = 0;

  return {
    shake,
    get dread() {
      return dread;
    },
    setTarget(value) {
      target = value;
    },
    jolt() {
      jolt = JOLT_SECONDS;
    },
    update(dt, elapsed) {
      dread += (target - dread) * damp(1.4, dt);

      // Blackout for the first part of the jolt, then a stuttering restore.
      let cut = 1;
      if (jolt > 0) {
        jolt = Math.max(jolt - dt, 0);
        cut = jolt > 0.5 ? 0 : Math.sin(jolt * 75) > -0.2 ? 1 : 0.12;
      }
      const flash = jolt > 0 ? Math.pow(jolt / JOLT_SECONDS, 2) : 0;
      const shakeAmount = flash * 0.05;
      shake.set(Math.sin(elapsed * 91) * shakeAmount, Math.sin(elapsed * 77) * shakeAmount, 0);

      lights.setState(dread, cut);
      scene.fog.color.copy(FOG_COLOR_BASE).lerp(BLOOD_FOG, dread * 0.85);
      scene.fog.density = BASE_FOG_DENSITY + dread * 0.016;
      moonMaterial.color.copy(MOON_CALM).lerp(MOON_BLOOD, dread);
      rain.object.material.color.copy(RAIN_CALM).lerp(RAIN_BLOOD, dread);
      film.uniforms.uDread.value = dread;
      film.uniforms.uFlash.value = flash;
      teller.setDread(dread);
      booth.setDread(dread);
      ground.setDread(dread);
      audio.setDread(dread);
    },
  };
}
