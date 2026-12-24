import { CLOTH, type Cover } from './scene';

/** The cloth on a table: its weave, running together towards the far edge, its folds where it falls, its hem. */

/** Squares: bands across bands, darker where they cross. */
const check: Cover = (g, { rows, many, c, x0, x1, at, edge, strips }) => {
  g.fillStyle = c.check; strips(2, 1);
  g.beginPath(); for (let r = 0; r < rows; r += 2) g.rect(x0, edge(r), x1 - x0, edge(r + 1) - edge(r)); g.fill();
  g.fillStyle = c.deep;
  g.beginPath();
  for (let r = 0; r < rows; r += 2) for (let i = -many * 2; i < many * 2; i += 2) { const a = edge(r); const b = edge(r + 1); g.moveTo(at(i, a), a); g.lineTo(at(i + 1, a), a); g.lineTo(at(i + 1, b), b); g.lineTo(at(i, b), b); g.closePath(); }
  g.fill();
};

CLOTH.lay = (g, l, p, { cover = check, hue }, x0, x1, bottom) => {
  const { back, front, cx } = l;
  const deep = front - back;
  const c = p.cloths[hue];
  const cell = Math.max(26, Math.min(60, l.half * 0.19));
  // the shade under it, the cover's fall, then its top
  const fall = Math.min(bottom - front + 8, cell * 1.9);
  if (front + fall < bottom) { g.fillStyle = p.shadow; g.fillRect(x0, front, x1 - x0, bottom - front); g.fillRect(x0, front, x1 - x0, fall + 14); }
  const hem = (drop: number) => {
    g.beginPath(); g.moveTo(x0, front - 2); g.lineTo(x1, front - 2);
    const n = Math.ceil((x1 - cx) / cell) + 1;
    g.lineTo(x1, front + fall - cell * 0.3 + drop);
    for (let i = n; i > -n; i--) { const x = cx + i * cell; g.quadraticCurveTo(x - cell / 2, front + fall + cell * 0.34 + drop, x - cell, front + fall - cell * 0.3 + drop); }
    g.closePath();
  };
  const many = Math.ceil(((x1 - x0) / cell) / 2) + 2;
  /** The cover's pattern between two heights: the near edge is the wide one, the lines run together a little towards the far one. */
  const pattern = (y0: number, y1: number, rows: number, narrow: number) => {
    const at = (i: number, y: number) => cx + i * cell * (1 - narrow * (1 - (y - y0) / (y1 - y0)));
    const edge = (r: number) => y0 + (y1 - y0) * (r / rows) ** (narrow ? 1.25 : 1);
    const strips = (step: number, wide: number) => { g.beginPath(); for (let i = -many * 2; i < many * 2; i += step) { g.moveTo(at(i, y0), y0); g.lineTo(at(i + wide, y0), y0); g.lineTo(at(i + wide, y1), y1); g.lineTo(at(i, y1), y1); g.closePath(); } g.fill(); };
    cover(g, { x0, x1, y0, y1, rows, cell, many, flat: narrow > 0, c, at, edge, strips });
  };
  hem(5); g.fillStyle = c.hem; g.fill();
  g.save();
  hem(0); g.fillStyle = c.cloth; g.fill(); g.clip();
  pattern(front, front + cell * 4, 4, 0);
  // the fall is in its own shade, with folds
  g.fillStyle = c.shade; g.fillRect(x0, front, x1 - x0, fall + cell);
  g.globalAlpha = 0.6;
  g.beginPath();
  for (let i = -many; i < many; i++) { const x = cx + (i + 0.5) * cell * 2; g.moveTo(x, front); g.lineTo(x + cell * 0.36, front + fall + cell); g.lineTo(x - cell * 0.36, front + fall + cell); g.closePath(); }
  g.fill();
  g.restore();
  g.save();
  g.beginPath(); g.rect(x0, back, x1 - x0, deep); g.clip();
  g.fillStyle = c.cloth; g.fillRect(x0, back, x1 - x0, deep);
  pattern(back, front, Math.max(3, Math.min(9, Math.round(deep / cell / 0.62) | 1)), 0.12);
  g.restore();
  // the far edge's thickness and the near edge's light
  g.fillStyle = c.hem; g.fillRect(x0, back - 3, x1 - x0, 4);
  g.fillStyle = p.shine; g.globalAlpha = p.dark ? 0.18 : 0.5; g.fillRect(x0, front - 3, x1 - x0, 3); g.globalAlpha = 1;
};
