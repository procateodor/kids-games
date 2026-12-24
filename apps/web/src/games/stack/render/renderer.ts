import { Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, disc, lerp, noise, slab, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace, type FriendId } from '../../kit/cast';
import { inPlace, placeOf, type Place } from '../../kit/place';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { FIELD, FLOOR_H, HOVER, LEANING, STEP_MS, TIMING } from '../engine/game';
import type { FloorKind, GameEvent, GameState } from '../engine/types';
import type { LookId } from '../looks';
import { SKY_STEPS, type Palette, type Tone } from './palette';

/** Who rides the tower up: one of the friends, by the run. Martinel builds, so he stays at its foot. */
const RIDERS: readonly FriendId[] = ['tup', 'oac', 'mimi', 'ilinca', 'nori', 'sori'];
/** The camera's height (in units) at which the sky is night. */
const SKY_UNITS = 22;
/** Where the trees stand, in units from the field's left (most of them beside it, seen on wide screens). */
const TREES = [-7.4, -5.2, -3.3, -1.5, 0.35, 9.65, 11.4, 13.2, 15.3, 17.2] as const;

/** A tree's crown as lobes [x, y, radius] in its own size. */
const CROWN = [[-0.5, 0.16, 0.6], [0.52, 0.2, 0.58], [0, -0.28, 0.76]] as const;
/** What there is to see on the way up, one thing every `SIGHT_STEP` units: by day below, among the stars above. */
const SIGHTS = ['birds', 'kite', 'balloon', 'birds', 'balloon', 'planet', 'comet', 'ringed'] as const;
const SIGHT_STEP = 4.4;

/**
 * The Tower's picture: the field (10 units wide) centred in the board's box, the sky and the meadow on to the screen's
 * edges, the tower as flat slabs on darker lips. The camera follows the tower up and the backdrop slides by more
 * slowly: hills, treetops, clouds, then dusk and the stars. Everything that moves by the rules is read from the
 * state's step counts, so a paused picture stands still; nothing is made while drawing.
 */
