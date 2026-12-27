/** How many steps of the run a press lasts that came and went between two of them: about a quick tap's time. */
const TAP_STEPS = 4;

/**
 * What is held (a thruster, a pedal), as a number, 0 for nothing, for a game that asks once a step. On a slow tablet a
 * whole tap fits between two frames, and a step found the key up as if it had never been pressed: up to one tap in five
 * was lost (D-272). Such a tap is owed, and is given to the next steps.
 */
export class ShortPress {
  private held = 0;
  private seen = true;
  private owed: number[] = [];

  /** After anything is pressed or let go: what is held now. */
  change(now: number): void {
    if (now === this.held) return;
    // (two are owed at the most: more would still be going when the finger has long stopped)
    if (this.held && !this.seen && this.owed.length <= TAP_STEPS) this.owed.push(...Array<number>(TAP_STEPS).fill(this.held));
    this.held = now;
    this.seen = false;
  }

  /** What this step of the run goes by. */
  step(): number {
    const owed = this.owed.shift();
    if (owed !== undefined) return owed;
    this.seen = true;
    return this.held;
  }

  /** Nothing is owed any more (a pause, a new run, the countdown). */
  clear(): void { this.owed = []; this.seen = true; }
}

/**
 * Two of them, a thruster under each thumb, each with its own taps. As one number, two thumbs lifted between the same two
 * frames were „both, then the left alone, then nothing”: the left alone was taken for a tap, and the machine burned on one
 * side after the child had let go of both (on a slowed-down tablet three lifts in four).
 */
export class ShortPair {
  private readonly left = new ShortPress();
  private readonly right = new ShortPress();
  change(now: { left: boolean; right: boolean }): void { this.left.change(+now.left); this.right.change(+now.right); }
  step(): { left: boolean; right: boolean } { return { left: this.left.step() > 0, right: this.right.step() > 0 }; }
  clear(): void { this.left.clear(); this.right.clear(); }
}
