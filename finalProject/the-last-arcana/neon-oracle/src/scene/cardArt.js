import * as THREE from 'three';
import { colorTexture, makeCanvas, mulberry32 } from './textures.js';

const W = 512;
const H = 896;
const TAU = Math.PI * 2;
const BONE = '#cbbf9f';
const BLOOD = '#ff1f3d';
const TOXIC = '#7dff4a';
const CYAN = '#19e3ff';
const SERIF = "Georgia, 'Times New Roman', serif";

/** Runs `draw` with a neon glow in `color` (stroke and fill both use it). */
function glow(ctx, color, blur, width, draw) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  draw();
  ctx.restore();
}

function polyline(ctx, points, close = false) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
  ctx.stroke();
}

function tinyEye(ctx, x, y, s) {
  glow(ctx, TOXIC, 8, 2, () => {
    ctx.beginPath();
    ctx.ellipse(x, y, s, s * 0.5, 0, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, s * 0.28, 0, TAU);
    ctx.fill();
  });
}

// ---------------------------------------------------------------------------------------------
// Glyphs: each paints the central picture inside the art window (about x 50-460, y 150-720).
// ---------------------------------------------------------------------------------------------

function drawWatcher(ctx, rand) {
  glow(ctx, BLOOD, 22, 6, () => {
    ctx.beginPath();
    ctx.moveTo(62, 430);
    ctx.quadraticCurveTo(256, 200, 450, 430);
    ctx.quadraticCurveTo(256, 660, 62, 430);
    ctx.closePath();
    ctx.stroke();
  });
  const iris = ctx.createRadialGradient(256, 430, 10, 256, 430, 110);
  iris.addColorStop(0, '#ff5a2a');
  iris.addColorStop(0.6, '#a00018');
  iris.addColorStop(1, '#2a0006');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(256, 430, 108, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(256, 430, 17, 92, 0, 0, TAU);
  ctx.fill();
  glow(ctx, BLOOD, 8, 2, () => {
    for (let i = 0; i < 26; i++) {
      const a = rand() * TAU;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 112, 430 + Math.sin(a) * 100);
      ctx.lineTo(256 + Math.cos(a + 0.12) * 150, 430 + Math.sin(a + 0.12) * 118);
      ctx.lineTo(256 + Math.cos(a - 0.05) * 190, 430 + Math.sin(a - 0.05) * 126);
      ctx.stroke();
    }
  });
  for (let i = 0; i < 16; i++) {
    const top = rand() < 0.5;
    tinyEye(ctx, 70 + rand() * 372, top ? 168 + rand() * 62 : 652 + rand() * 52, 9 + rand() * 12);
  }
}

function drawDeath(ctx, rand) {
  glow(ctx, BONE, 16, 5, () => {
    ctx.beginPath();
    ctx.ellipse(256, 380, 128, 150, 0, 0, TAU);
    ctx.stroke();
    polyline(ctx, [[168, 480], [190, 600], [322, 600], [344, 480]]);
    for (let i = 0; i < 8; i++) ctx.strokeRect(194 + i * 16, 560, 16, 40);
  });
  ctx.fillStyle = '#000';
  for (const x of [206, 306]) {
    ctx.beginPath();
    ctx.ellipse(x, 400, 34, 42, 0, 0, TAU);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(256, 450);
  ctx.lineTo(238, 494);
  ctx.lineTo(274, 494);
  ctx.closePath();
  ctx.fill();
  glow(ctx, TOXIC, 14, 2, () => {
    ctx.beginPath();
    ctx.arc(206, 408, 7, 0, TAU);
    ctx.fill();
  });
  glow(ctx, CYAN, 14, 4, () => {
    ctx.beginPath();
    ctx.arc(306, 400, 42, 0, TAU);
    ctx.stroke();
    polyline(ctx, [[348, 330], [400, 330], [400, 390], [436, 390], [436, 480], [400, 480], [400, 540]]);
    for (const [x, y] of [[348, 330], [436, 390], [400, 540]]) {
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, TAU);
      ctx.fill();
    }
  });
  glow(ctx, BLOOD, 10, 3, () => polyline(ctx, [[256, 232], [240, 282], [272, 322], [246, 362], [258, 392]]));
  glow(ctx, BLOOD, 6, 2, () => {
    for (let i = 0; i < 5; i++) polyline(ctx, [[120 + i * 70, 640 + rand() * 20], [140 + i * 70, 690], [110 + i * 70, 716]]);
  });
}