export class StackRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  /** A unit's size in pixels, and where the field's left edge, the ground and the tower's top stand in the box. */
  unit = 32;
  private x0 = 0;
  private ground = 0;
  private topLine = 0;
  private look: LookId = 'pine';
  private readonly surface: Surface;
  private font = 'system-ui, sans-serif';
  private tagFont = '';
  private readonly labels: string[] = [];
  private readonly sparks = new Particles(140);
  private readonly pops = new ScorePops(5);
  private readonly shake = new Shake();
  private lastDraw = 0;
  /** The camera's height in units, and whether it jumps to its place (a new run, a new size). */
  private cam = 0;
  private snap = true;
  private rider: FriendId = 'tup';
  private riderX = FIELD.mid;
  private riderH = FLOOR_H;
  private bubble = 0;
  private hopAt = -1e9;
  private cheerAt = -1e9;
  private gaspAt = -1e9;
  private startAt = -1;
  private readonly riderFace = newFace();
  private readonly bearFace = newFace();

  /** The theme's palette, and the place the run is in: `pal` is the one in the light of the other (D-205). */
  private base: Palette;
  private place: Place = 1;

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.base = pal;
    this.surface = new Surface(canvas);
  }

  /** The wood the child builds with (looks.ts). */
  setLook(look: LookId): void { this.look = look; }

  setPalette(pal: Palette, font: string): void { this.base = pal; this.pal = inPlace(pal, this.place); this.font = font; this.fonts(); }

  private fonts(): void { this.tagFont = `800 ${Math.round(clamp(this.unit * 0.36, 11, 22))}px ${this.font}`; }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    const sf = this.surface;
    sf.resize(width, height, dpr, bleed);
    // the field's width fills a phone held upright; a wide or low box shows at least 8.6 units of height
    const u = this.unit = Math.max(8, Math.min(sf.w / FIELD.w, sf.h / 8.6));
    this.x0 = (sf.w - FIELD.w * u) / 2;
    // (a tall box keeps a deeper meadow under the tower: room for a thumb, and for the spirit level)
    this.ground = sf.h - clamp(sf.h * 0.3 - 2.2 * u, 1.25 * u, 3 * u);
    this.topLine = clamp(sf.h * 0.54, 3.3 * u, Math.max(3.3 * u, this.ground - 2.2 * u));
    this.snap = true;
    this.fonts();
  }

  /** Floors of the tower the box shows under the plank being laid, once the camera follows. */
  get floorsInView(): number { return (this.ground - this.topLine) / (FLOOR_H * this.unit); }

  /** A new run: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.pops.clear();
    this.shake.clear();
    this.hopAt = this.cheerAt = this.gaspAt = -1e9;
    this.startAt = -1;
    this.snap = true;
    this.bubble = 0;
  }

  private sx(x: number): number { return this.x0 + x * this.unit; }
  /** A height above the ground (units) as a place down the box. */
  private sy(h: number): number { return this.ground - (h - this.cam) * this.unit; }

  /** What a step reported, as sparks, numbers and a shake. */
  onEvents(events: readonly GameEvent[], now: number, s: GameState): void {
    const { unit: u, pal } = this;
    for (const e of events) {
      if (e.type === 'drop') {
        this.hopAt = now;
      } else if (e.type === 'land') {
        const x = this.sx(e.x);
        const y = this.sy((e.floor + 1) * FLOOR_H);
        const wood = this.tone(e.kind, (e.floor - 1) % 6);
        if (e.cut > 0.02) {
          // sawdust where the saw went through
          const at = this.sx(s.cut.x - (s.cut.side * s.cut.w) / 2);
          this.sparks.burst(at, y + u * 0.2, wood.light, 7, u * 4, u * 0.08, { gravity: u * 20, life: 480, square: true, angle: -Math.PI / 2, fan: 1.2 });
        }
        if (e.perfect) {
          this.cheerAt = now;
          this.sparks.burst(x - (e.w * u) / 2, y + u * 0.2, pal.white, 5, u * 4, u * 0.08, { angle: Math.PI, fan: 0.9, life: 420 });
          this.sparks.burst(x + (e.w * u) / 2, y + u * 0.2, pal.white, 5, u * 4, u * 0.08, { angle: 0, fan: 0.9, life: 420 });
          if (e.grew) this.sparks.burst(x, y, pal.gold.face, 8, u * 5, u * 0.09, { life: 520 });
        }
        if (e.star) this.sparks.burst(x, y - u * 0.4, pal.gold.face, 12, u * 6, u * 0.1, { life: 620 });
        if (e.fresh) this.sparks.burst(x, y, pal.fresh.light, 8, u * 4, u * 0.09, { life: 480, square: true });
        if (e.slip) { this.gaspAt = now; this.shake.kick(u * 0.18); }
        this.pops.add(x, y - u * 1.9, e.points, e.perfect || e.star ? pal.popGold : pal.inkText, now, e.streak >= 3 || e.star, u * 2);
      } else if (e.type === 'miss') {
        this.gaspAt = now;
        this.shake.kick(u * 0.2);
      } else if (e.type === 'caught') {
        this.sparks.burst(this.sx(e.x), this.sy(s.floors.length * FLOOR_H), pal.rope, 8, u * 4, u * 0.08, { life: 420 });
      } else if (e.type === 'topple') {
        this.gaspAt = now;
        this.shake.kick(u * 0.28);
        this.sparks.burst(this.sx(s.floors[s.floors.length - 1]!.x), this.sy(s.floors.length * FLOOR_H), pal.wood.pine.light, 10, u * 4, u * 0.09, { gravity: u * 12, life: 620, square: true });
      } else if (e.type === 'marker') {
        this.sparks.burst(this.sx(FIELD.w - 0.75), this.sy((e.floor + 0.5) * FLOOR_H), pal.gold.face, 6, u * 3, u * 0.07, { life: 420 });
      } else if (e.type === 'milestone' || e.type === 'won') {
        this.cheerAt = now;
        const y = this.sy(s.floors.length * FLOOR_H) - u * 1.5;
        for (let i = 0; i < 6; i++) this.sparks.burst(this.sx(1.4 + i * 1.44), y, pal.hues[i]!.face, 6, u * 7, u * 0.12, { gravity: u * 14, life: 950, square: true });
      }
    }
  }

  draw(s: GameState, alpha: number, now: number): void {
    const place = placeOf(s.cfg);
    if (place !== this.place) { this.place = place; this.pal = inPlace(this.base, place); }
    const { surface: sf, pal } = this;
    const ctx = sf.begin();
    const u = this.unit;
    const still = this.reducedMotion;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    if (this.startAt < 0) this.startAt = now;
    this.rider = RIDERS[(s.cfg.seed >>> 0) % RIDERS.length]!;
    this.sparks.reduced = still;
    this.shake.reduced = still;
    this.shake.step(dt);

    // the camera keeps the tower's top at one height of the box; it eases there, or steps under reduced motion
    const n = s.floors.length;
    const aim = Math.max(0, n * FLOOR_H - (this.ground - this.topLine) / u);
    const jump = this.snap || still;
    this.cam = jump ? aim : this.cam + (aim - this.cam) * (1 - Math.exp(-dt * 5));
    const top = s.floors[n - 1]!;
    const follow = jump ? 1 : 1 - Math.exp(-dt * 16);
    this.riderX += (top.x - this.riderX) * follow;
    this.riderH += (n * FLOOR_H - this.riderH) * follow;
    this.bubble += (clamp(s.lean, -1, 1) - this.bubble) * (jump ? 1 : 1 - Math.exp(-dt * 8));
    this.snap = false;

    const skyAt = Math.round(clamp01(this.cam / SKY_UNITS) * SKY_STEPS);
    this.backdrop(ctx, s, now, skyAt);

    ctx.save();
    ctx.translate(this.shake.x, this.shake.y);
    this.markers(ctx, s);
    this.tower(ctx, s, now);
    this.loose(ctx, s, alpha);
    this.mover(ctx, s, alpha, now);
    this.riding(ctx, s, now);
    ctx.restore();

    this.windSigns(ctx, s, now);
    if (s.cfg.balance) this.level(ctx, s);
    this.sparks.draw(ctx, dt);
    this.pops.draw(ctx, now, clamp(u * 0.52, 14, 28), this.font, pal.popRim, still, this.x0, this.x0 + FIELD.w * u);
  }

  /* ---------------- the sky, the meadow and Martinel ---------------- */

  private backdrop(ctx: CanvasRenderingContext2D, s: GameState, now: number, skyAt: number): void {
    const { surface: sf, pal, unit: u, cam } = this;
    const still = this.reducedMotion;
    sf.fill(pal.sky[skyAt]!);
    const night = clamp01((cam / SKY_UNITS - 0.5) / 0.35);

    // the stars come out with the dusk; the sun stays in its corner until then
    if (night > 0) {
      ctx.fillStyle = pal.star;
      for (let i = 0; i < 28; i++) {
        ctx.globalAlpha = night * (still ? 0.8 : 0.55 + 0.45 * Math.sin(now / 700 + i * 2.1));
        ctx.beginPath();
        ctx.arc(sf.left + noise(i * 3 + 1) * sf.fullW, sf.top + noise(i * 5 + 2) * sf.fullH * 0.9, u * (0.035 + noise(i) * 0.05), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (night < 1) {
      ctx.globalAlpha = 1 - night;
      const r = u * 0.62;
      // (beside the field where the screen is wide; in the other corner from the floors' numbers where it is not)
      const x = this.x0 > u * 2.5 ? Math.min(sf.right - r * 1.9, this.x0 + FIELD.w * u + u * 2.4) : sf.left + r * 2.1;
      disc(ctx, x, r * 1.7, r * 1.35, pal.sun.light, pal.sun.light, 0);
      disc(ctx, x, r * 1.7, r, pal.sun.face, pal.sun.edge, 0);
      if (pal.dark) {
        // at night it is the moon
        ctx.fillStyle = pal.sun.edge;
        ctx.globalAlpha = 0.35 * (1 - night);
        ctx.beginPath();
        for (const [dx, dy, d] of [[-0.35, -0.3, 0.2], [0.3, 0.1, 0.26], [-0.2, 0.45, 0.14]] as const) { ctx.moveTo(x + (dx + d) * r, r * (1.7 + dy)); ctx.arc(x + dx * r, r * (1.7 + dy), d * r, 0, TAU); }
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // clouds, each at its own height: they pass at a little over half the tower's pace
    const far = cam * 0.6;
    const first = Math.max(0, Math.ceil((far - 7) / 3.1));
    const last = Math.floor((far + (this.ground - sf.top) / u - 3.2) / 3.1);
    ctx.fillStyle = pal.cloud;
    ctx.globalAlpha = 0.92 - night * 0.5;
    for (let k = first; k <= last; k++) {
      const size = u * (0.55 + noise(k + 9) * 0.5);
      const span = sf.fullW + size * 6;
      const drift = still ? 0 : now * 0.004 * u * (0.4 + noise(k));
      const x = sf.left - size * 3 + ((noise(k * 7 + 3) * span + drift) % span);
      const y = this.ground - (4.2 + k * 3.1 - far) * u;
      ctx.beginPath();
      ctx.arc(x - size * 0.9, y, size * 0.62, 0, TAU);
      ctx.arc(x, y - size * 0.4, size * 0.85, 0, TAU);
      ctx.arc(x + size, y, size * 0.68, 0, TAU);
      ctx.roundRect(x - size * 1.5, y, size * 3.2, size * 0.62, size * 0.31);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.sights(ctx, now, far);

    // two rows of hills far off: they sink slowly as the tower rises
    this.ridge(ctx, pal.hillFar, this.ground - u * 1.7 + cam * u * 0.22, u * 0.5, u * 5.2, 0.4);
    this.ridge(ctx, pal.hill, this.ground - u * 0.9 + cam * u * 0.42, u * 0.32, u * 3.4, 2.1);

    const floor = this.sy(0);
    if (floor > sf.bottom + u * 5) return;
    // trees on the meadow, behind the tower
    for (let i = 0; i < TREES.length; i++) {
      const x = this.sx(TREES[i]!);
      if (x < sf.left - u * 2 || x > sf.right + u * 2) continue;
      const tall = u * (2.5 + noise(i + 30) * 1.5);
      const r = u * (0.85 + noise(i + 60) * 0.45);
      ctx.fillStyle = pal.trunk;
      ctx.fillRect(x - u * 0.13, floor - tall, u * 0.26, tall + u * 0.3);
      for (let pass = 0; pass < 3; pass++) {
        // its shade below, its crown, then the lit side up and to the left
        const lift = pass === 0 ? r * 0.15 : pass === 1 ? 0 : -r * 0.13;
        ctx.fillStyle = pass === 0 ? pal.tree.edge : pass === 1 ? pal.tree.face : pal.treeLit;
        ctx.beginPath();
        for (const [dx, dy, d] of CROWN) {
          const q = pass === 2 ? d * 0.72 : d;
          const lx = x + (dx - (pass === 2 ? 0.12 : 0)) * r;
          ctx.moveTo(lx + q * r, floor - tall + dy * r + lift);
          ctx.arc(lx, floor - tall + dy * r + lift, q * r, 0, TAU);
        }
        ctx.fill();
      }
    }
    // the meadow: two rolling bands of grass
    this.ridge(ctx, pal.grassDark, floor - u * 0.1, u * 0.14, u * 2.6, 0);
    this.ridge(ctx, pal.grass, floor + u * 0.34, u * 0.12, u * 3.4, 1);
    this.flowers(ctx, floor + u * 0.62);
    // the planks still to be laid, stacked beside the tower (the first one is wide)
    const lip = Math.max(1.5, u * 0.07);
    const wood = this.look === 'paint' ? pal.wood.pine : pal.wood[this.look];
    for (let i = 0; i < 5; i++) {
      const row = i < 3 ? 0 : 1;
      const col = i < 3 ? i - 1 : i - 3.5;
      slab(ctx, this.sx(8.75) + (col * 0.58 - 0.26) * u, floor - u * (0.3 + row * 0.35), u * 0.52, u * 0.28, u * 0.06, this.look === 'paint' ? pal.hues[i]!.face : wood.face, this.look === 'paint' ? pal.hues[i]!.edge : wood.edge, lip);
    }

    // Martinel at the foot of the tower: he waves as the building starts, then stays below as the camera rises
    const size = u * 0.6;
    const base = s.floors[0]!;
    const bx = this.sx(Math.max(-0.4, base.x - base.w / 2 - 1.25));
    const since = now - this.startAt;
    const wave = still || since > 2400 ? 0 : Math.abs(Math.sin(since / 190)) * (1 - since / 2400);
    const f = this.bearFace;
    f.blink = blinkAt(now, 0.8);
    f.mood = s.status === 'lost' ? -0.4 : 1;
    f.lookX = clamp((s.mover.x - 1) / 6, -1, 1);
    f.lookY = -0.8;
    f.stretch = 1 + wave * 0.08;
    drawFriend(ctx, 'martinel', bx, floor - size - wave * size * 0.35, size, f, 0);
  }

  /** Tufts and small flowers in the grass from `from` down to the screen's edge, a path for each colour. */
  private flowers(ctx: CanvasRenderingContext2D, from: number): void {
    const { surface: sf, pal, unit: u } = this;
    const step = u * 0.95;
    const rows = Math.min(8, Math.ceil((sf.bottom - from) / step));
    const cols = Math.ceil(sf.fullW / step);
    const k = u / 40;
    for (let pass = 0; pass < 5; pass++) {
      ctx.fillStyle = pass === 0 ? pal.tuft : pass < 4 ? pal.petals[pass - 1]! : pal.gold.face;
      ctx.beginPath();
      for (let i = 0; i < rows * cols; i++) {
        const pick = noise(i * 3 + 200);
        const kind = pick < 0.44 ? 0 : pick < 0.64 ? 1 + (i % 3) : -1;
        if (kind < 0 || (pass === 4 ? kind < 1 || kind > 2 : kind !== pass)) continue;
        const x = sf.left + ((i % cols) + 0.15 + noise(i + 300) * 0.7) * step;
        const y = from + (Math.floor(i / cols) + 0.15 + noise(i + 400) * 0.7) * step;
        if (kind === 0) {
          for (let b = -1; b <= 1; b++) {
            ctx.moveTo(x + (b * 2.6 - 1.9) * k, y);
            ctx.quadraticCurveTo(x + (b * 3.4 - 1) * k, y - 5 * k, x + b * 6 * k, y - (b ? 8 : 12) * k);
            ctx.quadraticCurveTo(x + (b * 3.4 + 1.8) * k, y - 4 * k, x + (b * 2.6 + 1.9) * k, y);
          }
        } else if (pass === 4) { ctx.moveTo(x + 1.9 * k, y); ctx.arc(x, y, 1.9 * k, 0, TAU); } else {
          for (let q = 0; q < 5; q++) {
            const px = x + Math.cos(q * 1.257) * 3.2 * k;
            const py = y + Math.sin(q * 1.257) * 3.2 * k;
            ctx.moveTo(px + 2.3 * k, py); ctx.arc(px, py, 2.3 * k, 0, TAU);
          }
        }
      }
      ctx.fill();
    }
  }

  /** What passes on the way up, at the clouds' pace and to one side or the other: birds, a kite, a balloon, then the planets. */
  private sights(ctx: CanvasRenderingContext2D, now: number, far: number): void {
    const { surface: sf, pal, unit: u } = this;
    const t = this.reducedMotion ? 0 : now / 1000;
    const first = Math.max(0, Math.floor((far - 8) / SIGHT_STEP));
    const last = Math.floor((far + (this.ground - sf.top) / u - 6.5) / SIGHT_STEP);
    const reach = Math.min(sf.fullW / 2 - u * 1.3, u * 8);
    for (let k = first; k <= last; k++) {
      // (above the last of them the sky's own come round again)
      const what = k < SIGHTS.length ? SIGHTS[k]! : SIGHTS[5 + ((k - 5) % 3)]!;
      const side = k % 2 ? 1 : -1;
      const x = sf.w / 2 + side * reach * (0.74 + noise(k + 77) * 0.26) + Math.sin(t * 0.22 + k * 2) * u * 0.35;
      const y = this.ground - (6.5 + k * SIGHT_STEP - far) * u + Math.sin(t * 0.7 + k) * u * 0.1;
      if (y > this.ground - u * 1.5) continue;
      if (what === 'birds') this.birds(ctx, x, y, t);
      else if (what === 'kite') this.kite(ctx, x, y, t);
      else if (what === 'balloon') this.balloon(ctx, x, y, k);
      else if (what === 'comet') {
        ctx.fillStyle = pal.star;
        ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.moveTo(x + u * 0.1, y - u * 0.16); ctx.lineTo(x + u * 1.7, y - u * 0.72); ctx.lineTo(x + u * 0.02, y + u * 0.2); ctx.fill();
        ctx.globalAlpha = 1;
        // (a round head: a star would look like the one a plank carries)
        ctx.beginPath(); ctx.arc(x, y, u * 0.21, 0, TAU); ctx.fill();
      } else {
        // a planet with its bands, one of them in a ring
        const tone = pal.hues[what === 'ringed' ? 1 : 5]!;
        const r = u * 0.48;
        disc(ctx, x, y, r, tone.face, tone.edge, 0);
        ctx.fillStyle = tone.edge;
        ctx.globalAlpha = 0.5;
        ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.3, r * 0.22, r * 0.16, 0, 0, TAU); ctx.ellipse(x + r * 0.36, y + r * 0.2, r * 0.26, r * 0.2, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
        if (what === 'ringed') {
          ctx.strokeStyle = tone.light;
          ctx.lineWidth = u * 0.11;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.ellipse(x, y, r * 1.75, r * 0.5, -0.32, Math.PI * -0.08, Math.PI * 1.08); ctx.stroke();
        }
      }
    }
  }

  /** Three birds, their wings beating slowly. */
  private birds(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
    const { pal, unit: u } = this;
    ctx.strokeStyle = pal.dark ? pal.white : pal.grain;
    ctx.lineWidth = Math.max(1.5, u * 0.065);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const bx = x + (i - 1) * u * 0.72;
      const by = y + (i === 1 ? -0.3 : i * 0.08) * u;
      const s = u * (0.3 - i * 0.03);
      const flap = 0.55 + Math.sin(t * 5 + i * 1.7) * 0.3;
      ctx.moveTo(bx - s, by - s * flap * 0.5);
      ctx.quadraticCurveTo(bx - s * 0.45, by - s * flap, bx, by);
      ctx.quadraticCurveTo(bx + s * 0.45, by - s * flap, bx + s, by - s * flap * 0.5);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** A kite of two colours with bows down its tail. */
  private kite(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
    const { pal, unit: u } = this;
    const a = pal.hues[0]!;
    const b = pal.hues[2]!;
    const w = u * 0.46;
    const h = u * 0.62;
    ctx.strokeStyle = pal.rope;
    ctx.lineWidth = Math.max(1, u * 0.045);
    ctx.beginPath(); ctx.moveTo(x, y + h);
    ctx.bezierCurveTo(x + u * 0.3 * Math.sin(t * 1.6), y + h + u * 0.4, x - u * 0.4, y + h + u * 0.7, x + u * 0.12 * Math.sin(t * 1.3), y + h + u * 1.2);
    ctx.stroke();
    ctx.fillStyle = a.edge;
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.8 + u * 0.07); ctx.lineTo(x + w, y + u * 0.07); ctx.lineTo(x, y + h + u * 0.07); ctx.lineTo(x - w, y + u * 0.07); ctx.fill();
    ctx.fillStyle = a.face;
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.8); ctx.lineTo(x + w, y); ctx.lineTo(x, y + h); ctx.lineTo(x - w, y); ctx.fill();
    ctx.fillStyle = b.face;
    ctx.beginPath(); ctx.moveTo(x, y - h * 0.8); ctx.lineTo(x + w, y); ctx.lineTo(x, y); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(x - w, y); ctx.fill();
    ctx.fillStyle = pal.hues[4]!.face;
    ctx.beginPath();
    for (let i = 0; i < 2; i++) {
      const by = y + h + u * (0.42 + i * 0.42);
      const bx = x + (i ? -0.06 : 0) * u;
      ctx.moveTo(bx, by); ctx.lineTo(bx - u * 0.15, by - u * 0.09); ctx.lineTo(bx - u * 0.15, by + u * 0.09);
      ctx.moveTo(bx, by); ctx.lineTo(bx + u * 0.15, by - u * 0.09); ctx.lineTo(bx + u * 0.15, by + u * 0.09);
    }
    ctx.fill();
  }

  /** A hot-air balloon in gores of two colours, its basket under it. */
  private balloon(ctx: CanvasRenderingContext2D, x: number, y: number, k: number): void {
    const { pal, unit: u } = this;
    const a = pal.hues[k % 4 === 0 ? 5 : 1]!;
    const b = pal.hues[k % 4 === 0 ? 2 : 4]!;
    const r = u * 0.78;
    const gore = (w: number, color: string, dy = 0) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.34, y + r * 1.12 + dy);
      ctx.bezierCurveTo(x - w * 0.62, y + r * 0.7 + dy, x - w * 1.04, y + r * 0.42 + dy, x - w, y - r * 0.08 + dy);
      ctx.bezierCurveTo(x - w * 0.98, y - r * 1.32 + dy, x + w * 0.98, y - r * 1.32 + dy, x + w, y - r * 0.08 + dy);
      ctx.bezierCurveTo(x + w * 1.04, y + r * 0.42 + dy, x + w * 0.62, y + r * 0.7 + dy, x + w * 0.34, y + r * 1.12 + dy);
      ctx.fill();
    };
    ctx.strokeStyle = pal.rope;
    ctx.lineWidth = Math.max(1, u * 0.04);
    ctx.beginPath(); ctx.moveTo(x - r * 0.3, y + r * 1.1); ctx.lineTo(x - r * 0.2, y + r * 1.5); ctx.moveTo(x + r * 0.3, y + r * 1.1); ctx.lineTo(x + r * 0.2, y + r * 1.5); ctx.stroke();
    slab(ctx, x - r * 0.26, y + r * 1.44, r * 0.52, r * 0.32, r * 0.08, pal.level.face, pal.level.edge, Math.max(1.5, u * 0.05));
    gore(r, a.edge, u * 0.06);
    gore(r, a.face);
    gore(r * 0.62, b.face);
    gore(r * 0.24, a.face);
    ctx.fillStyle = pal.white;
    ctx.globalAlpha = 0.4;
    ctx.beginPath(); ctx.ellipse(x - r * 0.52, y - r * 0.44, r * 0.1, r * 0.26, 0.5, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }

  /** A rolling band from a crest down to the screen's bottom. */
  private ridge(ctx: CanvasRenderingContext2D, color: string, y: number, rise: number, run: number, turn: number): void {
    const sf = this.surface;
    if (y - rise > sf.bottom) return;
    const step = this.unit;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(sf.left, sf.bottom);
    for (let x = sf.left; x <= sf.right + step; x += step) ctx.lineTo(x, y + Math.sin((x - this.x0) / run + turn) * rise);
    ctx.lineTo(sf.right, sf.bottom);
    ctx.fill();
  }

  /** A sign every five floors: a dotted line across the field and the floor's number at its right. */
  private markers(ctx: CanvasRenderingContext2D, s: GameState): void {
    const { surface: sf, pal, unit: u } = this;
    const lowest = Math.max(1, Math.ceil((this.cam / FLOOR_H - 1) / 5));
    const highest = Math.floor((this.cam + (this.ground - sf.top) / u) / FLOOR_H / 5);
    if (highest < lowest) return;
    ctx.font = this.tagFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(1.5, u * 0.05);
    ctx.lineCap = 'round';
    const tw = u * 0.95;
    const th = u * 0.56;
    const gust = s.wind.dir < 0 && (s.wind.warn > 0 || s.wind.blow > 0) ? this.windY(s) : -1;
    for (let k = lowest; k <= highest; k++) {
      const y = this.sy((k * 5 + 0.5) * FLOOR_H);
      // (the arrow of a gust from the right stands here: the number under it waits)
      if (gust > 0 && Math.abs(y - gust) < u) continue;
      const x = this.sx(FIELD.w - 0.75);
      ctx.strokeStyle = pal.tag;
      ctx.globalAlpha = 0.55;
      ctx.setLineDash([u * 0.02, u * 0.24]);
      ctx.beginPath(); ctx.moveTo(this.sx(0.3), y); ctx.lineTo(x - tw / 2, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      slab(ctx, x - tw / 2, y - th / 2, tw, th, th / 2, pal.tag, pal.frame, Math.max(1.5, u * 0.05));
      ctx.fillStyle = pal.inkText;
      ctx.fillText(this.labels[k] ??= String(k * 5), x, y + 1);
    }
  }

  /* ---------------- the tower ---------------- */

  private tone(kind: FloorKind, hue: number): Tone {
    const pal = this.pal;
    if (kind === 'log') return pal.log;
    if (kind === 'gift') return pal.gift;
    if (kind === 'base') return pal.base;
    if (kind === 'fresh') return pal.fresh;
    return this.look === 'paint' ? pal.hues[hue % 6]! : pal.wood[this.look];
  }

  /** One plank: its face's top left corner is at (cx - w/2, y); the lip shows under it. */
  private plank(ctx: CanvasRenderingContext2D, kind: FloorKind, hue: number, cx: number, y: number, w: number, n: number, dip = 0): void {
    const { pal, unit: u } = this;
    const lip = Math.max(2, u * 0.14);
    const h = FLOOR_H * u - lip;
    const x = cx - w / 2;
    const t = this.tone(kind, hue);
    const top = y + dip;
    slab(ctx, x, top, w, h, kind === 'log' ? h / 2 : Math.min(u * 0.11, w / 2), t.face, t.edge, lip - dip);
    if (w < u * 0.7) return;
    if (kind === 'log') {
      // the pale sawn ends and two rings of bark
      ctx.fillStyle = pal.logEnd;
      ctx.beginPath();
      ctx.arc(x + h / 2, top + h / 2, h * 0.3, 0, TAU);
      ctx.moveTo(x + w - h / 2 + h * 0.3, top + h / 2);
      ctx.arc(x + w - h / 2, top + h / 2, h * 0.3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = t.edge;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x + w * 0.3, top, Math.max(2, u * 0.07), h);
      ctx.fillRect(x + w * 0.7, top, Math.max(2, u * 0.07), h);
      ctx.globalAlpha = 1;
      return;
    }
    if (kind === 'gift') {
      ctx.fillStyle = pal.ribbon;
      ctx.fillRect(cx - u * 0.16, top, u * 0.32, h);
      return;
    }
    if (kind === 'base') {
      ctx.fillStyle = t.edge;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) { const px = x + w * (0.14 + i * 0.24); ctx.moveTo(px + h * 0.11, top + h * 0.5); ctx.arc(px, top + h * (i % 2 ? 0.36 : 0.62), h * 0.11, 0, TAU); }
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    // the grain: two or three short strokes, each plank's its own
    const look = this.look;
    ctx.strokeStyle = look === 'gold' || look === 'paint' ? t.light : pal.grain;
    ctx.globalAlpha = look === 'gold' || look === 'paint' ? 0.7 : look === 'birch' ? 0.5 : 0.24;
    ctx.lineWidth = Math.max(1, u * 0.035);
    ctx.lineCap = 'round';
    ctx.beginPath();
    const strokes = w > u * 2 ? 3 : 2;
    for (let j = 0; j < strokes; j++) {
      const from = x + w * (0.1 + noise(n * 7 + j) * 0.42);
      const len = look === 'birch' ? Math.min(u * 0.22, w * 0.2) : w * (0.16 + noise(n * 11 + j) * 0.26);
      const gy = top + h * (0.26 + j * 0.25);
      ctx.moveTo(from, gy); ctx.lineTo(from + len, gy);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    // a nail at each end
    const inset = Math.min(u * 0.24, w * 0.14);
    ctx.fillStyle = t.edge;
    ctx.beginPath();
    ctx.arc(x + inset, top + h / 2, h * 0.1, 0, TAU);
    ctx.moveTo(x + w - inset + h * 0.1, top + h / 2);
    ctx.arc(x + w - inset, top + h / 2, h * 0.1, 0, TAU);
    ctx.fill();
    if (look === 'birch' && n % 3 === 0) {
      // a sprig of leaves left on the birch
      ctx.fillStyle = pal.leaf;
      ctx.beginPath();
      ctx.ellipse(x + inset * 1.6, top - h * 0.08, h * 0.3, h * 0.14, -0.6, 0, TAU);
      ctx.ellipse(x + inset * 2.5, top - h * 0.02, h * 0.26, h * 0.12, 0.5, 0, TAU);
      ctx.fill();
    }
  }

  private tower(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { surface: sf, pal, unit: u } = this;
    const still = this.reducedMotion;
    const floors = s.floors;
    const n = floors.length;
    // what stands above the last braced platform sways a little, as far as the tower leans
    let anchor = n - 1;
    while (anchor > 0 && !floors[anchor]!.anchor) anchor--;
    const sway = still ? 0 : u * 0.014 * s.lean * Math.sin(now / 620);
    const lip = Math.max(2, u * 0.14);
    const h = FLOOR_H * u - lip;
    const from = Math.max(0, Math.floor(this.cam / FLOOR_H - (sf.bottom - this.ground) / (FLOOR_H * u)) - 1);
    for (let i = from; i < n; i++) {
      const f = floors[i]!;
      const y = this.sy((i + 1) * FLOOR_H);
      const cx = this.sx(f.x) + (i > anchor ? (i - anchor) * sway : 0);
      const w = f.w * u;
      const since = (s.step - f.at) * STEP_MS;
      if (f.anchor && i > 0) {
        // a platform's braces, where it reaches past the plank under it
        const under = floors[i - 1]!;
        const ul = this.sx(under.x - under.w / 2);
        const ur = this.sx(under.x + under.w / 2);
        ctx.fillStyle = this.tone(f.kind, f.hue).edge;
        ctx.beginPath();
        if (cx - w / 2 < ul - u * 0.3) { ctx.moveTo(ul, y + h * 0.9); ctx.lineTo(ul - Math.min(u * 0.8, ul - cx + w / 2), y + h * 0.9); ctx.lineTo(ul, y + h + lip + u * 0.5); ctx.closePath(); }
        if (cx + w / 2 > ur + u * 0.3) { ctx.moveTo(ur, y + h * 0.9); ctx.lineTo(ur + Math.min(u * 0.8, cx + w / 2 - ur), y + h * 0.9); ctx.lineTo(ur, y + h + lip + u * 0.5); ctx.closePath(); }
        ctx.fill();
      }
      const dip = !still && i === n - 1 && since < 130 ? lip * 0.7 * (1 - since / 130) : 0;
      this.plank(ctx, f.kind, f.hue, cx, y, w, i, dip);
      if (f.star && w > u * 0.7) {
        ctx.fillStyle = pal.gold.face;
        ctx.beginPath(); starPath(ctx, cx, y + dip + h / 2, h * 0.36); ctx.fill();
      }
      if (f.perfect && since < 420) {
        // a perfect drop: the plank flashes white and a rim rings out from it
        const k = since / 420;
        const grow = still ? 0 : k * u * 0.4;
        if (since < 150) {
          ctx.fillStyle = pal.white;
          ctx.globalAlpha = 0.55 * (1 - since / 150);
          ctx.beginPath(); ctx.roundRect(cx - w / 2, y, w, h, u * 0.11); ctx.fill();
        }
        ctx.strokeStyle = pal.white;
        ctx.globalAlpha = 0.9 * (1 - k);
        ctx.lineWidth = Math.max(2, u * 0.08);
        ctx.beginPath(); ctx.roundRect(cx - w / 2 - grow, y - grow, w + grow * 2, h + lip + grow * 2, u * 0.11 + grow); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  /** What has come loose: the piece the saw took, a plank that missed, the floors that slid off. */
  private loose(ctx: CanvasRenderingContext2D, s: GameState, alpha: number): void {
    const u = this.unit;
    const still = this.reducedMotion;
    const lip = Math.max(2, u * 0.14);
    const h = FLOOR_H * u - lip;

    // the offcut tumbles away from the tower's side and fades
    const c = s.cut;
    const ce = s.step - c.at + alpha;
    if (ce < 46) {
      const t = ce / 60;
      ctx.save();
      ctx.globalAlpha = clamp01(1 - ce / 46);
      ctx.translate(this.sx(c.x) + (still ? 0 : c.side * t * u * 2.2), this.sy((c.floor + 1) * FLOOR_H) + h / 2 + (still ? 0 : t * t * u * 16));
      if (!still) ctx.rotate(c.side * t * 5);
      this.plank(ctx, 'plain', c.hue, 0, -h / 2, c.w * u, c.floor);
      ctx.restore();
    }

    // a plank that missed falls past the tower; one the rope caught swings back up
    const m = s.missed;
    const me = s.step - m.at + alpha;
    if (s.phase === 'miss' && me >= 0) {
      const landY = this.sy((s.floors.length + 1) * FLOOR_H);
      const t = me / 60;
      const x = this.sx(m.x);
      ctx.save();
      if (m.caught) {
        const k = clamp01(me / TIMING.caught);
        const y = landY + (still ? 0 : Math.sin(k * Math.PI) * u * 0.7) - k * HOVER * u;
        this.ropes(ctx, x, y, m.w * u);
        ctx.translate(x, y + h / 2);
        if (!still) ctx.rotate(Math.sin(k * Math.PI * 3) * 0.08 * (1 - k));
      } else {
        ctx.globalAlpha = clamp01(1.4 - me / (TIMING.miss * 0.75));
        ctx.translate(x + (still ? 0 : m.side * t * u * 1.5), landY + h / 2 + (still ? 0 : t * t * u * 22));
        if (!still) ctx.rotate(m.side * t * 3.2);
      }
      this.plank(ctx, m.kind, s.floors.length % 6, 0, -h / 2, m.w * u, s.floors.length);
      ctx.restore();
    }

    // the floors that slid off: a wobble first, then they go over the side one after another, softly
    const fe = s.step - s.fallenAt + alpha;
    if (fe < TIMING.topple && s.fallen.length) {
      const base = s.floors.length;
      const go = Math.max(0, fe - 20) / 60;
      for (let i = 0; i < s.fallen.length; i++) {
        const f = s.fallen[i]!;
        const lag = Math.max(0, go - i * 0.04);
        ctx.save();
        ctx.globalAlpha = clamp01(1.6 - (fe / TIMING.topple) * 1.7);
        const wobble = still || fe >= 20 ? 0 : Math.sin(fe * 0.85) * u * 0.05 * (i + 1);
        ctx.translate(this.sx(f.x) + wobble + (still ? 0 : s.fallenDir * lag * lag * u * (9 + i)), this.sy((base + i + 1) * FLOOR_H) + h / 2 + (still ? 0 : lag * lag * u * 14));
        if (!still) ctx.rotate(s.fallenDir * lag * lag * (2.4 + i * 0.3));
        this.plank(ctx, f.kind, f.hue, 0, -h / 2, f.w * u, base + i);
        ctx.restore();
      }
    }
  }

  private ropes(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
    const u = this.unit;
    ctx.strokeStyle = this.pal.rope;
    ctx.lineWidth = Math.max(2, u * 0.07);
    ctx.lineCap = 'round';
    const inset = Math.min(u * 0.3, w * 0.2);
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + inset, y); ctx.lineTo(x - w / 2 + inset, this.surface.top);
    ctx.moveTo(x + w / 2 - inset, y); ctx.lineTo(x + w / 2 - inset, this.surface.top);
    ctx.stroke();
  }

  /* ---------------- the plank that slides, and its shadow ---------------- */

  private mover(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    if (s.phase !== 'moving' && s.phase !== 'falling') return;
    const { unit: u, pal } = this;
    const still = this.reducedMotion;
    const m = s.mover;
    const n = s.floors.length;
    const top = s.floors[n - 1]!;
    const lip = Math.max(2, u * 0.14);
    const h = FLOOR_H * u - lip;
    const mx = s.phase === 'moving' ? lerp(m.px, m.x, alpha) : m.x;
    const landY = this.sy((n + 1) * FLOOR_H);
    const fall = s.phase === 'falling' ? clamp01(1 - (s.wait - alpha) / TIMING.fall) : 0;
    const y = landY - HOVER * u * (1 - fall * fall);
    const w = m.w * u;

    // where it would land: a soft band of shadow on the plank under it, so the eye can judge the drop
    const left = Math.max(mx - m.w / 2, top.x - top.w / 2);
    const right = Math.min(mx + m.w / 2, top.x + top.w / 2);
    if (right > left) {
      ctx.fillStyle = pal.shade;
      ctx.beginPath(); ctx.roundRect(this.sx(left), landY + FLOOR_H * u, (right - left) * u, h, Math.min(u * 0.11, ((right - left) * u) / 2)); ctx.fill();
    }

    if (s.shield > 0) this.ropes(ctx, this.sx(mx), y, w);
    ctx.globalAlpha = still ? 1 : clamp01((m.t + 2) / TIMING.grace);
    this.plank(ctx, m.kind, (n - 1) % 6, this.sx(mx), y, w, n);
    if (m.kind === 'bonus') {
      // the star it carries, bobbing a little
      const r = u * 0.3;
      const sy = y - r * 1.25 + (still ? 0 : Math.sin(now / 260) * u * 0.05);
      ctx.fillStyle = pal.gold.edge;
      ctx.beginPath(); starPath(ctx, this.sx(mx), sy + Math.max(1.5, u * 0.06), r); ctx.fill();
      ctx.fillStyle = pal.gold.face;
      ctx.beginPath(); starPath(ctx, this.sx(mx), sy, r); ctx.fill();
    } else if (m.kind === 'gift') {
      // the bow on the gift
      ctx.fillStyle = pal.ribbon;
      ctx.beginPath();
      ctx.ellipse(this.sx(mx) - u * 0.2, y - u * 0.08, u * 0.2, u * 0.12, -0.5, 0, TAU);
      ctx.ellipse(this.sx(mx) + u * 0.2, y - u * 0.08, u * 0.2, u * 0.12, 0.5, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** The friend on the top plank: hops as a plank comes down, squashes as it lands, says "oh" at a slip. */
  private riding(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const u = this.unit;
    const still = this.reducedMotion;
    const size = u * 0.4;
    const k = (now - this.hopAt) / 300;
    const hop = still || k >= 1 || k < 0 ? 0 : Math.sin(k * Math.PI) * u * 0.42;
    const squash = still ? 0 : Math.sin(clamp01((now - this.hopAt - 280) / 200) * Math.PI);
    const cheer = clamp01(1 - (now - this.cheerAt) / 900);
    const f = this.riderFace;
    f.blink = blinkAt(now, 0);
    f.mood = now - this.gaspAt < 1100 ? 2 : s.status === 'lost' ? -1 : cheer > 0 || s.status === 'won' ? 1 : 0.4;
    f.lookX = s.phase === 'moving' ? clamp((s.mover.x - this.riderX) / 3, -1, 1) : 0;
    f.lookY = s.phase === 'moving' ? -0.7 : 0;
    f.stretch = 1 - squash * 0.16 + (hop > 0 ? 0.06 : 0);
    drawFriend(ctx, this.rider, this.sx(this.riderX), this.sy(this.riderH) - size * 1.06 - hop, size, f, still ? 0 : now);
  }

  /* ---------------- the wind, and the spirit level ---------------- */

  /** How high on the screen a gust blows: at the plank that hangs over the tower. */
  private windY(s: GameState): number {
    return this.sy((s.floors.length + 1) * FLOOR_H) - HOVER * this.unit + FLOOR_H * this.unit * 0.4;
  }

  private windSigns(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const w = s.wind;
    if (w.warn <= 0 && w.blow <= 0) return;
    const { surface: sf, pal, unit: u } = this;
    const still = this.reducedMotion;
    const y = this.windY(s);
    // the arrow, on the side the gust comes from: it blinks before the gust and stays while it blows
    const x = this.sx(w.dir > 0 ? 0.8 : FIELD.w - 0.8);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const line = Math.max(3, u * 0.14);
    const show = w.blow > 0 || still ? 1 : 0.45 + 0.55 * Math.abs(Math.sin(now / 130));
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const ax = x + w.dir * (i - 1) * u * 0.4;
      ctx.moveTo(ax - w.dir * u * 0.17, y - u * 0.3); ctx.lineTo(ax + w.dir * u * 0.17, y); ctx.lineTo(ax - w.dir * u * 0.17, y + u * 0.3);
    }
    // (white on a dark rim: the sky behind it is pale by day and dark high up)
    ctx.strokeStyle = pal.arrowRim; ctx.lineWidth = line * 2.1; ctx.globalAlpha = show * 0.55; ctx.stroke();
    ctx.strokeStyle = pal.white; ctx.lineWidth = line; ctx.globalAlpha = show; ctx.stroke();
    ctx.globalAlpha = 1;
    if (w.blow <= 0 || still) return;
    // leaves on the gust
    ctx.fillStyle = pal.leaf;
    for (let i = 0; i < 7; i++) {
      const p = (now * 0.0007 * (0.8 + noise(i) * 0.6) + noise(i + 20)) % 1;
      const lx = w.dir > 0 ? sf.left + p * sf.fullW : sf.right - p * sf.fullW;
      const ly = y - u * 1.4 + noise(i + 40) * u * 3.4 + Math.sin(p * 14 + i) * u * 0.3;
      ctx.globalAlpha = 0.85 * Math.sin(p * Math.PI);
      ctx.beginPath(); ctx.ellipse(lx, ly, u * 0.17, u * 0.08, p * 9 + i, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * The balance, as a carpenter's level: the bubble goes the way the tower leans. It lies beside the tower on a wide
   * screen, and at the foot of the box where there is no room beside it.
   */
  private level(ctx: CanvasRenderingContext2D, s: GameState): void {
    const { surface: sf, pal, unit: u } = this;
    const w = Math.min(u * 4, sf.w * 0.56);
    const h = u * 0.46;
    const mid = this.x0 >= w + u * 0.6 ? this.x0 - w / 2 - u * 0.2 : sf.w / 2;
    const x = mid - w / 2;
    const y = sf.h - h - Math.max(6, u * 0.2);
    slab(ctx, x, y, w, h, h * 0.3, pal.level.face, pal.level.edge, Math.max(2, u * 0.09));
    const tw = w * 0.62;
    const tx = mid - tw / 2;
    ctx.fillStyle = pal.glass;
    ctx.beginPath(); ctx.roundRect(tx, y + h * 0.2, tw, h * 0.6, h * 0.3); ctx.fill();
    // the two marks the bubble should stay between
    const half = tw / 2 - h * 0.3;
    ctx.fillStyle = pal.level.edge;
    ctx.fillRect(mid - half * LEANING - 1.5, y + h * 0.2, 3, h * 0.6);
    ctx.fillRect(mid + half * LEANING - 1.5, y + h * 0.2, 3, h * 0.6);
    const lean = Math.abs(s.lean);
    disc(ctx, mid + this.bubble * half, y + h / 2, h * 0.22, lean > 0.7 ? pal.danger : lean > LEANING ? pal.gold.edge : pal.ok, pal.level.edge, 0);
    ctx.fillStyle = pal.glass;
    ctx.beginPath(); ctx.arc(mid + this.bubble * half - h * 0.07, y + h * 0.43, h * 0.06, 0, TAU); ctx.fill();
  }
}
