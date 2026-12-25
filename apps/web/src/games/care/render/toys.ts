import { TAU } from '../../kit/canvas';
import type { Palette, Tone } from './palette';

/** What floats in the tub, a toy for each chapter in turn: a child who touches it finds that it hops and squeaks. */
export type Toy = 'duck' | 'boat' | 'whale' | 'frog';
const TOYS: readonly Toy[] = ['duck', 'boat', 'whale', 'frog'];
export const toyOf = (unit: number): Toy => TOYS[(unit - 1) % TOYS.length]!;

/** A toy about the origin, its waterline at 0 and `r` to its half-width, looking left: flat shapes on a darker lip. */
export function drawToy(ctx: CanvasRenderingContext2D, toy: Toy, r: number, pal: Palette): void {
  const oval = (x: number, y: number, rx: number, ry: number) => { ctx.moveTo((x + rx) * r, y * r); ctx.ellipse(x * r, y * r, rx * r, ry * r, 0, 0, TAU); };
  /** The same outline twice: its lip, then its face. */
  const both = (t: Tone, path: (d: number) => void) => {
    for (let pass = 0; pass < 2; pass++) { ctx.fillStyle = pass ? t.face : t.edge; ctx.beginPath(); path(pass ? 0 : 0.1); ctx.fill(); }
  };
  const eye = (x: number, y: number) => {
    ctx.fillStyle = pal.white; ctx.beginPath(); oval(x, y, 0.15, 0.17); ctx.fill();
    ctx.fillStyle = pal.pupil; ctx.beginPath(); oval(x - 0.03, y + 0.01, 0.09, 0.11); ctx.fill();
  };
  if (toy === 'duck') {
    both(pal.duck, (d) => {
      oval(0.12, -0.2 + d, 0.86, 0.46); oval(-0.42, -0.84 + d, 0.46, 0.44);
      ctx.moveTo(0.55 * r, (-0.45 + d) * r); ctx.lineTo(1.12 * r, (-0.78 + d) * r); ctx.lineTo(0.95 * r, (-0.1 + d) * r);
    });
    ctx.fillStyle = pal.duck.edge;
    ctx.beginPath(); ctx.ellipse(0.34 * r, -0.26 * r, 0.4 * r, 0.22 * r, -0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.beak;
    ctx.beginPath(); ctx.moveTo(-0.8 * r, -0.96 * r); ctx.lineTo(-1.22 * r, -0.74 * r); ctx.lineTo(-0.78 * r, -0.62 * r); ctx.fill();
    eye(-0.52, -0.94);
  } else if (toy === 'boat') {
    ctx.fillStyle = pal.wood.edge;
    ctx.fillRect(-0.05 * r, -1.5 * r, 0.11 * r, 1.2 * r);
    ctx.fillStyle = pal.sudsEdge;
    ctx.beginPath(); ctx.moveTo(0.1 * r, -1.46 * r); ctx.quadraticCurveTo(0.95 * r, -1 * r, 0.86 * r, -0.48 * r); ctx.lineTo(0.1 * r, -0.48 * r); ctx.fill();
    ctx.fillStyle = pal.white;
    ctx.beginPath(); ctx.moveTo(-0.1 * r, -1.3 * r); ctx.quadraticCurveTo(-0.62 * r, -0.9 * r, -0.66 * r, -0.48 * r); ctx.lineTo(-0.1 * r, -0.48 * r); ctx.fill();
    both(pal.tools.towel, (d) => { ctx.moveTo(-1 * r, (-0.4 + d) * r); ctx.lineTo(1 * r, (-0.4 + d) * r); ctx.quadraticCurveTo(0.86 * r, (0.24 + d) * r, 0.5 * r, (0.24 + d) * r); ctx.lineTo(-0.5 * r, (0.24 + d) * r); ctx.quadraticCurveTo(-0.86 * r, (0.24 + d) * r, -1 * r, (-0.4 + d) * r); });
  } else if (toy === 'whale') {
    both(pal.drop, (d) => {
      oval(-0.12, -0.34 + d, 0.84, 0.6);
      ctx.moveTo(0.5 * r, (-0.2 + d) * r); ctx.quadraticCurveTo(1 * r, (-0.3 + d) * r, 0.92 * r, (-0.78 + d) * r);
      ctx.quadraticCurveTo(0.72 * r, (-1.12 + d) * r, 0.56 * r, (-1.02 + d) * r); ctx.quadraticCurveTo(0.86 * r, (-0.86 + d) * r, 0.94 * r, (-0.76 + d) * r);
      ctx.quadraticCurveTo(1.1 * r, (-1.14 + d) * r, 1.34 * r, (-1.02 + d) * r); ctx.quadraticCurveTo(1.36 * r, (-0.7 + d) * r, 1.04 * r, (-0.66 + d) * r);
      ctx.quadraticCurveTo(1.02 * r, (0.1 + d) * r, 0.3 * r, (0.2 + d) * r);
    });
    ctx.fillStyle = pal.bubble;
    ctx.beginPath(); ctx.ellipse(-0.2 * r, 0.02 * r, 0.62 * r, 0.22 * r, 0, 0, TAU); ctx.fill();
    // the water it blows
    ctx.strokeStyle = pal.bubble; ctx.lineWidth = 0.12 * r; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-0.16 * r, -1.02 * r); ctx.quadraticCurveTo(-0.16 * r, -1.44 * r, -0.44 * r, -1.36 * r); ctx.moveTo(-0.16 * r, -1.02 * r); ctx.quadraticCurveTo(-0.16 * r, -1.44 * r, 0.12 * r, -1.36 * r); ctx.stroke();
    eye(-0.58, -0.44);
  } else {
    both(pal.lily, (d) => { oval(0, -0.18 + d, 0.8, 0.5); oval(-0.36, -0.68 + d, 0.27, 0.27); oval(0.3, -0.68 + d, 0.27, 0.27); });
    eye(-0.38, -0.7); eye(0.28, -0.7);
    ctx.strokeStyle = pal.lily.edge; ctx.lineWidth = 0.1 * r; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-0.04 * r, -0.4 * r, 0.42 * r, 0.35, Math.PI - 0.35); ctx.stroke();
  }
}

/** The toy on the water: what splashes lifts it, it falls back and rocks till it lies still. In the friend's units and seconds; up is less. */
export class Float {
  y = 0;
  turn = 0;
  private v = 0;
  private w = 0;
  /** A wave (or a finger) throws it up at `v`, leaning `w`. */
  push(v: number, w = 0): void { this.v = Math.max(-4, this.v - v); this.w += w; }
  step(dt: number): void {
    // (small steps: a slow tablet's long frame must not throw it out of the tub)
    for (let left = dt; left > 1e-4; left -= 1 / 60) {
      const h = Math.min(left, 1 / 60);
      this.v -= (70 * this.y + 3.2 * this.v) * h;
      this.y += this.v * h;
      this.w -= (90 * this.turn + 3.6 * this.w) * h;
      this.turn += this.w * h;
    }
  }
  rest(): void { this.y = this.turn = this.v = this.w = 0; }
}
