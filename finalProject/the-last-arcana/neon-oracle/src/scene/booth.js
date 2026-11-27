import * as THREE from 'three';
import orbVert from '../shaders/orb.vert?raw';
import orbFrag from '../shaders/orb.frag?raw';
import beamVert from '../shaders/beam.vert?raw';
import beamFrag from '../shaders/beam.frag?raw';
import { createEyeTexture, createNeonTexture, createTalismanTexture, mulberry32, PALETTE } from './textures.js';

const FLOOR_Y = 0.25; // the booth stands on a low platform
const BLOOD = new THREE.Color(0xff1020);
const BLOOD_DARK = new THREE.Color(0x6a0010);

/** Emissive material for neon tubes: black base so only the glow shows. */
export function neonMaterial(hex, intensity = 2.2) {
  return new THREE.MeshStandardMaterial({ color: 0x000000, emissive: hex, emissiveIntensity: intensity, roughness: 0.4 });
}

/** A neon tube between two points (cylinders are built along Y, then oriented). */
function neonTube(a, b, material, radius = 0.035) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, dir.length(), 8), material);
  tube.position.copy(a).addScaledVector(dir, 0.5);
  tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return tube;
}

/**
 * The fortune teller's shop: a steel kiosk with a bead curtain, hanging lanterns and talismans,
 * jars with eyeballs, neon, a giant watching eye and a boiling crystal orb (custom ShaderMaterial).
 * Returns the group, the world positions of smoke vents, the orb position and `update`.
 */
