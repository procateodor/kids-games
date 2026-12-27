import { Particles, ScorePops, Surface, TAU, starPath, clamp, clamp01, easeInOut, easeOutBack, easeOutCubic, lerp, noise } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace, type FriendId } from '../../kit/cast';
import { NO_BLEED, type Bleed } from '../../kit/run';
import { StillPicture, paintScenery } from '../../kit/scenery';
import { joins, roundOf, stoneById, turnOf } from '../engine/game';
import { JOKER, type Flight, type GameEvent, type GameState } from '../engine/types';
import { big, drawCard, drawClearing, drawCrate, drawCrateFront, drawHole, drawJar, drawLadybird, drawLeaf, drawMirror, drawPaw, drawTag, drawTick, drawTray, type G } from './art';
import { beside } from './beside';
import { cellIn, heldPointsAt, jarPointsAt, layoutCrate, layoutLevel, listPointsAt, outOfCard, pointsAt, pointsSize, seatAt, tagIn, type Layout, type Note, type Point, type Spot } from './layout';
import type { Material, Palette } from './palette';
import { drawPicture, pictureOf } from './pictures';
import { placeOf } from './places';
import { Sprites } from './sprites';

/** How a stone is held at this moment: where, how high off the ground, how it leans, how big it has grown. All are springs. */
interface Pose { x: number; y: number; vx: number; vy: number; lift: number; vl: number; tilt: number; vt: number; grow: number; vg: number; from: number; shake: number; squash: number; vs: number; dim: number }
/** Something on its way that the engine does not wait for: a letter to the jar, a leaf to the ground. */
interface Toss { ch: string; id: number; x: number; y: number; at: number; to?: Point; small?: number }
/** A word that came out of the crate, held up for all to see. */
interface Show { letters: { ch: string; gold: boolean; id: number; x: number; y: number; at: number }[]; of: number; points: number; gold: boolean; full: number; hurry: number; paid: boolean; makes: Birth | null }
/** The golden stone that a long word's letters become (D-283): which it is in the crate, since when they run together, whether straight to it (another word is on its way), and since when it lies there. */
interface Birth { id: number; at: number; dive: boolean; shone: boolean; down: number }

const H = 1 / 240;
/** A letter's way from the crate to the word held up, how long that stands, and how it goes (ms). */
const RISE = 270;
const HOLD = 430;
const LEAVE = 260;
/** The letters of a long word are read, run together into a golden stone, and it falls into the crate. */
const READ = 320;
const FUSE = 440;
const BEAM = 240;
const FALL = 320;
const TOSS = 520;
/** The swing of a head that says no, or of a stone that finds nothing. */
const NO_MS = 520;
const shakeOf = (age: number): number => (age < 0 || age > NO_MS ? 0 : Math.sin(age / 34) * (1 - age / NO_MS) ** 1.5);

