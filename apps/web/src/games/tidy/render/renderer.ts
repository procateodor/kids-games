import { Particles, ScorePops, Surface, TAU, clamp, clamp01, easeInOut, easeOutBack, easeOutCubic, groundShadow, lerp, slab, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace, type FriendId } from '../../kit/cast';
import { CollectibleSprites, drawGlints } from '../../kit/collectibles';
import { HAND } from '../../kit/firstKeys';
import type { Bleed } from '../../kit/run';
import { paintGarland, paintView, paintWallpaper, signPath, type RoomSpec } from '../../kit/rooms';
import { StillPicture } from '../../kit/scenery';
import type { StageRenderer } from '../../kit/session';
import { SPACING } from '../engine/deal';
import { HINT_AFTER, SWAP_AT, TURN_STEPS, cursorThing, heldThing, hintBin, inReach, rightBin, thingById } from '../engine/game';
import { FOODS, type Bin, type GameEvent, type GameState, type Rule, type Thing } from '../engine/types';
import type { LookId } from '../looks';
import { roomOf } from '../rooms';
import type { Palette, Tone } from './palette';
import { Row, placesOf, type Kept } from './row';

/** A thing's size on the table by its size (small, medium, large), a container's by the size it asks for, and a sign's picture. */
const SIZE = [0.6, 0.8, 1.02] as const;
const BIN_SIZE = [0.72, 0.86, 1] as const;
const SIGN_SIZE = [0.5, 0.74, 1] as const;
/** A sign's picture of a colour alone: a card of paint, which is no toy's shape. */
const CARD = 5;
/** How long a thing takes into its container, back from a wrong one, and back down from the hand (ms), each with its landing. */
const MOVE_MS = [440, 640, 300] as const;
const IN = 0;
const BACK = 1;
const DOWN = 2;
/** On its way in it is over the mouth at the first of these (shares of the way), falls, and lands at the second. */
const MOUTH = 0.36;
const LANDS = 0.66;
/** On its way back it hits the shut lid at the first, is home at the second. */
const HITS = 0.16;
const HOME = 0.84;
/** How far a jar's lid opens (radians). */
const LID = 1.15;
/** At the mouth it is still this much larger than in the pile. */
const FALLS = 1.3;
/** Back down on the table it has fallen by here; the rest is the landing. */
const FALLEN = 0.6;
/** New things are poured out on the table: each falls for so long, from so many places high, and gives for so long as it lands; the last begins this long after the first (ms). */
const POUR = { fall: 210, high: 1.5, give: 150, last: 380 } as const;
/** How much a thing gives when it lands. */
const GIVE = 0.16;
/** The level done, the friend who looks on jumps down to the table this long after, and is so long on the way (ms). */
const FEAST_AT = 420;
const JUMP_MS = 380;
/** Where the first six things put into a container show, in container widths across and rows up. */
const HEAP: ReadonlyArray<readonly [number, number]> = [[-0.25, 0], [0.25, 0], [0, 0], [-0.13, 1], [0.13, 1], [0, 2]];

/** How fast a thing taken rises over the finger that has it (its share a second): it goes with the finger all the way, and never after it. */
const RISE = 24;

/** How long the hand that shows the way (kit/firstKeys.ts `HAND`) waits (seconds) for a child who does nothing, at the very start and later; and how long one showing takes. */
const HAND_WAIT = [1, 9] as const;
const HAND_SEC = 2.4;
/** The first things of the first level are shown the whole way: from the table into their container. */
const SHOWN = 2;

/** The four corners of the cloth: at its right, at its bottom. */
const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 1]] as const;
/** How many kinds of things stand on the wall's shelf (see `decor`). */
const DECOR = 6;

/** A thing on its way: from (x0, y0) at the size r0 since t0, to or from the container `bin`; (x, y) is where it was drawn last, `in` that it has passed the mouth. */
interface Move { on: boolean; id: number; kind: number; bin: number; x0: number; y0: number; r0: number; t0: number; x: number; y: number; in: boolean }

const onlySize = (r: Rule): boolean => r.size >= 0 && r.hue < 0 && r.shape < 0 && r.food < 0 && !r.other;
const onlyCount = (r: Rule): boolean => r.count > 0 && r.size < 0 && r.hue < 0 && r.shape < 0 && r.food < 0;

/**
 * The Pantry's picture (D-192): a warm wall with a window and a shelf, the wooden table to the screen's edges, the
 * things on it (or riding the moving shelf), the containers along the bottom with their signs on white labels, and
 * Ilinca watching. The play is laid out inside the board's box, whatever its shape; flat shapes on darker lips, no
 * words; nothing is made while drawing.
 */