export function createBooth(position) {
  const group = new THREE.Group();
  group.position.copy(position).setY(FLOOR_Y);
  const rand = mulberry32(31);

  const steel = new THREE.MeshStandardMaterial({ color: 0x17141f, roughness: 0.4, metalness: 0.85 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x2d1b24, roughness: 0.75, metalness: 0.05 });
  const solid = (w, h, d, material, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // --- Structure ---
  solid(6.8, 0.25, 4.4, steel, 0, -0.125, 0.1);
  solid(6, 3.6, 0.2, steel, 0, 1.8, -1.9);
  solid(0.2, 3.6, 3.8, steel, -3, 1.8, 0);
  solid(0.2, 3.6, 3.8, steel, 3, 1.8, 0);
  const roof = solid(6.9, 0.22, 5, steel, 0, 3.7, 0.45);
  roof.rotation.x = 0.04;
  for (const x of [-3.05, 3.05]) solid(0.16, 3.6, 0.16, steel, x, 1.8, 2.05);
  solid(5.4, 1.0, 0.9, wood, 0, 0.5, 1.3);
  solid(5.7, 0.08, 1.05, steel, 0, 1.04, 1.3);

  // Stool for the fortune teller.
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.08, 16), steel);
  stool.position.set(0, 0.6, 0.1);
  stool.castShadow = true;
  group.add(stool);
  const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), steel);
  stoolLeg.position.set(0, 0.3, 0.1);
  group.add(stoolLeg);

  // --- Neon ---
  const pink = neonMaterial(0xff2e93);
  const cyan = neonMaterial(0x19e3ff);
  const green = neonMaterial(0x7dff4a, 1.8);
  const purple = neonMaterial(0xa455ff, 1.8);
  group.add(neonTube(new THREE.Vector3(-3.4, 3.55, 2.95), new THREE.Vector3(3.4, 3.55, 2.95), pink));
  group.add(neonTube(new THREE.Vector3(-2.75, 1.0, 1.78), new THREE.Vector3(2.75, 1.0, 1.78), green, 0.025));
  group.add(neonTube(new THREE.Vector3(-3.05, 0.1, 2.1), new THREE.Vector3(-3.05, 3.5, 2.1), cyan, 0.03));
  group.add(neonTube(new THREE.Vector3(3.05, 0.1, 2.1), new THREE.Vector3(3.05, 3.5, 2.1), purple, 0.03));

  // Header sign, vertical kanji sign and the giant eye.
  const flickering = [];
  const addPlane = (texture, w, h, x, y, z, scalar = 1.25) => {
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false, depthWrite: false });
    material.color.setScalar(scalar);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return { mesh, material };
  };
  const header = addPlane(createNeonTexture(['MADAME VESPER', 'FORTUNE · FATE · FUTURE'], { color: PALETTE.green, w: 1024, h: 256 }), 5.6, 1.4, 0, 4.65, 3.05);
  flickering.push({ material: header.material, base: 1.25, phase: 2 });
  const kanji = addPlane(createNeonTexture(['占', 'い'], { color: PALETTE.cyan, w: 160, h: 400, border: false }), 0.7, 1.8, -3.3, 2.4, 2.1);
  flickering.push({ material: kanji.material, base: 1.25, phase: 5, unstable: true });
  for (const x of [-2.2, 2.2]) solid(0.1, 1.2, 0.1, steel, x, 4.2, 3.0);

  const eyeSign = addPlane(createEyeTexture(PALETTE.pink), 3.6, 1.8, 0, 6.5, 3.05, 1.4);
  const pupilMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.3, 1.5), toneMapped: false });
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), pupilMaterial);
  pupil.position.set(0, 6.5, 3.08);
  group.add(pupil);
  solid(0.1, 1.5, 0.1, steel, -1.2, 5.6, 3.0);
  solid(0.1, 1.5, 0.1, steel, 1.2, 5.6, 3.0);

  // --- Back shelves with jars full of floating eyeballs ---
  for (const y of [1.45, 2.3]) solid(5.2, 0.06, 0.4, wood, 0, y, -1.65);
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fffd0, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.2 });
  const liquid = neonMaterial(0x58ff88, 1.1);
  const eyeball = new THREE.MeshStandardMaterial({ color: 0xe9e5d2, roughness: 0.3 });
  const iris = neonMaterial(0xffb347, 2);
  const jarCount = [7, 6];
  [1.45, 2.3].forEach((shelfY, row) => {
    for (let i = 0; i < jarCount[row]; i++) {
      const x = -2.3 + (i / (jarCount[row] - 1)) * 4.6;
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.38, 14), glass);
      jar.position.set(x, shelfY + 0.22, -1.65);
      const fluid = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 12), liquid);
      fluid.position.copy(jar.position);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), eyeball);
      ball.position.set(x, shelfY + 0.24 + rand() * 0.04, -1.65);
      const irisMesh = new THREE.Mesh(new THREE.SphereGeometry(0.033, 10, 10), iris);
      irisMesh.position.set(x, ball.position.y, -1.65 + 0.045);
      group.add(jar, fluid, ball, irisMesh);
    }
  });

  // --- Old CRT showing static, on the right end of the counter ---
  const crtMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform float uTime; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        float n = hash(vec2(floor(vUv.x*120.0), floor(vUv.y*90.0)) + floor(uTime*24.0));
        float band = smoothstep(0.0, 0.15, fract(vUv.y - uTime*0.25));
        gl_FragColor = vec4(vec3(0.1,0.55,0.45) * (n*0.8 + band*0.4) * 1.4, 1.0);
      }`,
  });
  solid(0.7, 0.55, 0.5, steel, 2.35, 1.08 + 0.275, 1.0);
  const crtScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), crtMaterial);
  crtScreen.position.set(2.35, 1.08 + 0.275, 1.255);
  group.add(crtScreen);

  // --- Hanging lanterns, talismans and bead curtain (all sway in update) ---
  const swayers = [];
  const lanternMaterial = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xff7a2e, emissiveIntensity: 0.9, roughness: 0.6 });
  [-2.4, -1.2, 0, 1.2, 2.4].forEach((x, i) => {
    const pivot = new THREE.Group();
    pivot.position.set(x + (rand() - 0.5) * 0.3, 3.55, 1.9 + (i % 2) * 0.35);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 4), steel);
    cord.position.y = -0.25;
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), lanternMaterial);
    lantern.scale.y = 1.25;
    lantern.position.y = -0.7;
    pivot.add(cord, lantern);
    group.add(pivot);
    swayers.push({ obj: pivot, axis: 'z', amp: 0.06, speed: 0.9 + rand() * 0.5, phase: rand() * 6 });
  });

  for (let i = 0; i < 8; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(-2.6 + i * 0.75, 3.6, -0.6 + rand() * 1.4);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.4 + rand() * 0.4, 4), steel);
    rope.position.y = -0.3;
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.5),
      new THREE.MeshStandardMaterial({ map: createTalismanTexture(40 + i), side: THREE.DoubleSide, roughness: 0.9 }),
    );
    paper.position.y = -0.85;
    paper.castShadow = true;
    pivot.add(rope, paper);
    group.add(pivot);
    swayers.push({ obj: pivot, axis: 'x', amp: 0.12, speed: 0.6 + rand() * 0.6, phase: rand() * 6 });
  }

  const beadMaterial = neonMaterial(0xa455ff, 1.0);
  for (let i = 0; i < 16; i++) {
    const strand = new THREE.Group();
    strand.position.set(1.7 + i * 0.075, 3.5, -1.7);
    const length = 3.1;
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, length, 4), steel);
    line.position.y = -length / 2;
    strand.add(line);
    for (let b = 0; b < 12; b++) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), beadMaterial);
      bead.position.y = -0.15 - b * 0.25 - rand() * 0.05;
      strand.add(bead);
    }
    group.add(strand);
    swayers.push({ obj: strand, axis: 'z', amp: 0.05, speed: 1.2, phase: i * 0.4 });
  }

  // Cables dangling off the roof corners.
  const cableMaterial = new THREE.MeshStandardMaterial({ color: 0x07050b, roughness: 0.6 });
  [[-3.3, 3.6, 2.3, -3.9, 0.3, 3.2], [3.3, 3.6, 2.2, 3.8, 0.4, 3.0], [-3.2, 3.6, -1.5, -3.8, 0.2, -2.4], [2.5, 3.6, -1.7, 3.6, 0.2, -2.6]].forEach(([x0, y0, z0, x1, y1, z1]) => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x0, y0, z0),
      new THREE.Vector3((x0 + x1) / 2 + 0.3, (y0 + y1) / 2 - 0.4, (z0 + z1) / 2),
      new THREE.Vector3(x1, y1, z1),
    );
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.04, 5), cableMaterial);
    cable.castShadow = true;
    group.add(cable);
  });

  // --- Roof vents (smoke is spawned here) ---
  const vents = [new THREE.Vector3(-2.2, 4.0, -1), new THREE.Vector3(2.0, 4.0, -0.4)];
  for (const v of vents) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.6, 10, 1, true), steel);
    pipe.position.copy(v).setY(3.95);
    pipe.castShadow = true;
    group.add(pipe);
  }

  // --- Crystal orb: ShaderMaterial with vertex deformation and animated colour ---
  const orbPosition = new THREE.Vector3(0, 1.43, 1.15);
  const orbUniforms = {
    uTime: { value: 0 },
    uAmplitude: { value: 0.22 },
    uColorA: { value: new THREE.Color(0x7dff4a) },
    uColorB: { value: new THREE.Color(0xa455ff) },
  };
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 48, 32),
    new THREE.ShaderMaterial({ uniforms: orbUniforms, vertexShader: orbVert, fragmentShader: orbFrag, transparent: true, depthWrite: false }),
  );
  orb.position.copy(orbPosition);
  group.add(orb);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 2, 0.8), toneMapped: false }));
  core.position.copy(orbPosition);
  group.add(core);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.12, 20), steel);
  base.position.set(0, 1.12 + 0.06, 1.15);
  base.castShadow = true;
  group.add(base);

  // Candles on the counter.
  const flame = neonMaterial(0xffb347, 3);
  const wax = new THREE.MeshStandardMaterial({ color: 0xcfc6a6, roughness: 0.8 });
  const flames = [];
  [[-1.8, 0.2], [-1.45, 0.45], [1.45, 0.35], [1.75, 0.1]].forEach(([x, h], i) => {
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.2 + h * 0.5, 8), wax);
    candle.position.set(x, 1.08 + (0.2 + h * 0.5) / 2, 1.0 + (i % 2) * 0.2);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), flame);
    tip.scale.y = 1.8;
    tip.position.set(x, candle.position.y + (0.2 + h * 0.5) / 2 + 0.03, candle.position.z);
    group.add(candle, tip);
    flames.push({ tip, phase: i * 1.9, y: tip.position.y });
  });

  // --- Light shaft from the lamp under the roof edge down onto the visitors ---
  const lampPos = new THREE.Vector3(0, 3.6, 2.4);
  const shaftTarget = new THREE.Vector3(0, -FLOOR_Y, 6);
  const shaftLength = lampPos.distanceTo(shaftTarget);
  const beamMaterial = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x9dff7a) }, uIntensity: { value: 0.16 } },
    vertexShader: beamVert,
    fragmentShader: beamFrag,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(shaftLength * Math.tan(0.5), shaftLength, 32, 1, true), beamMaterial);
  beam.position.copy(lampPos).lerp(shaftTarget, 0.5);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lampPos.clone().sub(shaftTarget).normalize());
  group.add(beam);

  group.updateMatrixWorld(true);
  const ventWorld = vents.map((v) => group.localToWorld(v.clone()));

  return {
    group,
    ventPositions: ventWorld,
    orbWorldPosition: group.localToWorld(orbPosition.clone()),
    update(elapsed) {
      orbUniforms.uTime.value = elapsed;
      orbUniforms.uAmplitude.value = 0.2 + 0.05 * Math.sin(elapsed * 0.9);
      crtMaterial.uniforms.uTime.value = elapsed;
      beamMaterial.uniforms.uIntensity.value = 0.14 + 0.03 * Math.sin(elapsed * 9) * Math.sin(elapsed * 1.7);

      for (const s of swayers) s.obj.rotation[s.axis] = Math.sin(elapsed * s.speed + s.phase) * s.amp;
      for (const f of flames) {
        f.tip.position.y = f.y + 0.004 * Math.sin(elapsed * 18 + f.phase);
        f.tip.scale.y = 1.8 + 0.5 * Math.sin(elapsed * 23 + f.phase * 2);
      }
      for (const f of flickering) {
        const stutter = f.unstable && Math.sin(elapsed * 15 + f.phase) * Math.sin(elapsed * 2.3) > 0.8;
        f.material.color.setScalar(stutter ? 0.2 : f.base);
      }
      // The giant eye pulses; its pupil is driven by the caller via `lookEye`.
      eyeSign.material.color.setScalar(1.2 + 0.35 * Math.sin(elapsed * 1.4));
      pink.emissiveIntensity = 2.0 + 0.4 * Math.sin(elapsed * 31) * Math.sin(elapsed * 2.1);
    },
    setDread(dread) {
      orbUniforms.uColorA.value.set(0x7dff4a).lerp(BLOOD, dread);
      orbUniforms.uColorB.value.set(0xa455ff).lerp(BLOOD_DARK, dread);
      beamMaterial.uniforms.uColor.value.set(0x9dff7a).lerp(BLOOD, dread);
    },
    /** Slides the eye-sign pupil toward the camera, clamped to the eye's width. */
    lookEye(localDirection, amount) {
      pupil.position.x = THREE.MathUtils.clamp(localDirection.x * 0.9, -0.9, 0.9) * amount;
      pupil.position.y = 6.5 + THREE.MathUtils.clamp(localDirection.y * 0.4, -0.25, 0.3) * amount;
    },
  };
}
