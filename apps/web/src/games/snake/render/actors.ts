import type { Palette } from './palette';

/**
 * The living things on Snake's board: the snake's body and head, the guards that walk their rounds, and the portals.
 * Each is drawn flat, as the cast is (D-137), from plain numbers the renderer works out for the frame.
 */

const TAU = Math.PI * 2;
const dot = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };

/**
 * The body as ONE filled shape (D-135: pieces drawn one by one met at seams, and showed darker overlaps when see-through),
 * of one width as far as its tail, which narrows to a soft tip. `begin`, then a line of points for each run of cells
 * (a portal or the board's edge splits the body in two), then `fill`. The points are bends of a quarter circle joined by
 * straight runs; the shape is discs along that line joined by their hulls, all wound one way, so they fill as one.
 */
export class BodyPath {
  private x = new Float32Array(256);
  private y = new Float32Array(256);
  private d = new Float32Array(256);
  /** 1 where a new line starts. */
  private cut = new Uint8Array(256);
  private n = 0;
  private length = 0;

  begin() { this.n = 0; this.length = 0; }

  private put(x: number, y: number, cut: boolean) {
    if (this.n === this.x.length) {
      const grow = <T extends Float32Array | Uint8Array>(a: T): T => { const b = new (a.constructor as new (n: number) => T)(a.length * 2); b.set(a); return b; };
      this.x = grow(this.x); this.y = grow(this.y); this.d = grow(this.d); this.cut = grow(this.cut);
    }
    const i = this.n++;
    if (!cut) this.length += Math.hypot(x - this.x[i - 1]!, y - this.y[i - 1]!);
    this.x[i] = x; this.y[i] = y; this.d[i] = this.length; this.cut[i] = cut ? 1 : 0;
  }

  /** Along a straight run to (x, y). */
  private to(x: number, y: number) {
    if (Math.hypot(x - this.x[this.n - 1]!, y - this.y[this.n - 1]!) > 0.01) this.put(x, y, false);
  }

  /** One run of the body: `pts` as x, y pairs from the head's end to the tail's; bends are rounded up to `R`. */
  line(pts: readonly number[], R: number) {
    const m = pts.length / 2;
    this.put(pts[0]!, pts[1]!, true);
    for (let k = 1; k < m - 1; k++) {
      const x = pts[k * 2]!; const y = pts[k * 2 + 1]!;
      let ux = x - pts[k * 2 - 2]!; let uy = y - pts[k * 2 - 1]!;
      let vx = pts[k * 2 + 2]! - x; let vy = pts[k * 2 + 3]! - y;
      const before = Math.hypot(ux, uy); const after = Math.hypot(vx, vy);
      // a bend can be no rounder than the straight runs on either side of it allow: next to the head and the tail
      // those runs are part of a cell, so the bend opens as the head leaves it and closes as the tail arrives
      const r = Math.min(R, before, after);
      if (r < 0.5) { this.to(x, y); continue; }
      ux /= before; uy /= before; vx /= after; vy /= after;
      this.to(x - ux * r, y - uy * r);
      if (Math.abs(ux * vy - uy * vx) < 0.05) { this.to(x + vx * r, y + vy * r); continue; }
      const cx = x - ux * r + vx * r; const cy = y - uy * r + vy * r;
      const turns = Math.max(2, Math.ceil((r / R) * 6));
      for (let i = 1; i <= turns; i++) {
        const a = (i / turns) * Math.PI * 0.5;
        this.put(cx - vx * r * Math.cos(a) + ux * r * Math.sin(a), cy - vy * r * Math.cos(a) + uy * r * Math.sin(a), false);
      }
    }
    if (m > 1) this.to(pts[m * 2 - 2]!, pts[m * 2 - 1]!);
  }

