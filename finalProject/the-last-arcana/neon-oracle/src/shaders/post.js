// Final screen-space pass: chromatic aberration, vignette, film grain and faint scanlines.
// It runs after OutputPass, so it works on tone-mapped sRGB colour.
export const FilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uDread: { value: 0 },
    uFlash: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uDread;
    uniform float uFlash;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 uv = vUv;
      // Glitch slices tear the picture sideways; they get more frequent as dread rises.
      float band = floor(uv.y * 28.0);
      float tick = floor(uTime * 9.0);
      float tear = step(0.99 - uDread * 0.06 - uFlash * 0.4, hash(vec2(band, tick)));
      uv.x += tear * (hash(vec2(band + 3.0, tick)) - 0.5) * (0.03 + uFlash * 0.12);

      vec2 c = uv - 0.5;
      vec2 offset = c * dot(c, c) * (0.018 + uDread * 0.035 + uFlash * 0.08);
      vec3 col = vec3(
        texture2D(tDiffuse, uv + offset).r,
        texture2D(tDiffuse, uv).g,
        texture2D(tDiffuse, uv - offset).b
      );

      // Drain colour towards a sick red and close the vignette in.
      float luma = dot(col, vec3(0.3, 0.59, 0.11));
      col = mix(col, vec3(luma) * vec3(1.25, 0.65, 0.65), uDread * 0.45);
      float vignette = smoothstep(0.95, 0.25, length(c));
      col *= mix(0.4 - uDread * 0.22, 1.0, vignette);

      // Heartbeat: a double thump that darkens the screen edges.
      float beat = pow(max(sin(uTime * 7.5), 0.0), 10.0) + 0.6 * pow(max(sin(uTime * 7.5 - 1.1), 0.0), 10.0);
      col *= 1.0 - uDread * 0.3 * beat * smoothstep(0.1, 0.8, length(c) + 0.3);
      col += uFlash * vec3(0.9, 0.08, 0.1);

      col += (hash(vUv * vec2(1920.0, 1080.0) + fract(uTime)) - 0.5) * 0.04;
      col *= 0.97 + 0.03 * sin(vUv.y * 900.0);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};
