import * as THREE from 'three';
import { smoothstep } from '../animation/easing.js';

export const FONT = "'Yu Gothic','MS Gothic','Noto Sans JP','Segoe UI',sans-serif";

export const PALETTE = {
  pink: '#ff2e93',
  cyan: '#19e3ff',
  green: '#7dff4a',
  purple: '#a455ff',
  amber: '#ffb347',
};

export function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w, h = w) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

// Colour textures hold sRGB data and must be flagged so three.js linearises them before lighting.
export function colorTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tileable value noise in [0,1]; the grid indices wrap so the texture repeats without seams. */
function tileableNoise(size, seed, octaves) {
  const rand = mulberry32(seed);
  const out = new Float32Array(size * size);
  let amp = 1;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const cells = 4 << o;
    const grid = Float32Array.from({ length: cells * cells }, () => rand());
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * cells;
      const y0 = Math.floor(fy);
      const ty = fy - y0;
      const sy = ty * ty * (3 - 2 * ty);
      const ya = (y0 % cells) * cells;
      const yb = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * cells;
        const x0 = Math.floor(fx);
        const tx = fx - x0;
        const sx = tx * tx * (3 - 2 * tx);
        const xa = x0 % cells;
        const xb = (x0 + 1) % cells;
        const a = grid[ya + xa];
        const b = grid[ya + xb];
        const c = grid[yb + xa];
        const d = grid[yb + xb];
        out[y * size + x] += (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy) * amp;
      }
    }
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

/**
 * Wet asphalt: a colour map, a normal map derived from the same height field, and a
 * roughness map where "puddles" are almost mirror-smooth so they catch the neon reflections.
 */
export function createAsphaltTextures(renderer, repeat) {
  const size = 512;
  const height = tileableNoise(size, 11, 6);
  const puddleField = tileableNoise(size, 23, 3);

  const colorCanvas = makeCanvas(size);
  const normalCanvas = makeCanvas(size);
  const roughCanvas = makeCanvas(size);
  const colorImg = colorCanvas.getContext('2d').createImageData(size, size);
  const normalImg = normalCanvas.getContext('2d').createImageData(size, size);
  const roughImg = roughCanvas.getContext('2d').createImageData(size, size);

  const at = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const k = i * 4;
      const puddle = 1 - smoothstep(0.36, 0.44, puddleField[i]);

      const grey = (20 + height[i] * 42) * (1 - 0.55 * puddle);
      colorImg.data.set([grey * 0.95, grey * 0.95, grey * 1.12, 255], k);

      const rough = puddle > 0.5 ? 0.12 : 0.5 + height[i] * 0.4;
      roughImg.data.set([rough * 255, rough * 255, rough * 255, 255], k);

      const strength = 3.2 * (1 - puddle);
      const nx = -(at(x + 1, y) - at(x - 1, y)) * strength;
      const ny = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(nx, ny, 1);
      normalImg.data.set([(nx / len * 0.5 + 0.5) * 255, (ny / len * 0.5 + 0.5) * 255, (1 / len * 0.5 + 0.5) * 255, 255], k);
    }
  }
  colorCanvas.getContext('2d').putImageData(colorImg, 0, 0);
  normalCanvas.getContext('2d').putImageData(normalImg, 0, 0);
  roughCanvas.getContext('2d').putImageData(roughImg, 0, 0);

  const map = colorTexture(colorCanvas);
  const normalMap = new THREE.CanvasTexture(normalCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);

  for (const tex of [map, normalMap, roughnessMap]) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  }
  return { map, normalMap, roughnessMap };
}

/** Emissive window grid. Black = unlit; coloured cells glow (and feed the bloom pass). */
export function createWindowTexture(seed) {
  const rand = mulberry32(seed);
  // One repeat covers about 9 m x 24 m of wall: 12 x 24 windows of roughly 0.75 m x 1 m.
  const cols = 12;
  const rows = 24;
  const cell = 24;
  const canvas = makeCanvas(cols * cell, rows * cell);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const palette = ['#ffd9a0', '#ffd9a0', '#ffd9a0', '#ffb347', '#ffb347', '#19e3ff', '#19e3ff', '#ff2e93', '#a455ff', '#7dff4a'];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rand() > 0.3) continue;
      ctx.globalAlpha = 0.35 + rand() * 0.5;
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(c * cell + 5, r * cell + 4, cell - 10, cell - 9);
    }
  }
  const tex = colorTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Concrete facade that lines up with the window grid: floor slabs, mullions and dark glass recesses.
 * Used as the colour map so the towers read as buildings even where no window is lit.
 */
export function createFacadeTexture(seed) {
  const rand = mulberry32(seed);
  const cols = 12;
  const rows = 24;
  const cell = 24;
  const canvas = makeCanvas(cols * cell, rows * cell);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#4a4468';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + rand() * 0.05})`;
    ctx.fillRect(rand() * canvas.width, rand() * canvas.height, 1 + rand() * 3, 1 + rand() * 3);
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = '#17142a';
      ctx.fillRect(c * cell + 5, r * cell + 4, cell - 10, cell - 9);
    }
    ctx.fillStyle = r % 4 === 0 ? 'rgba(160,150,210,0.35)' : 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, r * cell, canvas.width, r % 4 === 0 ? 3 : 1);
  }
  const tex = colorTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Glowing neon text on a transparent canvas. Lines are stacked and sized to fit. */
