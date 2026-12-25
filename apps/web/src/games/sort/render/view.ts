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
 * basket to basket along a short arc that leaves straight up and comes down straight into its slot, still falling when
 * it lands: it gives under its own weight, and so does the pile it lands on. A run a finger drags comes to the finger in
 * a moment (never a leap), its lower things swinging under the top one like beads on a string; let go where it cannot
 * stay it glides home, the longer the further it was carried. A way starts at once: the press that causes it writes the first part of
 * the movement before the frame is drawn, so the thing answers the finger in the same frame. What is in the hand is
 * over what is on its way, and that over what rests.
 */

export type Way = 'jump' | 'rise' | 'fall' | 'arc' | 'home';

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
  /** When it last landed in a slot, or something landed on it (for the small squash), 0 = long ago; and how much of a squash that is. */
  landed: number;
  give: number;
  /** How far it sinks meanwhile (px): as far as those under it give. */
  sag: number;
  /** In the hand: how far from it the thing was when the hand took it, and how fast it swings (px a second). */
  ox: number;
  oy: number;
  vx: number;
  /** When it came to rest over its basket: it bobs from then on. */
  hung: number;
  /** Its basket and its slot there. */
  basket: number;
  slot: number;
  /** The layer it was last drawn on. */
  over: number;
}

const RISE_MS = 120;
const FALL_MS = 140;
const SQUASH_MS = 150;
/** The way home of a run let go over nothing: so long, and so much more for every pixel, up to a limit. */
const HOME_MS = { least: RISE_MS, per: 0.55, most: 340 } as const;
/** A run comes to the finger that drags it within this long; under the top thing each hangs from the one above by a spring this stiff and this damped (a second). */
const GRIP_MS = 110;
const SWING = { stiff: 900, damp: 36 } as const;
/** How much of a landing each feels: the thing itself, and those under it one after the other. */
const GIVE = [1, 0.55, 0.3, 0.15] as const;
/** A full squash takes this much off a thing's height; it is pressed towards its foot, this far down its box. */
const SQUASH = 0.14;
const FOOT = 0.88;
/** A run's things follow each other by this much. */
export const STAGGER_MS = 45;

