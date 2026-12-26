/**
 * A piece in the hand (pure: no page and no clock of its own). It never waits for the finger and never jumps to it:
 * from the place where it lay it rises over the finger in a tenth of a second, grows to the size it has in the picture,
 * leans the way it is carried and swings back upright when the finger rests. Under reduced motion it is simply there.
 */
export interface Pose { x: number; y: number; /** Radians. */ lean: number; scale: number }

/** How fast it comes from where it lay to its place over the finger (the time constant, in seconds). */
const RISE = 0.05;
/** The lean: a light spring, pulled by the finger's speed across (radians for a pixel a second, and at most). */
const PULL = 0.00026;
const MOST = 0.2;
const STIFF = 190;
const DAMP = 13;

export class Carry {
  still = false;
  /** Half its size as it hangs: no corner of it goes over the board's top (0), where it was cut in two. (Where it is let go is the finger's own matter.) */
  hw = 0;
  hh = -Infinity;
  /** Where it is drawn now. */
  readonly at: Pose = { x: 0, y: 0, lean: 0, scale: 1 };
  private fx = 0;
  private fy = 0;
  private up = 0;
  private from = 1;
  private to = 1;
  /** How far it is yet from its place over the finger, as a share of the way (1: where it lay). */
  private left = 0;
  private ox = 0;
  private oy = 0;
  private seen = 0;
  private spin = 0;

  /**
   * Taken by a finger at (`fx`, `fy`) from where it lay (`x`, `y`, drawn at `scale` of its size in the hand); it will hang
   * `up` pixels over the finger, at `to` of that size.
   */
  take(fx: number, fy: number, x: number, y: number, up: number, scale: number, to: number): void {
    this.fx = this.seen = fx;
    this.fy = fy;
    this.up = up;
    this.ox = x - fx;
    this.oy = y - (fy - up);
    this.left = this.still ? 0 : 1;
    this.from = scale;
    this.to = to;
    this.at.lean = this.spin = 0;
    this.pose();
  }

  /** The finger is here now: the piece goes with it at once. */
  move(fx: number, fy: number): void {
    this.fx = fx;
    this.fy = fy;
    this.pose();
  }

  step(dt: number): void {
    const time = Math.min(0.05, Math.max(0, dt));
    if (!time) return;
    if (this.still) { this.seen = this.fx; return; }
    this.left *= Math.exp(-time / RISE);
    if (this.left < 0.004) this.left = 0;
    const speed = (this.fx - this.seen) / time;
    this.seen = this.fx;
    const want = Math.max(-MOST, Math.min(MOST, speed * PULL));
    // (in short steps: a slow frame must not throw the spring)
    for (let left = time; left > 0; left -= 0.008) {
      const h = Math.min(0.008, left);
      this.spin += ((want - this.at.lean) * STIFF - this.spin * DAMP) * h;
      this.at.lean += this.spin * h;
    }
    this.pose();
  }

  /** Whether it hangs quietly in its place: nothing changes until the finger moves. */
  get rests(): boolean { return this.left === 0 && Math.abs(this.at.lean) < 0.002 && Math.abs(this.spin) < 0.01 && this.seen === this.fx; }

  private pose(): void {
    const { at, left } = this;
    at.x = this.fx + this.ox * left;
    at.y = Math.max(this.hh * Math.cos(at.lean) + this.hw * Math.abs(Math.sin(at.lean)), this.fy - this.up + this.oy * left);
    at.scale = this.to + (this.from - this.to) * left;
  }
}
