import './style.css';
import * as THREE from 'three';
import { createRenderer } from './core/renderer.js';
import { createCamera, createControls, handleResize } from './core/camera.js';
import { createLights } from './scene/lights.js';
import { createGround } from './scene/ground.js';
import { createCity } from './scene/city.js';

// The fog fades distant towers into this colour; the background matches so there is no visible edge.
const NIGHT = 0x1a0d2e;
const FOG_DENSITY = 0.02;
// A tab that was in the background can report a huge time step on return; clamp it so
// animation does not jump.
const MAX_FRAME_DELTA = 0.1;

const renderer = createRenderer();
const camera = createCamera();
const controls = createControls(camera, renderer.domElement);
handleResize(renderer, camera);

const scene = new THREE.Scene();
scene.background = new THREE.Color(NIGHT);
scene.fog = new THREE.FogExp2(NIGHT, FOG_DENSITY);

createLights(scene);
const city = createCity();
scene.add(createGround(), city.group);

// THREE.Timer gives frame-rate independent time and pauses correctly when the tab is hidden.
const timer = new THREE.Timer();
timer.connect(document);
let elapsed = 0;

renderer.setAnimationLoop((timestamp) => {
  timer.update(timestamp);
  const delta = Math.min(timer.getDelta(), MAX_FRAME_DELTA);
  elapsed += delta;

  city.update(elapsed);
  controls.update(delta);
  renderer.render(scene, camera);
});