export class TidyRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  /** The table's columns as laid out (the keys' up and down follow them), and a place's size in pixels. */
  cols = 4;
  cell = 80;
  private look: LookId = 'jars';
  private unitNo = 1;
  private chapter: RoomSpec = roomOf(1);
  /** Who looks on: Ilinca, or the level's guest. */
  private watcher: FriendId = 'ilinca';
  /** The wall and the table, painted once and copied into each frame. */
  private readonly still = new StillPicture();
  private readonly surface: Surface;
  private readonly sprites: CollectibleSprites;
  private font = 'system-ui, sans-serif';
  private readonly sparks = new Particles(110);
  private readonly pops = new ScorePops(6);
  private readonly face = newFace();
  private readonly moves: Move[] = Array.from({ length: 8 }, () => ({ on: false, id: 0, kind: 0, bin: -1, x0: 0, y0: 0, r0: 0, t0: 0, x: 0, y: 0, in: false }));
  /** When each container gave under a thing that landed in it, and when each shook its head at one that is not its own. */
  private readonly hopAt = [-1e9, -1e9, -1e9, -1e9];
  private readonly noAt = [-1e9, -1e9, -1e9, -1e9];
  /** The jars' lids: how far each is open (0 shut, 1 open) and how fast it falls. */
  private readonly lids = [0, 1, 2, 3].map(() => ({ a: 0, v: 0 }));
  /** The containers of the rounds done, put away at the back. */
  private readonly row = new Row();
  private readonly drag = { on: false, x: 0, y: 0 };
  /** Where the thing in hand is drawn: with the finger from its first pixel (`ox`, `oy`: what is left of the way up to it), or on its way to the chosen container or to just over its place. */
  private readonly hand = { id: -1, x: 0, y: 0, ox: 0, oy: 0, led: false, r: 30, /** how far it is lifted (0 … 1), and how it leans as it is carried, and swings */ up: 0, lean: 0, swing: 0 };
  private lastDraw = 0;
  /** How long nothing has been done (seconds), and what it was that was done last. */
  private waited = 0;
  private stamp = -1;
  private handPath: Path2D | null = null;
  private cheerAt = -1e9;
  private gaspAt = -1e9;
  private dealAt = -1e9;
  private wonAt = Infinity;
  /** The layout, in the box's pixels (see `lay`). */
  private layKey = -1;
  /** The cloth as it is drawn now (x, y, width, height, a place's size); null: at its measure at once. */
  private mat: number[] | null = null;
  private wide = false;
  private pad = 8;
  private wallH = 80;
  private binW = 90;
  private binH = 110;
  private binGap = 6;
  private binX0 = 0;
  private binBase = 0;
  private areaX = 0;
  private areaY = 0;
  private areaW = 0;
  private areaH = 0;
  private gridX = 0;
  private gridY = 0;
  private shelfX0 = 0;
  private shelfX1 = 0;
  private beltTop = 0;
  private tunnelW = 30;
  /** The board of the wall's shelf. */
  private boardY = 0;
  private ilX = 0;
  private ilY = 0;
  private ilU = 20;
  /** A dashed line's lengths, and none: kept, so no frame makes a list. */
  private readonly dash = [0, 0];
  private readonly solid: number[] = [];
  /** A place worked out by `place` or `heap`. */
  private px = 0;
  private py = 0;

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.surface = new Surface(canvas);
    this.sprites = new CollectibleSprites(pal.fruit);
  }

  /** The containers the child tidies into (looks.ts). */
  setLook(look: LookId): void { this.look = look; }

  /** The chapter being played: whose pantry it is (rooms.ts). */
  setUnit(unit: number): void { this.unitNo = unit; this.chapter = roomOf(unit); }

  /** Who looks on while the child tidies. */
  setGuest(who: FriendId): void { this.watcher = who; }

  setPalette(pal: Palette, font: string): void {
    this.still.forget();
    this.row.forget();
    this.pal = pal;
    this.font = font;
    this.sprites.setPalette(pal.fruit);
  }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    this.surface.resize(width, height, dpr, bleed);
    this.sprites.setScale(this.surface.dpr);
    this.layKey = -1;
    this.mat = null;
  }

  /** A new run: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.pops.clear();
    for (const m of this.moves) m.on = false;
    this.hopAt.fill(-1e9);
    this.noAt.fill(-1e9);
    for (const l of this.lids) l.a = l.v = 0;
    this.row.clear();
    this.cheerAt = this.gaspAt = this.dealAt = -1e9;
    this.wonAt = Infinity;
    this.drag.on = false;
    this.hand.id = -1;
    this.layKey = -1;
    this.mat = null;
    this.waited = 0;
    this.stamp = -1;
  }

  /* ---------------- the layout ---------------- */

  /**
   * Lays the play out in the box for this round: the wall's strip on top, the containers along the bottom (88 px
   * wide or more on a phone), and between them the table's places in the grid that gives the biggest places, or the
   * moving shelf from side to side. On a wide, low box Ilinca sits at the table's left end; otherwise on the wall's shelf.
   */
  private lay(s: GameState): void {
    const nb = Math.max(1, s.bins.length);
    const key = (nb * 64 + s.slots) * 2 + (s.shelf > 0 ? 1 : 0);
    if (key === this.layKey) return;
    this.layKey = key;
    const { w, h } = this.surface;
    const wide = this.wide = w > h * 1.2;
    const pad = this.pad = clamp(Math.min(w, h) * 0.025, 6, 20);
    // a phone held sideways has little height: the wall is a strip and the containers are as low as they can be read
    const low = wide && h < 420;
    this.wallH = wide ? clamp(h * (low ? 0.1 : 0.14), 24, 120) : clamp(h * 0.19, 60, 170);
    const room = wide ? clamp(h * (low ? 0.34 : 0.36), 80, 250) : clamp(h * 0.3, 100, 250);
    const gap = clamp(w * 0.012, 4, 18);
    this.binW = Math.max(36, Math.min((w - 2 * pad - (nb - 1) * gap) / nb, room * (low ? 0.9 : 0.84), 200));
    this.binH = Math.min(room, this.binW * 1.28);
    this.binGap = nb > 1 ? Math.max(gap, Math.min(this.binW * 0.4, (w - 2 * pad - nb * this.binW) / (nb - 1))) : 0;
    this.binX0 = (w - nb * this.binW - (nb - 1) * this.binGap) / 2;
    this.binBase = h - pad;
    if (wide) {
      this.ilU = clamp(h * 0.07, 12, 34);
      this.ilX = pad + this.ilU * 1.6;
      this.areaX = pad + this.ilU * 3.5;
    } else {
      this.ilU = clamp(this.wallH * 0.21, 12, 32);
      this.ilX = w - pad - this.ilU * 2.2;
      this.ilY = this.wallH - this.ilU * 1.3;
      this.areaX = pad;
    }
    this.areaY = this.wallH + pad;
    this.areaW = Math.max(60, w - 2 * this.areaX);
    this.areaH = Math.max(40, this.binBase - this.binH - pad - 10 - this.areaY);
    if (wide) this.ilY = this.areaY + this.areaH * 0.5;
    // the full containers are put away on the wall's shelf; on a phone held sideways, whose wall is a strip, along the table's far edge
    this.boardY = wide ? this.wallH * 0.72 : this.ilY + this.ilU;
    const rowY = low ? this.wallH + pad * 0.5 : this.boardY;
    this.row.lay(placesOf(s.cfg.rounds), wide ? w * 0.38 : pad * 1.2, wide ? w - pad : this.ilX - this.ilU * 1.8, rowY, low ? this.wallH : rowY * (wide ? 0.8 : 0.37));
    const most = clamp(Math.min(w, h) * 0.27, 64, 176);
    this.tunnelW = clamp(w * 0.07, 22, 70);
    this.shelfX0 = this.areaX + this.tunnelW;
    this.shelfX1 = this.areaX + this.areaW - this.tunnelW;
    if (s.shelf > 0) {
      this.cols = 1;
      this.cell = clamp(Math.min(this.areaH * 0.7, (this.shelfX1 - this.shelfX0) * SPACING * 0.94), 40, most);
      this.beltTop = this.areaY + this.areaH * 0.5 + this.cell * 0.36;
      return;
    }
    const n = Math.max(1, s.slots);
    let best = 0;
    let cols = 1;
    for (let c = 1; c <= n; c++) {
      const size = Math.min(this.areaW / c, this.areaH / Math.ceil(n / c));
      if (size > best + 0.01) { best = size; cols = c; }
    }
    this.cols = cols;
    this.cell = Math.min(best, most);
    this.gridX = this.areaX + (this.areaW - cols * this.cell) / 2;
    this.gridY = this.areaY + (this.areaH - Math.ceil(n / cols) * this.cell) / 2;
  }

  private radius(s: GameState, t: Thing): number { return this.cell * 0.37 * (s.sized ? SIZE[t.size]! : 0.9); }

  /** A thing's own place: on the table by its slot, on the shelf by how far along it is (it stands on the belt). */
  private place(s: GameState, t: Thing, alpha: number): void {
    if (s.shelf > 0) {
      const along = lerp(t.px, t.x, alpha);
      this.px = lerp(this.shelfX0, this.shelfX1, s.back ? 1 - along : along);
      this.py = this.beltTop - this.radius(s, t) * 0.96;
    } else {
      this.px = this.gridX + ((t.slot % this.cols) + 0.5) * this.cell;
      this.py = this.gridY + (Math.floor(t.slot / this.cols) + 0.5) * this.cell;
    }
  }

  private binCx(i: number): number { return this.binX0 + i * (this.binW + this.binGap) + this.binW / 2; }
  private binScale(b: Bin | undefined): number { return b && onlySize(b.rule) ? BIN_SIZE[b.rule.size]! : 1; }

  /** Where the `k`th thing put into container `i` shows: inside the glass of a jar, heaped over the rim of the others. */
  private heap(s: GameState, i: number, k: number): void {
    const b = s.bins[i];
    const sc = this.binScale(b);
    const bw = this.binW * sc;
    const bh = this.binH * sc;
    const mr = bw * 0.13;
    const spot = HEAP[Math.min(k, HEAP.length - 1)]!;
    const glass = this.look === 'jars' && !b?.rule.other;
    this.px = this.binCx(i) + spot[0] * bw;
    this.py = this.binBase + (glass ? -bh * 0.51 - mr * 0.8 : -bh * 0.88 - mr * 0.5) - spot[1] * mr * (glass ? 0.85 : 1.3);
  }

  /** The thing under a point of the box (its id, or -1): the nearest one whose place the point is in. */
  thingAt(s: GameState, x: number, y: number): number {
    this.lay(s);
    let best = -1;
    let near = Math.max(34, this.cell * 0.56) ** 2;
    for (const t of s.things) {
      if (!inReach(s, t)) continue;
      this.place(s, t, 1);
      const d = (this.px - x) ** 2 + (this.py - y) ** 2;
      if (d < near) { near = d; best = t.id; }
    }
    return best;
  }

  /** The container under a point of the box (its number, or -1): its own column, from a little over its rim (`over`, in cells) to the screen's bottom. */
  binAt(s: GameState, x: number, y: number, over = 0.2): number {
    this.lay(s);
    if (y < this.binBase - this.binH - this.cell * over) return -1;
    for (let i = 0; i < s.bins.length; i++) if (Math.abs(x - this.binCx(i)) <= (this.binW + this.binGap) / 2) return i;
    return -1;
  }

  /** The container a dragged thing is over: where the thing is drawn (a little above the finger), or else the finger itself, held a little too high. */
  binUnder(s: GameState, x: number, y: number): number {
    const lifted = this.binAt(s, x, y - this.lift());
    return lifted >= 0 ? lifted : this.binAt(s, x, y, 0.6);
  }

  private lift(): number { return Math.max(26, this.hand.r * 1.1); }

  /** Where a thing lies and how big it is drawn, and a container's box: for the tests and the tools, never while drawing. */
  thingSpot(s: GameState, t: Thing): { x: number; y: number; r: number } {
    this.lay(s);
    this.place(s, t, 1);
    return { x: this.px, y: this.py, r: this.radius(s, t) };
  }
  binBox(s: GameState, i: number): { x: number; y: number; w: number; h: number } {
    this.lay(s);
    const sc = this.binScale(s.bins[i]);
    return { x: this.binCx(i) - (this.binW * sc) / 2, y: this.binBase - this.binH * sc, w: this.binW * sc, h: this.binH * sc };
  }

  /** A finger or the mouse drags the thing in hand to a point of the box; `dragEnd` lets go of it. */
  dragTo(x: number, y: number): void { this.drag.on = true; this.drag.x = x; this.drag.y = y; }
  dragEnd(): void { this.drag.on = false; }

  /* ---------------- what a step reported ---------------- */

  private move(id: number, kind: number, now: number, bin = -1): void {
    let slot = this.moves[0]!;
    for (const m of this.moves) {
      if (m.on && m.id === id) { slot = m; break; }
      if (!m.on) slot = m;
    }
    slot.on = true; slot.id = id; slot.kind = kind; slot.t0 = now; slot.bin = bin; slot.in = false;
    slot.x = slot.x0 = this.hand.x; slot.y = slot.y0 = this.hand.y; slot.r0 = this.hand.r * 1.16;
  }
  private moveOf(id: number): Move | null {
    for (const m of this.moves) if (m.on && m.id === id) return m;
    return null;
  }

  private tint(t: Thing): Tone { return t.food >= 0 ? this.pal.fruit[FOODS[t.food]!] : this.pal.hues[t.hue]!; }

  onEvents(events: readonly GameEvent[], s: GameState, now: number): void {
    this.lay(s);
    const { pal } = this;
    for (const e of events) {
      if (e.type === 'lift') {
        const t = thingById(s, e.id);
        if (t && this.hand.id !== e.id) {
          this.place(s, t, 1);
          // (one that was still on its way back is taken where it was)
          const m = this.moveOf(e.id);
          this.hand.id = e.id; this.hand.x = m ? m.x : this.px; this.hand.y = m ? m.y : this.py; this.hand.r = this.radius(s, t);
          this.hand.up = this.hand.lean = this.hand.swing = 0; this.hand.led = false;
          if (m) m.on = false;
        }
      } else if (e.type === 'down') {
        this.move(e.id, DOWN, now);
        this.hand.id = -1;
      } else if (e.type === 'wrong') {
        // the lid snaps shut under it, and the container shakes its head
        this.move(e.id, BACK, now, e.bin);
        this.hand.id = -1;
        this.gaspAt = now;
        this.noAt[e.bin] = now + HITS * MOVE_MS[BACK];
        this.lids[e.bin]!.v = 12;
      } else if (e.type === 'sorted') {
        this.move(e.id, IN, now, e.bin);
        this.hand.id = -1;
        this.hopAt[e.bin] = now + LANDS * MOVE_MS[IN];
        this.cheerAt = now;
        const x = this.binCx(e.bin);
        const y = this.binBase - this.binH * this.binScale(s.bins[e.bin]);
        this.pops.add(x, y - this.cell * 0.3, e.points, e.golden || e.streak >= 3 ? pal.gold.face : pal.inkText, now, e.golden || e.streak >= 5, this.binW * 0.6);
      } else if (e.type === 'round') {
        if (e.bonus) this.pops.add(this.surface.w / 2, this.areaY + this.areaH * 0.5, e.bonus, pal.gold.face, now, true);
        this.cheerAt = now;
        // the round's containers go up to the shelf, unless their things come out again
        if (!s.cfg.rounds[e.round + 1]?.same) this.row.take(s, now, this.reducedMotion);
      } else if (e.type === 'signs') {
        this.layKey = -1;
        for (const m of this.moves) m.on = false;
        for (const l of this.lids) l.a = l.v = 0;
        this.row.settle(now);
      } else if (e.type === 'deal') {
        this.dealAt = now;
      } else if (e.type === 'won') {
        this.cheerAt = this.wonAt = now;
        const w = this.surface.w;
        for (let i = 0; i < 4; i++) this.sparks.burst(w * (0.2 + i * 0.2), this.areaY + this.areaH * 0.4, pal.hues[i]!.face, 8, this.cell * 4, this.cell * 0.06, { gravity: this.cell * 7, life: 1000, square: true });
      }
    }
  }

  /* ---------------- a frame ---------------- */

  draw(s: GameState, alpha: number, now: number): void {
    const sf = this.surface;
    const ctx = sf.begin();
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    this.sparks.reduced = this.reducedMotion;
    this.lay(s);

    this.still.draw(ctx, `${this.unitNo}:${this.layKey}:${this.row.places}:${sf.w}:${sf.h}:${sf.left}:${sf.top}`, sf.fullW, sf.fullH, sf.dpr, sf.left, sf.top, this.backdrop);
    const feast = now - this.wonAt;
    if (this.reducedMotion && this.row.busy() && feast > 400) this.row.settle(now);
    this.row.draw(ctx, now, sf.dpr, this.look, this.reducedMotion, feast > 0 ? feast - 700 : -1, this.small);
    if (feast > 0) this.garland(ctx, feast);
    this.cloth(ctx, s, dt);
    if (feast <= 0) this.friend(ctx, s, now);
    if (s.shelf > 0) this.belt(ctx, s, alpha);
    this.things(ctx, s, alpha, now);
    if (s.shelf > 0) this.tunnels(ctx, s.back ? -1 : 1);
    // between two rounds the containers sink off the table and come back with their new signs
    const turn = s.phase === 'turn' ? s.turnIn + 1 - alpha : -1;
    const sunk = turn < 0 || this.reducedMotion ? 0
      : turn > SWAP_AT ? easeInOut(clamp01((TURN_STEPS - 18 - turn) / (TURN_STEPS - 18 - SWAP_AT))) : 1 - easeOutCubic(clamp01((SWAP_AT - turn) / 30));
    const open = turn < 0 || turn > SWAP_AT || this.reducedMotion ? 1 : easeOutBack(clamp01((SWAP_AT - 16 - turn) / 22));
    const hint = hintBin(s);
    const away = this.row.busy();
    if (feast <= 0 || away) for (let i = 0; i < s.bins.length; i++) {
      const lid = this.lid(i, (s.held >= 0 && s.over === i) || this.coming(i, now), dt);
      if (away && this.row.leaving(i, now)) continue;
      this.bin(ctx, s, i, away ? 0 : sunk, open, hint === i, now, hint >= 0, lid);
    }
    if (away) this.leave(ctx, s, now);
    if (feast > 0) this.friend(ctx, s, now);
    this.flying(ctx, s, now);
    this.held(ctx, s, alpha, now, dt);
    this.guide(ctx, s, alpha, dt);
    this.sparks.draw(ctx, dt);
    this.pops.draw(ctx, now, clamp(this.cell * 0.36, 18, 40), this.font, this.pal.cloth, this.reducedMotion, 0, sf.w);
  }

  /** The wall with its window and shelf, and the table from under it to the screen's bottom. */
  private readonly backdrop = (ctx: CanvasRenderingContext2D): void => {
    const { surface: sf, pal, wallH, pad, chapter } = this;
    ctx.fillStyle = pal.wall;
    ctx.fillRect(sf.left, sf.top, sf.fullW, sf.fullH);
    const low = wallH * 0.18;
    paintWallpaper(ctx, chapter, pal.scenery, sf.left, sf.top, sf.right, wallH - low, clamp(wallH * 0.42, 32, 60));
    ctx.fillStyle = pal.wallLow;
    ctx.fillRect(sf.left, wallH - low, sf.fullW, low);
    // the window, on the left: the chapter's season outside (winter is coming)
    const wh = wallH * 0.66;
    if (wh >= 30) {
      const ww = Math.min(wh * 1.5, sf.w * 0.3);
      const x = pad * 1.6;
      const y = wallH * 0.1;
      const bar = Math.max(2.5, wh * 0.07);
      slab(ctx, x - bar, y - bar, ww + bar * 2, wh + bar * 2, bar * 1.4, pal.window.face, pal.window.edge, bar * 0.6);
      paintView(ctx, chapter, pal.scenery, x, y, ww, wh, pal.dark);
      ctx.fillStyle = pal.window.face;
      ctx.fillRect(x + ww / 2 - bar / 2, y, bar, wh);
      ctx.fillRect(x, y + wh / 2 - bar / 2, ww, bar);
    }
    // the wall's shelf (Ilinca sits on it where the screen is upright): the places of the level's full containers, and a few little pots
    const u = this.ilU;
    const { row, boardY: sy } = this;
    const sx0 = this.wide ? sf.w * 0.38 : sf.left;
    const sx1 = this.wide ? sf.w - pad : sf.right;
    const th = Math.max(3, Math.min(u * 0.3, wallH * 0.1));
    if (sy > th * 5) {
      const ph = Math.min(sy * (this.wide ? 0.62 : 0.5), u * 1.5);
      const until = this.wide ? sx1 - ph : this.ilX - u * 1.9;
      // things of a real pantry in little groups, with air between the groups
      const from = row.y > sy ? sx0 : row.x + row.places * row.gap;
      for (let k = 0, x = from + ph * 0.8; x < until; k++) {
        const n = k + this.unitNo * 2 - 2;
        this.decor(ctx, n % DECOR, x, sy, ph, pal.decor[(n * 3) % pal.decor.length]!);
        x += ph * (k % 2 ? (this.wide ? 3.2 : 2.1) : 1.15);
      }
      slab(ctx, sx0, sy, sx1 - sx0, th, this.wide ? th / 2 : 0, pal.plank.face, pal.plank.edge, Math.max(1.5, th * 0.5));
    }
    // the table: its far edge, then its boards to the screen's bottom
    ctx.fillStyle = pal.table;
    ctx.fillRect(sf.left, wallH, sf.fullW, sf.bottom - wallH);
    ctx.fillStyle = pal.tableEdge;
    ctx.fillRect(sf.left, wallH, sf.fullW, Math.max(3, pad * 0.5));
    ctx.fillStyle = pal.tableLine;
    const board = Math.max(46, (sf.bottom - wallH) / 5);
    for (let y = wallH + board; y < sf.bottom; y += board) ctx.fillRect(sf.left, y, sf.fullW, 2);
    // the boards' joints, and the grain of the wood: short lines, and a knot here and there
    ctx.strokeStyle = pal.tableLine;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let n = 0; n < 5; n++) {
      const y = wallH + n * board;
      const at = sf.left + ((n * 0.37 + 0.22) % 1) * sf.fullW;
      ctx.moveTo(at, y); ctx.lineTo(at, y + board);
      for (let k = 0; k < 4; k++) {
        const x = sf.left + ((n * 0.31 + k * 0.27 + 0.05) % 1) * sf.fullW;
        const gy = y + board * (0.24 + ((n + k * 2) % 4) * 0.17);
        const len = board * (0.35 + ((n * 3 + k) % 3) * 0.2);
        ctx.moveTo(x, gy); ctx.quadraticCurveTo(x + len / 2, gy - board * 0.05, x + len, gy);
        if ((n + k) % 4 === 1) {
          ctx.moveTo(x + len + board * 0.2, gy); ctx.ellipse(x + len + board * 0.1, gy, board * 0.1, board * 0.055, 0, 0, TAU);
          ctx.moveTo(x + len + board * 0.27, gy); ctx.ellipse(x + len + board * 0.1, gy, board * 0.17, board * 0.1, 0, 0, TAU);
        }
      }
    }
    ctx.stroke();
    // the chapter's colour lies thinly over the wood as well
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = pal.scenery.inks.summer[chapter.wash];
    ctx.fillRect(sf.left, wallH, sf.fullW, sf.bottom - wallH);
    ctx.globalAlpha = 0.32;
    row.pale(ctx, pal.white);
    ctx.globalAlpha = 1;
  };

  /** One thing on the wall's shelf, standing on `y` with its middle at `x`, about `h` high: a jar, a plant, bowls, a teapot, a mug, a sack. */
  private decor(ctx: CanvasRenderingContext2D, kind: number, x: number, y: number, h: number, color: string): void {
    const { pal } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    if (kind === 0) {
      ctx.roundRect(x - h * 0.36, y - h * 0.86, h * 0.72, h * 0.86, h * 0.2); ctx.fill();
      ctx.fillStyle = pal.decorPale;
      ctx.beginPath(); ctx.roundRect(x - h * 0.24, y - h * 0.52, h * 0.48, h * 0.3, h * 0.06); ctx.fill();
      ctx.fillStyle = pal.plank.edge;
      ctx.beginPath(); ctx.roundRect(x - h * 0.3, y - h, h * 0.6, h * 0.18, h * 0.08); ctx.fill();
    } else if (kind === 1) {
      ctx.fillStyle = pal.decorLeaf;
      ctx.ellipse(x, y - h * 0.86, h * 0.13, h * 0.3, 0, 0, TAU);
      ctx.moveTo(x, y - h * 0.5); ctx.ellipse(x - h * 0.24, y - h * 0.7, h * 0.12, h * 0.28, -0.75, 0, TAU);
      ctx.moveTo(x, y - h * 0.5); ctx.ellipse(x + h * 0.24, y - h * 0.7, h * 0.12, h * 0.28, 0.75, 0, TAU);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(x - h * 0.32, y - h * 0.46); ctx.lineTo(x + h * 0.32, y - h * 0.46); ctx.lineTo(x + h * 0.23, y); ctx.lineTo(x - h * 0.23, y); ctx.fill();
      ctx.beginPath(); ctx.roundRect(x - h * 0.37, y - h * 0.56, h * 0.74, h * 0.16, h * 0.05); ctx.fill();
    } else if (kind === 2) {
      for (let n = 0; n < 3; n++) {
        ctx.fillStyle = n === 1 ? pal.decorPale : color;
        ctx.beginPath(); ctx.arc(x, y - h * (0.32 + n * 0.17), h * 0.4, 0, Math.PI); ctx.fill();
      }
    } else if (kind === 3) {
      ctx.strokeStyle = color;
      ctx.lineWidth = h * 0.13;
      ctx.lineCap = 'round';
      ctx.arc(x + h * 0.38, y - h * 0.38, h * 0.2, -Math.PI / 2, Math.PI / 2);
      ctx.moveTo(x - h * 0.3, y - h * 0.24); ctx.lineTo(x - h * 0.64, y - h * 0.56); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y - h * 0.36, h * 0.42, h * 0.36, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.plank.edge;
      ctx.beginPath(); ctx.roundRect(x - h * 0.24, y - h * 0.74, h * 0.48, h * 0.1, h * 0.05); ctx.arc(x, y - h * 0.8, h * 0.08, 0, TAU); ctx.fill();
    } else if (kind === 4) {
      ctx.strokeStyle = color;
      ctx.lineWidth = h * 0.1;
      ctx.arc(x + h * 0.28, y - h * 0.28, h * 0.15, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(x - h * 0.3, y - h * 0.56, h * 0.58, h * 0.56, h * 0.1); ctx.fill();
      ctx.fillStyle = pal.decorPale;
      ctx.fillRect(x - h * 0.3, y - h * 0.38, h * 0.58, h * 0.1);
    } else {
      // a little sack of flour, tied at its neck
      ctx.moveTo(x - h * 0.22, y - h * 0.94); ctx.quadraticCurveTo(x, y - h * 0.82, x + h * 0.22, y - h * 0.94); ctx.lineTo(x + h * 0.12, y - h * 0.7);
      ctx.bezierCurveTo(x + h * 0.52, y - h * 0.5, x + h * 0.42, y, x + h * 0.3, y); ctx.lineTo(x - h * 0.3, y);
      ctx.bezierCurveTo(x - h * 0.42, y, x - h * 0.52, y - h * 0.5, x - h * 0.12, y - h * 0.7); ctx.fill();
      ctx.fillStyle = pal.plank.edge;
      ctx.beginPath(); ctx.roundRect(x - h * 0.17, y - h * 0.76, h * 0.34, h * 0.09, h * 0.04); ctx.fill();
    }
  }

  /** The cloth the things lie on: a pale square with a stitched hem, as large as their places and still there when they are gone. */
  private cloth(ctx: CanvasRenderingContext2D, s: GameState, dt: number): void {
    if (s.shelf > 0) return;
    const { pal } = this; let { cell } = this;
    const rows = Math.ceil(Math.max(1, s.slots) / this.cols);
    const more = cell * 0.14;
    // (on a wide screen Ilinca sits close at its left)
    let x = Math.max(this.surface.left + 4, this.gridX - (this.wide ? more * 0.4 : more));
    let w = this.cols * cell + 2 * (this.gridX - x);
    let y = Math.max(this.wallH + 7, this.gridY - more);
    let h = this.gridY + rows * cell + more * 0.6 - y;
    // another round, more things or fewer: the cloth is drawn out to their places (it was another one between two frames)
    const to = [x, y, w, h, cell]; const k = 1 - Math.exp(-dt / 0.055);
    this.mat = this.mat && !this.reducedMotion ? this.mat.map((v, i) => (Math.abs(to[i]! - v) < 0.5 ? to[i]! : lerp(v, to[i]!, k))) : to;
    [x, y, w, h, cell] = this.mat as [number, number, number, number, number];
    slab(ctx, x, y, w, h, cell * 0.12, pal.cloth, pal.clothEdge, Math.max(2, cell * 0.035));
    const in1 = Math.max(4, cell * 0.075);
    ctx.strokeStyle = pal.clothHem;
    ctx.lineWidth = Math.max(1.5, cell * 0.022);
    ctx.lineCap = 'round';
    ctx.lineDashOffset = 0;
    this.dash[0] = cell * 0.07; this.dash[1] = cell * 0.07;
    ctx.setLineDash(this.dash);
    ctx.beginPath(); ctx.roundRect(x + in1, y + in1, w - 2 * in1, h - 2 * in1, cell * 0.07); ctx.stroke();
    ctx.setLineDash(this.solid);
    // the chapter's sign, embroidered in the hem's corners: small and pale, on the stitches, where nothing ever lies
    ctx.fillStyle = pal.clothHem;
    ctx.beginPath();
    const q = Math.max(4, cell * 0.085);
    for (const [ax, ay] of CORNERS) signPath(ctx, this.chapter.sign, ax ? x + w - in1 : x + in1, ay ? y + h - in1 : y + in1, q);
    ctx.fill();
  }

  /** The level is done: a garland of the chapter's signs drops along the top of the wall. */
  private garland(ctx: CanvasRenderingContext2D, feast: number): void {
    const { surface: sf, wallH } = this;
    const r = clamp(wallH * 0.085, 5, 14);
    const down = this.reducedMotion ? 1 : easeOutBack(clamp01((feast - 260) / 420));
    if (down <= 0) return;
    paintGarland(ctx, this.chapter, this.pal.scenery, sf.left - r, sf.right + r, lerp(-r * 9, r * 0.4, down), r);
  }

  /** Ilinca, or the level's guest, looks on; and when all is put away she jumps down to the middle of the table, and is glad there. */
  private friend(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const f = this.face;
    const feast = now - this.wonAt - FEAST_AT;
    if (feast > 0) {
      const f0 = clamp01(feast / JUMP_MS);
      const at = this.reducedMotion ? 1 : easeInOut(f0);
      const big = clamp(Math.min(this.areaW, this.areaH) * 0.24, this.ilU * 1.3, 96);
      const u = lerp(this.ilU, big, at);
      const beat = this.reducedMotion || f0 < 1 ? 0 : ((feast - JUMP_MS) / 430) % 1;
      const up = beat < 0.7 ? Math.sin((beat / 0.7) * Math.PI) : 0;
      const land = this.reducedMotion ? 0 : f0 < 1 ? 0 : beat < 0.7 ? 0 : Math.sin(((beat - 0.7) / 0.3) * Math.PI);
      const x = lerp(this.ilX, this.areaX + this.areaW / 2, at);
      const foot = lerp(this.ilY + this.ilU, this.areaY + this.areaH * 0.62 + big, at);
      const high = (this.reducedMotion ? 0 : Math.sin(f0 * Math.PI) * this.areaH * 0.3) + up * big * 0.55;
      groundShadow(ctx, x, foot, u * (1.15 - up * 0.3), u * 0.2, this.pal.shadow);
      f.blink = 0; f.mood = 1; f.lookX = 0; f.lookY = -0.2;
      f.stretch = 1 + up * 0.08 - land * 0.12;
      drawFriend(ctx, this.watcher, x, foot - u - high, u, f, now);
      return;
    }
    const glad = now - this.cheerAt;
    const oh = now - this.gaspAt < 700;
    const u = this.ilU;
    const hop = this.reducedMotion || glad > 380 ? 0 : Math.sin((glad / 380) * Math.PI);
    f.blink = blinkAt(now, 1);
    f.mood = s.status === 'won' ? 1 : oh ? 2 : glad < 900 ? 1 : 0.35;
    // she watches the thing in hand, or else the table
    const held = this.hand.id >= 0;
    f.lookX = clamp(((held ? this.hand.x : this.surface.w / 2) - this.ilX) / (this.surface.w * 0.4), -1, 1);
    f.lookY = clamp(((held ? this.hand.y : this.areaY + this.areaH * 0.6) - this.ilY) / (this.surface.h * 0.35), -1, 1);
    f.stretch = 1 + hop * 0.1;
    if (this.wide) groundShadow(ctx, this.ilX + u * 0.2, this.ilY + u * 1.02, u * 1.3, u * 0.22, this.pal.shadow);
    drawFriend(ctx, this.watcher, this.ilX, this.ilY - hop * u * 0.3, u, f, now);
  }

  /** The moving shelf: a band across the table with marks that ride along at the things' pace. */
  private belt(ctx: CanvasRenderingContext2D, s: GameState, alpha: number): void {
    const { pal, cell } = this;
    const x0 = this.shelfX0 - this.tunnelW;
    const x1 = this.shelfX1 + this.tunnelW;
    const th = Math.max(8, cell * 0.17);
    slab(ctx, x0, this.beltTop, x1 - x0, th, th * 0.45, pal.belt.face, pal.belt.edge, Math.max(2, th * 0.4));
    const len = this.shelfX1 - this.shelfX0;
    const gap = (len * SPACING) / 2;
    const ride = s.phase === 'play' && s.status === 'playing' ? alpha : 0;
    const gone = (((s.step + ride) / (s.shelf * 60)) * len) % gap;
    const off = s.back ? gap - gone : gone;
    const way = s.back ? -1 : 1;
    ctx.fillStyle = pal.beltMark;
    for (let x = x0 + off + th; x < x1 - th; x += gap) {
      ctx.beginPath();
      ctx.moveTo(x - th * 0.22 * way, this.beltTop + th * 0.22); ctx.lineTo(x + th * 0.26 * way, this.beltTop + th * 0.5); ctx.lineTo(x - th * 0.22 * way, this.beltTop + th * 0.78);
      ctx.fill();
    }
  }

  /** The two boxes at the shelf's ends: things ride out of the left one and into the right one (`way` -1: the other way about). */
  private tunnels(ctx: CanvasRenderingContext2D, way: 1 | -1): void {
    const { pal, cell, tunnelW } = this;
    const top = this.beltTop - cell * 0.92;
    const hgt = cell * 0.92 + Math.max(8, cell * 0.17) + 4;
    const lip = Math.max(2, cell * 0.06);
    const more = cell * 0.1;
    for (let side = 0; side < 2; side++) {
      const x = side ? this.shelfX1 - more : this.shelfX0 - tunnelW;
      const w = tunnelW + more;
      slab(ctx, x, top, w, hgt, cell * 0.12, pal.tunnel.face, pal.tunnel.edge, lip);
      ctx.fillStyle = pal.tunnelDark;
      ctx.fillRect(side ? x : x + w - Math.max(3, w * 0.12), top + hgt * 0.2, Math.max(3, w * 0.12), hgt * 0.8);
      // which way the shelf goes
      const cx = x + w * (side ? 0.56 : 0.44);
      const cy = top + hgt * 0.5;
      const a = Math.min(w * 0.2, hgt * 0.16);
      ctx.fillStyle = pal.tunnel.light;
      ctx.beginPath(); ctx.moveTo(cx - a * 0.7 * way, cy - a); ctx.lineTo(cx + a * 0.8 * way, cy); ctx.lineTo(cx - a * 0.7 * way, cy + a); ctx.fill();
    }
  }

  /** The things on the table or the shelf (the one in hand is drawn last, over everything). */
  private things(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { pal } = this;
    const still = this.reducedMotion;
    const ring = s.keys && s.held < 0 && s.phase === 'play' && s.status === 'playing' ? cursorThing(s)?.id ?? -1 : -1;
    const shelf = s.shelf > 0;
    if (shelf) {
      // a thing shows between the two boxes only
      ctx.save();
      ctx.beginPath();
      ctx.rect(this.shelfX0 - this.tunnelW * 0.6, this.surface.top, this.shelfX1 - this.shelfX0 + this.tunnelW * 1.2, this.surface.fullH);
      ctx.clip();
    }
    for (const t of s.things) {
      if (t.id === s.held) continue;
      if (shelf && (t.x < -0.3 || t.x > 1.3)) continue;
      this.place(s, t, alpha);
      let x = this.px;
      let y = this.py;
      const r = this.radius(s, t);
      let give = 0;
      /** How far over the table it is (0 … 1): its shadow grows as it comes down. */
      let high = 0;
      const m = this.moveOf(t.id);
      if (m) {
        const f = clamp01((now - m.t0) / (still ? 1 : MOVE_MS[m.kind]!));
        if (f >= 1) m.on = false;
        else if (m.kind === BACK) {
          // (its flight is over the containers: see `flying`)
          if (f < HOME) { groundShadow(ctx, x, y + r * 0.98, r * 0.6, r * 0.14, pal.shadow); continue; }
          give = Math.sin(((f - HOME) / (1 - HOME)) * Math.PI) * GIVE;
        } else if (f < FALLEN) {
          // let go: it falls to its place
          const a = f / FALLEN;
          x = lerp(m.x0, x, easeOutCubic(a));
          y = lerp(m.y0, y, a * a);
          high = 1 - a * a;
        } else give = Math.sin(((f - FALLEN) / (1 - FALLEN)) * Math.PI) * GIVE * 0.7;
        m.x = x; m.y = y;
      } else if (!shelf && !still) {
        const born = now - this.dealAt - t.slot * Math.min(45, POUR.last / Math.max(1, s.slots));
        if (born <= 0) continue;
        if (born < POUR.fall) {
          high = 1 - (born / POUR.fall) ** 2;
          y -= high * this.cell * POUR.high;
        } else if (born < POUR.fall + POUR.give) give = Math.sin(((born - POUR.fall) / POUR.give) * Math.PI) * GIVE;
      }
      groundShadow(ctx, this.px, this.py + r * 0.98, r * 0.82 * (1 - high * 0.5), r * 0.2 * (1 - high * 0.5), pal.shadow);
      if (t.id === ring) {
        ctx.strokeStyle = pal.ring;
        ctx.lineWidth = Math.max(3, this.cell * 0.045);
        this.dash[0] = this.cell * 0.12; this.dash[1] = this.cell * 0.1;
        ctx.setLineDash(this.dash);
        ctx.lineDashOffset = still ? 0 : -now / 60;
        ctx.beginPath(); ctx.arc(x, y, this.cell * 0.46, 0, TAU); ctx.stroke();
        ctx.setLineDash(this.solid);
      }
      if (give) this.pressed(ctx, t, x, y, r, give, 0, now, false);
      else this.thing(ctx, t, x, y, r, now, false);
    }
    if (shelf) ctx.restore();
  }

  /** A thing that gives (`give`: how much, pressed towards its foot) or leans (`turn`, about its middle). */
  private pressed(ctx: CanvasRenderingContext2D, t: Thing, x: number, y: number, r: number, give: number, turn: number, now: number, small: boolean): void {
    ctx.save();
    ctx.translate(x, y + r * 0.95);
    if (give) ctx.scale(1 + give * 0.6, 1 - give);
    ctx.translate(0, -r * 0.95);
    if (turn) ctx.rotate(turn);
    this.thing(ctx, t, 0, 0, r, now, small);
    ctx.restore();
  }

  /** The top of a container: what is let go over it goes in there, or falls on the shut lid. */
  private rim(s: GameState, i: number): number { return this.binBase - this.binH * this.binScale(s.bins[i]) * 0.88; }

  /** Whether a thing is on its way into container `i` and has not landed yet. */
  private coming(i: number, now: number): boolean {
    for (const m of this.moves) if (m.on && m.kind === IN && m.bin === i && now - m.t0 < MOVE_MS[IN] * LANDS) return true;
    return false;
  }

  /** What is over everything: a thing on its way from the hand to the mouth of its container (from there it falls behind the glass or the rim: `pile`), and one a container would not take, which bounces off its lid and flies home. */
  private flying(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    for (const m of this.moves) {
      if (!m.on) continue;
      const f = this.reducedMotion ? 1 : clamp01((now - m.t0) / MOVE_MS[m.kind]!);
      if (m.kind === BACK) {
        const t = thingById(s, m.id);
        if (!t || f >= HOME) continue;
        this.place(s, t, 1);
        const r = this.radius(s, t);
        // it falls on the lid, a little to the side it came from …
        const bx = this.binCx(m.bin) + clamp(m.x0 - this.binCx(m.bin), -this.binW * 0.22, this.binW * 0.22);
        const by = this.rim(s, m.bin) - r;
        let turn = 0;
        let give = 0;
        if (f < HITS) {
          const a = f / HITS;
          m.x = lerp(m.x0, bx, a);
          m.y = lerp(m.y0, by, a * a);
        } else {
          // … and goes home in a high arc, turning over once on the way
          const a = (f - HITS) / (HOME - HITS);
          m.x = lerp(bx, this.px, a);
          m.y = lerp(by, this.py, a) - 4 * a * (1 - a) * Math.max(this.cell * 0.75, r * 1.8);
          turn = Math.sign(this.px - bx || 1) * TAU * easeInOut(a);
          give = a < 0.16 ? Math.sin((a / 0.16) * Math.PI) * GIVE : 0;
        }
        this.pressed(ctx, t, m.x, m.y, lerp(m.r0, r, clamp01(f / HOME)), give, turn, now, false);
        continue;
      }
      if (m.kind !== IN) continue;
      const pile = s.bins[m.bin]?.pile;
      const k = pile?.findIndex((t) => t.id === m.id) ?? -1;
      if (!pile || k < 0) { m.on = false; continue; }
      const t = pile[k]!;
      if (f >= MOUTH && !m.in) {
        // it is through the mouth: a puff of its colour
        m.in = true;
        const y = this.rim(s, m.bin);
        const x = this.binCx(m.bin);
        this.sparks.burst(x, y, this.tint(t).face, t.golden ? 12 : 7, this.cell * 2.6, this.cell * 0.05, { angle: -Math.PI / 2, fan: 1.3, life: 520, gravity: this.cell * 5 });
        this.sparks.burst(x, y, t.golden ? this.pal.gold.face : this.pal.white, 4, this.cell * 2, this.cell * 0.035, { angle: -Math.PI / 2, fan: 1.5, life: 420 });
      }
      if (f >= 1) { m.on = false; continue; }
      if (f >= MOUTH) continue;
      this.heap(s, m.bin, k);
      const small = this.mini(s, m.bin, t);
      const a = easeInOut(f / MOUTH);
      m.x = lerp(m.x0, this.px, a);
      m.y = lerp(m.y0, this.rim(s, m.bin) - small, a) - Math.sin((f / MOUTH) * Math.PI) * this.cell * 0.22;
      this.thing(ctx, t, m.x, m.y, lerp(m.r0, small * FALLS, a), now, true);
    }
  }

  /** The containers of the round just done on their way to the shelf, each with all that is in it. */
  private leave(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { row } = this;
    row.kept.forEach((k, n) => {
      if (k.stood || now < k.t0) return;
      if (row.lands(n, now)) {
        row.sparks(n, (x, y, angle) => this.sparks.emit(x, y, Math.cos(angle) * this.cell * 0.9, Math.sin(angle) * this.cell * 0.9, this.pal.gold.face, this.cell * 0.035, 420, this.cell * 2));
        return;
      }
      const x0 = this.binCx(k.at);
      const small = row.scale(this.binW, this.binH);
      const { x, y, k: size } = row.way(n, x0, this.binBase, small, now);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      ctx.translate(-x0, -this.binBase);
      this.bin(ctx, s, k.at, 0, 1, false, now);
      ctx.restore();
    });
  }

  /** One container of an earlier round, small, its foot's middle at (0, 0): for the row's picture. */
  private readonly small = (ctx: CanvasRenderingContext2D, k: Kept): void => {
    const size = this.row.scale(this.binW, this.binH);
    const bins: Bin[] = [];
    bins[k.at] = k.bin;
    ctx.save();
    ctx.scale(size, size);
    ctx.translate(-this.binCx(k.at), -this.binBase);
    // (long after anything moved in it)
    this.bin(ctx, { bins, sized: k.sized, base: k.base, held: -1, over: -1 } as unknown as GameState, k.at, 0, 1, false, 1e12);
    ctx.restore();
  };

  /** The thing in hand: larger, ringed, with its shadow on the table under it. */
  private held(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number, dt: number): void {
    const t = heldThing(s);
    const hand = this.hand;
    if (!t) { hand.id = -1; return; }
    this.place(s, t, alpha);
    const r = hand.r = this.radius(s, t);
    if (hand.id !== t.id) { hand.id = t.id; hand.led = false; hand.x = this.px; hand.y = this.py; }
    let tx = this.px;
    let ty = this.py - r * 0.45 - 6;
    if (this.drag.on) { tx = this.drag.x; ty = this.drag.y - this.lift(); }
    else if (s.over >= 0 && s.over < s.bins.length) { tx = this.binCx(s.over); ty = this.binBase - this.binH * this.binScale(s.bins[s.over]) - r * 1.3 - 4; }
    const still = this.reducedMotion;
    const x0 = hand.x;
    if (this.drag.on) {
      if (!hand.led) { hand.led = true; hand.ox = hand.x - tx; hand.oy = hand.y - ty; }
      const rest = still ? 0 : Math.exp(-dt * RISE);
      hand.ox *= rest; hand.oy *= rest;
      hand.x = tx + hand.ox; hand.y = ty + hand.oy;
    } else {
      const k = still ? 1 : 1 - Math.exp(-dt * 15);
      hand.led = false;
      hand.x += (tx - hand.x) * k;
      hand.y += (ty - hand.y) * k;
    }
    // it comes up under the hand, leans back as it is carried and swings upright when the hand rests
    if (still) { hand.up = 1; hand.lean = 0; } else if (dt > 0) {
      hand.up += (1 - hand.up) * (1 - Math.exp(-dt * 18));
      const lean = clamp(-(hand.x - x0) / dt / (this.cell * 18), -0.32, 0.32);
      hand.swing += ((lean - hand.lean) * 170 - hand.swing * 13) * dt;
      hand.lean += hand.swing * dt;
    }
    const size = r * lerp(1, 1.16, hand.up);
    groundShadow(ctx, hand.x, hand.y + r * 1.7, r * 0.7, r * 0.17, this.pal.shadow);
    if (!this.drag.on) {
      ctx.strokeStyle = this.pal.ring;
      ctx.lineWidth = Math.max(3, this.cell * 0.045);
      ctx.beginPath(); ctx.arc(hand.x, hand.y, r * 1.16 + this.cell * 0.1, 0, TAU); ctx.stroke();
    }
    this.pressed(ctx, t, hand.x, hand.y, size, 0, hand.lean, now, false);
  }

  /** A container was tapped with nothing in hand: the hand shows at once what to take. */
  showHand(): void { this.waited = HAND_WAIT[1]; }

  /**
   * The hand, for a child who cannot read what to do. On the first things of the first level, and for a thing put wrong
   * twice, it goes from the thing to its container; for whoever has done nothing for a while it only points at a thing
   * to take: where that goes is the child's to find.
   */
  private guide(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, dt: number): void {
    const stamp = s.sorted * 10_000 + s.held;
    if (stamp !== this.stamp) { this.stamp = stamp; this.waited = 0; }
    if (s.phase !== 'play' || s.status !== 'playing' || s.keys || this.drag.on) { this.waited = 0; return; }
    this.waited += dt;
    const first = s.cfg.levelId === 'u1-1' && s.sorted < SHOWN;
    const since = this.waited - HAND_WAIT[first ? 0 : 1];
    if (since < 0) return;
    const held = heldThing(s);
    const t = held ?? thingById(s, s.astray) ?? cursorThing(s);
    if (!t || !inReach(s, t)) return;
    const bin = first || t.wrongs >= HINT_AFTER ? rightBin(s, t) : -1;
    if (held && bin < 0) return;
    this.place(s, t, alpha);
    let x = this.px;
    let y = this.py;
    let seen = 1;
    const k = (since % HAND_SEC) / HAND_SEC;
    if (bin >= 0) {
      const bx = this.binCx(bin);
      const by = this.binBase - this.binH * this.binScale(s.bins[bin]) * 0.55;
      const go = held ? 1 : this.reducedMotion ? 0 : easeInOut(clamp01((k - 0.22) / 0.46));
      x = lerp(x, bx, go);
      y = lerp(y, by, go);
      if (!held && !this.reducedMotion) seen = Math.min(1, k / 0.12, (1 - k) / 0.12);
    }
    const size = clamp(this.cell * 0.5, 40, 64);
    // (in place it nods: a finger that taps)
    if ((held || bin < 0) && !this.reducedMotion) y += Math.max(0, Math.sin(k * TAU * 2)) * size * 0.12;
    this.handPath ??= new Path2D(HAND);
    ctx.save();
    ctx.globalAlpha = seen;
    ctx.translate(x, y);
    ctx.rotate(-0.2);
    ctx.scale(size / 48, size / 48);
    ctx.translate(-18, -3);
    // (a white edge: it must be seen over a yellow thing too)
    ctx.strokeStyle = this.pal.white;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.stroke(this.handPath);
    ctx.fillStyle = this.pal.gold.edge;
    ctx.translate(0, 2); ctx.fill(this.handPath); ctx.translate(0, -2);
    ctx.fillStyle = this.pal.gold.face;
    ctx.fill(this.handPath);
    ctx.restore();
  }

  /* ---------------- the things ---------------- */

  /** A shape's outline as a path about (x, y), `r` to its edge: 0 circle, 1 square, 2 triangle, 3 star, 4 heart, 5 the card of paint. */
  private outline(ctx: CanvasRenderingContext2D, shape: number, x: number, y: number, r: number): void {
    ctx.beginPath();
    if (shape === 1) ctx.roundRect(x - r * 0.84, y - r * 0.84, r * 1.68, r * 1.68, r * 0.28);
    else if (shape === 2) {
      const top = y - r * 0.96;
      const low = y + r * 0.78;
      ctx.moveTo(x + r * 0.5, (top + low) / 2);
      ctx.arcTo(x + r, low, x - r, low, r * 0.2);
      ctx.arcTo(x - r, low, x, top, r * 0.2);
      ctx.arcTo(x, top, x + r, low, r * 0.2);
      ctx.closePath();
    } else if (shape === 3) starPath(ctx, x, y + r * 0.05, r * 1.1);
    else if (shape === 4) {
      ctx.moveTo(x, y + r * 0.92);
      ctx.bezierCurveTo(x - r * 1.5, y - r * 0.05, x - r * 0.78, y - r * 1.2, x, y - r * 0.42);
      ctx.bezierCurveTo(x + r * 0.78, y - r * 1.2, x + r * 1.5, y - r * 0.05, x, y + r * 0.92);
    } else if (shape === CARD) ctx.roundRect(x - r * 1.2, y - r * 0.76, r * 2.4, r * 1.52, r * 0.34);
    else ctx.arc(x, y, r * 0.94, 0, TAU);
  }

  /**
   * A flat toy on its lip. A colour carries a pattern of its own, so it is told apart without telling colours apart:
   * red is plain, blue has stripes, yellow has dots, green has a ring. `hue` -1: no pattern (a grey sign, a tiny toy).
   */
  private toy(ctx: CanvasRenderingContext2D, shape: number, tone: Tone, hue: number, x: number, y: number, r: number): void {
    const lip = Math.max(1.2, r * 0.13);
    ctx.fillStyle = tone.edge;
    this.outline(ctx, shape, x, y + lip, r); ctx.fill();
    ctx.fillStyle = tone.face;
    this.outline(ctx, shape, x, y, r); ctx.fill();
    if (hue === 1) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = tone.light;
      for (let k = 0; k < 3; k++) ctx.fillRect(x - r * 1.3, y - r * 0.6 + k * r * 0.5, r * 2.6, r * 0.2);
      ctx.restore();
    } else if (hue === 2) {
      ctx.fillStyle = tone.edge;
      const d = r * 0.26;
      const up = shape === 2 ? r * 0.2 : 0;
      ctx.beginPath();
      ctx.arc(x, y - d + up, r * 0.11, 0, TAU);
      ctx.moveTo(x - d + r * 0.11, y + d * 0.8 + up); ctx.arc(x - d, y + d * 0.8 + up, r * 0.11, 0, TAU);
      ctx.moveTo(x + d + r * 0.11, y + d * 0.8 + up); ctx.arc(x + d, y + d * 0.8 + up, r * 0.11, 0, TAU);
      ctx.fill();
    } else if (hue === 3) {
      ctx.strokeStyle = tone.light;
      ctx.lineWidth = Math.max(1.5, r * 0.15);
      ctx.beginPath(); ctx.arc(x, y + (shape === 2 ? r * 0.2 : 0), r * 0.36, 0, TAU); ctx.stroke();
    }
  }

  /** A thing about (x, y): a toy in its colour and pattern, or a food from the kit's pictures; a golden one shines. */
  private thing(ctx: CanvasRenderingContext2D, t: Thing, x: number, y: number, r: number, now: number, small: boolean): void {
    const { pal } = this;
    const still = this.reducedMotion;
    const shine = t.golden && !small;
    if (shine) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = pal.gold.light;
      ctx.beginPath(); ctx.arc(x, y, r * (1.28 + (still ? 0 : Math.sin(now / 300 + t.id) * 0.05)), 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (t.food >= 0) this.sprites.draw(ctx, FOODS[t.food]!, 'plain', x, y - r * 0.04, r * 0.78);
    else this.toy(ctx, t.shape, pal.hues[t.hue]!, r < 9 ? -1 : t.hue, x, y, r);
    if (shine) {
      // a golden star on it, and glints
      const sx = x + r * 0.74;
      const sy = y - r * 0.72;
      ctx.fillStyle = pal.gold.edge;
      ctx.beginPath(); starPath(ctx, sx, sy + r * 0.06, r * 0.4); ctx.fill();
      ctx.fillStyle = pal.gold.face;
      ctx.beginPath(); starPath(ctx, sx, sy, r * 0.4); ctx.fill();
      drawGlints(ctx, x - r * 0.2, y + r * 0.1, r, now, t.id, still, pal.fruit.glint);
    }
  }

  /* ---------------- the containers ---------------- */

  /** A piled thing's size in container `i`. */
  private mini(s: GameState, i: number, t: Thing): number {
    return this.binW * this.binScale(s.bins[i]) * 0.13 * (s.sized ? SIZE[t.size]! + 0.1 : 1);
  }

  /** What is in container `i`, about its foot's middle; a thing that has passed the mouth falls on the others and bounces a little. */
  private pile(ctx: CanvasRenderingContext2D, s: GameState, i: number, now: number): void {
    const pile = s.bins[i]!.pile;
    for (let k = 0; k < pile.length; k++) {
      const t = pile[k]!;
      const m = this.moveOf(t.id);
      const f = !m || m.kind !== IN || this.reducedMotion ? 1 : clamp01((now - m.t0) / MOVE_MS[IN]);
      if (f < MOUTH || (f >= 1 && k >= HEAP.length)) continue;
      this.heap(s, i, k);
      const x = this.px - this.binCx(i);
      let y = this.py - this.binBase;
      let r = this.mini(s, i, t);
      if (f < LANDS) {
        const a = (f - MOUTH) / (LANDS - MOUTH);
        y = lerp(this.rim(s, i) - this.binBase - r, y, a * a);
        r *= lerp(FALLS, 1, a);
      } else if (f < 1) y -= Math.sin(((f - LANDS) / (1 - LANDS)) * Math.PI) * r * 0.55;
      this.thing(ctx, t, x, y, r, now, true);
    }
  }

  /** A jar's lid opens for the thing that hangs over it and for one on its way in, and falls shut with a small clap. Returns how far it is open. */
  private lid(i: number, open: boolean, dt: number): number {
    const l = this.lids[i];
    if (!l) return 0;
    if (this.reducedMotion) { l.v = 0; return (l.a = open ? 1 : 0); }
    if (open) { l.v = 0; l.a += (1 - l.a) * (1 - Math.exp(-dt * 20)); }
    else if (l.a > 0) {
      l.v += 60 * dt;
      l.a -= l.v * dt;
      if (l.a <= 0) { l.v = l.v > 2 ? l.v * -0.28 : 0; l.a = l.v ? 1e-3 : 0; }
    }
    return l.a;
  }

  /**
   * A container with its sign: a glass jar (what is in it shows through), a wicker basket, a painted crate or a golden
   * pot (what is in them heaps over the rim). The "not ours" basket is a grey one with a handle, whatever the look.
   */
  private bin(ctx: CanvasRenderingContext2D, s: GameState, i: number, sunk: number, open: number, hint: boolean, now: number, shown = false, up = 0): void {
    const { pal } = this;
    const b = s.bins[i]!;
    const sc = this.binScale(b);
    const bw = this.binW * sc;
    const bh = this.binH * sc;
    // (a container shakes its head at what is not its own)
    const no = (now - this.noAt[i]!) / 380;
    const cx = this.binCx(i) + (this.reducedMotion || no < 0 || no >= 1 ? 0 : Math.sin(no * Math.PI * 5) * (1 - no) * bw * 0.05);
    const lit = s.held >= 0 && s.over === i;
    const base = this.binBase + sunk * (this.surface.bottom - this.binBase + this.binH * 1.2) - (lit && !this.reducedMotion ? 4 : 0);
    const since = (now - this.hopAt[i]!) / 240;
    const squash = this.reducedMotion || since >= 1 || since < 0 ? 0 : Math.sin(since * Math.PI) * 0.07;
    const look = b.rule.other ? 'odd' : this.look;
    const lip = Math.max(2, bh * 0.035);
    const rimH = bh * 0.1;
    const rimTop = -bh * 0.88;
    const bodyTop = rimTop + rimH * 0.55;
    const bodyH = -lip - bodyTop;

    ctx.save();
    ctx.translate(cx, base);
    if (squash) ctx.scale(1 + squash * 0.6, 1 - squash);
    // it lights up under the thing in hand; the right one glows softly once a thing has gone wrong twice, and then it
    // is the only gold one: another under the hand lights up pale
    if (lit || hint) {
      ctx.globalAlpha = lit ? (shown && !hint ? 0.4 : 0.6) : 0.3 + (this.reducedMotion ? 0.15 : 0.2 * (0.5 + 0.5 * Math.sin(now / 220)));
      ctx.fillStyle = shown && !hint ? pal.white : pal.glow;
      ctx.beginPath(); ctx.roundRect(-bw / 2 - 5, -bh - 5, bw + 10, bh + 10 + lip, bw * 0.2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    groundShadow(ctx, 0, 0, bw * 0.52, bh * 0.05, pal.shadow);

    if (look === 'jars') {
      // its far side, what is in it, then the glass over that
      ctx.fillStyle = pal.glassEdge;
      ctx.beginPath(); ctx.roundRect(-bw * 0.46, bodyTop + lip, bw * 0.92, bodyH, bw * 0.2); ctx.fill();
      ctx.fillStyle = pal.glassBack;
      ctx.beginPath(); ctx.roundRect(-bw * 0.46, bodyTop, bw * 0.92, bodyH, bw * 0.2); ctx.fill();
      this.pile(ctx, s, i, now);
      ctx.fillStyle = pal.glass;
      ctx.beginPath(); ctx.roundRect(-bw * 0.46, bodyTop, bw * 0.92, bodyH, bw * 0.2); ctx.fill();
      // the lid, on a hinge at its left
      if (up > 0) {
        ctx.save();
        ctx.translate(-bw * 0.4, rimTop + rimH);
        ctx.rotate(-up * LID);
        slab(ctx, 0, -rimH, bw * 0.8, rimH, rimH / 2, pal.lid.face, pal.lid.edge, lip);
        ctx.restore();
      } else slab(ctx, -bw * 0.4, rimTop, bw * 0.8, rimH, rimH / 2, pal.lid.face, pal.lid.edge, lip);
      ctx.fillStyle = pal.glassShine;
      ctx.beginPath(); ctx.roundRect(-bw * 0.37, bodyTop + bodyH * 0.1, Math.max(2, bw * 0.05), bodyH * 0.3, bw * 0.03); ctx.fill();
    } else {
      const tone = look === 'odd' ? pal.odd : look === 'baskets' ? pal.wicker : look === 'crates' ? pal.crates[i % pal.crates.length]! : pal.pot;
      if (look === 'odd') {
        ctx.strokeStyle = tone.edge;
        ctx.lineWidth = Math.max(3, bw * 0.06);
        ctx.beginPath(); ctx.ellipse(0, rimTop, bw * 0.36, bh * 0.2, 0, Math.PI, 0); ctx.stroke();
      } else if (look === 'pots') {
        ctx.fillStyle = tone.edge;
        ctx.beginPath(); ctx.arc(-bw * 0.47, bodyTop + bodyH * 0.3, bw * 0.09, 0, TAU); ctx.arc(bw * 0.47, bodyTop + bodyH * 0.3, bw * 0.09, 0, TAU); ctx.fill();
      }
      // its inside, then what has been put in, then its front
      ctx.fillStyle = pal.inside;
      ctx.beginPath(); ctx.roundRect(-bw * 0.42, rimTop - rimH * 0.2, bw * 0.84, rimH * 1.2, rimH * 0.5); ctx.fill();
      this.pile(ctx, s, i, now);
      if (look === 'crates') {
        slab(ctx, -bw * 0.46, bodyTop, bw * 0.92, bodyH, bw * 0.06, tone.face, tone.edge, lip);
        ctx.fillStyle = tone.edge;
        ctx.fillRect(-bw * 0.46, bodyTop + bodyH * 0.24, bw * 0.92, 2);
        ctx.fillRect(-bw * 0.46, bodyTop + bodyH * 0.8, bw * 0.92, 2);
        ctx.beginPath();
        for (const nx of [-0.41, 0.41]) for (const ny of [0.17, 0.9]) { ctx.moveTo(bw * nx + bw * 0.018, bodyTop + bodyH * ny); ctx.arc(bw * nx, bodyTop + bodyH * ny, bw * 0.018, 0, TAU); }
        ctx.fill();
        slab(ctx, -bw * 0.5, rimTop, bw, rimH, bw * 0.04, tone.light, tone.edge, lip);
      } else if (look === 'pots') {
        slab(ctx, -bw * 0.47, bodyTop, bw * 0.94, bodyH, bw * 0.34, tone.face, tone.edge, lip);
        slab(ctx, -bw * 0.42, rimTop, bw * 0.84, rimH, rimH / 2, tone.light, tone.edge, lip);
        ctx.fillStyle = tone.light;
        ctx.beginPath(); ctx.roundRect(-bw * 0.36, bodyTop + bodyH * 0.14, Math.max(2, bw * 0.05), bodyH * 0.26, bw * 0.03); ctx.fill();
      } else {
        // wicker: wider at the rim than at the foot, with two bands woven round it
        for (let pass = 0; pass < 2; pass++) {
          const dy = pass ? 0 : lip;
          ctx.fillStyle = pass ? tone.face : tone.edge;
          ctx.beginPath();
          ctx.moveTo(-bw * 0.47, bodyTop + dy); ctx.lineTo(bw * 0.47, bodyTop + dy);
          ctx.arcTo(bw * 0.4, bodyTop + bodyH + dy, 0, bodyTop + bodyH + dy, bw * 0.12);
          ctx.arcTo(-bw * 0.4, bodyTop + bodyH + dy, -bw * 0.47, bodyTop + dy, bw * 0.12);
          ctx.closePath(); ctx.fill();
        }
        // the weave: withies that pass before and behind the rods in turn (the "not ours" basket is plain)
        ctx.strokeStyle = tone.edge;
        ctx.lineCap = 'round';
        if (look === 'baskets') {
          ctx.save();
          ctx.clip();
          ctx.strokeStyle = tone.light;
          ctx.globalAlpha = 0.6;
          ctx.lineWidth = bodyH * 0.058;
          ctx.beginPath();
          const sw = bw * 0.12;
          const sh = bodyH / 11;
          for (let row = 0; row < 11; row++) {
            const y = bodyTop + (row + 0.5) * sh;
            for (let x = -bw * 0.48 + (row % 2 ? sw : 0) - sw; x < bw * 0.5; x += sw * 2) { ctx.moveTo(x + sw * 0.1, y); ctx.lineTo(x + sw * 0.9, y); }
          }
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = tone.edge;
          ctx.fillRect(-bw * 0.455, bodyTop + bodyH * 0.2, bw * 0.91, 2);
          ctx.fillRect(-bw * 0.42, bodyTop + bodyH * 0.84, bw * 0.84, 2);
        }
        slab(ctx, -bw * 0.5, rimTop, bw, rimH, rimH / 2, tone.light, tone.edge, lip);
        if (look === 'baskets') {
          // the braid round the rim
          ctx.strokeStyle = tone.edge;
          ctx.lineWidth = Math.max(1.5, bw * 0.02);
          ctx.globalAlpha = 0.6;
          ctx.beginPath();
          for (let k = 0; k < 9; k++) { const x = -bw * 0.42 + k * bw * 0.1; ctx.moveTo(x, rimTop + rimH * 0.78); ctx.lineTo(x + bw * 0.045, rimTop + rimH * 0.22); }
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }

    // the label, which turns over when the rule changes
    const lw = bw * 0.78;
    // (a jar's is lower and a little shorter: what is in the jar shows over it)
    const jar = look === 'jars';
    const lh = bh * (jar ? 0.45 : 0.5);
    const ly = -bh * (jar ? 0.285 : 0.32);
    if (open > 0.02) {
      ctx.translate(0, ly);
      ctx.scale(open, 1);
      slab(ctx, -lw / 2, -lh / 2, lw, lh, Math.min(lw, lh) * 0.18, pal.label, pal.labelEdge, Math.max(1.5, lip * 0.7));
      this.sign(ctx, s, b, lw, lh);
    }
    ctx.restore();
  }

  /**
   * A sign, about the origin: what the container asks for, as a picture. A colour is a card of paint in that colour
   * (with its pattern); a shape is the shape in grey; a size is the round's thing at that size; a kind is the food
   * itself; two at once are one thing that is both. A sign that counts has a dot for each thing it wants, filled as
   * they come; the "not ours" basket has a dotted ring with a cross.
   */
  private sign(ctx: CanvasRenderingContext2D, s: GameState, b: Bin, lw: number, lh: number): void {
    const { pal } = this;
    const r = b.rule;
    const m = Math.min(lw, lh);
    if (r.other) {
      ctx.strokeStyle = pal.grey.face;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, m * 0.07);
      this.dash[0] = 0.1; this.dash[1] = m * 0.15;
      ctx.lineDashOffset = 0;
      ctx.setLineDash(this.dash);
      ctx.beginPath(); ctx.arc(0, 0, m * 0.34, 0, TAU); ctx.stroke();
      ctx.setLineDash(this.solid);
      ctx.beginPath();
      ctx.moveTo(-m * 0.13, -m * 0.13); ctx.lineTo(m * 0.13, m * 0.13);
      ctx.moveTo(m * 0.13, -m * 0.13); ctx.lineTo(-m * 0.13, m * 0.13);
      ctx.stroke();
      return;
    }
    if (r.each) {
      // one of each: a small picture of every kind it wants, two in a row; what it has already goes pale
      const { by, values } = r.each;
      const n = values.length;
      const cols = Math.min(2, n);
      const rows = Math.ceil(n / cols);
      const q = Math.min((lw * 0.9) / cols, (lh * 0.9) / rows) / 2;
      const a0 = ctx.globalAlpha;
      values.forEach((v, k) => {
        // (three: two and one under them)
        const x = k === n - 1 && n % 2 ? 0 : ((k % cols) - (cols - 1) / 2) * q * 2;
        const y = (Math.floor(k / cols) - (rows - 1) / 2) * q * 2;
        ctx.globalAlpha = b.pile.some((t) => t[by] === v) ? a0 * 0.22 : a0;
        if (by === 'food') this.sprites.draw(ctx, FOODS[v]!, 'plain', x, y, q * 0.66);
        else if (by === 'hue') this.toy(ctx, CARD, pal.hues[v]!, v, x, y, q * 0.68);
        else this.toy(ctx, by === 'shape' ? v : Math.max(0, s.base.shape), pal.grey, -1, x, y, q * (by === 'size' ? 0.8 * SIGN_SIZE[v]! : 0.76));
      });
      ctx.globalAlpha = a0;
      return;
    }
    let cy = 0;
    let room = lh;
    if (r.count > 0) {
      const alone = onlyCount(r);
      const d = Math.min((lw * 0.84) / (r.count * 2.5), lh * (alone ? 0.2 : 0.1));
      const y = alone ? 0 : lh * 0.33;
      for (let k = 0; k < r.count; k++) {
        ctx.fillStyle = k < b.pile.length ? pal.dotOn : pal.dotOff;
        ctx.beginPath(); ctx.arc((k - (r.count - 1) / 2) * d * 2.5, y, d, 0, TAU); ctx.fill();
      }
      if (alone) return;
      cy = -lh * 0.13;
      room = lh * 0.7;
    }
    const pr = Math.min(lw * 0.3, room * 0.37) * (r.size >= 0 ? SIGN_SIZE[r.size]! : 0.94);
    const food = r.food >= 0 ? r.food : r.hue < 0 && r.shape < 0 ? s.base.food : -1;
    if (food >= 0) { this.sprites.draw(ctx, FOODS[food]!, 'plain', 0, cy, pr * 0.8); return; }
    const shape = r.shape >= 0 ? r.shape : r.size < 0 ? CARD : Math.max(0, s.base.shape);
    this.toy(ctx, shape, r.hue >= 0 ? pal.hues[r.hue]! : pal.grey, r.hue, 0, cy, shape === CARD ? pr * 0.8 : pr);
  }
}