  /** Fills the body, `half` its half width, narrowing over the last `taper` of its length to `tip` of that. */
  fill(c: CanvasRenderingContext2D, half: number, taper: number, tip: number) {
    const over = Math.min(taper, this.length * 0.6) || 1;
    const at = (d: number) => half * (tip + (1 - tip) * Math.sin(Math.min(1, (this.length - d) / over) * Math.PI * 0.5));
    c.beginPath();
    for (let i = 0; i < this.n; i++) {
      const x = this.x[i]!; const y = this.y[i]!; const d = this.d[i]!;
      dot(c, x, y, at(d));
      if (this.cut[i]) continue;
      const lx = this.x[i - 1]!; const ly = this.y[i - 1]!; const ld = this.d[i - 1]!;
      const len = d - ld || 1;
      const nx = -(y - ly) / len; const ny = (x - lx) / len;
      // one hull for a run of one width, a few short ones where the tail narrows
      const k = d > this.length - over ? Math.ceil(len / (half * 0.6)) : 1;
      for (let q = 0; q < k; q++) {
        const f0 = q / k; const f1 = (q + 1) / k;
        const x0 = lx + (x - lx) * f0; const y0 = ly + (y - ly) * f0; const x1 = lx + (x - lx) * f1; const y1 = ly + (y - ly) * f1;
        const r0 = at(ld + len * f0); const r1 = at(ld + len * f1);
        c.moveTo(x0 - nx * r0, y0 - ny * r0); c.lineTo(x1 - nx * r1, y1 - ny * r1); c.lineTo(x1 + nx * r1, y1 + ny * r1); c.lineTo(x0 + nx * r0, y0 + ny * r0); c.closePath();
      }
    }
    c.fill();
  }
}

export interface HeadLook {
  /** Which way it faces, in radians. */
  angle: number;
  face: string;
  /** 0 shut, 1 wide open for a bite. */
  mouth: number;
  /** 1 just after a bite, falling to 0: it chews. */
  chew: number;
  /** 1 just after a bump, falling to 0: it is squashed. */
  bump: number;
  /** How far the tongue is out, 0 to 1. */
  tongue: number;
  /** How far its eyes are shut, 0 to 1. */
  blink: number;
  eyes: 'open' | 'glad' | 'dizzy' | 'wide';
  /** Where it looks, a unit or less, on the screen. */
  lookX: number;
  lookY: number;
}

