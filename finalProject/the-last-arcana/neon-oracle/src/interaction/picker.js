import * as THREE from 'three';

const DRAG_THRESHOLD_PX = 6; // a press that moves further than this is an orbit drag, not a click

/**
 * Raycaster picking. The mouse position is converted to normalised device coordinates (-1..1,
 * y flipped) and cast through the camera every frame, so hover also reacts when the camera moves.
 * `intersectObjects` returns hits sorted by distance, so the first one is the closest object.
 */
export function createPicker({ camera, domElement, getTargets, onHover, onClick }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(2, 2); // off-screen until the mouse first moves
  let pressStart = null;
  let hovered = null;

  const setPointer = (event) => {
    const rect = domElement.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  };
  const cast = () => {
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(getTargets(), false)[0] ?? null;
  };

  domElement.addEventListener('pointermove', setPointer);
  domElement.addEventListener('pointerleave', () => pointer.set(2, 2));
  domElement.addEventListener('pointerdown', (event) => {
    pressStart = { x: event.clientX, y: event.clientY };
  });
  domElement.addEventListener('pointerup', (event) => {
    const moved = pressStart ? Math.hypot(event.clientX - pressStart.x, event.clientY - pressStart.y) : Infinity;
    pressStart = null;
    if (moved > DRAG_THRESHOLD_PX) return;
    setPointer(event);
    const hit = cast();
    if (hit) onClick(hit.object);
  });

  return {
    update() {
      const object = cast()?.object ?? null;
      if (object === hovered) return;
      hovered = object;
      onHover(object);
    },
  };
}
