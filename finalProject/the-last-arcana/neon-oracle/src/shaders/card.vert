uniform float uTime;
uniform float uHover;
uniform float uDread;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 p = position;
  // Vertex deformation: the card ripples when hovered and shivers more as dread builds.
  float amount = uHover + uDread * 0.6;
  p.z += sin(p.y * 9.0 + uTime * 3.0) * 0.012 * amount;
  p.x += sin(p.y * 31.0 + uTime * 21.0) * 0.004 * uHover;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
