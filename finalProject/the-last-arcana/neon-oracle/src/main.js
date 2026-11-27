import * as THREE from 'three';
import { createCamera, createComposer, createControls, createRenderer, handleResize } from './core/setup.js';
import { createEnvironmentMap, createFog, createSky } from './scene/environment.js';
import { createLights } from './scene/lights.js';
import { createGround } from './scene/ground.js';
import { createCity } from './scene/city.js';
import { createBooth } from './scene/booth.js';
import { createFortuneTeller } from './scene/fortuneTeller.js';
import { createGirl, createGuy } from './scene/humans.js';
import { createProps } from './scene/props.js';
import { createRain, createSmoke } from './scene/fx.js';
import { createCards } from './scene/cards.js';
import { createHorror } from './scene/horror.js';
import { createPicker } from './interaction/picker.js';
import { createAudio } from './audio/audio.js';
import { easeOutCubic, smoothstep } from './animation/easing.js';

const BOOTH_POSITION = new THREE.Vector3(0, 0, -5);
const WALK_SECONDS = 7;
const MAX_FRAME_DELTA = 0.1; // a tab that was in the background must not produce one giant time step

const renderer = createRenderer();
const scene = new THREE.Scene();
const camera = createCamera();
const controls = createControls(camera, renderer.domElement);
const { composer, film } = createComposer(renderer, scene, camera);
handleResize(renderer, composer, camera);

scene.fog = createFog();
scene.environment = createEnvironmentMap(renderer);
scene.environmentIntensity = 0.6;
const sky = createSky();
scene.add(sky);

const ground = createGround(renderer);
const city = createCity();
const booth = createBooth(BOOTH_POSITION);
const lights = createLights(scene, booth.group.position);
const props = createProps(BOOTH_POSITION);
const smoke = createSmoke(scene, booth.ventPositions, BOOTH_POSITION);
const rain = createRain();
scene.add(ground.group, city.group, booth.group, props, rain.object);

// The fortune teller sits behind the counter; her hands hover either side of the orb.
const teller = createFortuneTeller(new THREE.Vector3(0, 1.45, 1.05));
teller.group.position.set(0, 0, 0.1);
booth.group.add(teller.group);

// The two visitors walk in from the street and stop in front of the booth.
const guy = createGuy();
const girl = createGirl();
// They stop either side of the card fan so the cards stay in clear view.
const visitors = [
  { character: guy, x: -1.75, stopZ: -1.55 },
  { character: girl, x: 1.65, stopZ: -1.45 },
];
const START_Z = 7;
for (const v of visitors) {
  v.character.group.rotation.y = Math.PI; // models face +z; the booth is toward -z
  v.character.group.position.set(v.x, 0, START_Z);
  scene.add(v.character.group);
}

const audio = createAudio();
const omen = document.getElementById('omen');
const showOmen = (html) => {
  omen.classList.remove('show');
  if (!html) return;
  omen.innerHTML = html;
  void omen.offsetWidth; // restart the CSS animation
  omen.classList.add('show');
};

const cards = createCards(renderer, booth.group, new THREE.Vector3(0, 1.43, 1.15), (card) => {
  const info = cards.info(card);
  audio.stinger();
  horror.jolt();
  horror.setTarget(cards.revealedCount / 3);
  showOmen(
    cards.revealedCount === 3
      ? `<span>${info.slot}</span> <b>${info.name}</b><br>${info.omen}<br><em>THE SPREAD IS CLOSED. IT HAS SEEN YOU.</em>`
      : `<span>${info.slot}</span> <b>${info.name}</b><br>${info.omen}`,
  );
});
const horror = createHorror({ scene, sky, lights, film, rain, teller, booth, ground, audio });

let hoveredCard = null;
const picker = createPicker({
  camera,
  domElement: renderer.domElement,
  getTargets: () => cards.pickables,
  onHover(object) {
    const card = object?.userData.card ?? null;
    if (card === hoveredCard) return;
    hoveredCard = card;
    cards.setHover(card);
    renderer.domElement.style.cursor = card && !card.revealed ? 'pointer' : '';
    if (card && !card.revealed) audio.whisper();
  },
  onClick(object) {
    audio.unlock();
    if (cards.reveal(object.userData.card)) audio.whisper();
  },
});

function resetReading() {
  cards.deal();
  horror.setTarget(0);
  showOmen('');
}

let elapsed = 0;
let walkTime = 0;

const eyeLocal = new THREE.Vector3();
function tick(dt) {
  elapsed += dt;
  walkTime = Math.min(walkTime + dt, WALK_SECONDS);

  const progress = walkTime / WALK_SECONDS;
  const walking = smoothstep(0, 0.08, progress) * (1 - smoothstep(0.88, 1, progress));
  for (const v of visitors) {
    v.character.group.position.z = THREE.MathUtils.lerp(START_Z, v.stopZ, easeOutCubic(progress));
    v.character.update(elapsed + v.x, walking);
  }

  cards.update(dt, elapsed, horror.dread);
  horror.update(dt, elapsed);
  teller.update(elapsed, dt, camera.position);
  booth.update(elapsed);
  eyeLocal.copy(camera.position);
  booth.group.worldToLocal(eyeLocal).sub(new THREE.Vector3(0, 6.5, 3.05)).normalize();
  booth.lookEye(eyeLocal, 1);
  lights.update(elapsed);
  city.update(elapsed);
  ground.update(elapsed);
  smoke.update(dt, elapsed);
  rain.update(dt);
  film.uniforms.uTime.value = elapsed;
}

function draw() {
  controls.update();
  // Camera shake is applied only for the render, so it never accumulates in the orbit state.
  camera.position.add(horror.shake);
  composer.render();
  camera.position.sub(horror.shake);
}

const timer = new THREE.Timer();
timer.connect(document);
renderer.setAnimationLoop((timestamp) => {
  timer.update(timestamp);
  tick(Math.min(timer.getDelta(), MAX_FRAME_DELTA));
  picker.update();
  draw();
});

window.addEventListener('pointerdown', () => audio.unlock());
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'a') controls.autoRotate = !controls.autoRotate;
  if (key === 'r') resetReading();
});

if (import.meta.env.DEV) {
  const { installShotHelper } = await import('./dev/shot.js');
  installShotHelper({
    scene,
    renderer,
    composer,
    camera,
    controls,
    tick,
    draw,
    extras: {
      /** Flip card `i` and wait for the flip to finish. */
      reveal(i) {
        cards.reveal(cards.pickables[i * 2].userData.card);
      },
      hover(i) {
        cards.setHover(i === null ? null : cards.pickables[i * 2].userData.card);
      },
    },
    skipIntro: () => {
      walkTime = WALK_SECONDS;
    },
  });
}
