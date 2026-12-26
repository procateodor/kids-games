/**
 * Tests only: how much of its box a drawn sign paints. Reads the static markup of one `<svg>` (paths, circles, ellipses
 * and rectangles, with their strokes and the `transform`s round them) and gives the painted bounds in the units of its
 * viewBox. Browsers know this too, but jsdom does not. What is drawn only on request (the white border of the stickers)
 * is left out.
 */
type Box = [number, number, number, number];
type Matrix = [number, number, number, number, number, number];
const times = (m: Matrix, n: Matrix): Matrix => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];

function transformOf(text: string): Matrix {
  let m: Matrix = [1, 0, 0, 1, 0, 0];
  for (const [, kind, args] of text.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a = 0, b, c] = args!.split(/[\s,]+/).map(Number);
    if (kind === 'translate') m = times(m, [1, 0, 0, 1, a, b ?? 0]);
    else if (kind === 'scale') m = times(m, [a, 0, 0, b ?? a, 0, 0]);
    else if (kind === 'rotate') {
      const r = (a * Math.PI) / 180, cx = b ?? 0, cy = c ?? 0;
      m = times(times(times(m, [1, 0, 0, 1, cx, cy]), [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]), [1, 0, 0, 1, -cx, -cy]);
    } else throw new Error(`transform ${kind}`);
  }
  return m;
}

const STEPS = 24;
/** Points along a path (curves in small steps). */
function points(d: string): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let x = 0, y = 0, x0 = 0, y0 = 0, cx = 0, cy = 0;
  const curve = (p: Array<[number, number]>) => {
    for (let i = 1; i <= STEPS; i++) {
      let q = p;
      while (q.length > 1) q = q.slice(1).map(([bx, by], k) => [q[k]![0] + ((bx - q[k]![0]) * i) / STEPS, q[k]![1] + ((by - q[k]![1]) * i) / STEPS]);
      out.push(q[0]!);
    }
  };
  for (const [, letter, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    let L = letter!;
    // (the two flags of an arc may stand glued to what follows)
    const n = (/a/i.test(L) ? rest!.replace(/((?:-?[\d.]+[\s,]*){3})([01])[\s,]*([01])/g, '$1 $2 $3 ') : rest!).match(/-?(?:\d*\.\d+|\d+)/g)?.map(Number) ?? [];
    const size = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, a: 7, z: 0 }[L.toLowerCase()];
    if (size === undefined) throw new Error(`path ${L}`);
    let i = 0;
    do {
      const v = n.slice(i, i + size);
      const up = L === L.toUpperCase(), dx = up ? 0 : x, dy = up ? 0 : y;
      const k = L.toLowerCase();
      if (k === 'z') { x = x0; y = y0; }
      else if (k === 'h') { x = v[0]! + dx; out.push([x, y]); }
      else if (k === 'v') { y = v[0]! + dy; out.push([x, y]); }
      else if (k === 'm' || k === 'l') { x = v[0]! + dx; y = v[1]! + dy; out.push([x, y]); if (k === 'm') { x0 = x; y0 = y; L = up ? 'L' : 'l'; } }
      else if (k === 'a') {
        const [rx, ry, , large, sweep] = v as [number, number, number, number, number], ex = v[5]! + dx, ey = v[6]! + dy;
        // (no arc here leans, so its axes are the page's)
        const px = (x - ex) / 2 / rx, py = (y - ey) / 2 / ry, len = px * px + py * py, s = len > 1 ? Math.sqrt(len) : 1, RX = rx * s, RY = ry * s;
        const f = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, s * s / len - 1)) / s;
        const ux = f * py * s, uy = -f * px * s, mx = (x + ex) / 2 + ux * RX / s, my = (y + ey) / 2 + uy * RY / s;
        const from = Math.atan2((y - my) / RY, (x - mx) / RX);
        let turn = Math.atan2((ey - my) / RY, (ex - mx) / RX) - from;
        if (sweep && turn < 0) turn += 2 * Math.PI; else if (!sweep && turn > 0) turn -= 2 * Math.PI;
        for (let j = 1; j <= STEPS; j++) out.push([mx + RX * Math.cos(from + (turn * j) / STEPS), my + RY * Math.sin(from + (turn * j) / STEPS)]);
        x = ex; y = ey;
      } else {
        const p: Array<[number, number]> = [[x, y]];
        if (k === 's') p.push([2 * x - cx, 2 * y - cy]);
        for (let j = 0; j < v.length; j += 2) p.push([v[j]! + dx, v[j + 1]! + dy]);
        curve(p);
        [cx, cy] = p[p.length - 2]!;
        [x, y] = p[p.length - 1]!;
      }
      if (k !== 'c' && k !== 's') { cx = x; cy = y; }
      i += size;
    } while (size && i < n.length);
  }
  return out;
}

/** The painted bounds of a sign and its viewBox, each as left, top, right, bottom. */
export function inkOf(svg: string): { ink: Box; box: Box } {
  const box = /viewBox="([^"]+)"/.exec(svg)![1]!.split(/[\s,]+/).map(Number);
  const ink: Box = [Infinity, Infinity, -Infinity, -Infinity];
  const stack: Matrix[] = [[1, 0, 0, 1, 0, 0]];
  const strokes = [0];
  let hidden = 0;
  for (const [, close, tag, attrs, alone] of svg.matchAll(/<(\/?)(\w+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g)) {
    if (tag === 'svg' || tag === 'title') continue;
    if (close) { if (tag === 'g') { stack.pop(); strokes.pop(); if (hidden) hidden--; } continue; }
    const a = (name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(attrs!)?.[1];
    const style = a('style') ?? '';
    const only = style.includes('--sticker-border');
    let m = times(stack.at(-1)!, transformOf(a('transform') ?? ''));
    if (style.includes('--sticker-lip')) m = times(m, [1, 0, 0, 1, 0, 1]);
    const width = Number(a('stroke-width') ?? strokes.at(-1));
    if (tag === 'g') { stack.push(m); strokes.push(width); if (hidden || only) hidden++; if (alone) throw new Error('empty g'); continue; }
    if (hidden || only) continue;
    const v = (name: string) => Number(a(name) ?? 0);
    const at: Array<[number, number]> = tag === 'path' ? points(a('d')!)
      : tag === 'rect' ? [[v('x'), v('y')], [v('x') + v('width'), v('y') + v('height')]]
        : Array.from({ length: 64 }, (_, i) => [v('cx') + (v('rx') || v('r')) * Math.cos((i * Math.PI) / 32), v('cy') + (v('ry') || v('r')) * Math.sin((i * Math.PI) / 32)]);
    const painted = /stroke-(?!width|line)/.test(a('class') ?? '') || (a('stroke') ?? 'none') !== 'none';
    const half = (painted ? width : 0) / 2 * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
    for (const [px, py] of at) {
      const X = m[0] * px + m[2] * py + m[4], Y = m[1] * px + m[3] * py + m[5];
      ink[0] = Math.min(ink[0], X - half); ink[1] = Math.min(ink[1], Y - half); ink[2] = Math.max(ink[2], X + half); ink[3] = Math.max(ink[3], Y + half);
    }
  }
  return { ink, box: [box[0]!, box[1]!, box[0]! + box[2]!, box[1]! + box[3]!] };
}