/** Words from letters, drawn (Canvas 2D): the place, the board or the crate, the stones and what happens to them. */
export class WordsRenderer {
  reducedMotion = false;
  layout: Layout;
  private readonly surface: Surface;
  private readonly still = new StillPicture();
  /** The picture that opens when a feast's board is full. */
  private prize: { key: string; canvas: HTMLCanvasElement } | null = null;
  private feastAt = 0;
  private note: Note | null = null;
  private listed: number[] = [];
  private turnAt = 0;
  private turn = -1;
  private readonly sprites = new Sprites();
  private readonly sparks = new Particles(150);
  private readonly pops = new ScorePops();
  private readonly poses = new Map<number, Pose>();
  private readonly flown = new Map<Flight, Point>();
  private landed: number[] = [];
  /** Cells that have shown their letter. */
  private readonly seen = new Set<number>();
  private wholeAt: number[] = [];
  /** When a card was touched; the picture shown for a word without a card. */
  private poked: number[] = [];
  /** When this board was laid: its cards come in one after another. */
  private laidAt = 0;
  private seenPic: { pic: string; at: number } | null = null;
  /** The picture a friend holds up over the crate, and how far it is on its way to that friend, out of the way of a word. */
  private wish: { pic: string; at: number; k: number } | null = null;
  /** What each word on its way to the board is worth, shown when it is whole. */
  private due: number[] = [];
  /** Numbers that wait for what they are for to arrive. */
  private later: { x: number; y: number; points: number; at: number }[] = [];
  private shows: Show[] = [];
  private jarred: Toss[] = [];
  private leaves: Toss[] = [];
  private verdict: { word: string; kind: 'yes' | 'no' | 'again'; at: number } | null = null;
  private joyAt = -1e9;
  private joy = 0;
  private noAt = -1e9;
  private jarAt = -1e9;
  private wonAt = 0;
  private began = 0;
  private last = 0;
  private perch: number[] = [];
  private lookX = 0;
  private lookY = 0;
  private hintAt = 0;
  private hintOf: unknown = null;
  private font = 'sans-serif';
  private readonly face = newFace();
  /** The finger, while it draws; and the stone the keyboard or the pad stands on. */
  finger: Point | null = null;
  private cursor: number | null = null;
  /** A feast's picture lies over the board. */
  get covered(): boolean { return this.feastAt > 0; }
  get chosen(): number | null { return this.cursor; }
  private tail = { x: 0, y: 0, vx: 0, vy: 0 };
  private s: GameState | null = null;

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.surface = new Surface(canvas);
    this.layout = layoutCrate(360, 600, 20);
    if (typeof document !== 'undefined') void document.fonts?.ready.then(() => { this.sprites.forget(); });
  }

  setPalette(pal: Palette, font: string): void { this.pal = pal; this.font = font; this.still.forget(); this.sprites.use(pal, font, this.surface.dpr); }
  resize(w: number, h: number, dpr: number, bleed: Bleed = NO_BLEED): void { if (this.surface.resize(w, h, dpr, bleed)) { this.sprites.use(this.pal, this.font, this.surface.dpr); this.arrange(); } }

  /** A new run: everything where it begins. */
  reset(s: GameState): void {
    this.s = s;
    this.poses.clear(); this.flown.clear(); this.seen.clear(); this.landed = []; this.wholeAt = []; this.due = []; this.later = []; this.shows = []; this.jarred = []; this.leaves = []; this.verdict = null;
    this.joyAt = this.noAt = this.jarAt = -1e9; this.wonAt = 0; this.laidAt = 0; this.seenPic = null; this.wish = null; this.poked = []; this.feastAt = 0; this.listed = []; this.began = 0; this.finger = null; this.cursor = null; this.hintOf = null;
    this.sparks.clear(); this.pops.clear();
    this.arrange();
  }
  private arrange(): void {
    this.perch = [];
    const s = this.s;
    if (!s) return;
    // (a stage folded away has no size for a moment: it is laid out as on a phone, not smaller than nothing)
    const { w, h } = this.surface.w < 120 || this.surface.h < 120 ? { w: 360, h: 600 } : this.surface;
    const r = roundOf(s);
    this.layout = s.crate ? layoutCrate(w, h, s.crate.stones, this.note) : layoutLevel(w, h, s.cells, s.slots, s.stones.length, { note: this.note, tags: r?.kind === 'free' ? r.need : 0 });
    for (const a of s.stones) { const q = this.poses.get(a.id); if (q && !s.crate) { const p = this.home(s, a.id); q.x = p.x; q.y = p.y; q.vx = q.vy = 0; } }
  }

  /** How long the line over the table is, for the room it needs; and what the letters are written on (null: what the place has). */
  setNote(note: Note | null): void { if (note?.chars === this.note?.chars && note?.scale === this.note?.scale) return; this.note = note; this.arrange(); }
  setLook(look: Material | null): void { this.look = look; }
  private look: Material | null = null;
  /** The arrows and a pad's cross move the ring from letter to letter; with nothing chosen it shows itself first. */
  step(s: GameState, dx: number, dy: number): void { this.cursor = this.beside(s, this.cursor, dx, dy); }
  hideCursor(): void { this.cursor = null; }

  /* ---------------- where things are ---------------- */

  private home(s: GameState, id: number): Point {
    const a = stoneById(s, id);
    if (!a) return { x: 0, y: 0 };
    const c = this.layout.crate;
    return c ? { x: c.x + a.x * c.unit, y: c.floor + a.y * c.unit } : seatAt(this.layout, a.seat, s.stones.length);
  }
  /** A stone's radius on the screen. */
  private radius(s: GameState, id: number): number { const c = this.layout.crate; return c ? (stoneById(s, id)?.r ?? 0.5) * c.unit : this.layout.field!.r; }
  /** Where a stone is seen now. */
  place(s: GameState, id: number): Point { const q = this.poses.get(id); return q ?? this.home(s, id); }
  /** The stone a finger at (x, y) means: `share` of its radius counts (a line passes between stones; a tap may be careless). */
  stoneAt(s: GameState, x: number, y: number, share: number): number | null {
    let best: number | null = null; let least = Infinity;
    for (const a of s.stones) {
      const p = this.home(s, a.id); const d = Math.hypot(p.x - x, p.y - y);
      if (d < this.radius(s, a.id) * share && d < least) { least = d; best = a.id; }
    }
    return best;
  }
  /** The word whose picture is at (x, y): a finger's width round a small one counts. */
  pictureAt(s: GameState, x: number, y: number): number | null {
    const t = this.layout.tray;
    if (!t) return null;
    let best: number | null = null; let least = Math.max(26, t.cell * 0.62);
    s.slots.forEach((q, i) => { const p = this.cellAt(q.px, q.py); const d = Math.max(Math.abs(p.x - x), Math.abs(p.y - y)); if (d < least) { least = d; best = i; } });
    return best;
  }
  private cellAt(x: number, y: number): Point { return cellIn(this.layout.tray!, x, y); }
  /** The stone next to this one in a direction (arrows, a pad's cross). */
  beside(s: GameState, id: number | null, dx: number, dy: number): number | null {
    if (id === null || !stoneById(s, id)) { return s.path[s.path.length - 1] ?? s.stones[0]?.id ?? null; }
    return beside(s.stones.map((b) => ({ id: b.id, ...this.home(s, b.id) })), id, dx, dy);
  }

  /* ---------------- what happened ---------------- */

  onEvents(events: readonly GameEvent[], s: GameState, now: number): void {
    const { word } = this.layout; const p = this.pal;
    for (const e of events) {
      switch (e.type) {
        case 'pick': { const q = this.poses.get(e.id); if (q) { q.vl += 9; q.vs -= 5; } this.verdict = null; break; }
        case 'far': { const q = this.poses.get(e.id); if (q) q.shake = now; break; }
        case 'found':
          this.verdict = { word: e.word, kind: 'yes', at: now };
          this.cheer(now, e.word.length > 4 ? 1 : 0.7);
          if (e.slot < 0) this.reveal(e.word, s, now + 500 + e.word.length * 83);
          if (e.slot < 0) this.shows.push({ letters: [], of: e.ids.length, points: e.points, gold: e.gold, full: 0, hurry: 0, paid: false, makes: null }); else this.due[e.slot] = e.points;
          break;
        case 'golden': { const w = this.shows[this.shows.length - 1]; if (w) w.makes = { id: e.id, at: 0, dive: false, shone: false, down: 0 };
          // (the word's picture waits for the stone to fall past it)
          if (this.seenPic && this.seenPic.at > now && !this.reducedMotion) this.seenPic.at = now + e.n * 83 + RISE + READ + FUSE + BEAM + FALL + 200;
          break;
        }
        case 'pop': {
          // (the oldest that still lacks letters: a quick child says the next word while this one's stones are popping)
          const c = this.layout.crate!; const show = this.shows.find((q) => q.letters.length < q.of);
          const at = { x: c.x + e.x * c.unit, y: c.floor + e.y * c.unit };
          // (a stone that goes back into the sack has no word to stand in)
          if (show && show.of === e.of && show.letters.length === e.n) show.letters.push({ ch: e.ch, gold: e.gold, id: e.id, ...at, at: now });
          this.sparks.burst(at.x, at.y, p.sand.light, 5, 130, c.unit * 0.05);
          this.sparks.burst(at.x, at.y, p.lineLight, 5, 190, c.unit * 0.06);
          break;
        }
        case 'wish': { const pic = e.word && pictureOf(e.word, s.cfg.locale); this.wish = pic ? { pic, at: now, k: 0 } : null; break; }
        case 'granted': { this.wish = null; this.cheer(now, 1); const f = this.layout.friends[1]; if (f) p.party.forEach((ink) => this.sparks.burst(f.x, f.y, ink, 3, 240, f.u * 0.16, { gravity: 380, life: 900, square: true })); break; }
        case 'joker': case 'became': { const h = this.home(s, e.id); const c = this.layout.crate; if (c) this.sparks.burst(h.x, h.y, e.type === 'joker' ? '#e8402c' : p.gold.face, 9, 200, c.unit * 0.07, { life: 600 }); break; }
        case 'hit': {
          const q = this.poses.get(e.id); const c = this.layout.crate;
          if (q && c) { q.vs -= Math.min(5, e.force * 0.5); if (e.force > 8 && !this.unborn(e.id)) { const h = this.home(s, e.id); this.sparks.burst(h.x, h.y + c.unit * 0.45, p.sand.face, 3, 70, c.unit * 0.05, { angle: -Math.PI / 2, fan: 1.3 }); } }
          break;
        }
        case 'jar':
          this.verdict = { word: e.word, kind: 'yes', at: now };
          this.cheer(now, 0.8);
          e.ids.forEach((id, i) => { const h = this.home(s, id); this.jarred.push({ ch: stoneById(s, id)?.ch ?? '', id, ...h, at: now + i * 60 }); });
          this.jarAt = now + TOSS;
          this.reveal(e.word, s, now + TOSS + 120);
          if (this.layout.jar) this.later.push({ ...jarPointsAt(this.layout), points: e.points, at: now + TOSS });
          break;
        case 'listed': {
          this.verdict = { word: e.word, kind: 'yes', at: now };
          this.cheer(now, e.gold ? 1 : 0.8);
          const t = tagIn(this.layout, e.n); const letters = e.ids.length; const step = Math.min(t.h * 0.7, (t.w * 0.8) / letters);
          e.ids.forEach((id, i) => { const h = this.home(s, id); this.jarred.push({ ch: stoneById(s, id)?.ch ?? '', id, ...h, at: now + i * 60, to: { x: t.x + t.w / 2 + (i - (letters - 1) / 2) * step, y: t.y + t.h / 2 }, small: step * 0.5 }); });
          this.listed[e.n] = now + TOSS + letters * 60 - 60;
          this.reveal(e.word, s, this.listed[e.n]! + 80);
          this.later.push({ ...listPointsAt(this.layout, e.n), points: e.points, at: this.listed[e.n]! });
          break;
        }
        case 'round':
          this.laidAt = now; this.poked = []; this.seenPic = null; this.poses.clear(); this.flown.clear(); this.seen.clear(); this.landed = []; this.wholeAt = []; this.due = []; this.later = []; this.shows = []; this.jarred = []; this.listed = []; this.verdict = null; this.hintOf = null; this.cursor = null; this.finger = null;
          this.arrange();
          break;
        case 'feast': this.feastAt = now; this.party(now); break;
        case 'again': {
          this.verdict = { word: e.word, kind: 'again', at: now };
          if (e.slot >= 0) this.wholeAt[e.slot] = now; else if (roundOf(s)?.kind === 'free') this.listed[s.list.findIndex((q) => q.word === e.word)] = now; else this.jarAt = now;
          break;
        }
        case 'no':
          this.verdict = { word: e.ids.map((id) => stoneById(s, id)?.ch ?? '').join(''), kind: 'no', at: now };
          for (const id of e.ids) { const q = this.poses.get(id); if (q) q.shake = now; }
          this.noAt = now;
          if (e.cost && !s.cfg.crate) this.leaves.push({ ch: '', id: s.misses, x: word.x + word.size * 2.4, y: word.y - word.size * 0.4, at: now + 120 });
          break;
        case 'land': {
          this.landed[e.cell] = now;
          const c = s.cells[e.cell]!; const at = this.cellAt(c.x, c.y); const u = this.layout.tray!.cell;
          this.sparks.burst(at.x, at.y + u * 0.36, p.sand.light, 6, 90, u * 0.05, { angle: -Math.PI / 2, fan: 1.5, gravity: 260, life: 340 });
          break;
        }
        case 'whole': {
          this.wholeAt[e.slot] = now;
          if (!this.owns(s, e.slot)) this.reveal(e.word, s, now + 100);
          const q = s.slots[e.slot]!; const at = this.cellAt(q.px, q.py); const u = this.layout.tray!.cell;
          this.sparks.burst(at.x, at.y, p.gold.face, 14, 260, u * 0.075, { life: 620 });
          this.sparks.burst(at.x, at.y, p.party[2]!, 6, 200, u * 0.06, { life: 560 });
          if (this.due[e.slot]) {
            this.later.push({ ...pointsAt(this.layout, s.cells, s.slots, e.slot), points: this.due[e.slot]!, at: now + 160 });
          }
          this.cheer(now, 1);
          break;
        }
        case 'tell': this.poked[e.slot] = now; break;
        case 'point': this.hintAt = now; break;
        case 'shuffle': if (!s.crate) for (const q of this.poses.values()) { q.vl += 14; q.vx += (this.layout.field!.y - q.y) * 5; q.vy += (q.x - this.layout.field!.x) * 5; } break;
        case 'won': this.wonAt = now; this.party(now); break;
        case 'lost': this.verdict = null; break;
        default: break;
      }
    }
  }
  private cheer(now: number, joy: number): void { this.joyAt = now; this.joy = joy; }
  private party(now: number): void {
    const { w, h } = this.surface;
    this.cheer(now, 1);
    this.pal.party.forEach((ink, i) => this.sparks.burst(w * ((i + 0.5) / this.pal.party.length), h * 0.16, ink, 12, 320, 5, { gravity: 420, life: 1500, square: true }));
  }
  /** Endless: the record falls. */
  record(now: number): void { this.party(now); }

  /* ---------------- a frame ---------------- */

  draw(s: GameState, alpha: number, now: number): void {
    if (this.s !== s) this.reset(s);
    if (!this.began) { this.began = now; this.last = now; }
    const dt = clamp((now - this.last) / 1000, 0, 0.05);
    this.last = now;
    const g = this.surface.begin();
    const calm = this.reducedMotion;
    this.sparks.reduced = calm;
    this.sprites.material = this.look ?? placeOf(s.cfg.levelId).of;
    this.move(s, dt, now, calm, alpha);
    this.scene(g, s);
    const l = this.layout;
    l.friends.forEach((_, i) => { if (i || s.crate?.aim !== 'low') this.friend(g, s, i, now, calm, dt); });
    if (l.jar) this.jar(g, s, now, calm);
    if (l.tray) this.board(g, s, now, calm);
    if (l.tags) this.tags(g, s, now, calm);
    if (s.crate?.aim === 'low') this.climber(g, s, now, calm);
    this.stones(g, s, now, calm);
    if (s.crate?.aim === 'low') this.mark(g, s);
    if (l.crate) drawCrateFront(g, l.crate.x, l.crate.floor - l.crate.rim * l.crate.unit, l.crate.w * l.crate.unit, l.crate.floor, l.crate.unit, this.pal);
    this.line(g, s, calm);
    this.word(g, s, now, calm);
    this.held(g, now, calm);
    if (this.wish) this.holdUp(g, s, now, dt, calm);
    this.pictures(g, now, calm);
    if (l.tray) this.flights(g, s, now, alpha, calm);
    this.tosses(g, now, calm);
    if (this.feastAt) this.feast(g, s, now, calm);
    this.sparks.draw(g, dt);
    this.point(g, s, now, calm);
    for (const q of this.later) if (now >= q.at) this.pops.add(q.x, q.y, q.points, this.pal.yes, now);
    this.later = this.later.filter((q) => now < q.at);
    this.pops.draw(g, now, pointsSize(l), this.font, this.pal.paper.light, calm, 0, l.w);
  }

  private move(s: GameState, dt: number, now: number, calm: boolean, alpha: number): void {
    const { crate, field } = this.layout;
    for (const id of this.poses.keys()) if (!stoneById(s, id)) this.poses.delete(id);
    const last = s.path[s.path.length - 1];
    s.stones.forEach((a, i) => {
      let q = this.poses.get(a.id);
      if (!q) {
        const h = this.home(s, a.id);
        q = { x: h.x, y: h.y, vx: 0, vy: 0, lift: 0, vl: 0, tilt: 0, vt: 0, grow: crate || calm ? (crate ? 0.2 : 1) : 0, vg: 0, from: crate ? now : now + 60 + i * 70, shake: -1e9, squash: 0, vs: 0, dim: 0 };
        this.poses.set(a.id, q);
      }
      const on = s.path.includes(a.id);
      const rest = (noise(a.id * 7 + 5) - 0.5) * 0.16;
      let lean = rest;
      if (a.id === last && this.finger && !calm) lean = clamp((this.finger.x - q.x) / (crate ? crate.unit : field!.r) / 7, -0.2, 0.2);
      const home = crate ? null : this.home(s, a.id);
      if (crate) { q.x = crate.x + lerp(a.px, a.x, alpha) * crate.unit; q.y = crate.floor + lerp(a.py, a.y, alpha) * crate.unit; }
      for (let t = dt; t > 1e-6; t -= H) {
        const h = Math.min(H, t);
        if (home) { q.vx += ((home.x - q.x) * 190 - q.vx * 17) * h; q.vy += ((home.y - q.y) * 190 - q.vy * 17) * h; q.x += q.vx * h; q.y += q.vy * h; } else q.vt += a.vx * 7 * h;
        q.vl += (((on ? 1 : 0) - q.lift) * 620 - q.vl * 26) * h; q.lift += q.vl * h;
        q.vt += ((lean - q.tilt) * (crate ? 70 : 240) - q.vt * (crate ? 9 : 17)) * h; q.tilt = clamp(q.tilt + q.vt * h, -0.9, 0.9);
        if (now >= q.from) { q.vg += ((1 - q.grow) * 420 - q.vg * 24) * h; q.grow += q.vg * h; }
        q.vs += (-q.squash * 700 - q.vs * 20) * h; q.squash = clamp(q.squash + q.vs * h, -0.2, 0.2);
      }
      // (what the line cannot reach steps back, and comes forward again)
      const far = crate && s.path.length && !on && !joins(s, a.id) ? 1 : 0;
      q.dim += (far - q.dim) * (calm ? 1 : 1 - Math.exp(-dt * 13));
      if (calm) { q.lift = on ? 1 : 0; q.tilt = rest; q.squash = 0; q.grow = now >= q.from ? 1 : q.grow; if (home) { q.x = home.x; q.y = home.y; } }
    });
    // the end of the line hangs a little behind the finger, as a cord does
    const f = this.finger; const e = last === undefined ? null : this.poses.get(last);
    if (f && e) {
      const mx = (f.x + e.x) / 2; const my = (f.y + e.y) / 2; const c = this.tail;
      if (calm || Math.hypot(c.x - mx, c.y - my) > 260) { c.x = mx; c.y = my; c.vx = c.vy = 0; }
      for (let t = dt; t > 1e-6; t -= H) { const h = Math.min(H, t); c.vx += ((mx - c.x) * 900 - c.vx * 22) * h; c.vy += ((my - c.y) * 900 - c.vy * 22) * h; c.x += c.vx * h; c.y += c.vy * h; }
    }
  }

  private scene(g: G, s: GameState): void {
    const { surface: q, layout: l, pal: p } = this;
    const place = placeOf(s.cfg.levelId);
    const key = `${place.id}|${l.w}|${l.h}|${q.left}|${q.top}|${s.crate ? l.crate!.w : s.cfg.levelId + s.cfg.locale}|${s.round}|${l.note?.h ?? 0}`;
    this.still.draw(g, key, q.fullW, q.fullH, q.dpr, q.left, q.top, (c) => {
      const f = l.field; const t = l.tray ?? (l.tags ? { x: l.tags.x + 30, y: l.tags.y + 30, cell: 30, w: l.tags.w * l.tags.cols, h: l.tags.h * l.tags.n } : null);
      const horizon = (l.crate ? l.crate.floor - l.crate.rim * l.crate.unit * 0.34 : l.upright ? f!.y - f!.ry - f!.r - l.word.size * 1.4 : l.h * 0.36) - q.top;
      c.save(); c.translate(q.left, q.top);
      paintScenery(c, q.fullW, q.fullH, place.scene, p.scenery, { horizon, sunless: l.upright, taken: (x0, y0, x1, y1) => {
        const over = (a: number, b: number, w: number, h: number) => x0 + q.left < a + w && x1 + q.left > a && y0 + q.top < b + h && y1 + q.top > b;
        return l.crate ? over(l.crate.x - 30, l.crate.floor - l.crate.rim * l.crate.unit - 90, l.crate.w * l.crate.unit + 60, l.h) : over(f!.x - f!.rx - f!.r - 24, f!.y - f!.ry - f!.r - 20, (f!.rx + f!.r + 24) * 2, l.h) || over(t!.x - t!.cell, t!.y - t!.cell * 2, t!.w + t!.cell, t!.h + t!.cell * 2);
      } });
      c.restore();
      if (l.crate) { drawCrate(c, l.crate.x, l.crate.floor - l.crate.rim * l.crate.unit, l.crate.w * l.crate.unit, l.crate.floor, l.crate.unit, p); return; }
      drawClearing(c, f!.x, f!.y, f!.rx + f!.r + 4, f!.ry + f!.r - 2, p);
      if (!l.tray) return;
      drawTray(c, [...s.cells.map((e) => this.cellAt(e.x, e.y)), ...s.slots.filter((e) => e.card !== 'none').map((e) => this.cellAt(e.px, e.py))], t!.cell, p, l.upright ? f!.y - f!.ry - f!.r - l.word.size * 0.9 : l.h * 0.36 + (l.h - l.h * 0.36) * 0.62);
      for (const e of s.cells) { const at = this.cellAt(e.x, e.y); drawHole(c, at.x, at.y, t!.cell, p); }
    });
  }

  /** Where a friend sits: in its place, or on top of the stones that have piled up under it. */
  private seat(s: GameState, i: number, dt: number): Spot {
    const at = this.layout.friends[i]!; const c = this.layout.crate;
    if (!c) return at;
    let y = at.y;
    for (const a of s.stones) {
      const x = c.x + a.x * c.unit; const r = a.r * c.unit;
      if (Math.abs(x - at.x) < r * 0.8 && Math.abs(a.vy) < 4) y = Math.min(y, c.floor + a.y * c.unit - r - at.u * 0.96);
    }
    const was = this.perch[i] ?? at.y;
    this.perch[i] = was + (y - was) * (1 - Math.exp(-dt * 14));
    return { x: at.x, y: this.perch[i]!, u: at.u };
  }
  private friend(g: G, s: GameState, i: number, now: number, calm: boolean, dt: number): void {
    const at = this.seat(s, i, dt); const who: FriendId = placeOf(s.cfg.levelId).who[i] ?? 'tup';
    const age = (now - this.joyAt) / 1000;
    const joy = this.wonAt ? 1 : clamp01(1.3 - age) * this.joy;
    const hop = calm || joy <= 0 ? 0 : Math.abs(Math.sin(((this.wonAt ? now - this.wonAt : now - this.joyAt) / 1000) * 9 - i * 0.8)) * joy;
    const no = calm ? 0 : shakeOf(now - this.noAt);
    const f = this.face;
    // the eyes go to the finger, else to the last letter on the line, else to the paw that shows
    const eye = this.finger ?? (s.path.length ? this.place(s, s.path[s.path.length - 1]!) : s.hint ? this.place(s, s.hint.ids[0]!) : null);
    const lx = eye ? clamp((eye.x - at.x) / 120, -1, 1) : 0; const ly = eye ? clamp((eye.y - at.y) / 120, -1, 1) : 0;
    if (!i) { this.lookX += (lx - this.lookX) * 0.2; this.lookY += (ly - this.lookY) * 0.2; }
    f.blink = joy > 0.4 ? 0 : blinkAt(now, i * 0.7 + 0.3);
    f.mood = joy > 0.1 ? 1 : now - this.noAt < NO_MS ? 0.1 : s.path.length > 2 ? 0.7 : 0.4;
    f.lookX = clamp(i ? lx : this.lookX + no, -1, 1); f.lookY = i ? ly : this.lookY;
    f.stretch = calm ? 1 : 1 + (hop - joy * 0.4) * 0.16 + Math.sin(now / 900 + i) * 0.012;
    g.fillStyle = this.pal.shadow; g.beginPath(); g.ellipse(at.x, at.y + at.u, at.u * (0.95 - hop * 0.25), at.u * 0.22, 0, 0, TAU); g.fill();
    drawFriend(g, who, at.x + no * at.u * 0.12, at.y - hop * at.u * 0.6, at.u, f, calm ? 0 : now);
  }

  /** The friend who waits in the crate behind the stones: more of it is seen as they go, and out it hops. */
  private climber(g: G, s: GameState, now: number, calm: boolean): void {
    const c = this.layout.crate!; const u = c.unit * 0.86; const done = s.endAt < 0 || this.wonAt; const f = this.face;
    const t = done && !calm ? now / 1000 : 0; const hop = done ? Math.abs(Math.sin(t * 5)) * u * 0.7 : 0; const joy = clamp01(1.3 - (now - this.joyAt) / 1000);
    f.blink = blinkAt(now, 0.4); f.mood = done || joy > 0.1 ? 1 : 0.4; f.lookX = calm ? 0 : Math.sin(now / 1400) * 0.5; f.lookY = -0.5; f.stretch = 1;
    drawFriend(g, placeOf(s.cfg.levelId).who[0]!, c.x + (c.w * c.unit) / 2, c.floor - u - (done ? c.unit * 0.8 + hop : calm ? 0 : Math.max(0, Math.sin(now / 420)) * joy * u * 0.3), u, f, calm ? 0 : now);
  }
  /** How low the heap is to be: a dashed line across the crate, with a flag at its end. */
  private mark(g: G, s: GameState): void {
    const c = this.layout.crate!; const p = this.pal; const y = c.floor - (((roundOf(s)?.need ?? 0) * 0.93) / c.w) * c.unit - c.unit * 0.55;
    const x0 = c.x + 4; const x1 = c.x + c.w * c.unit - 4; const u = c.unit * 0.3;
    g.save(); g.lineCap = 'round';
    for (const [ink, w] of [[p.lineInk, 7], [p.line, 4]] as const) { g.strokeStyle = ink; g.lineWidth = w; g.setLineDash([12, 12]); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }
    g.setLineDash([]); g.fillStyle = p.line; g.strokeStyle = p.lineInk; g.lineWidth = 2; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x1, y - u * 1.6); g.lineTo(x1 - u * 1.3, y - u * 0.95); g.lineTo(x1, y - u * 0.3); g.closePath(); g.fill(); g.stroke(); g.restore();
  }

  private jar(g: G, s: GameState, now: number, calm: boolean): void {
    const j = this.layout.jar!; const age = now - this.jarAt;
    const due = this.jarred.length && age < 0 ? 1 : 0;
    if (!s.cfg.more && !s.jar.length) return;
    drawJar(g, j.x, j.y, j.u, s.jar.length - due, s.cfg.more, this.pal, calm ? 0 : age > 0 && age < 600 ? Math.sin(age / 40) * 0.16 * (1 - age / 600) : 0);
  }

  /** The crossing: letters in their places, pictures on their cards. */
  private board(g: G, s: GameState, now: number, calm: boolean): void {
    const u = this.layout.tray!.cell; const r = u * 0.45; const p = this.pal;
    const flip = this.layout.tray!.flip;
    // how far each cell hops: along a word when it is whole, across the board when all are
    const hop = (cell: number): number => {
      if (calm) return 0;
      let most = 0;
      s.slots.forEach((q, i) => { const k = q.cells.indexOf(cell); if (k < 0 || !this.wholeAt[i]) return; const t = (now - this.wholeAt[i]! - k * 48) / 300; if (t > 0 && t < 1) most = Math.max(most, Math.sin(t * Math.PI)); });
      if (this.wonAt) { const c = s.cells[cell]!; const t = (now - this.wonAt - 200 - (c.x + c.y) * 55) / 380; if (t > 0 && t < 1) most = Math.max(most, Math.sin(t * Math.PI) * 1.2); }
      return most;
    };
    s.cells.forEach((c, i) => {
      const at = this.cellAt(c.x, c.y);
      if (!c.open) { if (c.told) { g.save(); g.translate(at.x, at.y + u * 0.03); this.sprites.letter(g, r * 0.92, c.ch, p.told); g.restore(); } return; }
      const t = this.landed[i] ? (now - this.landed[i]!) / 1000 : 9;
      const k = calm || t > 1 ? 0 : Math.exp(-9 * t) * Math.cos(30 * t) * 0.2;
      g.save();
      if (calm && t < 0.25 && !this.seen.has(i)) g.globalAlpha = t * 4; else this.seen.add(i);
      g.translate(at.x, at.y - hop(i) * u * 0.24 - u * 0.02); g.scale(1 + k, 1 - k);
      this.sprites.body(g, r, c.ch, i, false, 'set'); this.sprites.letter(g, r * 0.94, c.ch);
      g.restore();
    });
    // the word whose turn it is, where they come one after another: a warm frame round its places
    const turn = s.endAt < 0 ? -1 : turnOf(s);
    if (turn !== this.turn) { this.turn = turn; this.turnAt = now; }
    if (turn >= 0) {
      const cells = s.slots[turn]!.cells.map((c) => this.cellAt(s.cells[c]!.x, s.cells[c]!.y)); const a = cells[0]!; const z = cells[cells.length - 1]!; const k = calm ? 1 : clamp01((now - this.turnAt) / 260); const m = u * (0.47 + (calm ? 0 : Math.sin(now / 320) * 0.012));
      g.save(); g.globalAlpha = k; g.strokeStyle = p.line; g.lineWidth = Math.max(3, u * 0.075); g.beginPath(); g.roundRect(a.x - m, a.y - m, z.x - a.x + m * 2, z.y - a.y + m * 2, u * 0.3); g.stroke(); g.restore();
    }
    s.slots.forEach((q, i) => {
      if (q.card === 'none') return;
      const at = this.cellAt(q.px, q.py); const t = this.wholeAt[i] && q.got ? (now - this.wholeAt[i]!) / 1000 : 9;
      // (a new board's cards pop up in turn)
      const come = calm || !this.laidAt ? 1 : easeOutBack(clamp01((now - this.laidAt - 60 - i * 110) / 320));
      if (come <= 0) return;
      g.save(); g.translate(at.x * (1 - come), at.y * (1 - come)); g.scale(come, come);
      drawCard(g, at.x, at.y, u, q.down !== flip, p, q.got ? 1 : 0);
      // the friend's word: its picture beckons
      const call = !calm && s.hint?.slot === i && !q.got ? Math.sin(now / 160) * 0.05 : 0;
      // touched, it nods
      const poke = calm || !this.poked[i] ? 9 : (now - this.poked[i]!) / 1000; const nod = poke > 0.8 ? 0 : Math.exp(-4 * poke) * Math.sin(poke * 22);
      const own = this.owns(s, i);
      if (t > 1.1 || calm || !own) { g.save(); g.translate(at.x, at.y - Math.abs(nod) * u * 0.12); g.rotate(nod * 0.2); g.scale(1 + call + Math.abs(nod) * 0.12, 1 + call + Math.abs(nod) * 0.12); if (q.card === 'mirror') drawMirror(g, 0, 0, u, p); else drawPicture(g, own ?? roundOf(s)!.family!, 0, 0, u * 0.8); g.restore(); }
      if (q.got) drawTick(g, at.x + u * 0.37, at.y - u * 0.37, u * 0.15, p, calm ? 1 : (t - 0.1) * 4);
      g.restore();
    });
    // a picture whose word has just been found comes out of its card, over everything on the board
    if (!calm) s.slots.forEach((q, i) => {
      const own = this.owns(s, i);
      if (!this.wholeAt[i] || !q.got || !own) return;
      const t = (now - this.wholeAt[i]!) / 1000;
      if (t < 0 || t > 1.1) return;
      const at = this.cellAt(q.px, q.py);
      const k = t < 0.28 ? easeOutBack(t / 0.28) : t < 0.75 ? 1 : 1 - easeInOut((t - 0.75) / 0.35);
      const c = s.cells[q.cells[0]!]!; const out = outOfCard(this.layout, at, this.cellAt(c.x, c.y), clamp(64 / u, 0.65, 1.3), k);
      g.save();
      g.translate(out.x, out.y);
      g.rotate(Math.sin(t * 17) * 0.09 * (1 - t / 1.1)); g.scale(out.size, out.size);
      drawPicture(g, own, 0, 0, u * 0.8);
      g.restore();
    });
  }
  /** What a word's card shows of its own: its picture; where a family's sign stands for all, the picture of a word that is found (who lives here comes to the window). */
  private owns(s: GameState, i: number): string | null {
    const q = s.slots[i]!;
    return q.card === 'picture' ? q.word : q.card === 'family' && q.got ? pictureOf(q.word, s.cfg.locale) : null;
  }

  /** A word without a card of its own (for the jar or the list, out of the crate, a sentence's) shows what it is for a moment, on a card in the middle of the letters. */
  private reveal(word: string, s: GameState, at: number): void { const pic = pictureOf(word, s.cfg.locale); if (pic) this.seenPic = { pic, at }; }
  private pictures(g: G, now: number, calm: boolean): void {
    const q = this.seenPic; if (!q || now < q.at) return;
    const t = (now - q.at) / 1000; if (t > 1.3 || this.s?.path.length) { this.seenPic = null; return; }
    const { field, crate, word } = this.layout; const size = crate ? clamp(crate.unit * 1.5, 56, 120) : clamp(field!.r * 1.7, 56, 120);
    const k = t > 1.05 ? 1 - easeInOut((t - 1.05) / 0.25) : calm ? clamp01(t / 0.2) : easeOutBack(clamp01(t / 0.26));
    g.save(); g.translate(crate ? word.x : field!.x, crate ? word.y + word.size + size * 0.62 : field!.y);
    if (calm) g.globalAlpha = k; else { g.rotate(Math.sin(t * 15) * 0.07 * (1 - t / 1.3)); g.scale(Math.max(0.01, k), Math.max(0.01, k)); }
    drawCard(g, 0, 0, size, true, this.pal, 1); drawPicture(g, q.pic, 0, 0, size * 0.8);
    g.restore();
  }

  /** Where the friend's picture is, and how large: in the middle over the crate; while a word is made there, in the friend's own hands. */
  private wishAt(): { x: number; y: number; size: number } | null {
    const q = this.wish; const l = this.layout; const f = l.friends[1];
    if (!q || !f || !l.crate) return null;
    const S = clamp(l.word.size * 1.9, 52, 92); const y = Math.max(S / 2 + 2, l.word.y - S * 0.06); const k = easeInOut(q.k);
    return { x: lerp(l.word.x, f.x, k), y: lerp(y, Math.max(f.u * 1.2, (this.perch[1] ?? f.y) + f.u * 0.2), k), size: lerp(S, Math.max(44, f.u * 2.2), k) };
  }
  /** Whether a finger at (x, y) means that picture. */
  wishTouched(x: number, y: number): boolean { const a = this.wishAt(); return !!a && Math.max(Math.abs(a.x - x), Math.abs(a.y - y)) < Math.max(26, a.size * 0.55); }
  /** The picture nods when it is touched. */
  nod(now: number): void { this.poked[0] = now; }
  private holdUp(g: G, s: GameState, now: number, dt: number, calm: boolean): void {
    const q = this.wish!;
    const away = s.path.length > 0 || this.shows.length > 0 || !!this.verdict && now - this.verdict.at < NO_MS + 120;
    q.k = calm ? (away ? 1 : 0) : clamp01(q.k + (away ? dt : -dt) * 5);
    const a = this.wishAt()!; const t = (now - q.at) / 1000; const pop = calm ? 1 : easeOutBack(clamp01(t / 0.34));
    if (pop <= 0) return;
    const poke = calm || !this.poked[0] ? 9 : (now - this.poked[0]) / 1000; const nod = poke > 0.8 ? 0 : Math.exp(-4 * poke) * Math.sin(poke * 22);
    g.save(); g.translate(a.x, a.y); g.scale(pop, pop); g.rotate(nod * 0.2 + (calm ? 0 : Math.sin(now / 520) * 0.035));
    drawCard(g, 0, 0, a.size, true, this.pal, 0);
    g.strokeStyle = this.pal.gold.face; g.lineWidth = a.size * 0.055; const m = a.size * 0.94 - g.lineWidth; g.beginPath(); g.roundRect(-m / 2, -m / 2, m, m, a.size * 0.21); g.stroke();
    drawPicture(g, q.pic, 0, 0, a.size * 0.76); g.restore();
  }

  /** Where any word will do: the words found, each on its tag. One through the golden letter takes two. */
  private tags(g: G, s: GameState, now: number, calm: boolean): void {
    const p = this.pal; const { n } = this.layout.tags!; let at = 0;
    const words = s.list.map((q, i) => ({ ...q, shown: calm || now >= (this.listed[i] ?? 0), age: now - (this.listed[i] ?? -1e9) }));
    for (let i = 0; i < n; i++) { const t = tagIn(this.layout, i); drawTag(g, t.x, t.y, t.w, t.h, p, words.some((_, k) => k === i)); }
    words.forEach((q, i) => {
      if (i >= n) return;
      const t = tagIn(this.layout, i); at++;
      if (!q.shown) return;
      const size = Math.min(t.h * 0.62, (t.w * 0.84) / (q.word.length * 0.78)); const k = calm ? 0 : Math.sin(clamp01(q.age / 260) * Math.PI) * 0.16;
      g.save(); g.translate(t.x + t.w / 2, t.y + t.h / 2); g.scale(1 + k, 1 + k); g.fillStyle = p.dark ? '#fff6e4' : p.letter; g.font = `900 ${Math.round(size)}px ${this.font}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(big(q.word), 0, size * 0.35); g.restore();
      if (q.gold) drawTick(g, t.x + t.w - 4, t.y + 4, t.h * 0.2, p, calm ? 1 : q.age / 200);
    });
    // those that the golden letter has paid for
    for (let i = at; i < Math.min(n, s.got); i++) { const t = tagIn(this.layout, i); g.fillStyle = p.gold.deep; g.beginPath(); starPath(g, t.x + t.w / 2, t.y + t.h / 2 + 1.5, t.h * 0.32); g.fill(); g.fillStyle = p.gold.face; g.beginPath(); starPath(g, t.x + t.w / 2, t.y + t.h / 2, t.h * 0.32); g.fill(); }
  }

  /** A feast's board is full: over it opens a picture of the place, with everybody in it. */
  private feast(g: G, s: GameState, now: number, calm: boolean): void {
    const l = this.layout; const age = now - this.feastAt; const k = calm ? clamp01(age / 200) : easeInOut(clamp01(age / 620));
    const w = Math.min(l.upright ? l.w - 28 : l.w * 0.5 - 24, 620); const h = Math.min(w * 0.66, l.upright ? l.h * 0.46 : l.h - 30);
    const x = l.upright ? (l.w - w) / 2 : 12; const y = l.upright ? 10 : (l.h - h) / 2; const place = placeOf(s.cfg.levelId); const r = 18;
    g.save();
    if (calm) g.globalAlpha = k;
    const open = calm ? 1 : k; const cx = x + w / 2;
    g.beginPath(); g.roundRect(cx - (w / 2 + 8) * open, y - 8, (w + 16) * open, h + 16, r + 8); g.fillStyle = this.pal.gold.deep; g.fill();
    g.beginPath(); g.roundRect(cx - (w / 2 + 5) * open, y - 8, (w + 10) * open, h + 12, r + 5); g.fillStyle = this.pal.gold.face; g.fill();
    g.beginPath(); g.roundRect(cx - (w / 2) * open, y, w * open, h, r); g.clip();
const key = `${place.id}|${Math.round(w)}|${Math.round(h)}|${this.surface.dpr}|${this.pal.dark}`;
    if (this.prize?.key !== key) {
      const canvas = document.createElement('canvas'); const c = canvas.getContext('2d'); const q = this.surface.dpr;
      canvas.width = Math.ceil(w * q); canvas.height = Math.ceil(h * q);
      if (c) { c.scale(q, q); paintScenery(c, w, h, { ...place.scene, hour: 'warm' }, this.pal.scenery, { horizon: h * 0.52 }); }
      this.prize = { key, canvas };
    }
    g.drawImage(this.prize.canvas, x, y, w, h);
    const all: FriendId[] = [...new Set<FriendId>([...place.who, 'tup', 'martinel', 'oac', 'mimi'])].slice(0, 4); const u = Math.min(w / 9, h / 5);
    all.forEach((who, i) => {
      const t = now / 1000; const hop = calm ? 0 : Math.abs(Math.sin(t * 5.4 + i * 0.9)); const X = x + (w * (i + 0.5)) / all.length; const Y = y + h * 0.78;
      this.face.mood = 1; this.face.blink = 0; this.face.lookX = 0; this.face.lookY = 0; this.face.stretch = calm ? 1 : 0.94 + hop * 0.12;
      g.fillStyle = this.pal.shadow; g.beginPath(); g.ellipse(X, Y + u, u * (0.95 - hop * 0.25), u * 0.2, 0, 0, TAU); g.fill();
      drawFriend(g, who, X, Y - hop * u * 0.7, u, this.face, calm ? 0 : now);
    });
    g.restore();
  }

  private stones(g: G, s: GameState, now: number, calm: boolean): void {
    const { crate, field } = this.layout; const p = this.pal;
    const one = (id: number, ch: string, gold: boolean, r: number, on: boolean) => {
      const q = this.poses.get(id);
      // (a golden one that its word's letters are still making is not there yet, unless it is wanted already)
      if (!q || q.grow < 0.02 || (!on && this.unborn(id))) return;
      const up = q.lift * r * 0.16 + (calm ? 0 : Math.max(0, q.vl) * 0.02);
      // its shadow stays on the ground
      g.fillStyle = p.shadow;
      if (!crate || on) { g.beginPath(); g.ellipse(q.x + up * 0.5, q.y + r * 0.42 + up * 0.9, r * 0.98 * q.grow, r * 0.72 * q.grow, 0, 0, TAU); g.fill(); }
      const sh = calm ? 0 : shakeOf(now - q.shake);
      const k = q.grow * (1 + q.lift * 0.09);
      g.save();
      g.globalAlpha = 1 - q.dim * 0.45;
      g.translate(q.x + sh * r * 0.14, q.y - up); g.rotate(q.tilt + sh * 0.12); g.scale(k * (1 - q.squash * 0.7), k * (1 + q.squash));
      if (on) this.sprites.body(g, r, ch, id, gold, 'lit'); else this.sprites.stone(g, r, ch, id, gold);
      g.restore();
      if (this.cursor === id) { g.strokeStyle = p.lit.light; g.lineWidth = 7; g.beginPath(); g.arc(q.x, q.y - up, r * 1.13, 0, TAU); g.stroke(); g.strokeStyle = p.lineInk; g.lineWidth = 3.5; g.setLineDash([r * 0.34, r * 0.22]); g.lineCap = 'round'; g.beginPath(); g.arc(q.x, q.y - up, r * 1.13, 0, TAU); g.stroke(); g.setLineDash([]); }
    };
    const size = (r: number) => (crate ? r * crate.unit : field!.r);
    for (const a of s.stones) if (!s.path.includes(a.id)) one(a.id, a.ch, a.gold, size(a.r), false);
    for (const a of s.stones) if (s.path.includes(a.id)) one(a.id, a.ch, a.gold, size(a.r), true);
  }

  /** The line through the stones, under their letters: a cord that is pulled along. */
  private line(g: G, s: GameState, calm: boolean): void {
    if (!s.path.length) return;
    const p = this.pal; const r = this.layout.crate ? this.layout.crate.unit * 0.5 : this.layout.field!.r;
    const at = s.path.map((id) => { const q = this.poses.get(id); return q ? { x: q.x, y: q.y - q.lift * r * 0.16 } : null; }).filter((q) => q !== null);
    if (!at.length) return;
    const f = this.finger;
    const way = () => {
      g.beginPath(); g.moveTo(at[0]!.x, at[0]!.y);
      for (let i = 1; i < at.length; i++) g.lineTo(at[i]!.x, at[i]!.y);
      if (f) { const e = at[at.length - 1]!; if (calm) g.lineTo(f.x, f.y); else g.quadraticCurveTo(this.tail.x * 2 - (f.x + e.x) / 2, this.tail.y * 2 - (f.y + e.y) / 2, f.x, f.y); }
    };
    g.lineJoin = 'round'; g.lineCap = 'round';
    way(); g.strokeStyle = p.lineInk; g.lineWidth = r * 0.4 + 5; g.globalAlpha = 0.28; g.stroke(); g.globalAlpha = 1;
    way(); g.strokeStyle = p.line; g.lineWidth = r * 0.4; g.stroke();
    way(); g.strokeStyle = p.lineLight; g.lineWidth = r * 0.12; g.globalAlpha = 0.8; g.stroke(); g.globalAlpha = 1;
    for (const id of s.path) {
      const q = this.poses.get(id); const a = stoneById(s, id);
      if (!q || !a) continue;
      const own = this.layout.crate ? a.r * this.layout.crate.unit : r;
      g.save(); g.translate(q.x, q.y - q.lift * r * 0.16 - Math.max(0, q.vl) * (calm ? 0 : 0.02)); g.rotate(q.tilt); g.scale(1 + q.lift * 0.09, 1 + q.lift * 0.09);
      // (the cord would cross the letter: it runs behind a light disc there)
      g.fillStyle = p.lit.face; g.beginPath(); g.arc(0, 0, own * 0.64, 0, TAU); g.fill();
      this.sprites.letter(g, own, a.ch); g.restore();
    }
  }

  /** The word being made, over the letters it is made of; and for a moment what became of it. */
  private word(g: G, s: GameState, now: number, calm: boolean): void {
    const { word: at } = this.layout; const p = this.pal;
    const live = s.path.map((id) => stoneById(s, id)?.ch ?? '').join('');
    const v = live ? null : this.verdict;
    const age = v ? now - v.at : 0;
    const LAST = v?.kind === 'no' ? NO_MS + 120 : 420;
    // (a word out of the crate is held up here itself)
    if (!live && (!v || age > LAST || (this.layout.crate && v.kind === 'yes'))) return;
    const text = live || v!.word;
    const gone = v ? clamp01((age - LAST + 160) / 160) : 0;
    const size = Math.min(at.size, (at.wide - at.size) / (text.length * 0.8));
    g.save();
    g.translate(at.x + (v?.kind === 'no' && !calm ? shakeOf(age) * size * 0.32 : 0), at.y - (v && v.kind !== 'no' && !calm ? easeOutCubic(gone) * size * 0.5 : 0));
    g.globalAlpha = 1 - gone;
    g.font = `900 ${Math.round(size)}px ${this.font}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    let wide = 0; const ws = [...text].map((c) => { const w = c === JOKER ? size * 0.92 : g.measureText(big(c)).width || size * 0.7; wide += w + size * 0.1; return w; });
    const W = wide + size * 0.95; const Hh = size * 1.5;
    const ink = v?.kind === 'no' ? p.no : v ? p.yes : p.lineInk;
    g.fillStyle = p.shadow; g.beginPath(); g.roundRect(-W / 2, -Hh / 2 + 4, W, Hh, Hh / 2); g.fill();
    g.fillStyle = ink; g.beginPath(); g.roundRect(-W / 2, -Hh / 2, W, Hh, Hh / 2); g.fill();
    g.fillStyle = '#fff';
    let x = -wide / 2;
    [...text].forEach((c, i) => {
      const w = ws[i]!; const q = live && !calm ? this.poses.get(s.path[i]!) : undefined;
      // the newest letter drops in as its stone comes up
      const k = q ? clamp(0.55 + q.lift * 0.45, 0.5, 1.2) : 1;
      g.save(); g.translate(x + w / 2 + size * 0.05, size * 0.35); g.scale(k, k); if (c === JOKER) { g.translate(0, -size * 0.35); drawLadybird(g, size * 0.42); } else g.fillText(big(c), 0, 0); g.restore();
      x += w + size * 0.1;
    });
    g.restore();
  }

  /** Words that came out of the crate, held up for a moment. */
  /** A golden stone in the crate that is still being made over it. */
  private unborn(id: number): boolean { return !this.reducedMotion && this.shows.some((w) => w.makes?.id === id && !w.makes.down); }
  /**
   * A long word, held up and read: its letters run together, turn once round one another and are one golden stone, which falls
   * into the crate on to the very one that lies there. True from the moment they set off (before it the word is drawn as any other).
   */
  private birth(g: G, w: Show, b: Birth, now: number, calm: boolean, r: number): boolean {
    const { word: at } = this.layout; const p = this.pal; const c = this.layout.crate; const s = this.s;
    if (!b.at) {
      const from = calm ? w.full + HOLD : w.hurry || w.full + READ;
      if (!c || !s || now < from) return false;
      b.at = now; b.dive = !calm && !!w.hurry;
    }
    const a = stoneById(s!, b.id); const age = now - b.at;
    // (it has gone already, never came, or a quick child has it on the line)
    if (!c || (!a && age > FUSE) || s!.path.includes(b.id)) { b.down ||= now; w.of = 0; return true; }
    if (calm) {
      if (a && age < HOLD + LEAVE) { g.save(); g.globalAlpha = clamp01((HOLD + LEAVE - age) / LEAVE); g.translate(at.x, at.y); this.sprites.stone(g, r * 1.15, a.ch, a.id, true); g.restore(); } else { b.down ||= now; w.of = 0; }
      return true;
    }
    const big = Math.max(r * 1.3, c.unit * 0.62); const small = a ? a.r * c.unit : big;
    const q = this.poses.get(b.id); const [x2, y2] = q ? [q.x, q.y] : [at.x, c.floor - c.rim * c.unit];
    // where they meet: where the word stood, or in the crate at once
    const [mx, my] = b.dive ? [x2, y2] : [at.x, at.y];
    if (age < FUSE) {
      const t = clamp01(age / FUSE); const e = easeInOut(t);
      w.letters.forEach((k, i) => {
        const off = (i - (w.of - 1) / 2) * r * 2.04; const turn = b.dive ? 0 : e * Math.PI * 0.9;
        const far = off * (1 - e);
        g.save();
        g.translate(lerp(at.x, mx, e) + Math.cos(turn) * far, lerp(at.y, my, e) + Math.sin(turn) * far * 0.7);
        g.rotate(e * 1.4 * (i % 2 ? 1 : -1)); const z = lerp(1, b.dive ? small / r : 0.85, e) * (1 + Math.sin(t * Math.PI) * 0.1); g.scale(z, z);
        this.sprites.stone(g, r, k.ch, k.id, k.gold);
        g.restore();
      });
      // (it grows out of their middle, so that nothing jumps when they are one)
      const out = clamp01((t - 0.68) / 0.32) * 0.7 * (b.dive ? small / big : 1);
      if (a && out > 0) { g.save(); g.translate(mx, my); g.rotate(-0.12); g.scale(out, out); this.sprites.stone(g, big, a.ch, a.id, true); g.restore(); }
      return true;
    }
    if (!b.shone) { b.shone = true; this.sparks.burst(mx, my, p.gold.face, 16, b.dive ? 170 : 280, r * 0.17, { life: 620 }); this.sparks.burst(mx, my, p.gold.light, 8, 190, r * 0.13, { life: 520 }); }
    const born = age - FUSE;
    const t = b.dive ? clamp01((born - 60) / 90) : clamp01((born - BEAM) / FALL);
    const pop = 0.7 + 0.3 * easeOutBack(clamp01(born / 150)); const e = t * t;
    g.save();
    g.translate(lerp(mx, x2, b.dive ? 1 : easeInOut(t)), lerp(my, y2, e) - (b.dive ? 0 : Math.sin(clamp01(born / (BEAM + FALL * 0.5)) * Math.PI) * r * 0.5));
    g.rotate((1 - t) * -0.12 + (q?.tilt ?? 0) * t); const z = (lerp(b.dive ? small : big, small, e) / big) * pop; g.scale(z, z);
    this.sprites.stone(g, big, a!.ch, a!.id, true);
    g.restore();
    if (t >= 1) { b.down = now; w.of = 0; if (q) q.vs -= 4; this.sparks.burst(x2, y2, p.gold.face, 7, 150, r * 0.12, { life: 420 }); }
    return true;
  }
  private held(g: G, now: number, calm: boolean): void {
    if (!this.shows.length) return;
    const { word: at } = this.layout; const p = this.pal; const busy = !!this.s?.path.length;
    for (const w of this.shows) {
      if (!w.letters.length) continue;
      const r = Math.min(at.size * 0.85, (at.wide + at.size) / w.of / 2.04); const step = r * 2.04;
      const all = w.letters.length === w.of;
      if (all && !w.full) w.full = w.letters[w.of - 1]!.at + (calm ? 0 : RISE);
      if ((busy || w !== this.shows[this.shows.length - 1]) && !w.hurry && w.full && now > w.full) w.hurry = now;
      const end = w.full ? Math.min(w.full + HOLD, w.hurry || Infinity) : Infinity;
      if (w.full && now >= w.full && !w.paid) {
        w.paid = true;
        const from = heldPointsAt(this.layout, r);
        this.pops.add(from.x, from.y, w.points, w.gold ? p.gold.deep : p.yes, now, w.of > 4);
        this.sparks.burst(at.x, at.y, p.gold.face, 6 + w.of * 3, 210 + w.of * 24, r * 0.16, { life: 620 });
        if (w.of > 4) p.party.forEach((ink) => this.sparks.burst(at.x, at.y, ink, 4, 300, r * 0.15, { gravity: 380, life: 900, square: true }));
      }
      const { makes } = w;
      if (makes && all && this.birth(g, w, makes, now, calm, r)) continue;
      const out = clamp01((now - end) / LEAVE);
      w.letters.forEach((c, i) => {
        const t = calm ? 1 : clamp01((now - c.at) / RISE);
        const x1 = at.x + (i - (w.of - 1) / 2) * step; const y1 = at.y;
        const wave = !calm && w.full && now > w.full ? Math.max(0, Math.sin(clamp01((now - w.full - i * 38) / 240) * Math.PI)) * r * 0.5 : 0;
        const size = lerp(this.layout.crate!.unit * 0.5, r, t) * (1 + Math.sin(t * Math.PI) * 0.2);
        g.save();
        g.globalAlpha = 1 - out;
        g.translate(lerp(c.x, x1, easeInOut(t)), lerp(c.y, y1, t) - Math.sin(t * Math.PI) * r * 1.1 - wave - (calm ? 0 : easeOutCubic(out) * r * 1.6));
        g.rotate(Math.sin(t * Math.PI) * 0.3 * (i % 2 ? 1 : -1)); g.scale(size / r, size / r);
        this.sprites.stone(g, r, c.ch, c.id, c.gold);
        g.restore();
      });
      if (out >= 1) w.of = 0;
    }
    this.shows = this.shows.filter((w) => w.of > 0);
  }

  /** Letters on their way to their places on the board: each a throw, up and over and down. */
  private flights(g: G, s: GameState, now: number, alpha: number, calm: boolean): void {
    const u = this.layout.tray!.cell; const R = this.layout.field!.r;
    for (const f of this.flown.keys()) if (!s.flights.includes(f)) this.flown.delete(f);
    for (const f of s.flights) {
      const t = (s.step + alpha - f.at) / (f.lands - f.at);
      if (t < 0) continue;
      let from = this.flown.get(f);
      if (!from) {
        const q = this.poses.get(f.from);
        from = q ? { x: q.x, y: q.y } : this.home(s, f.from);
        this.flown.set(f, from);
        // its place in the sand is empty for a moment, then a fresh one comes up
        if (q && !calm) { q.grow = 0; q.vg = 0; q.from = now + 170; this.sparks.burst(from.x, from.y + R * 0.4, this.pal.sand.light, 5, 110, R * 0.07, { angle: -Math.PI / 2, fan: 1.2, gravity: 300 }); }
      }
      if (calm) continue;
      const c = s.cells[f.cell]!; const to = this.cellAt(c.x, c.y);
      const k = clamp01(t); const high = 34 + Math.hypot(to.x - from.x, to.y - from.y) * 0.16;
      const size = lerp(R, u * 0.45, k) * (1 + Math.sin(k * Math.PI) * 0.24);
      g.save();
      g.translate(lerp(from.x, to.x, k), lerp(from.y, to.y, k) - 4 * high * k * (1 - k)); g.rotate(Math.sin(k * Math.PI) * 0.42 * (to.x > from.x ? 1 : -1));
      const r = Math.max(R, u * 0.45); g.scale(size / r, size / r);
      this.sprites.stone(g, r, f.ch, f.cell, false);
      g.restore();
    }
  }

  private tosses(g: G, now: number, calm: boolean): void {
    const j = this.layout.jar;
    this.jarred = this.jarred.filter((q) => now - q.at < TOSS);
    if (j && !calm) for (const q of this.jarred) {
      const t = clamp01((now - q.at) / TOSS);
      if (now < q.at) continue;
      const to = q.to ?? { x: j.x, y: j.y - j.u * 0.7 };
      const R = this.layout.field!.r; const r = lerp(R, q.small ?? j.u * 0.3, easeInOut(t));
      g.save(); g.globalAlpha = clamp01((1 - t) * 8); g.translate(lerp(q.x, to.x, t), lerp(q.y, to.y, t) - 4 * 50 * t * (1 - t)); g.rotate(q.to ? Math.sin(t * Math.PI) * 0.4 : t * 1.2); g.scale(r / R, r / R);
      this.sprites.stone(g, R, q.ch, q.id, false); g.restore();
    }
    this.leaves = this.leaves.filter((q) => now - q.at < 1500);
    for (const q of this.leaves) {
      const t = (now - q.at) / 1500;
      if (t < 0) continue;
      g.save(); g.globalAlpha = clamp01(Math.min(t * 8, (1 - t) * 3));
      if (calm) g.translate(q.x, q.y); else { g.translate(q.x + Math.sin(t * 9) * 22, q.y + t * 130); g.rotate(Math.cos(t * 9) * 0.8 + 0.6); }
      drawLeaf(g, 11, this.pal); g.restore();
    }
  }

  /** A friend's paw shows the way: over the letters one after another, three times, and then it stays by the first. */
  private point(g: G, s: GameState, now: number, calm: boolean): void {
    const h = s.hint;
    if (!h || s.status !== 'playing') return;
    if (h !== this.hintOf) { this.hintOf = h; this.hintAt = now; }
    const r = this.layout.crate ? this.layout.crate.unit * 0.5 : this.layout.field!.r;
    const at = h.ids.slice(0, h.n).map((id) => this.place(s, id));
    const next = s.path.length;
    if (next >= h.n || this.finger) return;
    const STEP = 430; const round = 360 + (at.length - 1) * STEP + 640; const age = now - this.hintAt;
    let x = at[next]!.x; let y = at[next]!.y; let show = 1; let down = 0;
    if (!calm && !next && age < round * 3) {
      const t = age % round; const k = clamp((t - 360) / STEP, 0, at.length - 1); const i = Math.min(at.length - 1, Math.floor(k)); const j = Math.min(at.length - 1, i + 1); const q = easeInOut(k - i);
      x = lerp(at[i]!.x, at[j]!.x, q); y = lerp(at[i]!.y, at[j]!.y, q);
      show = clamp01(Math.min(t / 200, (round - t) / 260)); down = clamp01((t - 200) / 140);
      // the way it has gone
      if (at.length > 1 && k > 0) {
        g.save(); g.globalAlpha = 0.55 * show; g.strokeStyle = this.pal.line; g.lineWidth = r * 0.22; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([1, r * 0.42]);
        g.beginPath(); g.moveTo(at[0]!.x, at[0]!.y); for (let m = 1; m <= i; m++) g.lineTo(at[m]!.x, at[m]!.y); g.lineTo(x, y); g.stroke(); g.setLineDash([]); g.restore();
      }
    } else if (!calm) down = 0.5 + 0.5 * Math.sin(now / 260);
    const first = at[next]!;
    g.save(); g.globalAlpha = 0.9; g.strokeStyle = this.pal.line; g.lineWidth = Math.max(3, r * 0.1); g.beginPath(); g.arc(first.x, first.y, r * (1.12 + (calm ? 0 : Math.sin(now / 200) * 0.04)), 0, TAU); g.stroke();
    g.globalAlpha = show; g.translate(x + r * 0.16, y + r * (0.34 - down * 0.1)); drawPaw(g, clamp(r * 0.62, 15, 30), this.pal); g.restore();
  }
}
