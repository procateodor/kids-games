import { Particles, ScorePops, Shake, Surface, TAU, clamp, clamp01, disc, easeOutBack, lerp, noise, slab, starPath } from '../../kit/canvas';
import { blinkAt, drawFriend, newFace } from '../../kit/cast';
import { CollectibleSprites, collectiblePalette, drawGlints, drawRays } from '../../kit/collectibles';
import { inPlace, placeOf, type Place } from '../../kit/place';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { drawPowerToken } from '../../kit/token';
import { FIELD, GROUND_Y, HANG_Y, RIM_Y, STEP_MS, stepsToRim } from '../engine/game';
import type { GameConfig, GameEvent, GameState, Item, PowerKind } from '../engine/types';
import type { LookId } from '../looks';
import type { BasketTone, Palette } from './palette';

/** A fruit's half-height in the picture's own unit, and the trees' spacing across the field. */
const FRUIT_R = 0.42;
const TREE = { first: 1.7, every: 3.3 } as const;
/** How long a caught fruit takes to sink into the basket. */
const SINK_MS = 190;
/** Martinel's paws on the basket's rim: his own brown (kit/cast.ts; the cast's colours do not follow the theme). */
const PAW = '#aa572a';

/**
 * The Harvest's picture: the orchard to the screen's edges (the sky, the hills, the trees' crowns along the top, the
 * grass), and in the board's box the field, stretched to the box: a column of the field is as wide as the box allows
 * and a row as tall, so the same fall plays upright on a phone and wide on a desk. The crowns hold the fruit before it
 * drops, a shadow on the grass shows where each will land, and Martinel carries the basket. Flat shapes on darker
 * lips, as everything in Poiana; nothing is made while drawing. Each unit has its place (kit/place.ts): the green orchard, the
 * golden one of the late summer, the autumn storm; what falls and the basket look the same in all three.
 */
