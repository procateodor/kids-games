import { noise } from '../../kit/canvas';
import { jag, radius, type Fibres } from './brush';

/** How twigs, spaghetti and celery break: along the grain. */
export const FIBRES: Fibres = {
  // splinters of several lengths, the pale ones in front
  ends(g, o, at, end, s, r) {
    const { H, A, curve: c } = o;
    for (let pass = 0; pass < 3; pass++) {
      g.fillStyle = pass === 0 ? s.insideShade : pass === 1 ? s.inside : s.insideLight;
      g.beginPath();
      const n = 7 - pass;
      for (let i = 0; i < n; i++) {
        const k = o.seed * 13 + pass * 20 + i + (end > 0 ? 50 : 0);
        const q = ((i + 0.5) / n) * 1.86 - 0.93;
        const wide = (r / n) * (pass === 2 ? 0.45 : 1.25);
        const long = end * H * (pass === 0 ? 0.7 : 0.45) * (0.7 + 1.9 * noise(k) * (1 - 0.5 * Math.abs(q)));
        const from = (jag(o, at, q) * 0.5 - end * H * 0.9) / A;
        c.at(at + from, q * r - wide); g.moveTo(c.x, c.y);
        c.at(at + (jag(o, at, q) * 0.4 + long) / A, q * r * 1.04 + (noise(k + 7) - 0.5) * r * 0.3); g.lineTo(c.x, c.y);
        c.at(at + from, q * r + wide); g.lineTo(c.x, c.y);
        g.closePath();
      }
      g.fill();
    }
  },
  // strands across the gap, letting go one by one
  gap(g, o, k, s, open, wide, r) {
    const { H, A, curve: c } = o; const up = -k.dir;
    g.strokeStyle = s.insideLight; g.lineWidth = Math.max(1.2, H * 0.1); g.lineCap = 'round';
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      if (open * 6 > i + 2.2) continue;
      const v = r * (0.92 - i * 0.24);
      c.at(k.crease - (wide * (0.62 - i * 0.05)) / A, up * v); g.moveTo(c.x, c.y);
      const x0 = c.x; const y0 = c.y;
      c.at(k.crease + (wide * (0.62 - i * 0.05)) / A, up * v);
      g.quadraticCurveTo((x0 + c.x) / 2, (y0 + c.y) / 2 + up * H * -0.12, c.x, c.y);
    }
    g.stroke();
  },
  // too slow: the fibres part and stand up in a tuft instead of giving
  tuft(g, o, k, s) {
    const { H, A, seed, curve: c } = o; const up = -k.dir;
    const r = radius(o, k.crease);
    for (let pass = 0; pass < 2; pass++) {
      g.strokeStyle = pass ? s.inside : s.insideShade; g.lineCap = 'round'; g.lineWidth = Math.max(1.4, H * (pass ? 0.1 : 0.15));
      g.beginPath();
      for (let i = 0; i < 9; i++) {
        const f = (i - 4) / 4;
        const long = H * (0.5 + 1.1 * noise(seed + i + 300)) * k.fray;
        c.at(k.crease + (f * H * 0.9) / A, up * r * 0.8); g.moveTo(c.x, c.y);
        const x0 = c.x; const y0 = c.y;
        c.at(k.crease + (f * H * 0.9 + f * long * 1.1) / A, up * (r * 0.9 + long));
        g.quadraticCurveTo(x0, (y0 + c.y) / 2, c.x + (pass ? 0 : 1), c.y);
      }
      g.stroke();
    }
  },
};