function drawFigure(ctx, color, blur, dx, dy) {
  glow(ctx, color, blur, 7, () => {
    ctx.translate(dx, dy);
    polyline(ctx, [[250, 300], [256, 420]]);
    polyline(ctx, [[262, 300], [304, 360], [262, 420]]);
    polyline(ctx, [[256, 420], [256, 560]]);
    polyline(ctx, [[256, 455], [196, 530]]);
    polyline(ctx, [[256, 455], [318, 530]]);
    ctx.beginPath();
    ctx.arc(256, 604, 38, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 4;
    for (const x of [242, 270]) {
      polyline(ctx, [[x - 7, 592], [x + 7, 606]]);
      polyline(ctx, [[x + 7, 592], [x - 7, 606]]);
    }
    polyline(ctx, [[238, 622], [274, 622]]);
    for (let x = 242; x <= 270; x += 7) polyline(ctx, [[x, 616], [x, 628]]);
  });
}

function drawHanged(ctx) {
  glow(ctx, BONE, 10, 6, () => polyline(ctx, [[120, 160], [392, 160]]));
  glow(ctx, BLOOD, 12, 5, () => {
    polyline(ctx, [[256, 160], [256, 290]]);
    ctx.beginPath();
    ctx.ellipse(256, 296, 18, 10, 0, 0, TAU);
    ctx.stroke();
  });
  ctx.save();
  ctx.globalAlpha = 0.55;
  drawFigure(ctx, TOXIC, 10, 14, -6);
  ctx.restore();
  drawFigure(ctx, BLOOD, 18, 0, 0);
  glow(ctx, CYAN, 6, 2, () => {
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(256, 160, 140, 0.35, Math.PI - 0.35);
    ctx.stroke();
  });
}

function drawHorned(ctx, rand) {
  glow(ctx, BLOOD, 18, 6, () => {
    polyline(ctx, [[170, 330], [342, 330], [322, 560], [256, 626], [190, 560]], true);
    ctx.beginPath();
    ctx.moveTo(176, 340);
    ctx.bezierCurveTo(90, 330, 70, 220, 126, 160);
    ctx.bezierCurveTo(110, 240, 150, 280, 196, 312);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(336, 340);
    ctx.bezierCurveTo(422, 330, 442, 220, 386, 160);
    ctx.bezierCurveTo(402, 240, 362, 280, 316, 312);
    ctx.stroke();
  });
  glow(ctx, TOXIC, 20, 2, () => {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(256 + s * 28, 420);
      ctx.lineTo(256 + s * 92, 392);
      ctx.lineTo(256 + s * 70, 440);
      ctx.closePath();
      ctx.fill();
    }
  });
  glow(ctx, BONE, 8, 3, () => {
    polyline(ctx, [[196, 500], [226, 520], [256, 504], [286, 520], [316, 500]]);
    for (let i = 0; i < 7; i++) polyline(ctx, [[204 + i * 17, 508 + (i % 2) * 6], [212 + i * 17, 540], [220 + i * 17, 512]]);
  });
  glow(ctx, BLOOD, 10, 3, () => {
    ctx.beginPath();
    ctx.arc(256, 372, 26, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + (i * 2 * TAU) / 5;
      ctx[i ? 'lineTo' : 'moveTo'](256 + Math.cos(a) * 26, 372 + Math.sin(a) * 26);
    }
    ctx.stroke();
  });
  glow(ctx, CYAN, 4, 2, () => {
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(120 + rand() * 20, 600 + i * 12, 8, 5, 0, 0, TAU);
      ctx.stroke();
    }
  });
}