/** The head, about the origin, `r` its half width: a round snout, two dot eyes with a glint, pink cheeks. */
export function drawHead(c: CanvasRenderingContext2D, pal: Palette, r: number, h: Readonly<HeadLook>) {
  const cos = Math.cos(h.angle); const sin = Math.sin(h.angle);
  c.save();
  c.rotate(h.angle);
  const chew = Math.sin(h.chew * Math.PI * 3) * h.chew;
  c.scale(1 - h.bump * 0.2 - chew * 0.05, 1 + h.bump * 0.14 + chew * 0.09);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (h.tongue > 0) {
    const out = r * (0.95 + 0.62 * h.tongue);
    c.strokeStyle = pal.apple;
    c.lineWidth = Math.max(1.5, r * 0.12);
    c.beginPath();
    c.moveTo(r * 0.8, 0); c.lineTo(out, 0); c.lineTo(out + r * 0.2, -r * 0.17); c.moveTo(out, 0); c.lineTo(out + r * 0.2, r * 0.17);
    c.stroke();
  }
  c.fillStyle = h.face;
  c.beginPath();
  c.moveTo(-r, 0);
  c.bezierCurveTo(-r, -r * 0.68, -r * 0.6, -r, -r * 0.04, -r);
  c.bezierCurveTo(r * 0.62, -r, r * 1.16, -r * 0.62, r * 1.16, 0);
  c.bezierCurveTo(r * 1.16, r * 0.62, r * 0.62, r, -r * 0.04, r);
  c.bezierCurveTo(-r * 0.6, r, -r, r * 0.68, -r, 0);
  c.fill();
  // flat pink cheeks, solid (a see-through pink over green goes brown)
  c.fillStyle = 'rgb(255 143 196)';
  c.beginPath();
  c.ellipse(-r * 0.16, -r * 0.74, r * 0.2, r * 0.13, 0, 0, TAU);
  c.moveTo(r * 0.04, r * 0.74); c.ellipse(-r * 0.16, r * 0.74, r * 0.2, r * 0.13, 0, 0, TAU);
  c.fill();
  if (h.mouth > 0.02) {
    const w = r * (0.16 + 0.12 * h.mouth); const t = r * (0.14 + 0.42 * h.mouth);
    c.fillStyle = pal.snakeEdge;
    c.beginPath(); c.ellipse(r * 0.86, 0, w, t, 0, 0, TAU); c.fill();
    if (h.mouth > 0.4) { c.fillStyle = pal.apple; c.beginPath(); c.ellipse(r * 0.8, 0, w * 0.5, t * 0.55, 0, 0, TAU); c.fill(); }
  } else {
    c.fillStyle = pal.snakeSpot;
    c.beginPath(); dot(c, r * 0.9, -r * 0.17, r * 0.065); dot(c, r * 0.9, r * 0.17, r * 0.065); c.fill();
  }
  // the eyes; the look and the glint are told on the screen and turned back with the head
  const lx = (h.lookX * cos + h.lookY * sin) * r * 0.09; const ly = (-h.lookX * sin + h.lookY * cos) * r * 0.09;
  const gx = (-0.5 * cos - 0.8 * sin) * r * 0.1; const gy = (0.5 * sin - 0.8 * cos) * r * 0.1;
  for (let side = -1; side <= 1; side += 2) {
    const ex = r * 0.34; const ey = side * r * 0.45;
    if (h.eyes === 'dizzy' || h.eyes === 'glad') {
      c.strokeStyle = pal.pupil;
      c.lineWidth = Math.max(1.5, r * 0.13);
      c.beginPath();
      // glad: an arc; dizzy: squeezed shut, a chevron
      if (h.eyes === 'glad') { c.moveTo(ex - r * 0.06, ey - r * 0.2); c.quadraticCurveTo(ex + r * 0.26, ey, ex - r * 0.06, ey + r * 0.2); }
      else { c.moveTo(ex - r * 0.18, ey - r * 0.17); c.lineTo(ex + r * 0.12, ey); c.lineTo(ex - r * 0.18, ey + r * 0.17); }
      c.stroke();
      continue;
    }
    const s = h.eyes === 'wide' ? 1.22 : 1;
    const open = Math.max(0.14, 1 - h.blink);
    c.fillStyle = pal.pupil;
    c.beginPath(); c.ellipse(ex + lx, ey + ly, r * 0.25 * s * open, r * 0.22 * s, 0, 0, TAU); c.fill();
    if (open > 0.6) { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex + lx + gx, ey + ly + gy, r * 0.075 * s, 0, TAU); c.fill(); }
  }
  c.restore();
}

/**
 * A guard on its rounds: a cross ball of spikes about (x, y) on the ground, `cell` a cell's side. `hop` 0 to 1 and back
 * as it goes to the next cell, `ready` 0 to 1 as its next step nears (it crouches: the step is told), `turn` its spikes,
 * (lookX, lookY) the way it goes next.
 */