export class CatchRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  private look: LookId = 'wicker';
  /** A field unit across and down in pixels, and the unit the fruit, the friend and the basket's height are drawn by. */
  ux = 32;
  uy = 32;
  u = 32;
  /** The field's left edge and width in the box, the grass line, the basket's rim and its height. */
  x0 = 0;
  fw = 320;
  ground = 320;
  rim = 290;
  bh = 30;
  private readonly surface: Surface;
  private font = 'system-ui, sans-serif';
  private readonly sprites: CollectibleSprites;
  /** The fruit just caught, sinking into the basket and going along with it: `x` from the basket's middle. */
  private readonly sinking = Array.from({ length: 6 }, () => ({ on: false, x: 0, kind: 'apple' as Item['kind'], golden: false, at: 0 }));
  /** Where the basket was drawn last. */
  private bx = 0;
  private readonly sparks = new Particles(140);
  private readonly points = new ScorePops(6);
  private readonly shake = new Shake();
  private readonly face = newFace();
  private lastDraw = 0;
  /** When the basket last caught (it squashes), when Martinel last cheered or gasped, when the umbrella last saved him. */
  private catchAt = -1e9;
  private cheerAt = -1e9;
  private gaspAt = -1e9;
  private shieldAt = -1e9;
  /** The basket's width as drawn: it grows and shrinks to its real one. */
  private shownW = 0;

  /** The run whose place is drawn, that place, and the theme's palette as it is there. */
  private cfg: GameConfig | null = null;
  private place: Place = 1;
  private pal: Palette;

  constructor(canvas: HTMLCanvasElement, private theme: Palette) {
    const pal = this.pal = theme;
    this.surface = new Surface(canvas);
    this.sprites = new CollectibleSprites(collectiblePalette(pal, this.font));
  }

  /** The basket the child plays with (looks.ts). */
  setLook(look: LookId): void { this.look = look; }

  setPalette(pal: Palette, font: string): void {
    this.theme = pal;
    this.pal = inPlace(pal, this.place);
    this.font = font;
    this.sprites.setPalette(collectiblePalette(pal, font));
  }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    const sf = this.surface;
    sf.resize(width, height, dpr, bleed);
    this.sprites.setScale(sf.dpr);
    const { w, h } = sf;
    // on a tall screen the grass under the basket is the thumb's: a finger slides there without hiding the catch
    const foot = h > w * 1.25 ? clamp(h * 0.13, 40, 110) : clamp(h * 0.06, 10, 40);
    this.ground = h - foot;
    // the field takes the box's width up to a little wider than it is tall; a low, wide box gets a wider field still,
    // so the basket is never small under a finger (and a hair's room at the sides for the basket's rim)
    this.fw = Math.min(w - 8, Math.max(this.ground * 1.15, 620));
    this.x0 = (w - this.fw) / 2;
    this.ux = this.fw / FIELD.w;
    const tall = this.ground / GROUND_Y;
    this.u = Math.max(6, Math.min(this.ux, tall * 1.35, Math.sqrt(this.ux * tall)));
    this.bh = this.u * 0.9;
    this.rim = this.ground - this.bh;
    this.uy = this.rim / RIM_Y;
    this.shownW = 0;
  }

  /** A place across the box (CSS pixels from its left) in field units from the field's left. */
  fieldX(px: number): number { return (px - this.x0) / this.ux; }
  private sx(x: number): number { return this.x0 + x * this.ux; }
  /** A height of the field in pixels: to the basket's rim by the field's own scale, from there to the grass by the basket's height. */
  private sy(y: number): number { return y <= RIM_Y ? y * this.uy : this.rim + ((y - RIM_Y) / (GROUND_Y - RIM_Y)) * this.bh; }

  /** A new run: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.points.clear();
    for (const g of this.sinking) g.on = false;
    this.shake.clear();
    this.catchAt = this.cheerAt = this.gaspAt = this.shieldAt = -1e9;
    this.shownW = 0;
  }

  /** What a step reported, as sparks, numbers, a squash and a shake. */
  onEvents(events: readonly GameEvent[], now: number): void {
    const { u, pal } = this;
    for (const e of events) {
      if (e.type === 'spawn') {
        // a leaf or two shaken loose where the fruit shows
        this.sparks.burst(this.sx(e.x), this.sy(HANG_Y) + u * 0.3, pal.leaf.light, 2, u * 2, u * 0.08, { gravity: u * 9, life: 620, square: true });
      } else if (e.type === 'catch') {
        const x = this.sx(e.x);
        this.catchAt = now;
        let g = this.sinking[0]!;
        for (const o of this.sinking) { if (!o.on) { g = o; break; } if (o.at < g.at) g = o; }
        const reach = Math.max(0, this.shownW * 0.5 - FRUIT_R * u);
        g.on = true; g.x = clamp(x - this.bx, -reach, reach); g.kind = e.kind; g.golden = e.golden; g.at = now;
        this.sparks.burst(x, this.rim, e.golden ? pal.golden : pal.fruit[e.kind], e.golden ? 12 : 6, u * 5, u * 0.1, { angle: -Math.PI / 2, fan: 1.1, gravity: u * 14, life: 520 });
        const hot = e.golden || e.combo >= 6;
        this.points.add(x, this.rim - u * 1.1, e.points, hot ? pal.golden : pal.inkText, now, hot, u * 1.6);
        if (e.golden || (e.counted && e.combo % 5 === 0)) this.cheerAt = now;
      } else if (e.type === 'gift') {
        const x = this.sx(e.x);
        this.catchAt = now;
        this.cheerAt = now;
        this.sparks.burst(x, this.rim, pal.power[e.power].face, 12, u * 6, u * 0.11, { angle: -Math.PI / 2, fan: 1.4, life: 560 });
        this.sparks.burst(x, this.rim, pal.white, 5, u * 4, u * 0.08, { angle: -Math.PI / 2, fan: 1.4, life: 420 });
        this.points.add(x, this.rim - u * 1.1, e.points, pal.inkText, now, false, u * 1.6);
      } else if (e.type === 'rotten') {
        const x = this.sx(e.x);
        if (e.shielded) {
          this.shieldAt = now;
          this.sparks.burst(x, this.rim - u * 1.4, pal.umbrella.face, 10, u * 5, u * 0.11, { gravity: u * 10, life: 640, square: true });
        } else {
          this.gaspAt = now;
          this.catchAt = now;
          this.shake.kick(u * 0.28);
          this.sparks.burst(x, this.rim, pal.rotten, 9, u * 4.5, u * 0.11, { angle: -Math.PI / 2, fan: 1.3, gravity: u * 12, life: 560 });
        }
      } else if (e.type === 'miss') {
        this.gaspAt = now - 350;
        if (e.counted) this.shake.kick(u * 0.14);
        this.sparks.burst(this.sx(e.x), this.ground, pal.fruit[e.kind], 7, u * 3.5, u * 0.1, { angle: -Math.PI / 2, fan: 1.2, gravity: u * 18, life: 480, square: true });
      } else if (e.type === 'gone') {
        if (e.variant === 'rotten') this.sparks.burst(this.sx(e.x), this.ground, pal.rotten, 4, u * 2.5, u * 0.08, { angle: -Math.PI / 2, fan: 1.2, gravity: u * 16, life: 380, square: true });
      } else if (e.type === 'goal' || e.type === 'wave') {
        this.cheerAt = now;
      } else if (e.type === 'won') {
        this.cheerAt = now;
        const colors = pal.fruit;
        for (let i = 0; i < 6; i++) this.sparks.burst(this.sx(0.8 + i * 1.7), this.sy(3.2), i % 3 === 0 ? pal.golden : i % 3 === 1 ? colors.apple : pal.leaf.light, 7, u * 7, u * 0.12, { gravity: u * 14, life: 900, square: true });
      } else if (e.type === 'lost') {
        this.gaspAt = now;
      }
    }
  }

  draw(s: GameState, alpha: number, now: number): void {
    if (s.cfg !== this.cfg) {
      this.cfg = s.cfg;
      this.place = placeOf(s.cfg);
      this.pal = inPlace(this.theme, this.place);
    }
    const { surface: sf, pal, u } = this;
    const ctx = sf.begin();
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    this.sparks.reduced = this.reducedMotion;
    this.shake.reduced = this.reducedMotion;
    this.shake.step(dt);

    this.backdrop(ctx, s, now);

    ctx.save();
    ctx.translate(this.shake.x, this.shake.y);
    this.shadows(ctx, s, alpha);
    const bx = this.sx(lerp(s.basket.px, s.basket.x, alpha));
    // the basket's width comes to its real one over a moment
    const full = s.basket.w * this.ux;
    this.shownW = this.reducedMotion || this.shownW <= 0 ? full : this.shownW + (full - this.shownW) * Math.min(1, dt * 12);
    this.friend(ctx, s, bx, now);
    this.items(ctx, s, alpha, now);
    this.bx = bx;
    // a fruit just caught goes in behind the basket's front
    for (const g of this.sinking) {
      if (!g.on) continue;
      const t = (now - g.at) / SINK_MS;
      if (t >= 1) { g.on = false; continue; }
      const k = this.reducedMotion ? 0.4 : clamp01(t);
      const r = FRUIT_R * u * (g.golden ? 1.08 : 1) * (1 - 0.14 * k);
      this.sprites.draw(ctx, g.kind, g.golden ? 'golden' : 'plain', bx + g.x, this.rim - r * 0.5 + k * k * r * 1.4, r);
    }
    this.basket(ctx, s, bx, now);
    ctx.restore();

    this.sparks.draw(ctx, dt);
    this.points.draw(ctx, now, clamp(u * 0.5, 13, 26), this.font, pal.popEdge, this.reducedMotion, this.x0, this.x0 + this.fw);
  }

  /* ---------------- the orchard ---------------- */

  private backdrop(ctx: CanvasRenderingContext2D, s: GameState, now: number): void {
    const { surface: sf, pal, u, ux, uy, ground, place } = this;
    const time = this.reducedMotion ? 0 : now;
    sf.fill(pal.sky);

    // clouds that drift, each a few round shapes on a flat foot
    ctx.fillStyle = pal.cloud;
    const span = sf.fullW + u * 6;
    for (let i = 0; i < 3; i++) {
      const x = sf.left - u * 3 + ((noise(i + 11) * span + time * 0.004 * (1 + i * 0.4)) % span);
      const y = (3.3 + i * 1.7) * uy;
      const k = u * (0.9 - i * 0.14) * (place === 3 ? 1.5 : 1);
      ctx.beginPath();
      ctx.arc(x - k * 0.7, y, k * 0.42, 0, TAU);
      ctx.arc(x, y - k * 0.22, k * 0.6, 0, TAU);
      ctx.arc(x + k * 0.75, y, k * 0.46, 0, TAU);
      ctx.roundRect(x - k * 1.1, y - k * 0.04, k * 2.3, k * 0.46, k * 0.23);
      ctx.fill();
    }

    // far hills
    ctx.fillStyle = pal.hill;
    ctx.beginPath();
    const wide = Math.max(this.fw * 0.62, u * 5);
    for (let i = Math.floor((sf.left - this.x0) / wide) - 1, x = this.x0 + i * wide; x < sf.right + wide; i++, x += wide) {
      ctx.moveTo(x + wide * 0.75, ground);
      ctx.ellipse(x, ground, wide * 0.75, uy * (1.5 + noise(i + 40) * 1.3), 0, 0, Math.PI, true);
    }
    ctx.fill();
    if (place === 2) this.hayBales(ctx, wide);
    if (place === 3) this.blownLeaves(ctx, time / 1000);

    // the trees: a trunk under each crown, as far as the screen goes
    const first = Math.floor((sf.left - this.sx(TREE.first)) / (TREE.every * ux)) - 1;
    const last = Math.ceil((sf.right - this.sx(TREE.first)) / (TREE.every * ux)) + 1;
    const band = (HANG_Y - 0.35) * uy;
    // (pale, so a falling fruit is never lost against one; wider at the root)
    const tw = u * 0.34;
    const root = u * 0.62;
    const flare = Math.min(u * 2.2, (ground - band) * 0.4);
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? pal.trunk.light : pal.trunk.face;
      ctx.beginPath();
      for (let k = first; k <= last; k++) {
        const x = this.sx(TREE.first + TREE.every * k);
        if (pass) {
          // the bark's light side
          ctx.rect(x - tw * 0.62, band, tw * 0.5, ground - flare - band);
        } else {
          ctx.moveTo(x - tw, band);
          ctx.lineTo(x + tw, band);
          ctx.lineTo(x + tw, ground - flare);
          ctx.quadraticCurveTo(x + tw, ground - flare * 0.2, x + root * 1.5, ground);
          ctx.lineTo(x - root * 1.5, ground);
          ctx.quadraticCurveTo(x - tw, ground - flare * 0.2, x - tw, ground - flare);
          ctx.closePath();
        }
      }
      ctx.fill();
    }
    this.underTrees(ctx, first, last);
    // the crowns: one leafy band along the top, fuller over each trunk, on its darker lip
    const lip = Math.max(2, u * 0.13);
    const each = (TREE.every * ux) / 4;
    for (let pass = 0; pass < 2; pass++) {
      const dy = pass ? 0 : lip;
      ctx.fillStyle = pass ? pal.leaf.face : pal.leaf.edge;
      ctx.beginPath();
      ctx.rect(sf.left, sf.top, sf.fullW, band - sf.top + dy);
      for (let k = first; k <= last; k++) {
        const x = this.sx(TREE.first + TREE.every * k);
        for (let j = 0; j < 4; j++) {
          const cx = x + (j - 1.5) * each;
          const ry = uy * ((j === 1 || j === 2 ? 1.6 : 1.1) + noise(k * 4 + j) * 0.3);
          ctx.moveTo(cx + each * 0.72, band + dy);
          ctx.ellipse(cx, band + dy, each * 0.72, ry, 0, 0, TAU);
        }
      }
      ctx.fill();
    }
    // light on the leaves: each round of them has its lit side, and a few single leaves show
    ctx.fillStyle = pal.leaf.light;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    for (let k = first; k <= last; k++) {
      const x = this.sx(TREE.first + TREE.every * k);
      for (let j = 0; j < 4; j++) {
        const cx = x + (j - 1.5) * each - each * 0.08;
        const ry = uy * ((j === 1 || j === 2 ? 1.6 : 1.1) + noise(k * 4 + j) * 0.3) * 0.62;
        ctx.moveTo(cx + each * 0.46, band - uy * 0.12);
        ctx.ellipse(cx, band - uy * 0.12, each * 0.46, ry, 0, 0, TAU);
      }
    }
    ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    for (let k = first; k <= last; k++) {
      const x = this.sx(TREE.first + TREE.every * k);
      for (let j = 0; j < 3; j++) {
        const cx = x + (noise(k * 7 + j) - 0.5) * each * 3.2;
        const cy = band + uy * (0.1 + noise(k * 5 + j + 3) * 0.9);
        const l = u * 0.2;
        for (const way of [-1, 1]) {
          // a pair of pointed leaves from one stalk
          ctx.moveTo(cx, cy);
          ctx.quadraticCurveTo(cx + way * l * 0.4, cy - l * 0.9, cx + way * l * 1.5, cy - l * 0.35);
          ctx.quadraticCurveTo(cx + way * l * 0.9, cy + l * 0.5, cx, cy);
        }
      }
    }
    ctx.fill();
    ctx.globalAlpha = 1;

    // the grass, to the screen's bottom: a sunlit edge, tufts and a few flowers
    const top = ground - u * 0.32;
    ctx.fillStyle = pal.grass;
    ctx.fillRect(sf.left, top, sf.fullW, sf.bottom - top);
    ctx.fillStyle = pal.grassLight;
    ctx.fillRect(sf.left, top, sf.fullW, Math.max(2, u * 0.1));
    const gap = u * 1.15;
    const depth = sf.bottom - ground;
    ctx.fillStyle = pal.grassDark;
    ctx.beginPath();
    for (let i = Math.floor((sf.left - this.x0) / gap), x = this.x0 + i * gap; x < sf.right; i++, x += gap) {
      const tx = x + noise(i) * gap * 0.7;
      const ty = ground + u * 0.3 + noise(i + 90) * Math.max(0, depth - u * 0.5);
      const t = u * 0.13;
      ctx.moveTo(tx - t * 1.6, ty); ctx.lineTo(tx - t * 0.9, ty - t * 1.7); ctx.lineTo(tx - t * 0.3, ty);
      ctx.lineTo(tx + t * 0.2, ty - t * 2.3); ctx.lineTo(tx + t * 0.8, ty); ctx.lineTo(tx + t * 1.3, ty - t * 1.5); ctx.lineTo(tx + t * 1.8, ty);
    }
    ctx.fill();
    if (depth > u * 1.2) {
      for (let i = Math.floor((sf.left - this.x0) / (gap * 2.3)), x = this.x0 + i * gap * 2.3; x < sf.right; i++, x += gap * 2.3) {
        const fx = x + noise(i + 200) * gap * 1.6;
        const fy = ground + u * 0.7 + noise(i + 300) * (depth - u * 1.1);
        ctx.fillStyle = pal.flowers[((i % 3) + 3) % 3]!;
        ctx.beginPath();
        for (let p = 0; p < 5; p++) {
          const px = fx + Math.cos(p * 1.257) * u * 0.1;
          const py = fy + Math.sin(p * 1.257) * u * 0.1;
          ctx.moveTo(px + u * 0.075, py); ctx.arc(px, py, u * 0.075, 0, TAU);
        }
        ctx.fill();
        ctx.fillStyle = pal.golden;
        ctx.beginPath(); ctx.arc(fx, fy, u * 0.055, 0, TAU); ctx.fill();
      }
    }

    // the wind: a few strokes that run its way, each with a small arrow's head (they stand still under reduced motion)
    const blow = clamp01(Math.abs(s.wind) / 0.5);
    if (blow > 0.05) {
      const dir = s.wind > 0 ? 1 : -1;
      ctx.strokeStyle = pal.wind;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(2, u * 0.07);
      ctx.globalAlpha = 0.6 * blow;
      ctx.beginPath();
      const run = this.fw + u * 4;
      for (let i = 0; i < 5; i++) {
        const along = (noise(i + 60) + (time / 1000) * (0.16 + i * 0.03)) % 1;
        const x = this.x0 - u * 2 + (dir > 0 ? along : 1 - along) * run;
        const y = (3 + i * 1.45) * uy;
        const len = u * (0.9 + noise(i + 70) * 0.7);
        ctx.moveTo(x - dir * len, y);
        ctx.lineTo(x, y);
        ctx.moveTo(x - dir * u * 0.22, y - u * 0.17);
        ctx.lineTo(x, y);
        ctx.lineTo(x - dir * u * 0.22, y + u * 0.17);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  /** Round bales of hay on the hills, pale and far away. */
  private hayBales(ctx: CanvasRenderingContext2D, wide: number): void {
    const { surface: sf, pal, u, uy, ground } = this;
    const r = u * 0.52;
    for (let pass = 0; pass < 3; pass++) {
      ctx.fillStyle = pass === 1 ? pal.hay.light : pal.hay.face;
      ctx.beginPath();
      for (let i = Math.floor((sf.left - this.x0) / wide) - 1, x = this.x0 + i * wide; x < sf.right + wide; i++, x += wide) {
        const cx = x + wide * (noise(i + 41) * 0.1 - 0.38);
        const cy = ground - uy * (1.5 + noise(i + 40) * 1.3) * 0.72;
        if (!pass) { ctx.roundRect(cx - r * 0.4, cy - r, r * 2, r * 2, r); continue; }
        // its round end, and the turns of the straw on it
        const d = pass === 1 ? r : r * 0.3;
        ctx.moveTo(cx + d * 0.9, cy);
        ctx.ellipse(cx, cy, d * 0.9, d, 0, 0, TAU);
      }
      ctx.fill();
    }
  }

  /** What stands by the trunks: a nesting box and bushes in flower in the spring, hives and a ladder in the late summer, heaps of leaves in the autumn. */
  private underTrees(ctx: CanvasRenderingContext2D, first: number, last: number): void {
    const { pal, u, ux, uy, ground } = this;
    for (let k = first; k <= last; k++) {
      const x = this.sx(TREE.first + TREE.every * k);
      if (this.place === 1 && k % 2) {
        // a nesting box on the trunk: its roof, its door and the perch
        const w = u * 0.86;
        const y = ground - Math.min(ground - uy * 5.2, u * 4.6);
        ctx.fillStyle = pal.hay.face;
        ctx.beginPath(); ctx.roundRect(x - w * 0.42, y, w * 0.84, w, w * 0.08); ctx.fill();
        ctx.fillStyle = pal.trunk.edge;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.62, y + w * 0.1); ctx.lineTo(x, y - w * 0.42); ctx.lineTo(x + w * 0.62, y + w * 0.1); ctx.closePath();
        ctx.moveTo(x + w * 0.19, y + w * 0.44); ctx.arc(x, y + w * 0.44, w * 0.19, 0, TAU);
        ctx.roundRect(x - w * 0.05, y + w * 0.74, w * 0.1, w * 0.12, w * 0.04);
        ctx.fill();
      } else if (this.place === 1) {
        // a bush with a few blossoms
        const bx = x + Math.min(ux * 1.1, u * 1.75);
        ctx.fillStyle = pal.bush;
        ctx.beginPath();
        ctx.ellipse(bx - u * 0.55, ground, u * 0.62, u * 0.72, 0, Math.PI, 0);
        ctx.ellipse(bx + u * 0.6, ground, u * 0.6, u * 0.62, 0, Math.PI, 0);
        ctx.ellipse(bx, ground, u * 0.72, u * 1.12, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = pal.flowers[0]!;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const px = bx + (-0.72 + i * 0.36) * u;
          const py = ground - u * (0.42 + noise(k * 3 + i + 9) * 0.36 + (i === 2 ? 0.25 : 0));
          ctx.moveTo(px + u * 0.075, py); ctx.arc(px, py, u * 0.075, 0, TAU);
        }
        ctx.fill();
      } else if (this.place === 3) {
        ctx.fillStyle = pal.blown;
        ctx.beginPath();
        ctx.ellipse(x + u * 0.7, ground, u * (0.9 + noise(k + 5) * 0.4), u * 0.55, 0, Math.PI, 0);
        ctx.ellipse(x - u * 0.6, ground, u * 0.7, u * 0.42, 0, Math.PI, 0);
        ctx.fill();
      } else if (k % 2) {
        // a ladder against the tree: its two rails and its rungs in one stroke
        const foot = x + Math.min(ux * 1.05, u * 2);
        const head = x + u * 0.15;
        const tall = Math.min(ground - uy * 4.4, u * 6);
        ctx.strokeStyle = pal.trunk.edge;
        ctx.lineWidth = Math.max(2, u * 0.12);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const side of [-0.3, 0.3]) { ctx.moveTo(foot + side * u, ground); ctx.lineTo(head + side * u * 0.75, ground - tall); }
        const rungs = Math.round(tall / (u * 0.75));
        for (let i = 1; i < rungs; i++) {
          const at = i / rungs;
          const rx = lerp(foot, head, at);
          const half = u * lerp(0.3, 0.225, at);
          ctx.moveTo(rx - half, ground - tall * at); ctx.lineTo(rx + half, ground - tall * at);
        }
        ctx.stroke();
      } else {
        // a straw hive on its bench: four rings, narrower to the top, and its door
        const hx = x + Math.min(ux * 1.1, u * 1.7);
        const ring = u * 0.34;
        const seat = ground - u * 0.72;
        ctx.fillStyle = pal.trunk.edge;
        ctx.beginPath();
        ctx.roundRect(hx - u * 0.85, seat, u * 1.7, u * 0.16, u * 0.05);
        ctx.rect(hx - u * 0.62, seat, u * 0.14, u * 0.72);
        ctx.rect(hx + u * 0.48, seat, u * 0.14, u * 0.72);
        ctx.fill();
        for (let i = 0; i < 4; i++) {
          const half = u * (0.7 - i * i * 0.05);
          ctx.fillStyle = i % 2 ? pal.hay.light : pal.hay.face;
          ctx.beginPath(); ctx.roundRect(hx - half, seat - ring * (i + 1), half * 2, ring + 1, ring * 0.45); ctx.fill();
        }
        ctx.fillStyle = pal.trunk.edge;
        ctx.beginPath(); ctx.arc(hx, seat - ring * 0.45, u * 0.13, 0, TAU); ctx.fill();
      }
    }
  }

  /** A few small leaves the storm carries by, far behind the trees (still with reduced motion). */
  private blownLeaves(ctx: CanvasRenderingContext2D, t: number): void {
    const { surface: sf, pal, u, uy } = this;
    const span = sf.fullW + u * 2;
    ctx.fillStyle = pal.blown;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const x = sf.left - u + ((noise(i + 120) * span + t * u * (1.1 + (i % 3) * 0.3)) % span);
      const y = (2.8 + noise(i + 130) * 5.5 + Math.sin(t * 1.3 + i) * 0.25) * uy;
      const a = noise(i + 140) * TAU + t * 1.4;
      const dx = Math.cos(a) * u * 0.16;
      const dy = Math.sin(a) * u * 0.16;
      ctx.moveTo(x - dx, y - dy);
      ctx.quadraticCurveTo(x - dy, y + dx, x + dx, y + dy);
      ctx.quadraticCurveTo(x + dy, y - dx, x - dx, y - dy);
    }
    ctx.fill();
  }

  /* ---------------- what falls ---------------- */

  /** Where each thing will land, on the grass: a small faint shadow at first, larger and darker as the thing comes down. */
  private shadows(ctx: CanvasRenderingContext2D, s: GameState, alpha: number): void {
    const { u, pal } = this;
    const y = this.ground + u * 0.1;
    for (const it of s.items) {
      const iy = lerp(it.py, it.y, alpha);
      if (iy > RIM_Y + 0.2) continue;
      const lx = clamp(lerp(it.px, it.x, alpha) + (s.wind * Math.max(0, RIM_Y - iy)) / it.speed, 0.5, FIELD.w - 0.5);
      const near = clamp01((iy - HANG_Y) / (RIM_Y - HANG_Y));
      const rx = FRUIT_R * u * (0.62 + 0.6 * near);
      ctx.fillStyle = it.variant === 'rotten' ? pal.rottenShade : pal.shade;
      ctx.globalAlpha = 0.24 + 0.3 * near;
      ctx.beginPath(); ctx.ellipse(this.sx(lx), y, rx, rx * 0.32, 0, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private items(ctx: CanvasRenderingContext2D, s: GameState, alpha: number, now: number): void {
    const { u, pal } = this;
    const still = this.reducedMotion;
    const whole = Math.max(1, s.cfg.rules.hang * 60);
    for (const it of s.items) {
      const x = this.sx(lerp(it.px, it.x, alpha));
      const y = this.sy(lerp(it.py, it.y, alpha));
      const golden = it.variant === 'golden';
      const r = FRUIT_R * u * (golden ? 1.08 : 1);
      ctx.save();
      if (it.hang > 0) {
        // it pops out among the leaves and wobbles on its stalk, harder as the drop nears
        const shown = clamp01(((whole - it.hang) * STEP_MS) / 180);
        const k = still ? 1 : easeOutBack(shown);
        ctx.translate(x, y - r);
        if (!still) ctx.rotate(Math.sin(now / 75 + it.id * 2.1) * (0.07 + 0.2 * (1 - it.hang / whole)));
        ctx.scale(k, k);
        ctx.translate(0, r);
      } else {
        ctx.translate(x, y);
        if (!still) ctx.rotate(Math.sin(now / 260 + it.id * 1.7) * 0.14);
      }
      if (it.power) this.token(ctx, it.power, r * 0.95);
      else {
        if (golden) drawRays(ctx, 0, 0, r, now, still, pal.golden);
        this.sprites.draw(ctx, it.kind, it.variant === 'rotten' ? 'poison' : it.variant, 0, 0, r);
        if (golden) drawGlints(ctx, 0, 0, r, now, it.id, still, pal.white);
      }
      ctx.restore();
    }
  }

  /** A gift: a round token in its power's colour with a white sign (the kit's for the magnet and the clock, its own for the others). */
  private token(ctx: CanvasRenderingContext2D, power: PowerKind, r: number): void {
    const { pal } = this;
    const t = pal.power[power];
    if (power === 'magnet' || power === 'slow') { drawPowerToken(ctx, r, power, t.face, pal.white, this.font); return; }
    disc(ctx, 0, 0, r, t.face, t.edge, Math.max(1, r * 0.14), t.light);
    ctx.fillStyle = pal.white;
    ctx.strokeStyle = pal.white;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, r * 0.2);
    ctx.beginPath();
    if (power === 'wide') {
      // a line with an arrow's head at each end: wider
      ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.55, 0);
      ctx.moveTo(-r * 0.3, -r * 0.26); ctx.lineTo(-r * 0.56, 0); ctx.lineTo(-r * 0.3, r * 0.26);
      ctx.moveTo(r * 0.3, -r * 0.26); ctx.lineTo(r * 0.56, 0); ctx.lineTo(r * 0.3, r * 0.26);
      ctx.stroke();
    } else {
      // an umbrella: its dome and its stick
      ctx.arc(0, -r * 0.05, r * 0.56, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.05); ctx.lineTo(0, r * 0.42);
      ctx.arc(r * 0.13, r * 0.42, r * 0.13, Math.PI, 0, true);
      ctx.stroke();
    }
  }

  /* ---------------- Martinel and the basket ---------------- */

  private friend(ctx: CanvasRenderingContext2D, s: GameState, bx: number, now: number): void {
    const { u, pal, face } = this;
    const still = this.reducedMotion;
    const fu = u * 0.85;
    const cheer = clamp01(1 - (now - this.cheerAt) / 800);
    const gasp = now - this.gaspAt < 900 && now >= this.gaspAt;
    const hop = still ? 0 : Math.abs(Math.sin(cheer * Math.PI * 2)) * cheer;
    const cy = this.rim - fu * 0.72 - hop * fu * 0.35;

    // he watches the thing that will land next
    let next: Item | null = null;
    let soonest = Infinity;
    for (const it of s.items) {
      if (it.y > RIM_Y) continue;
      const t = stepsToRim(it);
      if (t < soonest) { soonest = t; next = it; }
    }
    face.blink = blinkAt(now);
    face.mood = gasp ? 2 : cheer > 0 || s.status === 'won' ? 1 : s.status === 'lost' ? -1 : 0.35;
    face.lookX = next ? clamp((this.sx(next.x) - bx) / (u * 3), -1, 1) : 0;
    face.lookY = next ? clamp((this.sy(next.y) - cy) / (u * 5), -1, 0.2) : 0;
    face.stretch = 1 + hop * 0.08;

    // the leaf umbrella over his head while it holds, and for a blink after it has saved him
    const saved = clamp01(1 - (now - this.shieldAt) / 260);
    if (s.shield > 0 || saved > 0) {
      const top = cy - fu * 1.55;
      const r = fu * 1.5;
      const lip = Math.max(2, fu * 0.12);
      ctx.globalAlpha = s.shield > 0 ? 1 : saved;
      ctx.strokeStyle = pal.stick;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, fu * 0.13);
      ctx.beginPath(); ctx.moveTo(bx + fu * 1.02, top); ctx.lineTo(bx + fu * 1.02, this.rim - fu * 0.2); ctx.stroke();
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? pal.umbrella.face : pal.umbrella.edge;
        ctx.beginPath();
        ctx.ellipse(bx, top + (pass ? 0 : lip), r, r * 0.62, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
      }
      // the leaf's ribs
      ctx.strokeStyle = pal.umbrella.light;
      ctx.lineWidth = Math.max(1.5, fu * 0.08);
      ctx.beginPath();
      ctx.moveTo(bx, top - r * 0.56); ctx.lineTo(bx, top - lip * 0.4);
      ctx.moveTo(bx - r * 0.5, top - r * 0.4); ctx.lineTo(bx - r * 0.36, top - lip * 0.4);
      ctx.moveTo(bx + r * 0.5, top - r * 0.4); ctx.lineTo(bx + r * 0.36, top - lip * 0.4);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    drawFriend(ctx, 'martinel', bx, cy, fu, face, still ? 0 : now);
  }

  private basket(ctx: CanvasRenderingContext2D, s: GameState, bx: number, now: number): void {
    const { u, pal, bh } = this;
    const t: BasketTone = pal.looks[this.look];
    const w = this.shownW;
    const squash = this.reducedMotion ? 0 : clamp01(1 - (now - this.catchAt) / 170);
    const lip = Math.max(2, u * 0.11);
    const rimH = Math.max(5, u * 0.24);
    const r = FRUIT_R * u * 0.82;

    // the magnet's pull: two arcs over the basket
    if (s.power.magnet > 0) {
      ctx.strokeStyle = pal.power.magnet.face;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, u * 0.08);
      const beat = this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now / 170);
      for (let i = 0; i < 2; i++) {
        ctx.globalAlpha = 0.22 + 0.3 * (i ? 1 - beat : beat);
        ctx.beginPath(); ctx.ellipse(bx, this.rim, w * (0.62 + i * 0.22), u * (1.5 + i * 0.6), 0, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.save();
    ctx.translate(bx, this.ground);
    ctx.scale(1 + squash * 0.07, 1 - squash * 0.14);

    // what has been gathered shows over the rim, more of it as the basket fills
    const kinds = s.cfg.rules.kinds;
    const wanted = s.cfg.goal?.type === 'kind' ? s.cfg.goal.kind : undefined;
    const n = Math.min(Math.max(1, Math.floor((w - r) / (r * 1.5))), Math.ceil(s.caught / 2), 7);
    for (let i = 0; i < n; i++) {
      this.sprites.draw(ctx, wanted ?? kinds[i % kinds.length] ?? 'apple', 'plain', (i - (n - 1) / 2) * r * 1.5, -bh + r * (0.55 - (i % 2) * 0.2), r);
    }

    // the body, narrower at its foot, on its lip
    const foot = w * 0.4;
    const round = Math.min(bh * 0.3, foot * 0.5);
    for (let pass = 0; pass < 2; pass++) {
      const dy = pass ? -lip : 0;
      ctx.fillStyle = pass ? t.face : t.edge;
      ctx.beginPath();
      ctx.moveTo(-w / 2, -bh);
      ctx.lineTo(w / 2, -bh);
      ctx.lineTo(foot, dy - round);
      ctx.quadraticCurveTo(foot, dy, foot - round, dy);
      ctx.lineTo(-foot + round, dy);
      ctx.quadraticCurveTo(-foot, dy, -foot, dy - round);
      ctx.closePath();
      ctx.fill();
    }
    const mid = -lip - (bh - lip) * 0.46;
    if (this.look === 'flowers') {
      for (let i = -1; i <= 1; i++) {
        const fx = i * w * 0.24;
        ctx.fillStyle = t.mark;
        ctx.beginPath();
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * TAU - Math.PI / 2;
          const px = fx + Math.cos(a) * bh * 0.13;
          const py = mid + Math.sin(a) * bh * 0.13;
          ctx.moveTo(px + bh * 0.1, py);
          ctx.arc(px, py, bh * 0.1, 0, TAU);
        }
        ctx.fill();
        ctx.fillStyle = pal.golden;
        ctx.beginPath(); ctx.arc(fx, mid, bh * 0.08, 0, TAU); ctx.fill();
      }
    } else if (this.look === 'gold') {
      ctx.fillStyle = t.mark;
      ctx.beginPath(); starPath(ctx, 0, mid, bh * 0.26); ctx.fill();
    } else if (this.look === 'bucket') {
      ctx.fillStyle = t.mark;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(-w * 0.445, mid - bh * 0.07, w * 0.89, bh * 0.14);
      ctx.globalAlpha = 1;
    } else {
      // the weave: two bands across and the stakes between them
      ctx.strokeStyle = t.mark;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.5, u * 0.05);
      ctx.beginPath();
      ctx.moveTo(-w * 0.455, mid - bh * 0.14); ctx.lineTo(w * 0.455, mid - bh * 0.14);
      ctx.moveTo(-w * 0.43, mid + bh * 0.16); ctx.lineTo(w * 0.43, mid + bh * 0.16);
      const stakes = Math.max(3, Math.round(w / (u * 0.5)));
      for (let i = 1; i < stakes; i++) {
        const px = (i / stakes - 0.5) * w * 0.86;
        ctx.moveTo(px, mid - bh * 0.14); ctx.lineTo(px * 0.97, mid + bh * 0.16);
      }
      ctx.stroke();
    }
    // the rim, and Martinel's paws on it
    slab(ctx, -w / 2 - u * 0.07, -bh - rimH * 0.45, w + u * 0.14, rimH, rimH / 2, t.rim.face, t.rim.edge, Math.max(1.5, rimH * 0.28));
    ctx.fillStyle = t.rim.light;
    ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.roundRect(-w * 0.4, -bh - rimH * 0.28, w * 0.34, Math.max(1.5, rimH * 0.22), rimH * 0.11); ctx.fill();
    ctx.globalAlpha = 1;
    const paw = Math.min(u * 0.85 * 0.84, w / 2 - u * 0.2);
    ctx.fillStyle = PAW;
    ctx.beginPath();
    ctx.ellipse(-paw, -bh - rimH * 0.2, u * 0.21, u * 0.16, 0, 0, TAU);
    ctx.moveTo(paw + u * 0.21, -bh - rimH * 0.2);
    ctx.ellipse(paw, -bh - rimH * 0.2, u * 0.21, u * 0.16, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}
