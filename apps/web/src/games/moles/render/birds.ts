import { TAU, noise } from '../../kit/canvas';

/** The two sparrows on the garden's fence: they peck and look about, hop when a mole is tickled and flutter up when a carrot goes. A picture only: they sit where nobody taps. */
type G = CanvasRenderingContext2D;
export interface BirdColours { body: string; wing: string; belly: string; beak: string; eye: string }

/** One sparrow, its feet at (x, y), `r` half its body's length, `side` the way it faces. `up` 0 to 1 is how far it has fluttered up, `hop` 0 to 1 a small hop. */
export function sparrow(g: G, c: BirdColours, x: number, y: number, r: number, side: number, hop: number, up: number, now: number, id: number, still: boolean): void {
  // every few seconds, by its own clock, it does one small thing: a peck, or a look the other way
  const beat = Math.floor(now / 1900 + id * 0.37);
  const t = (now / 1900 + id * 0.37) % 1;
  const does = still ? 1 : noise(beat * 13 + id * 7);
  const dip = does < 0.3 && t < 0.4 ? Math.sin((t / 0.4) * Math.PI) : 0;
  const face = does > 0.8 && !up ? -side : side;
  g.save();
  g.translate(x, y - r * 0.2 - hop * r * 0.9 - up * r * 3.2);
  g.scale(face, 1);
  g.rotate(dip * 0.5 - up * 0.25);
  const flap = up > 0.02 ? Math.sin(now / 28 + id) : 0;
  g.fillStyle = c.wing;
  g.beginPath(); g.moveTo(-r * 0.7, -r * 0.75); g.lineTo(-r * 1.65, -r * (0.95 - dip * 0.3)); g.lineTo(-r * 1.5, -r * 0.55); g.closePath(); g.fill();
  g.fillStyle = c.body;
  g.beginPath(); g.ellipse(0, -r * 0.72, r, r * 0.72, -0.22, 0, TAU); g.ellipse(r * 0.62, -r * 1.28, r * 0.56, r * 0.54, 0, 0, TAU); g.fill();
  g.fillStyle = c.belly;
  g.beginPath(); g.ellipse(r * 0.34, -r * 0.55, r * 0.56, r * 0.46, -0.3, 0, TAU); g.fill();
  g.fillStyle = c.beak;
  g.beginPath(); g.moveTo(r * 1.1, -r * 1.42); g.lineTo(r * 1.62, -r * 1.2); g.lineTo(r * 1.08, -r * 1.08); g.closePath(); g.fill();
  g.fillStyle = c.eye;
  g.beginPath(); g.arc(r * 0.78, -r * 1.36, r * 0.12, 0, TAU); g.fill();
  g.fillStyle = c.wing;
  g.save(); g.translate(-r * 0.05, -r * 0.95); g.rotate(-0.2 - flap * 1.1 * Math.min(1, up * 4));
  g.beginPath(); g.ellipse(-r * 0.3, 0, r * 0.62, r * (up > 0.02 ? 0.34 : 0.36), 0, 0, TAU); g.fill();
  g.restore();
  g.restore();
}