export function drawGuard(c: CanvasRenderingContext2D, pal: Palette, x: number, y: number, cell: number, hop: number, ready: number, turn: number, lookX: number, lookY: number) {
  c.fillStyle = pal.shade;
  c.beginPath(); c.ellipse(x, y + cell * 0.36, cell * (0.34 - hop * 0.08), cell * 0.1, 0, 0, TAU); c.fill();
  c.save();
  c.translate(x, y + cell * 0.36 - hop * cell * 0.16);
  c.scale(1 + ready * 0.09 - hop * 0.05, 1 - ready * 0.12 + hop * 0.07);
  c.translate(0, -cell * 0.36);
  c.save();
  c.rotate(turn);
  c.fillStyle = pal.hazardDark;
  c.beginPath();
  for (let k = 0; k < 20; k++) {
    const rr = (k % 2 ? 0.33 : 0.48) * cell;
    const a = (k / 20) * TAU;
    if (k) c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.moveTo(rr, 0);
  }
  c.closePath(); c.fill();
  c.restore();
  c.fillStyle = pal.hazard;
  c.beginPath(); c.arc(0, 0, cell * 0.33, 0, TAU); c.fill();
  c.fillStyle = pal.hazardLight;
  c.beginPath(); c.ellipse(-cell * 0.12, -cell * 0.21, cell * 0.1, cell * 0.05, -0.5, 0, TAU); c.fill();
  const ex = lookX * cell * 0.045; const ey = lookY * cell * 0.04;
  c.fillStyle = '#ffffff';
  c.beginPath(); dot(c, -cell * 0.12 + ex, cell * 0.02 + ey, cell * 0.088); dot(c, cell * 0.12 + ex, cell * 0.02 + ey, cell * 0.088); c.fill();
  c.fillStyle = pal.pupil;
  c.beginPath(); dot(c, -cell * 0.12 + ex * 1.9, cell * 0.03 + ey * 1.9, cell * 0.048); dot(c, cell * 0.12 + ex * 1.9, cell * 0.03 + ey * 1.9, cell * 0.048); c.fill();
  c.strokeStyle = pal.pupil;
  c.lineCap = 'round';
  c.lineWidth = Math.max(1.5, cell * 0.055);
  c.beginPath();
  c.moveTo(-cell * 0.23 + ex, -cell * 0.11 + ey); c.lineTo(-cell * 0.05 + ex, -cell * 0.05 + ey);
  c.moveTo(cell * 0.23 + ex, -cell * 0.11 + ey); c.lineTo(cell * 0.05 + ex, -cell * 0.05 + ey);
  c.moveTo(-cell * 0.07 + ex, cell * 0.2 + ey); c.quadraticCurveTo(ex, cell * 0.14 + ey, cell * 0.07 + ex, cell * 0.2 + ey);
  c.stroke();
  c.restore();
}

/**
 * A portal: a dark round in a rim of its pair's colour, a slow whirl inside. Beads on the rim count the pair (one, two,
 * three…), so two pairs can be told apart without their colours. `t` in seconds (0 keeps it still).
 */
export function drawPortal(c: CanvasRenderingContext2D, pal: Palette, x: number, y: number, r: number, pair: number, t: number) {
  const color = pal.portals[pair % pal.portals.length]!;
  c.fillStyle = color;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = pal.portalDeep;
  c.beginPath(); c.arc(x, y, r * 0.78, 0, TAU); c.fill();
  c.lineCap = 'round';
  c.strokeStyle = color;
  // two arms of a whirl, each a spiral of three arcs that narrow towards the middle
  for (let k = 0; k < 3; k++) {
    c.lineWidth = r * (0.17 - k * 0.035);
    c.beginPath();
    for (let arm = 0; arm < 2; arm++) {
      const from = -t * 2.2 + arm * Math.PI + k * 1.15;
      const rr = r * (0.6 - k * 0.19);
      c.moveTo(x + Math.cos(from) * rr, y + Math.sin(from) * rr);
      c.arc(x, y, rr, from, from + 1.35);
    }
    c.stroke();
  }
  c.fillStyle = '#ffffff';
  c.beginPath();
  for (let i = 0; i <= pair; i++) { const a = -Math.PI / 2 + (i - pair / 2) * 0.55; dot(c, x + Math.cos(a) * r * 0.89, y + Math.sin(a) * r * 0.89, r * 0.115); }
  c.fill();
}

/** A five-pointed star about (x, y), `r` to its points, on the current path. */
export function starPath(c: CanvasRenderingContext2D, x: number, y: number, r: number, turn = 0) {
  for (let k = 0; k < 10; k++) {
    const a = turn - Math.PI / 2 + (k / 10) * TAU; const rr = k % 2 ? r * 0.48 : r;
    if (k) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}
