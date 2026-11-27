varying vec3 vNormal;
varying vec3 vViewDir;
varying float vHeight;

void main() {
  vec4 viewPos = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-viewPos.xyz);
  vHeight = uv.y; // 1 at the apex (the lamp), 0 at the base
  gl_Position = projectionMatrix * viewPos;
}