export function createNeonTexture(lines, { color = PALETTE.pink, w = 512, h = 256, border = true, weight = 'bold' } = {}) {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lineH = h / lines.length;
  const size = Math.min(lineH * 0.62, (w * 0.9) / Math.max(...lines.map((l) => l.length)) * 1.7);
  ctx.font = `${weight} ${size}px ${FONT}`;

  const draw = (blur, fill) => {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.fillStyle = fill;
    lines.forEach((line, i) => ctx.fillText(line, w / 2, lineH * (i + 0.5)));
  };
  draw(28, color);
  draw(12, color);
  draw(0, '#ffffff');

  if (border) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(14, 14, w - 28, h - 28, 22);
    ctx.stroke();
  }
  return colorTexture(canvas);
}

/** Back-of-jacket emblem: a glowing ring with a word inside. */
export function createEmblemTexture(word, color) {
  const canvas = makeCanvas(256);
  const ctx = canvas.getContext('2d');
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(128, 20);
  ctx.lineTo(128, 62);
  ctx.moveTo(128, 194);
  ctx.lineTo(128, 236);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(word, 128, 130);
  return colorTexture(canvas);
}

/** Ritual circle painted on the plaza: rings, a pentagram and tick marks. */
export function createRitualTexture(color) {
  const s = 1024;
  const canvas = makeCanvas(s);
  const ctx = canvas.getContext('2d');
  const c = s / 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  for (const r of [490, 450, 330]) {
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  for (let i = 0; i <= 5; i++) {
    const a = -Math.PI / 2 + ((i * 2) % 5) * ((Math.PI * 2) / 5);
    const x = c + Math.cos(a) * 330;
    const y = c + Math.sin(a) * 330;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.lineWidth = 4;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r0 = 450;
    const r1 = i % 6 === 0 ? 490 : 470;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.stroke();
  }
  return colorTexture(canvas);
}

/** Almond-shaped eye for the giant sign; the pupil is a separate mesh so it can track the camera. */
export function createEyeTexture(color) {
  const canvas = makeCanvas(512, 256);
  const ctx = canvas.getContext('2d');
  ctx.shadowColor = color;
  ctx.shadowBlur = 24;
  ctx.strokeStyle = color;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(30, 128);
  ctx.quadraticCurveTo(256, -40, 482, 128);
  ctx.quadraticCurveTo(256, 296, 30, 128);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(256, 128, 74, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(256 + i * 62, 40 - Math.abs(i) * 6);
    ctx.lineTo(256 + i * 78, 6 + Math.abs(i) * 2);
    ctx.stroke();
  }
  return colorTexture(canvas);
}

/** Paper talisman with a few scrawled strokes. */
export function createTalismanTexture(seed) {
  const rand = mulberry32(seed);
  const canvas = makeCanvas(64, 160);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = rand() > 0.5 ? '#d9c36a' : '#b8302a';
  ctx.fillRect(0, 0, 64, 160);
  ctx.strokeStyle = '#1a0a0a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(10 + rand() * 44, 14 + i * 28);
    ctx.lineTo(10 + rand() * 44, 14 + i * 28 + 8 + rand() * 14);
    ctx.lineTo(10 + rand() * 44, 14 + i * 28 + 24);
    ctx.stroke();
  }
  return colorTexture(canvas);
}

/** Soft cloud puff used by the smoke and ground-fog sprites. */
export function createPuffTexture() {
  const canvas = makeCanvas(128);
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(5);
  for (let i = 0; i < 9; i++) {
    const x = 34 + rand() * 60;
    const y = 34 + rand() * 60;
    const r = 22 + rand() * 26;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  return colorTexture(canvas);
}

/** Vertical sky gradient with a magenta light-pollution band on the horizon. */
export function createSkyTexture() {
  const canvas = makeCanvas(16, 256);
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#03010a');
  g.addColorStop(0.45, '#12062a');
  g.addColorStop(0.7, '#3a0f45');
  g.addColorStop(0.82, '#5a1448');
  g.addColorStop(1, '#10061a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 256);
  return colorTexture(canvas);
}

export function createMoonTexture() {
  const canvas = makeCanvas(256);
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 60, 128, 128, 128);
  g.addColorStop(0, 'rgba(190,255,170,1)');
  g.addColorStop(0.5, 'rgba(160,230,150,1)');
  g.addColorStop(0.52, 'rgba(120,200,140,0.35)');
  g.addColorStop(1, 'rgba(120,200,140,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(9);
  ctx.fillStyle = 'rgba(40,90,60,0.35)';
  for (let i = 0; i < 14; i++) {
    ctx.beginPath();
    ctx.arc(70 + rand() * 116, 70 + rand() * 116, 5 + rand() * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  return colorTexture(canvas);
}
