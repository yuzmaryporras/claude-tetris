'use strict';

const SKIN_STORAGE_KEY = 'tetris-skin';
const DEFAULT_SKIN = 'retro';
const GHOST_OUTLINE_ALPHA = 0.7;

const RETRO_COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#90caf9', // J - pale blue
  '#ffb74d', // L - orange
  '#b0bec5', // N - metallic gray (nut)
];

const NEON_COLORS = [
  null,
  '#00f0ff',
  '#fff200',
  '#d500ff',
  '#39ff14',
  '#ff1744',
  '#2979ff',
  '#ff9100',
  '#e0f7fa',
];

const PASTEL_COLORS = [
  null,
  '#a8e6ef',
  '#fff1a8',
  '#d9b8f0',
  '#b9efc3',
  '#f7b6b6',
  '#b7d3f7',
  '#ffd3a3',
  '#d3dde2',
];

const PIXEL_COLORS = [
  null,
  '#29b6c7',
  '#e6b800',
  '#9c3fc0',
  '#3f9f3f',
  '#d03a3a',
  '#3a7bd0',
  '#e0801a',
  '#7d8f99',
];

const NEON_GLOW_RATIO = 0.5;
const PASTEL_RADIUS_RATIO = 0.3;
const PIXEL_CELLS_PER_BLOCK = 6;

function roundedRectPath(context, x, y, w, h, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + w, y, x + w, y + h, radius);
  context.arcTo(x + w, y + h, x, y + h, radius);
  context.arcTo(x, y + h, x, y, radius);
  context.arcTo(x, y, x + w, y, radius);
  context.closePath();
}

function outlineGhost(context, px, py, side, color, alpha, radius) {
  if (alpha === undefined || alpha >= 1) return;
  context.globalAlpha = GHOST_OUTLINE_ALPHA;
  context.strokeStyle = color;
  context.lineWidth = 1.5;
  if (radius) {
    roundedRectPath(context, px + 0.75, py + 0.75, side - 1.5, side - 1.5, radius);
    context.stroke();
  } else {
    context.strokeRect(px + 0.75, py + 0.75, side - 1.5, side - 1.5);
  }
}

const SKINS = {
  retro: {
    nombre: 'Retro',
    colors: RETRO_COLORS,
    drawBlock(context, x, y, colorIndex, size, alpha) {
      context.globalAlpha = alpha ?? 1;
      context.fillStyle = this.colors[colorIndex];
      context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
      context.globalAlpha = 1;
    },
  },

  neon: {
    nombre: 'Neon',
    colors: NEON_COLORS,
    drawBlock(context, x, y, colorIndex, size, alpha) {
      const color = this.colors[colorIndex];
      const px = x * size + 2;
      const py = y * size + 2;
      const side = size - 4;
      context.globalAlpha = alpha ?? 1;
      context.shadowColor = color;
      context.shadowBlur = size * NEON_GLOW_RATIO;
      context.fillStyle = color;
      context.fillRect(px, py, side, side);
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';
      context.fillStyle = 'rgba(0,0,0,0.45)';
      context.fillRect(px + 4, py + 4, side - 8, side - 8);
      outlineGhost(context, px, py, side, color, alpha);
      context.globalAlpha = 1;
    },
  },

  pastel: {
    nombre: 'Pastel',
    colors: PASTEL_COLORS,
    drawBlock(context, x, y, colorIndex, size, alpha) {
      const color = this.colors[colorIndex];
      const px = x * size + 1.5;
      const py = y * size + 1.5;
      const side = size - 3;
      const radius = size * PASTEL_RADIUS_RATIO;
      context.globalAlpha = alpha ?? 1;
      roundedRectPath(context, px, py, side, side, radius);
      context.fillStyle = color;
      context.fill();
      context.lineWidth = 1.5;
      context.strokeStyle = 'rgba(80,60,100,0.35)';
      context.stroke();
      roundedRectPath(context, px + 3, py + 3, side - 6, side * 0.25, radius / 2);
      context.fillStyle = 'rgba(255,255,255,0.45)';
      context.fill();
      outlineGhost(context, px, py, side, 'rgb(120,90,150)', alpha, radius);
      context.globalAlpha = 1;
    },
  },

  pixel: {
    nombre: 'Pixel art',
    colors: PIXEL_COLORS,
    drawBlock(context, x, y, colorIndex, size, alpha) {
      const color = this.colors[colorIndex];
      const px = x * size + 1;
      const py = y * size + 1;
      const side = size - 2;
      const cell = Math.floor(side / PIXEL_CELLS_PER_BLOCK);
      context.globalAlpha = alpha ?? 1;
      context.fillStyle = color;
      context.fillRect(px, py, side, side);
      for (let row = 0; row < PIXEL_CELLS_PER_BLOCK; row++) {
        for (let col = 0; col < PIXEL_CELLS_PER_BLOCK; col++) {
          if ((row + col) % 2) continue;
          context.fillStyle = 'rgba(255,255,255,0.18)';
          context.fillRect(px + col * cell, py + row * cell, cell, cell);
        }
      }
      context.fillStyle = 'rgba(0,0,0,0.35)';
      context.fillRect(px, py + side - cell, side, cell);
      context.fillRect(px + side - cell, py, cell, side);
      context.fillStyle = 'rgba(255,255,255,0.5)';
      context.fillRect(px, py, side - cell, cell);
      context.fillRect(px, py, cell, side - cell);
      outlineGhost(context, px, py, side, color, alpha);
      context.globalAlpha = 1;
    },
  },
};

let activeSkin = SKINS[DEFAULT_SKIN];

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  activeSkin.drawBlock(context, x, y, colorIndex, size, alpha);
}

function readSavedSkin() {
  try {
    const saved = localStorage.getItem(SKIN_STORAGE_KEY);
    return Object.prototype.hasOwnProperty.call(SKINS, saved) ? saved : DEFAULT_SKIN;
  } catch (e) {
    return DEFAULT_SKIN;
  }
}

function applySkin(name) {
  const skinName = Object.prototype.hasOwnProperty.call(SKINS, name) ? name : DEFAULT_SKIN;
  activeSkin = SKINS[skinName];
  document.documentElement.setAttribute('data-skin', skinName);
  skinSelect.value = skinName;
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, skinName);
  } catch (e) {
    // sin almacenamiento disponible: la skin solo dura la sesión
  }
  gridLineColor = getComputedStyle(document.documentElement).getPropertyValue('--grid-line').trim();
  if (board && current) {
    draw();
    drawNext();
  }
}

const skinSelect = document.getElementById('skin-select');

for (const [key, skin] of Object.entries(SKINS)) {
  const option = document.createElement('option');
  option.value = key;
  option.textContent = skin.nombre;
  skinSelect.appendChild(option);
}

skinSelect.addEventListener('change', () => {
  applySkin(skinSelect.value);
  skinSelect.blur();
});
