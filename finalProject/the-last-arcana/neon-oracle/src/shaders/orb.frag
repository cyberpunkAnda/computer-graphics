uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;

varying vec3 vNormal;
varying vec3 vViewPos;
varying float vNoise;

void main() {
  vec3 viewDir = normalize(-vViewPos);
  float fresnel = pow(1.0 - abs(dot(normalize(vNormal), viewDir)), 2.2);

  // Animated colour: the noise value from the vertex stage drives a drifting two-colour swirl.
  float swirl = 0.5 + 0.5 * sin(vNoise * 9.0 + uTime * 1.6);
  vec3 col = mix(uColorA, uColorB, swirl);
  col = col * (0.4 + 1.2 * fresnel) + vec3(0.35) * fresnel * fresnel;

  gl_FragColor = vec4(col, 0.18 + 0.55 * fresnel);
}
