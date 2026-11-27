uniform vec3 uColor;
uniform float uIntensity;

varying vec3 vNormal;
varying vec3 vViewDir;
varying float vHeight;

void main() {
  // Soft edges (fresnel-like) and a fade towards the base fake a volumetric light shaft.
  float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.6);
  float alpha = edge * pow(vHeight, 0.9) * uIntensity;
  gl_FragColor = vec4(uColor * alpha, alpha);
}