function drawTower(ctx, rand) {
  glow(ctx, BONE, 12, 5, () => {
    polyline(ctx, [[206, 250], [206, 660], [306, 660], [306, 250]]);
    polyline(ctx, [[196, 250], [196, 214], [220, 214], [220, 232], [244, 232], [244, 214], [268, 214], [268, 232], [292, 232], [292, 214], [316, 214], [316, 250], [196, 250]]);
    for (let y = 300; y < 660; y += 44) polyline(ctx, [[206, y], [306, y]]);
  });
  glow(ctx, BLOOD, 10, 3, () => polyline(ctx, [[258, 250], [240, 330], [276, 400], [236, 470], [270, 560]]));
  glow(ctx, '#fff3a0', 24, 6, () => polyline(ctx, [[96, 160], [170, 280], [140, 290], [240, 420], [210, 424], [262, 520]]));
  glow(ctx, '#ff7a1a', 18, 2, () => {
    for (let i = 0; i < 7; i++) {
      const x = 150 + i * 36;
      const h = 70 + rand() * 80;
      ctx.beginPath();
      ctx.moveTo(x - 18, 700);
      ctx.quadraticCurveTo(x - 20, 700 - h * 0.5, x, 700 - h);
      ctx.quadraticCurveTo(x + 22, 700 - h * 0.5, x + 18, 700);
      ctx.closePath();
      ctx.fill();
    }
  });
  glow(ctx, TOXIC, 8, 2, () => {
    for (const [x, y] of [[236, 300], [276, 344], [230, 520]]) ctx.fillRect(x, y, 14, 18);
    for (const [x, y] of [[360, 330], [396, 450]]) {
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, TAU);
      ctx.stroke();
      polyline(ctx, [[x, y + 8], [x, y + 34], [x - 12, y + 52]]);
      polyline(ctx, [[x, y + 34], [x + 12, y + 52]]);
    }
  });
}

function drawMoon(ctx, rand) {
  const moon = makeCanvas(W, H);
  const mctx = moon.getContext('2d');
  mctx.fillStyle = '#d6ffd0';
  mctx.beginPath();
  mctx.arc(256, 310, 124, 0, TAU);
  mctx.fill();
  mctx.globalCompositeOperation = 'destination-out';
  mctx.beginPath();
  mctx.arc(306, 292, 108, 0, TAU);
  mctx.fill();
  ctx.save();
  ctx.shadowColor = TOXIC;
  ctx.shadowBlur = 30;
  ctx.drawImage(moon, 0, 0);
  ctx.restore();
  glow(ctx, BLOOD, 8, 3, () => {
    polyline(ctx, [[176, 330], [172, 400], [180, 440]]);
    ctx.beginPath();
    ctx.arc(180, 448, 5, 0, TAU);
    ctx.fill();
  });
  glow(ctx, CYAN, 8, 3, () => {
    for (let r = 0; r < 5; r++) {
      ctx.beginPath();
      for (let x = 50; x <= 462; x += 8) ctx[x === 50 ? 'moveTo' : 'lineTo'](x, 520 + r * 38 + Math.sin(x * 0.06 + r) * 7);
      ctx.stroke();
    }
  });
  glow(ctx, BONE, 10, 3, () => {
    ctx.beginPath();
    ctx.ellipse(256, 640, 74, 58, 0, 0, TAU);
    ctx.stroke();
  });
  glow(ctx, TOXIC, 16, 2, () => {
    for (const x of [232, 280]) {
      ctx.beginPath();
      ctx.ellipse(x, 630, 11, 17, 0, 0, TAU);
      ctx.fill();
    }
  });
  glow(ctx, BONE, 6, 2, () => polyline(ctx, [[226, 672], [244, 680], [268, 680], [288, 672]]));
  for (let i = 0; i < 9; i++) tinyEye(ctx, 70 + rand() * 372, 170 + rand() * 40, 7 + rand() * 6);
}

// ---------------------------------------------------------------------------------------------

