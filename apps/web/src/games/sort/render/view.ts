import { draggedAt, liftedAt, slotAt, type Layout } from './layout';

/**
 * The Baskets (D-166): the things' places on the screen, and their way from one place to the next. The board is DOM
 * (baskets are real buttons, things are small SVGs), and React draws it only when the puzzle changes; where each thing
 * *is* belongs to this class, which writes a `transform` on the thing's element and nothing else, so a move costs no
 * layout and no render, and is as smooth as the screen (60 or 120 frames a second: the game's loop calls `draw` once a
 * frame with its steady clock).
 *
 * A thing has a place it is going to (`sync` works it out from the puzzle: a slot of a basket, or lifted over one) and
 * a way of getting there (`Way`, said by whoever caused it): it rises when lifted, falls when put back, and goes from
 * basket to basket along a short arc that leaves straight up and comes down straight into its slot. A way starts at
 * once: the press that causes it writes the first part of the movement before the frame is drawn, so the thing answers
 * the finger in the same frame.
 */

export type Way = 'jump' | 'rise' | 'fall' | 'arc';

/** What the view needs of the puzzle: the baskets from the bottom up as things' numbers, and which basket's top run is lifted. */
export interface Places {
  baskets: readonly (readonly number[])[];
  held: number | null;
  /** How many of the held basket's top things are lifted. */
  lifted: number;
}

interface Piece {
  el: HTMLElement | null;
  /** Where it is drawn now, and where it is going. */
  x: number;
  y: number;
  tx: number;
  ty: number;
  /** Its place in the lifted run (0 = the top), or -1 when it rests in a basket. */
  nth: number;
  /** The way it is on: from (x0, y0), over the height `top`, for `dur` ms after `delay`; `t0` is set by the first frame that draws it. */
  way: Way;
  x0: number;
  y0: number;
  top: number;
  t0: number;
  dur: number;
  delay: number;
  /** The part of the way already written when it began. */
  lead: number;
  moving: boolean;
  /** When it last landed in a slot (for the small squash), 0 = long ago. */
  landed: number;
}

const RISE_MS = 120;
const FALL_MS = 140;
const SQUASH_MS = 130;
/** A run's things follow each other by this much. */
export const STAGGER_MS = 45;

const easeOut = (u: number) => 1 - (1 - u) * (1 - u) * (1 - u);
const easeIn = (u: number) => u * u;
const easeInOut = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) * (2 - 2 * u) / 2);
/** A point of the curve that leaves (a) straight up and arrives at (b) straight down, both by way of the height `top`. */
const curve = (a: number, c1: number, c2: number, b: number, t: number) => {
  const m = 1 - t;
  return m * m * m * a + 3 * m * m * t * c1 + 3 * m * t * t * c2 + t * t * t * b;
};

export class BoardView {
  /** Reduced motion: every way is a jump, nothing bobs. */
  still = false;
  private layout: Layout | null = null;
  private pieces = new Map<number, Piece>();
  private places: Places = { baskets: [], held: null, lifted: 0 };
  /** The pointer while a lifted run is dragged (board pixels), or null. */
  private dragAt: { x: number; y: number } | null = null;
  private now = 0;
  private active = 0;

  /** Reduced motion on or off (the app's setting). */
  setStill(still: boolean) { this.still = still; }

  /** A thing's element came or went (React's ref). */
  attach(id: number, el: HTMLElement | null) {
    const p = this.piece(id);
    p.el = el;
    if (el) this.write(p);
  }

  /** A new puzzle: every thing of the old one is forgotten. */
  clear() {
    this.pieces.clear();
    this.dragAt = null;
    this.active = 0;
  }

  setLayout(layout: Layout) {
    this.layout = layout;
    // a new size is a new place for everything, at once
    this.sync(this.places, null, 'jump');
  }

  /**
   * The puzzle changed: every thing gets its new place. `ways` says how the things named in it get there (and after
   * what delay); the others take `rest`.
   */
  sync(places: Places, ways: ReadonlyMap<number, { way: Way; delay?: number }> | null, rest: Way = 'jump') {
    this.places = places;
    const l = this.layout;
    if (!l) return;
    for (let b = 0; b < places.baskets.length; b++) {
      const things = places.baskets[b]!;
      const lifted = places.held === b ? places.lifted : 0;
      for (let slot = 0; slot < things.length; slot++) {
        const id = things[slot]!;
        const p = this.piece(id);
        const nth = slot >= things.length - lifted ? things.length - 1 - slot : -1;
        const at = nth >= 0 ? liftedAt(l, b, nth) : slotAt(l, b, slot);
        const how = ways?.get(id);
        this.send(p, at.x, at.y, nth, b, this.still ? 'jump' : how?.way ?? rest, how?.delay ?? 0);
      }
    }
  }

