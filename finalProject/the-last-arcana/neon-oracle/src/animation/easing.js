export const clamp01 = (t) => Math.min(Math.max(t, 0), 1);

export const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Frame-rate independent exponential smoothing factor: use as lerp(a, b, damp(rate, dt)).
export const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
