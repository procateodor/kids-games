/**
 * Where the things on a board were at the step before, so a picture can draw them between that step and the newest, as
 * it draws the player (`Pose`, `mix`; D-175). Things that stay put gain nothing; things the game moves itself, above
 * all those a magnet pulls in, moved once a step while the player and the camera glided between steps, so on a 120 Hz
 * screen they shook as they came. The picture calls `note` once a frame with the step's number and the things; a new
 * step moves what was newest to what was before. No allocation once the two tables have their entries.
 */
export class Trail {
  private before = new Map<number, number>();
  private beforeY = new Map<number, number>();
  private now = new Map<number, number>();
  private nowY = new Map<number, number>();
  private tick = -1;

  note(tick: number, things: ReadonlyArray<{ id: number; x: number; y: number }>): void {
    if (tick === this.tick) return;
    if (tick < this.tick) { this.now.clear(); this.nowY.clear(); }
    this.tick = tick;
    [this.before, this.now] = [this.now, this.before];
    [this.beforeY, this.nowY] = [this.nowY, this.beforeY];
    this.now.clear();
    this.nowY.clear();
    for (const t of things) { this.now.set(t.id, t.x); this.nowY.set(t.id, t.y); }
  }

  /** The thing's place across and along, `share` of the way from the step before to the newest. */
  x(t: { id: number; x: number }, share: number): number {
    const b = this.before.get(t.id);
    return b === undefined ? t.x : b + (t.x - b) * share;
  }
  y(t: { id: number; y: number }, share: number): number {
    const b = this.beforeY.get(t.id);
    return b === undefined ? t.y : b + (t.y - b) * share;
  }
}
