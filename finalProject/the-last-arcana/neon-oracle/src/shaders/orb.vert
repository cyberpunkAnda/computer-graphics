uniform float uTime;
uniform float uAmplitude;

varying vec3 vNormal;
varying vec3 vViewPos;
varying float vNoise;

float hash(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

// Trilinear value noise: smooth enough for a slowly boiling surface.
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

void main() {
  // Vertex deformation: push each vertex along its normal by animated noise.
  float n = noise(position * 3.5 + vec3(0.0, uTime * 0.7, uTime * 0.3));
  vec3 displaced = position + normal * (n - 0.5) * uAmplitude;

  vNoise = n;
  vNormal = normalize(normalMatrix * normal);
  vec4 viewPos = modelViewMatrix * vec4(displaced, 1.0);
  vViewPos = viewPos.xyz;
  gl_Position = projectionMatrix * viewPos;
}