const easeOut = (u: number) => 1 - (1 - u) * (1 - u) * (1 - u);
const easeIn = (u: number) => u * u;
/** Along an arc: a little slower at both ends, and never at rest, so a thing leaves at once and lands with some speed. */
const easeArc = (u: number) => 0.58 * u + 0.42 * u * u * (3 - 2 * u);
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
  /** When the finger took the run (the frames' clock). */
  private gripAt = 0;
  private now = 0;
  private active = 0;

  /** Reduced motion on or off (the app's setting). */
  setStill(still: boolean) { this.still = still; }

  /** A thing's element came or went (React's ref). */
  attach(id: number, el: HTMLElement | null) {
    const p = this.piece(id);
    p.el = el;
    p.over = -1;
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
        p.basket = b;
        p.slot = slot;
        this.send(p, at.x, at.y, nth, b, this.still ? 'jump' : how?.way ?? rest, how?.delay ?? 0);
      }
    }
  }

  /** The lifted run follows the pointer (board pixels); `null` lets it go back over its basket. */
  drag(at: { x: number; y: number } | null) {
    const was = this.dragAt;
    this.dragAt = at;
    if (!this.layout) return;
    if (at) {
      if (!was) this.gripAt = this.now;
      this.carry(0, !was);
    } else if (was) {
      // let go where it cannot stay: back over its own basket
      for (const p of this.pieces.values()) if (p.nth >= 0) this.begin(p, this.still ? 'jump' : 'home', 0, p.y);
    }
  }

  /** The run in the hand: the top thing at the finger, the others hanging from the one above. `taken`: the hand has it from now on. */
  private carry(dt: number, taken = false) {
    const l = this.layout!;
    const { baskets, held, lifted } = this.places;
    const at = this.dragAt;
    if (!at || held === null) return;
    const things = baskets[held]!;
    const far = this.still ? 0 : Math.max(0, 1 - (this.now - this.gripAt) / GRIP_MS) ** 2;
    const px = Math.max(l.cell * 0.4, Math.min(l.width - l.cell * 0.4, at.x));
    const py = Math.max(l.cell * 0.9, Math.min(l.height, at.y));
    let above = 0;
    for (let nth = 0; nth < lifted; nth++) {
      const p = this.piece(things[things.length - 1 - nth]!);
      const d = draggedAt(l, px, py, nth);
      if (taken) { p.ox = p.x - d.x; p.oy = p.y + this.bob(p, this.now) - d.y; p.vx = 0; p.moving = false; p.landed = 0; }
      if (nth === 0 || this.still) p.x = d.x + p.ox * far;
      else {
        // (in short steps: a frame of 40 ms or more would throw this spring further every time)
        for (let left = dt; left > 0; left -= 0.01) {
          const h = Math.min(0.01, left);
          p.vx += ((above - p.x) * SWING.stiff - p.vx * SWING.damp) * h;
          p.x += p.vx * h;
        }
      }
      p.y = d.y + p.oy * far;
      above = p.x;
      this.write(p);
    }
  }

  /** How far a lifted thing that hangs still bobs just now (px): not at all as it comes to rest, then more and more. */
  private bob(p: Piece, now: number): number {
    if (p.nth < 0 || p.moving || this.still) return 0;
    return Math.sin(now / 260 + p.nth * 0.7) * 2.2 * Math.max(0, Math.min(1, (now - p.hung) / 400));
  }

  /** Whether anything is on its way (the search for the next puzzle waits for a quiet frame). */
  busy(): boolean { return this.active > 0 || this.dragAt !== null; }

  /** One frame: every thing on its way is moved along it; a lifted run bobs a little, so it reads as held. */
  draw(now: number) {
    const dt = Math.max(0, Math.min(0.05, (now - this.now) / 1000));
    this.now = now;
    const l = this.layout;
    if (!l) return;
    if (this.dragAt) this.carry(dt);
    let active = 0;
    for (const p of this.pieces.values()) {
      if (p.moving) {
        if (!p.t0) p.t0 = now - p.lead * p.dur;
        const u = (now - p.t0 - p.delay) / p.dur;
        if (u >= 1) {
          p.moving = false;
          p.x = p.tx;
          p.y = p.ty;
          if (p.nth < 0) this.land(p, now); else p.hung = now;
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
      p = { el: null, x: 0, y: 0, tx: 0, ty: 0, nth: -1, way: 'jump', x0: 0, y0: 0, top: 0, t0: 0, dur: 1, delay: 0, lead: 0, moving: false, landed: 0, give: 1, sag: 0, ox: 0, oy: 0, vx: 0, hung: 0, basket: -1, slot: 0, over: 0 };
      this.pieces.set(id, p);
    }
    return p;
  }

  /** Sends a thing to a new place, if it is not there or on its way there already. */
  private send(p: Piece, tx: number, ty: number, nth: number, basket: number, way: Way, delay: number) {
    const was = p.nth;
    p.nth = nth;
    // under the finger the drag places it; where it belongs is noted all the same (a phone turned meanwhile)
    if (this.dragAt && nth >= 0 && was >= 0) { p.tx = tx; p.ty = ty; return; }
    if (p.tx === tx && p.ty === ty && (p.moving || (p.x === tx && p.y === ty))) return;
    p.tx = tx;
    p.ty = ty;
    const l = this.layout!;
    // the arc's height: over the room above both baskets, and never out of the board; what the hand has carried there
    // is let go over the rim, so it all but falls
    const carried = this.dragAt !== null && was >= 0;
    const top = Math.max(-l.cell * 0.1, Math.min(p.y, liftedAt(l, basket, 0).y) - l.cell * (carried ? 0.2 : 1.1));
    this.begin(p, way, delay, top);
  }

  /** A thing has come down into its slot: it gives, and those under it, each less than the one above; and each sinks by what those under it give. */
  private land(p: Piece, now: number) {
    const pile = this.places.baskets[p.basket];
    const cell = this.layout!.cell;
    let sag = 0;
    for (let slot = 0; slot <= p.slot; slot++) {
      const q = this.pieces.get(pile?.[slot] ?? -1);
      const give = GIVE[p.slot - slot] ?? 0;
      if (q && !q.moving && q.nth < 0) {
        q.landed = now;
        q.give = give;
        q.sag = sag;
      }
      sag += give * SQUASH * FOOT * cell;
    }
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
    p.dur = way === 'rise' ? RISE_MS : way === 'fall' ? FALL_MS
      : way === 'home' ? Math.max(HOME_MS.least, Math.min(HOME_MS.most, 80 + dist * HOME_MS.per))
        : Math.max(210, Math.min(380, 170 + dist * 0.42));
    // the press is answered before the next frame is drawn: a third of a rise, a tenth of anything else
    p.lead = delay ? 0 : way === 'rise' ? 0.34 : 0.1;
    if (p.lead) { this.along(p, p.lead); this.write(p); }
    this.active++;
  }

  private along(p: Piece, u: number) {
    if (p.way === 'rise' || p.way === 'home') {
      const e = easeOut(u);
      p.x = p.x0 + (p.tx - p.x0) * e;
      p.y = p.y0 + (p.ty - p.y0) * e;
    } else if (p.way === 'fall') {
      const e = easeIn(u);
      p.x = p.x0 + (p.tx - p.x0) * e;
      p.y = p.y0 + (p.ty - p.y0) * e;
    } else {
      const e = easeArc(u);
      p.x = curve(p.x0, p.x0, p.tx, p.tx, e);
      p.y = curve(p.y0, p.top, p.top, p.ty, e);
    }
  }

  private write(p: Piece, now = this.now) {
    const el = p.el;
    if (!el) return;
    // in the hand (or hanging over its basket) it is over everything, on its way over what rests
    const over = p.nth >= 0 ? 20 - p.nth : p.moving ? 10 + p.slot : p.slot;
    if (over !== p.over) { p.over = over; el.style.zIndex = String(over); }
    let y = p.y;
    let squash = '';
    if (p.landed && !this.still) {
      const v = Math.max(0, Math.min(1, (now - p.landed) / SQUASH_MS));
      const w = Math.sin(Math.PI * v);
      const s = w * SQUASH * p.give;
      y += w * p.sag;
      squash = ` scale(${(1 + s * 0.6).toFixed(3)},${(1 - s).toFixed(3)})`;
    } else if (!this.dragAt) y += this.bob(p, now);
    el.style.transform = `translate3d(${p.x.toFixed(2)}px,${y.toFixed(2)}px,0)${squash}`;
  }
}