export const DECK = [
  { name: 'THE WATCHER', numeral: '0', draw: drawWatcher, omen: 'It has been looking at you since before you were born.' },
  { name: 'DEATH', numeral: 'XIII', draw: drawDeath, omen: 'Your name is already carved. The date is only waiting.' },
  { name: 'THE HANGED', numeral: 'XII', draw: drawHanged, omen: 'You will hang from your own choices. Something is tightening.' },
  { name: 'THE HORNED ONE', numeral: 'XV', draw: drawHorned, omen: 'It knows what you did. It remembers all of it.' },
  { name: 'THE TOWER', numeral: 'XVI', draw: drawTower, omen: 'Everything you built is burning. You will hear it from inside.' },
  { name: 'THE DROWNED MOON', numeral: 'XVIII', draw: drawMoon, omen: 'Something under the water is wearing your face.' },
];

function paintBase(ctx, rand) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0e0306');
  bg.addColorStop(1, '#1b0610');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 3500; i++) {
    ctx.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '0,0,0'},${0.02 + rand() * 0.05})`;
    ctx.fillRect(rand() * W, rand() * H, 1 + rand() * 2, 1 + rand() * 2);
  }
  const haze = ctx.createRadialGradient(256, 430, 40, 256, 430, 360);
  haze.addColorStop(0, 'rgba(120,10,30,0.35)');
  haze.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = BONE;
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, W - 64, H - 64);
}

/** Blood drips from the top border, scratches, and a few horizontal glitch slices. */
function paintDecay(ctx, rand, canvas) {
  for (let i = 0; i < 10; i++) {
    const x = 40 + rand() * (W - 80);
    const len = 30 + rand() * 150;
    ctx.fillStyle = '#7a0016';
    ctx.fillRect(x, 18, 3 + rand() * 4, len);
    ctx.beginPath();
    ctx.arc(x + 3, 18 + len, 5, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(220,210,190,0.12)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 28; i++) {
    ctx.beginPath();
    ctx.moveTo(rand() * W, rand() * H);
    ctx.lineTo(rand() * W, rand() * H);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const y = rand() * H;
    const h = 6 + rand() * 26;
    ctx.drawImage(canvas, 0, y, W, h, (rand() - 0.5) * 44, y, W, h);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
}

function paintLabels(ctx, card) {
  ctx.fillStyle = BONE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold 48px ${SERIF}`;
  ctx.fillText(card.numeral, W / 2, 96);
  let size = 44;
  ctx.font = `bold ${size}px ${SERIF}`;
  while (ctx.measureText(card.name).width > W - 110) ctx.font = `bold ${(size -= 2)}px ${SERIF}`;
  ctx.shadowColor = BLOOD;
  ctx.shadowBlur = 10;
  ctx.fillText(card.name, W / 2, H - 78);
  ctx.shadowBlur = 0;
}

function createFaceCanvas(card, seed) {
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(seed);
  paintBase(ctx, rand);
  card.draw(ctx, rand);
  paintLabels(ctx, card);
  paintDecay(ctx, rand, canvas);
  return canvas;
}

function createBackCanvas() {
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(99);
  paintBase(ctx, rand);
  glow(ctx, BLOOD, 10, 2, () => {
    for (let r = 50; r < 260; r += 26) {
      ctx.beginPath();
      ctx.arc(256, 448, r, 0, TAU);
      ctx.stroke();
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      polyline(ctx, [[256 + Math.cos(a) * 50, 448 + Math.sin(a) * 50], [256 + Math.cos(a) * 258, 448 + Math.sin(a) * 258]]);
    }
  });
  ctx.fillStyle = '#12040a';
  ctx.beginPath();
  ctx.arc(256, 448, 96, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.translate(256, 448);
  ctx.scale(0.42, 0.42);
  ctx.translate(-256, -430);
  drawWatcher(ctx, rand);
  ctx.restore();
  paintDecay(ctx, rand, canvas);
  return canvas;
}

export function createCardTextures(renderer) {
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const make = (canvas) => {
    const tex = colorTexture(canvas);
    tex.anisotropy = anisotropy;
    return tex;
  };
  return {
    faces: DECK.map((card, i) => make(createFaceCanvas(card, 200 + i))),
    back: make(createBackCanvas()),
  };
}
