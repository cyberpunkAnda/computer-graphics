uniform sampler2D uMap;
uniform float uTime;
uniform float uHover;
uniform float uDread;

varying vec2 vUv;

float hash(float n) {
  return fract(sin(n) * 43758.5453);
}

void main() {
  vec2 uv = vUv;

  // Horizontal glitch slices: rarer at rest, constant while hovered.
  float row = floor(uv.y * 40.0);
  float tick = floor(uTime * 10.0);
  float slice = step(0.93 - uHover * 0.25, hash(row * 7.0 + tick)) * (0.25 + uHover + uDread);
  uv.x += (hash(row + tick * 3.1) - 0.5) * 0.07 * slice;

  // Chromatic aberration grows with hover.
  float ca = 0.003 + 0.012 * uHover;
  vec3 col = vec3(
    texture2D(uMap, uv + vec2(ca, 0.0)).r,
    texture2D(uMap, uv).g,
    texture2D(uMap, uv - vec2(ca, 0.0)).b
  );

  // Blood-red rim light on the edge, pulsing like a pulse.
  float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float rim = 1.0 - smoothstep(0.0, 0.05, edge);
  col += rim * vec3(2.4, 0.08, 0.12) * (0.2 + uHover * (0.8 + 0.4 * sin(uTime * 9.0)));

  col *= 1.0 + uHover * 0.35;
  gl_FragColor = vec4(col, 1.0);
}