  /** The lifted run follows the pointer (board pixels); `null` lets it go back over its basket. */
  drag(at: { x: number; y: number } | null) {
    const was = this.dragAt;
    this.dragAt = at;
    const l = this.layout;
    if (!l) return;
    for (const p of this.pieces.values()) {
      if (p.nth < 0) continue;
      if (at) {
        const d = draggedAt(l, Math.max(l.cell * 0.4, Math.min(l.width - l.cell * 0.4, at.x)), Math.max(l.cell * 0.9, Math.min(l.height, at.y)), p.nth);
        p.x = d.x;
        p.y = d.y;
        p.moving = false;
        this.write(p);
      } else if (was) {
        // let go where it cannot stay: back over its own basket
        this.begin(p, this.still ? 'jump' : 'rise', 0, p.y);
      }
    }
  }

  /** Whether anything is on its way (the search for the next puzzle waits for a quiet frame). */
  busy(): boolean { return this.active > 0 || this.dragAt !== null; }

  /** One frame: every thing on its way is moved along it; a lifted run bobs a little, so it reads as held. */
  draw(now: number) {
    this.now = now;
    const l = this.layout;
    if (!l) return;
    let active = 0;
    for (const p of this.pieces.values()) {
      if (p.moving) {
        if (!p.t0) p.t0 = now - p.lead * p.dur;
        const u = (now - p.t0 - p.delay) / p.dur;
        if (u >= 1) {
          p.moving = false;
          p.x = p.tx;
          p.y = p.ty;
          if (p.way !== 'rise' && p.nth < 0) p.landed = now;
        } else if (u > 0) {
          this.along(p, u);
        }
        active++;
        this.write(p, now);
      } else if (p.landed) {
        if (now - p.landed > SQUASH_MS) p.landed = 0;
        active++;
        this.write(p, now);
      } else if (p.nth >= 0 && !this.still && !this.dragAt) {
        this.write(p, now);
      }
    }
    this.active = active;
  }

  private piece(id: number): Piece {
    let p = this.pieces.get(id);
    if (!p) {
      p = { el: null, x: 0, y: 0, tx: 0, ty: 0, nth: -1, way: 'jump', x0: 0, y0: 0, top: 0, t0: 0, dur: 1, delay: 0, lead: 0, moving: false, landed: 0 };
      this.pieces.set(id, p);
    }
    return p;
  }

  /** Sends a thing to a new place, if it is not there or on its way there already. */
  private send(p: Piece, tx: number, ty: number, nth: number, basket: number, way: Way, delay: number) {
    const was = p.nth;
    p.nth = nth;
    if (this.dragAt && nth >= 0 && was >= 0) return; // under the finger: the drag places it
    if (p.tx === tx && p.ty === ty && (p.moving || (p.x === tx && p.y === ty))) return;
    p.tx = tx;
    p.ty = ty;
    const l = this.layout!;
    // the arc's height: over the room above both baskets, and never out of the board
    const top = Math.max(-l.cell * 0.1, Math.min(p.y, liftedAt(l, basket, 0).y) - l.cell * 1.1);
    this.begin(p, way, delay, top);
  }

  private begin(p: Piece, way: Way, delay: number, top: number) {
    if (way === 'jump') {
      p.moving = false;
      p.x = p.tx;
      p.y = p.ty;
      p.landed = 0;
      this.write(p);
      return;
    }
    p.way = way;
    p.x0 = p.x;
    p.y0 = p.y;
    p.top = top;
    p.t0 = 0;
    p.delay = delay;
    p.landed = 0;
    p.moving = true;
    const dist = Math.hypot(p.tx - p.x, p.ty - p.y);
    p.dur = way === 'rise' ? RISE_MS : way === 'fall' ? FALL_MS : Math.max(210, Math.min(380, 170 + dist * 0.42));
    // the press is answered before the next frame is drawn: a third of a rise, a tenth of anything else
    p.lead = delay ? 0 : way === 'rise' ? 0.34 : 0.1;
    if (p.lead) { this.along(p, p.lead); this.write(p); }
    this.active++;
  }

  private along(p: Piece, u: number) {
    if (p.way === 'rise') {
      const e = easeOut(u);
      p.x = p.x0 + (p.tx - p.x0) * e;
      p.y = p.y0 + (p.ty - p.y0) * e;
    } else if (p.way === 'fall') {
      const e = easeIn(u);
      p.x = p.x0 + (p.tx - p.x0) * e;
      p.y = p.y0 + (p.ty - p.y0) * e;
    } else {
      const e = easeInOut(u);
      p.x = curve(p.x0, p.x0, p.tx, p.tx, e);
      p.y = curve(p.y0, p.top, p.top, p.ty, e);
    }
  }

  private write(p: Piece, now = this.now) {
    const el = p.el;
    if (!el) return;
    let y = p.y;
    let squash = '';
    if (p.landed && !this.still) {
      const v = Math.min(1, (now - p.landed) / SQUASH_MS);
      const s = Math.sin(Math.PI * v) * 0.14;
      squash = ` scale(${(1 + s * 0.6).toFixed(3)},${(1 - s).toFixed(3)})`;
    } else if (p.nth >= 0 && !p.moving && !this.still && !this.dragAt) {
      y += Math.sin(now / 260 + p.nth * 0.7) * 2.2;
    }
    el.style.transform = `translate3d(${p.x.toFixed(2)}px,${y.toFixed(2)}px,0)${squash}`;
  }
}
