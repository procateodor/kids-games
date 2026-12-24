import { TAU, clamp, clamp01, easeInOut, easeOutBack, easeOutCubic, lerp, noise } from '../../kit/canvas';
import { CRACKS, artOf, band, radius } from './brush';
import { BREAK, WORD_MS } from './effects';
import './crumbs';

/** How a thing cracks as it is bent, and what pops when it gives; it comes with the first goods (packs.ts). */

/** Fine cracks in the skin, inside its outline: from the crease outwards as it bends, all over when it is hurried. */
CRACKS.skin = (g, o, k, s) => {
  const { A, seed } = o;
  // (a round thing's cracks are no bolder than a long one's)
  const H = Math.min(o.H, A * 0.26);
  const kind = artOf(o.kind).cracks;
  const pale = kind === 'ice';
  g.lineCap = 'round'; g.lineJoin = 'round';
  const reach = Math.max(k.crack, k.stress * 0.8);
  artOf(o.kind).whiten?.(g, o, k);
  for (let pass = 0; pass < 2; pass++) {
    g.strokeStyle = pass ? (pale ? '#ffffff' : s.deep) : (pale ? s.deep : s.light);
    g.globalAlpha = pass ? 1 : pale ? 0.5 : 0.65;
    g.lineWidth = Math.max(1.2, H * (pass ? 0.085 : 0.075));
    const dy = pass ? 0 : H * 0.075;
    g.beginPath();
    const crackLine = (u0: number, f0: number, way: number, grown: number, n: number, key: number) => {
      let u = u0; let f = f0;
      let c = o.curve.at(u, f * radius(o, u));
      g.moveTo(c.x, c.y + dy);
      for (let j = 0; j < n; j++) {
        const part = clamp01(grown * n - j);
        if (part <= 0) break;
        u += (way * H * (0.14 + 0.32 * noise(key + j * 3)) * part) / A;
        f += k.dir * (0.16 + 0.42 * noise(key + j * 3 + 1)) * part * (j % 2 ? 0.45 : 1);
        c = o.curve.at(u, f * radius(o, clamp(u, -0.99, 0.99)));
        g.lineTo(c.x, c.y + dy);
      }
    };
    // from the stretched side, one after another, to both sides of the crease
    if (k.crack > 0.02 && kind !== 'tile') for (let i = 0; i < 6; i++) {
      const grown = clamp01(k.crack * 1.7 - i * 0.17);
      if (grown <= 0) continue;
      const way = i % 2 ? 1 : -1;
      crackLine(k.crease + (way * H * (0.1 + i * 0.13)) / A, -k.dir, way, grown, 4, seed * 3 + i * 17);
    }
    if (k.crack > 0.02 && kind === 'tile') for (let i = 0; i < 4; i++) {
      const grown = clamp01(k.crack * 1.5 - i * 0.2);
      if (grown > 0) crackLine(k.crease, -k.dir * (0.75 - i * 0.42), i % 2 ? 1 : -1, grown * 0.8, 3, seed * 3 + i * 17);
    }
    // hurried, it crazes from end to end
    if (k.stress > 0.05) for (let i = 0; i < 12; i++) {
      const u = -0.86 + i * 0.155;
      const grown = clamp01(reach * 1.9 - Math.abs(u - k.crease) * 1.1);
      if (grown > 0) crackLine(u, noise(seed + i + 200) * 1.2 - 0.8, i % 2 ? 1 : -1, grown, 3, seed * 5 + i * 11);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  // worn to and fro, the skin pales at the crease
  if (k.wear > 0) {
    g.fillStyle = s.inside; g.globalAlpha = 0.25 + k.wear * 0.45;
    g.beginPath(); band(g, o, k.crease - ((0.3 + k.wear) * H) / A, k.crease + ((0.3 + k.wear) * H) / A, -1.1, 1.1); g.fill();
    g.globalAlpha = 1;
  }
};

/** The mouth of the crack on the stretched side, with the inside showing in it, and the fibres that still hold. */
CRACKS.mouth = (g, o, k, s) => {
  const { H, A, seed, curve: c } = o;
  const t = artOf(o.kind);
  const tile = t.cracks === 'tile';
  const open = clamp01((k.crack - 0.22) / 0.78) * clamp01(Math.abs(k.bend) * 1.3 + 0.1);
  const up = -k.dir;
  if (open > 0) {
    const r = radius(o, k.crease);
    const wide = open * H * (t.mouth ?? 0.62);
    const deep = r * (1.02 - 2 * clamp01(open * (tile ? 0.92 : 0.76)));
    const mouth = (w: number, d: number) => {
      const n = 5;
      g.beginPath();
      for (let i = 0; i <= n; i++) { const m = i / n; const v = lerp(r * 1.03, d, m); c.at(k.crease + ((-w / 2) * (1 - m) + (noise(seed + i) - 0.5) * w * 0.34 * (m < 1 ? 1 : 0)) / A, up * v); if (i) g.lineTo(c.x, c.y); else g.moveTo(c.x, c.y); }
      for (let i = n; i >= 0; i--) { const m = i / n; const v = lerp(r * 1.03, d, m); c.at(k.crease + ((w / 2) * (1 - m) + (noise(seed + i + 9) - 0.5) * w * 0.34 * (m < 1 ? 1 : 0)) / A, up * v); g.lineTo(c.x, c.y); }
      g.closePath();
    };
    mouth(wide * 1.25 + H * 0.06, deep - H * 0.08); g.fillStyle = t.cracks === 'ice' ? s.shade : s.deep; g.fill();
    mouth(wide, deep + r * 0.1); g.fillStyle = tile ? s.inside : s.insideShade; g.fill();
    if (!tile) { mouth(wide * 0.55, deep + r * 0.45); g.fillStyle = s.inside; g.fill(); }
    t.strands?.gap(g, o, k, s, open, wide, r);
  }
  if (k.fray > 0) t.strands?.tuft(g, o, k, s);
};

/** The burst behind the break: a star that opens at once and is gone in a third of a second, and a few strokes flying out of it. */
BREAK.burst = (g, x, y, r, age, p, still) => {
  if (age < 0 || age > 420) return;
  const star = (size: number, thin: number, turn: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    const n = 11;
    for (let i = 0; i < n * 2; i++) {
      const a = turn + (i / (n * 2)) * TAU;
      const d = size * (i % 2 ? thin : 0.78 + 0.22 * Math.sin(i * 2.4));
      if (i) g.lineTo(x + Math.cos(a) * d * 1.15, y + Math.sin(a) * d * 0.9); else g.moveTo(x + Math.cos(a) * d * 1.15, y + Math.sin(a) * d * 0.9);
    }
    g.closePath(); g.fill();
  };
  const a0 = g.globalAlpha;
  // it closes again instead of fading: yellow seen through on the green meadow would be a third colour
  const grow = still ? 0.8 : (0.45 + 0.55 * easeOutCubic(clamp01(age / 90))) * (1 - easeInOut(clamp01((age - 130) / 170)));
  if (still) g.globalAlpha = a0 * clamp01((330 - age) / 170);
  if (age < 300) { star(r * grow, 0.52, 0.2, p.burst); star(r * grow * 0.72, 0.56, 0.36, p.burstHot); }
  if (!still) {
    const k = clamp01((age - 30) / 390);
    if (k > 0 && k < 1) {
      g.globalAlpha = a0 * (1 - k);
      g.strokeStyle = p.burstHot; g.lineCap = 'round'; g.lineWidth = r * 0.055 * (1 - k * 0.6);
      g.beginPath();
      for (let i = 0; i < 9; i++) { const a = 0.35 + (i / 9) * TAU; const d0 = r * (0.8 + easeOutCubic(k) * 0.75); const d1 = d0 + r * 0.3 * (1 - k); g.moveTo(x + Math.cos(a) * d0 * 1.15, y + Math.sin(a) * d0 * 0.9); g.lineTo(x + Math.cos(a) * d1 * 1.15, y + Math.sin(a) * d1 * 0.9); }
      g.stroke();
    }
  }
  g.globalAlpha = a0;
};

/** The word of the break („TROSC!”): its letters pop one after another on a slant, hold for `life`, and go. */
BREAK.word = (g, text, x, y, size, age, font, p, still, minX, maxX, rim, life) => {
  if (!text || age < 0 || age > life) return;
  const a0 = g.globalAlpha;
  g.save();
  g.font = `900 ${Math.round(size)}px ${font}`;
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const wide = g.measureText(text).width;
  const fit = Math.min(1, (maxX - minX - 20) / (wide * 1.1));
  const half = (wide * fit) / 2 + 10;
  g.translate(Math.max(minX + half, Math.min(maxX - half, x)), y - (still ? 0 : easeOutCubic(age / WORD_MS) * size * 0.35));
  g.rotate(-0.09);
  g.scale(fit, fit);
  g.globalAlpha = a0 * clamp01((life - age) / 140);
  // all the rims first, so no letter's rim lies over its neighbour
  for (let pass = 0; pass < 3; pass++) {
    g.lineWidth = size * (pass === 0 ? 0.42 : 0.24);
    g.strokeStyle = pass === 0 ? p.word : rim;
    g.fillStyle = p.word;
    let at = -wide / 2;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]!;
      const w = g.measureText(ch).width;
      const k = still ? 1 : easeOutBack(clamp01((age - i * 16) / 150));
      if (k > 0.01) {
        g.save();
        g.translate(at + w / 2, Math.sin((i / Math.max(1, text.length - 1)) * Math.PI) * -size * 0.13);
        g.scale(k, k); g.rotate((i / Math.max(1, text.length - 1) - 0.5) * 0.22);
        if (pass < 2) g.strokeText(ch, -w / 2, pass === 0 ? size * 0.03 : 0); else g.fillText(ch, -w / 2, 0);
        g.restore();
      }
      at += w;
    }
  }
  g.restore();
};
