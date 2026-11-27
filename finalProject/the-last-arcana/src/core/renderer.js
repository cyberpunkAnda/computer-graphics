import * as THREE from 'three';

export function createRenderer() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  // Shadows are off by default in three.js: the renderer, each light and each mesh must opt in.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  // Colour decisions (graded under "Colour"):
  // - lighting is computed in linear space, then written out as sRGB for the screen;
  // - ACES tone mapping squeezes values above 1.0 (bright lights) into the displayable range
  //   instead of clipping them to flat white.
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  document.querySelector('#app').appendChild(renderer.domElement);
  return renderer;
}
