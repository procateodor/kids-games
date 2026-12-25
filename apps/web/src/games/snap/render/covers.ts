import { TAU, noise } from '../../kit/canvas';
import type { G } from './brush';
import { LOOKS } from './scene';

/** The cloths that open with the game's stars (looks.ts): poppies and daisies, a serving tray of light wood, and the gold one with suns. */

const flower = (g: G, x: number, y: number, r: number, thin: number, petals: number, face: string, heart: string) => {
  g.fillStyle = face; g.beginPath(); for (let k = 0; k < petals; k++) { const a = (k / petals) * TAU; const px = x + Math.cos(a) * r * 0.62; const py = y + Math.sin(a) * r * 0.62 * thin; g.moveTo(px + r * 0.46, py); g.ellipse(px, py, r * 0.46, r * 0.4 * thin, a, 0, TAU); } g.fill();
  g.fillStyle = heart; g.beginPath(); g.ellipse(x, y, r * 0.36, r * 0.34 * thin, 0, 0, TAU); g.fill();
};
LOOKS.flowers = {
  hue: 'green',
  cover(g, { x0, x1, y0, y1, rows, cell, many, flat, c, at, edge }) {
    g.fillStyle = c.check; g.fillRect(x0, y0, x1 - x0, y1 - y0); const thin = flat ? 0.62 : 1;
    for (let r = 0; r < rows; r++) for (let i = -many; i < many; i++) { const y = (edge(r) + edge(r + 1)) / 2; const x = at(i * 2 + (r % 2), y); const red = (i + r) % 2 === 0; g.strokeStyle = c.hem; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cell * 0.3, y + cell * 0.3 * thin, x + cell * 0.62, y + cell * 0.18 * thin); g.stroke(); flower(g, x, y, cell * (red ? 0.38 : 0.3), thin, red ? 5 : 8, red ? '#ff5d6c' : '#ffffff', red ? '#5b2130' : '#ffc800'); }
  },
};
LOOKS.tray = {
  hue: 'gold',
  cover(g, { x0, x1, y0, y1, rows, cell, edge }) {
    g.fillStyle = '#edbf83'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let r = 0; r < rows; r++) {
      const a = edge(r); const h = edge(r + 1) - a;
      if (r % 2) { g.fillStyle = '#e2ad6b'; g.fillRect(x0, a, x1 - x0, h); }
      g.strokeStyle = '#c48a48'; g.lineWidth = 1.6; g.lineCap = 'round'; g.globalAlpha = 0.6; g.beginPath();
      for (let i = 0; i < (x1 - x0) / (cell * 1.4); i++) { const x = x0 + (i + noise(i + r * 30)) * cell * 1.4; const y = a + h * (0.25 + 0.5 * noise(i + r * 30 + 7)); g.moveTo(x, y); g.quadraticCurveTo(x + cell * 0.4, y - h * 0.1, x + cell * 0.9, y); }
      g.stroke(); g.globalAlpha = 1; g.fillStyle = '#b07636'; g.fillRect(x0, a, x1 - x0, 1.8);
    }
  },
};
LOOKS.suns = {
  hue: 'gold',
  cover(g, { x0, x1, y0, y1, rows, cell, many, flat, at, edge }) {
    g.fillStyle = '#ffc93a'; g.fillRect(x0, y0, x1 - x0, y1 - y0); const thin = flat ? 0.6 : 1;
    for (let r = 0; r < rows; r++) for (let i = -many; i < many; i++) {
      const y = (edge(r) + edge(r + 1)) / 2; const x = at(i * 2 + (r % 2), y); const q = cell * ((i + r) % 2 ? 0.2 : 0.42);
      g.fillStyle = '#fff3c4'; g.beginPath(); for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; const d = k % 2 ? q * 0.62 : q; if (k) g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * thin); else g.moveTo(x + d, y); } g.closePath(); g.fill();
      g.fillStyle = '#ff9f1c'; g.beginPath(); g.ellipse(x, y, q * 0.42, q * 0.42 * thin, 0, 0, TAU); g.fill();
    }
  },
};
