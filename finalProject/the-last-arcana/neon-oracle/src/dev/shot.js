// Dev-only: renders a still at a chosen camera pose and saves it through the Vite middleware.
export function installShotHelper({ scene, renderer, composer, camera, controls, tick, draw, skipIntro, extras }) {
  window.__cg = {
    ...extras,
    skipIntro,
    scene,
    camera,
    renderer,
    composer,
    /** Bypass post-processing to tell scene problems from composer problems. */
    direct() {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png').length;
    },
    /** Advance the simulation without drawing (lets smoke fill the air and the head turn). */
    settle(seconds) {
      for (let t = 0; t < seconds; t += 0.05) tick(0.05);
    },
    async shot(name, position, target, { width = 1600, height = 900, fov = 58, settleSeconds = 2 } = {}) {
      const prev = { w: window.innerWidth, h: window.innerHeight, fov: camera.fov };
      renderer.setSize(width, height);
      composer.setSize(width, height);
      camera.aspect = width / height;
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.position.set(...position);
      controls.target.set(...target);
      controls.update();
      for (let t = 0; t < settleSeconds; t += 0.05) tick(0.05); // head converges on the new camera
      draw();
      const dataUrl = renderer.domElement.toDataURL('image/png');
      await fetch(`/__shot?name=${name}`, { method: 'POST', body: dataUrl });
      renderer.setSize(prev.w, prev.h);
      composer.setSize(prev.w, prev.h);
      camera.aspect = prev.w / prev.h;
      camera.fov = prev.fov;
      camera.updateProjectionMatrix();
      return `${name} saved`;
    },
  };
}
