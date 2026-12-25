import { Particles, ScorePops, Shake, Surface, TAU, clamp, easeInOut } from '../../kit/canvas';
import type { Bleed } from '../../kit/run';
import type { StageRenderer } from '../../kit/session';
import { bossMove } from '../engine/boss';
import { beamShot, type PartId, type PilotId, type RocketId } from '../engine/data';
import { FIELD, MIRROR, ROCKET } from '../engine/game';
import { FUSE, LANE_KIND } from '../engine/world';
import type { CloudKind, Enemy, GameEvent, GameState, GiftKind, HazardKind } from '../engine/types';
import type { PaintId } from '../looks';
import { artVersion, drawChute, drawCloud, drawGift, drawHazard, drawRocket, drop, wantParts, type Mood } from './art';
import type * as BossArt from './bossArt';
import { drawBackdrop, wantFarSkies, type Box, type Life } from './backdrop';
import type { Palette } from './palette';

type Ctx = CanvasRenderingContext2D;
const BOX: Box = { l: 0, t: 0, r: 1, b: 1 };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const isBossWave = (w: { type: string }): boolean => w.type === 'boss';
/** A field on its side begins this far under the bar, in pixels: the bar's fade lies over its first lane there. */
const UNDER_BAR = 10;
/** A field unit under this many pixels is small (a rocket of about 30 px): on larger screens the field always stands upright, the rocket below and the clouds above. */
const SMALL = 30;
const BACK_KEY = ['streak-back-0', 'streak-back-1', 'streak-back-2', 'streak-back-3'] as const;
const SHOT_KEY = { sun: 's-sun', spark: 's-spark', bubble: 's-bubble', firefly: 's-firefly', ribbon: 's-ribbon' } as const;

/**
 * Sky Guardians' picture (D-200): the sky to the screen's edges, and over it one field of 10 by 16 fitted into the
 * board's box. In a low, wide box (a phone held sideways) the field lies on its side (`turned`): the rocket flies to the right and
 * the clouds come from there, so on a phone held sideways everything is half as large again as an upright field would
 * be. The turn is the picture's alone: the engine, its stages and its bot know one field. What has a face or writing
 * stays upright (`tilt`); what points at the rocket or trails behind turns with the field. Every cloud, gift, rocket and falling thing is drawn once into a small picture of its own and stamped
 * from there (where the browser gives no second canvas, as in the tests, it is drawn directly). Nothing is made while
 * drawing; places between two steps are blended with `alpha`.
 */
export class GuardiansRenderer implements StageRenderer<Palette> {
  reducedMotion = false;
  /** A field unit in pixels, and the field's top left corner in the box. */
  unit = 32;
  private x0 = 0;
  private y0 = 0;
  /** The field lies on its side, and the turn that sets a small picture upright in it. */
  turned = false;
  private tilt = 0;
  readonly surface: Surface;
  private font = 'system-ui, sans-serif';
  private readonly sparks = new Particles(180);
  private readonly pops = new ScorePops(8);
  private readonly shake = new Shake();
  private lastDraw = 0;
  private time = 0;
  private flashAt = -1e9;
  private flashX = 0;
  private flashY = 0;
  private endAt = -1e9;
  private paint: PaintId = 'sun';
  private rocket: RocketId = 'scanteia';
  private pilot: PilotId = 'sori';
  private rocketKey = '';
  /** The same rocket nose up, its pilot upright: how it hangs from its parachute. */
  private homeKey = '';
  private pHome = false;
  /** The small pictures, by name (null: this browser gives no second canvas, so the thing is drawn directly). */
  private readonly cache = new Map<string, HTMLCanvasElement | null>();
  private dpr = 1;
  private keyW = 0;
  private sideW = 0;
  private bossArt: typeof BossArt | null = null;
  /** A big cloud on its way or here, as the sky has it; its name, and when it was announced. */
  private readonly omen: BossArt.Omen = { dusk: 0, since: -1, glad: -1, x: 0, y: 0, time: 0 };
  private bossName = '';
  private nameAt = -1e9;
  private gladAt = -1e9;
  /** Where across the field the big cloud was made glad: the rocket flies home past it, not over its face. */
  private gladX = 0;
  /** Something has just passed close by the rocket, and on which side: it leans away from it. */
  private nearAt = -1e9;
  private nearBy = 1;
  /** Told of a near miss, for its sound. */
  onDodge: (() => void) | null = null;
  private parts: Record<PartId, number> | undefined;
  /** A big cloud's hands: 0 at its sides, 1 lifted, under 0 on its belly; and when it was first in its place. */
  private lift = 0;
  private bossIn = -1e9;
  private bossSeen = -1;
  /** Which of the twelve is, or was last, in the sky: a glad one keeps its own looks while it floats away. */
  private bossLook = -1;
  private bumpAt = -1e9;
  private waveAt = -1e9;
  private readonly life: Life = { x: 0, y: 0, joy: 0, gasp: false, still: false, done: 0, grows: false, pilot: 'sori', side: 0 };
  private fireAt = -1e9;
  private partyAt = -1e9;
  private party = 0;
  private partyX = 0;
  private partyY = 0;
  private bossAsked = false;
  private bossDue = false;
  private farAsked = false;
  private artSeen = artVersion;
  private seenCfg: GameState['cfg'] | null = null;
  private keyH = 0;
  private canCache = true;
  private dash: number[] = [2, 8];
  private readonly none: number[] = [];
  // what the picture being made is of (set before `stamp`, read by the painters below)
  private pKind: CloudKind = 'pouter';
  private pMood: Mood = 0;
  private pBoss = 0;
  private pTurn = 0;
  private pR = 10;
  private pHaz: HazardKind = 'hail';
  private pGift: GiftKind = 'sun';
  private readonly cloudKeys = new Map<CloudKind, string[]>();

  constructor(canvas: HTMLCanvasElement, private pal: Palette) {
    this.surface = new Surface(canvas);
    this.name();
    wantParts();
  }

  /** The rocket's paint (looks.ts), the rocket and its pilot (the camp). */
  setLook(paint: PaintId): void { this.paint = paint; this.name(); }
  setCrew(rocket: RocketId, pilot: PilotId, parts?: Record<PartId, number>): void { this.rocket = rocket; this.pilot = pilot; this.parts = parts; this.name(); }
  private name(): void { this.rocketKey = `rocket-${this.rocket}-${this.paint}-${this.pilot}-${this.parts ? Object.values(this.parts).join('') : ''}`; this.homeKey = `${this.rocketKey}-home`; }

  setPalette(pal: Palette, font: string): void { this.pal = pal; this.font = font; this.cache.clear(); }

  /**
   * Room kept clear in the box's lower right corner for a key that lies over the picture (the sun flash on a touch
   * screen): where the field would reach under it, the field ends above it instead, so the rocket never flies under
   * a thumb's key. On a wide screen the key stands beside the field and nothing changes. `side`: the room that a field
   * on its side leaves free on the right, where the key and the pills of a low screen stand.
   */
  setKeyRoom(width: number, height: number, side = width): void {
    if (width === this.keyW && height === this.keyH && side === this.sideW) return;
    this.keyW = width;
    this.keyH = height;
    this.sideW = side;
    this.layout();
  }

  resize(width: number, height: number, dpr: number, bleed?: Bleed): void {
    this.surface.resize(width, height, dpr, bleed);
    if (dpr !== this.dpr) this.cache.clear();
    this.dpr = dpr;
    this.layout();
  }

  private layout(): void {
    const sf = this.surface;
    let unit = Math.max(6, Math.min(sf.w / FIELD.w, sf.h / FIELD.h));
    let room = 0;
    if (this.keyW > 0 && (sf.w + FIELD.w * unit) / 2 > sf.w - this.keyW) {
      room = this.keyH;
      unit = Math.max(6, Math.min(sf.w / FIELD.w, (sf.h - room) / FIELD.h));
    }
    // on its side only where an upright field would be small, and when that makes everything clearly larger (and it does not turn back and forth at the border)
    const across = Math.max(6, Math.min((sf.w - this.sideW) / FIELD.h, (sf.h - UNDER_BAR) / FIELD.w));
    const turned = unit < SMALL * (this.turned ? 1.06 : 1) && across > unit * (this.turned ? 0.95 : 1.12);
    if (turned) unit = across;
    if (unit !== this.unit || turned !== this.turned) this.cache.clear();
    this.unit = unit;
    this.turned = turned;
    this.tilt = turned ? -Math.PI / 2 : 0;
    this.x0 = turned ? Math.max(0, (sf.w - this.sideW - FIELD.h * unit) / 2) : (sf.w - FIELD.w * unit) / 2;
    this.y0 = Math.max(0, (sf.h + (turned ? UNDER_BAR - FIELD.w * unit : -room - FIELD.h * unit)) / 2);
    this.dash = [unit * 0.02, unit * 0.34];
  }

  /** A place of the box (CSS pixels from its corner) in field units. */
  fieldX(px: number, py: number): number { return (this.turned ? py - this.y0 : px - this.x0) / this.unit; }
  fieldY(px: number, py: number): number { return this.turned ? FIELD.h - (px - this.x0) / this.unit : (py - this.y0) / this.unit; }
  /** A slide of a finger (pixels) in field units. */
  slideX(dx: number, dy: number): number { return (this.turned ? dy : dx) / this.unit; }
  slideY(dx: number, dy: number): number { return (this.turned ? -dx : dy) / this.unit; }
  /** A place of the field in the box, in pixels: across and down the screen. */
  X(fx: number, fy: number): number { return this.x0 + (this.turned ? FIELD.h - fy : fx) * this.unit; }
  Y(fx: number, fy: number): number { return this.y0 + (this.turned ? fx : fy) * this.unit; }

  /** A new run: nothing of the last one stays on the picture. */
  reset(): void {
    this.sparks.clear();
    this.pops.clear();
    this.shake.clear();
    this.flashAt = this.endAt = this.bossIn = this.bumpAt = this.waveAt = this.fireAt = this.nameAt = this.gladAt = this.nearAt = -1e9; this.life.done = this.omen.dusk = 0;
    this.lift = 0; this.bossSeen = this.bossLook = -1; this.party = 0;
  }

  /** A big cloud is coming: its name stands large over the sky for a moment. False while its picture is still on its way. */
  announce(name: string, now: number): boolean { this.bossName = name; this.nameAt = now; return !!this.bossArt; }

  /** What a step reported, as sparks, numbers and a small shake. */
  onEvents(events: readonly GameEvent[], now: number): void {
    const { unit: u, pal, sparks } = this;
    for (const e of events) {
      const x = 'x' in e ? this.X(e.x, e.y) : 0;
      const y = 'x' in e ? this.Y(e.x, e.y) : 0;
      switch (e.type) {
        case 'fire': this.fireAt = now; break;
        case 'hit': sparks.burst(x, y, pal.beam.sun.light, 2, u * 3, u * 0.07, { life: 220 }); break;
        case 'block': sparks.burst(x, y, e.how === 'ice' ? pal.hazard.flake.face : pal.white, 3, u * 3.5, u * 0.08, { life: 260, angle: Math.PI / 2 - this.tilt, fan: 1.2 }); break;
        case 'cheer': {
          const big = e.kind === 'boss';
          sparks.burst(x, y, pal.white, big ? 26 : 8, u * (big ? 8 : 4.5), u * (big ? 0.2 : 0.14), { life: big ? 900 : 480 });
          if (e.combo > 3) sparks.burst(x, y, pal.gold.face, 4, u * 4, u * 0.1, { life: 420 });
          this.pops.add(x, y - u * 0.3, e.points, e.combo > 3 ? pal.gold.face : pal.white, now, big || e.combo % 4 === 0);
          break;
        }
        case 'pick': {
          const color = e.kind === 'drop' ? pal.drop.face : e.kind in pal.beam ? pal.beam[e.kind as 'sun'].face : pal.gift[e.kind as 'shield'];
          sparks.burst(x, y, color, e.kind === 'drop' ? 3 : 10, u * 4, u * 0.11, { life: 380, angle: -Math.PI / 2, fan: 1.6 });
          if (e.kind !== 'drop') this.pops.add(x, y - u * 0.5, e.points, pal.white, now, false);
          break;
        }
        case 'bump':
          // a shield bubble pops
          sparks.burst(x, y, pal.beam.bubble.face, 14, u * 6, u * 0.13, { life: 520 });
          this.shake.kick(u * 0.28);
          this.bumpAt = now;
          break;
        case 'noflash': sparks.burst(x, y - u * 0.5, pal.gold.face, 4, u * 2.2, u * 0.08, { life: 320 }); break;
        case 'flash': this.flashAt = now; this.flashX = x; this.flashY = y; break;
        case 'bossDown':
          for (let i = 0; i < 6; i++) sparks.burst(x, y, pal.rainbow[i]!, 8, u * 9, u * 0.16, { life: 1100, gravity: u * 6, square: true });
          this.shake.kick(u * 0.2);
          // (and three more handfuls of stars as it floats away)
          this.party = this.reducedMotion ? 0 : 3; this.partyAt = now + 260; this.partyX = x; this.partyY = y; this.gladAt = now; this.gladX = e.x;
          break;
        case 'haz':
          // a puffball bursts: a puff of it is seen
          if (e.kind === 'puff') sparks.burst(x, y, pal.hazard.puff.light, 8, u * 4, u * 0.13, { life: 360 });
          break;
        case 'wave': this.waveAt = now; break;
        case 'phase': this.shake.kick(u * 0.14); break;
        case 'won': case 'lost': this.endAt = now; break;
        default:
      }
    }
  }

  /* ---------------- the small pictures ---------------- */

  private stamp(ctx: Ctx, key: string, x: number, y: number, half: number, paint: (c: Ctx) => void, sx = 1, sy = 1, turn = 0): void {
    let c = this.cache.get(key);
    if (c === undefined) {
      c = null;
      if (this.canCache && typeof document !== 'undefined') {
        try {
          const cv = document.createElement('canvas');
          cv.width = cv.height = Math.max(2, Math.ceil(half * 2 * this.dpr));
          const g = cv.getContext('2d');
          if (g) { g.scale(this.dpr, this.dpr); g.translate(half, half); paint(g); c = cv; } else this.canCache = false;
        } catch { this.canCache = false; }
      }
      this.cache.set(key, c);
    }
    if (c && sx === 1 && sy === 1 && !turn) { ctx.drawImage(c, x - half, y - half, half * 2, half * 2); return; }
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    if (c) ctx.drawImage(c, -half, -half, half * 2, half * 2); else paint(ctx);
    ctx.restore();
  }

  private readonly paintCloud = (c: Ctx): void => {
    c.rotate(this.tilt);
    if (this.pKind !== 'boss') drawCloud(c, this.pKind, this.pR, this.pMood, this.pal, this.pTurn);
    else if (this.bossArt) this.bossArt.drawBoss(c, this.pBoss, this.pR, this.pMood, this.pal);
    // (its own picture is still on its way: a plain big cloud meanwhile)
    else drawCloud(c, 'grump', this.pR * 1.25, this.pMood, this.pal);
  };

  /**
   * The pictures a first stage never shows are files apart, fetched when a run that needs them begins: the twelve
   * big clouds for a stage that ends with one (and for the endless sky), every sky's own horizon past the first.
   * Until one has come, a plain cloud or a plain bank of hills stands in; the small pictures are made again after.
   */
  private fetchFor(s: GameState): void {
    if (this.seenCfg !== s.cfg) {
      // (looked at once a run, not once a frame)
      this.seenCfg = s.cfg;
      this.bossDue = s.cfg.waves === null || s.cfg.waves.some(isBossWave);
    }
    if (!this.bossAsked && (this.bossDue || s.boss)) {
      this.bossAsked = true;
      void import('./bossArt').then((m) => { this.bossArt = m; this.cache.clear(); }, () => { setTimeout(() => { this.bossAsked = false; }, 10_000); }); // (asked again in a while, not at the next frame)
    }
    if (!this.farAsked) { this.farAsked = true; void wantFarSkies(); }
    // what the later skies' clouds wear has come: their small pictures are made again
    if (this.artSeen !== artVersion) { this.artSeen = artVersion; this.cache.clear(); }
  }
  private readonly paintHazard = (c: Ctx): void => {
    // (a zigzag and an icicle point the way they fly)
    if (this.pHaz !== 'bolt' && this.pHaz !== 'icicle') c.rotate(this.tilt);
    drawHazard(c, this.pHaz, this.pR, this.pal);
  };
  private readonly paintGift = (c: Ctx): void => { c.rotate(this.tilt); drawGift(c, this.pGift, this.pR, this.pal, this.font); };
  private readonly paintDrop = (c: Ctx): void => { c.rotate(this.tilt); drop(c, 0, 0, this.pR, this.pal); };
  private readonly paintRocket = (c: Ctx): void => drawRocket(c, this.rocket, this.pal.paint[this.paint], this.pilot, this.unit, this.pal, this.pHome ? 0 : this.tilt, this.parts);
  private readonly paintHand = (c: Ctx): void => { c.rotate(this.tilt); this.bossArt?.drawHand(c, this.pBoss, this.pR, this.pMood, this.pal); };
  private readonly paintChute = (c: Ctx): void => { c.rotate(this.tilt); drawChute(c, this.unit, this.pal); };
  private readonly paintPresent = (c: Ctx): void => {
    c.rotate(this.tilt);
    const r = this.pR;
    const { gold, warn } = this.pal;
    c.fillStyle = gold.edge; c.beginPath(); c.roundRect(-r, -r * 0.7 + r * 0.16, r * 2, r * 1.6, r * 0.3); c.fill();
    c.fillStyle = gold.face; c.beginPath(); c.roundRect(-r, -r * 0.7, r * 2, r * 1.6, r * 0.3); c.fill();
    c.fillStyle = warn; c.fillRect(-r * 0.2, -r * 0.7, r * 0.4, r * 1.6);
    c.beginPath(); c.arc(-r * 0.36, -r * 0.86, r * 0.34, 0, TAU); c.arc(r * 0.36, -r * 0.86, r * 0.34, 0, TAU); c.fill();
  };
  private readonly paintShot = (c: Ctx): void => {
    const r = this.pR;
    const t = this.pal.beam[this.pGift as 'sun'];
    if (this.pGift === 'sun') {
      c.fillStyle = t.edge; c.beginPath(); c.roundRect(-r * 0.62, -r * 2.2, r * 1.24, r * 4.4, r * 0.6); c.fill();
      c.fillStyle = t.face; c.beginPath(); c.roundRect(-r * 0.44, -r * 2.2, r * 0.88, r * 4, r * 0.44); c.fill();
    } else if (this.pGift === 'bubble') {
      c.fillStyle = t.edge; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      c.fillStyle = t.light; c.beginPath(); c.arc(0, 0, r * 0.78, 0, TAU); c.fill();
      c.fillStyle = this.pal.white; c.beginPath(); c.arc(-r * 0.3, -r * 0.3, r * 0.2, 0, TAU); c.fill();
    } else if (this.pGift === 'firefly') {
      c.globalAlpha = 0.35; c.fillStyle = t.light; c.beginPath(); c.arc(0, 0, r * 1.9, 0, TAU); c.fill();
      c.globalAlpha = 1; c.fillStyle = t.edge; c.beginPath(); c.arc(0, 0, r * 1.12, 0, TAU); c.fill();
      c.fillStyle = t.light; c.beginPath(); c.arc(0, 0, r * 0.8, 0, TAU); c.fill();
    } else {
      c.fillStyle = t.edge; c.beginPath(); c.moveTo(0, -r * 2); c.lineTo(r * 1.1, 0); c.lineTo(0, r * 2); c.lineTo(-r * 1.1, 0); c.closePath(); c.fill();
      c.fillStyle = this.pal.beam.sun.face; c.beginPath(); c.moveTo(0, -r * 1.2); c.lineTo(r * 0.6, 0); c.lineTo(0, r * 1.2); c.lineTo(-r * 0.6, 0); c.closePath(); c.fill();
    }
  };

  private keyOf(kind: CloudKind, mood: Mood, boss: number): string {
    let keys = this.cloudKeys.get(kind);
    if (!keys) { keys = kind === 'boss' ? Array.from({ length: 48 }, (_, i) => `boss-${i >> 2}-${i & 3}`) : [0, 1, 2, 3].map((m) => `${kind}-${m}`); this.cloudKeys.set(kind, keys); }
    return keys[kind === 'boss' ? (boss % 12) * 4 + mood : mood]!;
  }

  /* ---------------- the picture ---------------- */

  draw(s: GameState, alpha: number, now: number): void {
    const { surface: sf, pal } = this;
    this.fetchFor(s);
    const ctx = sf.begin();
    const u = this.unit;
    const still = this.reducedMotion;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    if (s.boss) this.bossLook = s.boss.id;
    if (!still && s.status === 'playing') this.time += dt;
    this.sparks.reduced = still;
    this.shake.reduced = still;
    this.shake.step(dt);
    const r = s.rocket;
    const rx = lerp(r.px, r.x, alpha);
    const ry = lerp(r.py, r.y, alpha);

    BOX.l = sf.left; BOX.t = sf.top; BOX.r = sf.right; BOX.b = sf.bottom;
    // what the ground sees of it: the rocket, a wave made glad, a bump, and how much of the way is done
    const { life } = this;
    const done = s.status === 'won' ? 1 : Math.min(1, s.wave / (s.cfg.waves?.length ?? 10));
    if (still || done < life.done) life.done = done;
    life.grows = done - life.done > 0.004;
    life.done += (done - life.done) * Math.min(1, dt * 1.6);
    life.x = this.X(rx, ry); life.y = this.Y(rx, ry); life.still = still; life.pilot = this.pilot;
    life.joy = s.status === 'won' ? 1 : Math.max(0, 1 - (now - this.waveAt) / 1800);
    life.gasp = s.status === 'lost' || now - this.bumpAt < 900;
    // (friends on the ground never stand where the rocket flies: it is as big as they are)
    const side = this.turned ? this.X(0, ROCKET.home) - u * 0.8 - sf.left : this.Y(0, ROCKET.bottom) + u * 0.4 < sf.bottom - u * 1.5 ? 0 : this.x0 - sf.left;
    life.side = side === 0 || side > u * 2 ? side : -1;
    drawBackdrop(ctx, s.sky, pal, BOX, u, this.time, this.turned ? (ROCKET.home - ry) / 6 : (rx - FIELD.w / 2) / (FIELD.w / 2), this.turned, life);
    if (this.bossArt) {
      // dusk comes with a big cloud, and lifts as it is cheered up
      const { omen } = this;
      const big = s.boss ? s.enemies[s.boss.at] : null;
      omen.dusk += ((big ? 0.25 + (0.75 * big.hp) / big.hp0 : 0) - omen.dusk) * (still ? 1 : Math.min(1, dt * 2.6));
      omen.since = now - this.nameAt; omen.glad = now - this.gladAt < 4000 ? now - this.gladAt : -1; omen.x = this.partyX; omen.y = this.partyY; omen.time = this.time;
      this.bossArt.drawOmen(ctx, BOX, u, omen, pal, still);
    }

    const fw = FIELD.w * u;
    // beside an upright field the sky is a shade deeper: the rocket and the clouds keep to the lighter lane
    if (this.x0 > 3 && !this.turned) {
      ctx.fillStyle = pal.shade;
      ctx.globalAlpha = pal.dark ? 0.22 : 0.08;
      ctx.fillRect(sf.left, sf.top, this.x0 - sf.left, sf.fullH);
      ctx.fillRect(this.x0 + fw, sf.top, sf.right - this.x0 - fw, sf.fullH);
      ctx.globalAlpha = 1;
    }

    ctx.save();
    ctx.translate(this.x0 + this.shake.x + (this.turned ? FIELD.h * u : 0), this.y0 + this.shake.y);
    if (this.turned) ctx.rotate(Math.PI / 2);
    if (!still) this.near(s, now);
    this.marks(ctx, s, now);
    this.walls(ctx, s, alpha);
    this.paths(ctx, s);
    if (r.beam === 'ribbon' && s.status === 'playing') this.ribbon(ctx, s, rx, ry, now);
    // (the ones already tickled away behind the rest: they never hide a cloud that is still sulking)
    for (const e of s.enemies) if (e.on && e.st === 'happy') this.cloud(ctx, s, e, alpha, now);
    for (const e of s.enemies) if (e.on && e.st !== 'happy' && e.t >= 0) this.cloud(ctx, s, e, alpha, now);
    this.shots(ctx, s, alpha);
    this.picks(ctx, s, alpha, now);
    this.hazards(ctx, s, alpha);
    this.ship(ctx, s, rx, ry, now);
    ctx.restore();

    // the sun flash: one soft ring that opens out, never a white screen
    const f = (now - this.flashAt) / 520;
    if (f >= 0 && f < 1) {
      ctx.strokeStyle = pal.beam.sun.light;
      ctx.globalAlpha = 0.6 * (1 - f);
      ctx.lineWidth = u * (0.7 - 0.5 * f);
      ctx.beginPath(); ctx.arc(this.flashX, this.flashY, u * (0.6 + 11 * f), 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (this.party > 0 && now >= this.partyAt) {
      this.party--;
      this.partyAt = now + 240;
      const a = this.party * 2.1;
      this.sparks.burst(this.partyX + Math.cos(a) * u * 1.4, this.partyY - u * (2.4 - this.party * 0.8), pal.gold.face, 9, u * 5, u * 0.15, { life: 800, gravity: u * 4 });
    }
    this.sparks.draw(ctx, dt);
    this.bossArt?.drawName(ctx, this.bossName, this.X(FIELD.w / 2, 7.4), this.Y(FIELD.w / 2, 7.4), (this.turned ? FIELD.h : FIELD.w) * u - 24, u, now - this.nameAt, this.font, still);
    this.pops.draw(ctx, now, clamp(u * 0.5, 13, 26), this.font, pal.shade, still, this.x0, this.x0 + (this.turned ? FIELD.h * u : fw));
  }

  /** A cloud's swoop or a thing that falls goes by a finger's breadth from the rocket: a gust, seen and felt, and no more (a dodge is worth what it saves). */
  private near(s: GameState, now: number): void {
    const r = s.rocket;
    const u = this.unit;
    if (now - this.nearAt < 800 || now - this.bumpAt < 600 || s.status !== 'playing') return;
    const by = (px: number, py: number, x: number, y: number, touch: number): boolean => {
      const d = Math.abs(x - r.x);
      if (py >= r.y || y < r.y || d > touch + 0.55) return false;
      this.nearAt = now; this.nearBy = Math.sign(r.x - (x + px) / 2) || 1; this.onDodge?.();
      for (let i = 0; i < 5; i++) {
        const fx = r.x - this.nearBy * (0.5 + i * 0.05); const fy = r.y - 0.7 + i * 0.22;
        const v = u * (3 + i); const side = u * 1.2 * this.nearBy;
        this.sparks.emit(this.X(fx, fy), this.Y(fx, fy), this.turned ? -v : side, this.turned ? side : v, this.pal.white, u * (0.12 - i * 0.012), 360);
      }
      return true;
    };
    for (const e of s.enemies) if (e.on && e.st === 'dive' && by(e.px, e.py, e.x, e.y, e.r + 0.34)) return;
    for (const h of s.hazards) if (h.on && by(h.px, h.py, h.x, h.y, h.r + 0.34)) return;
  }

  /** The warnings: a lit lane before something comes down it, a ring before a big cloud shakes something out, the wind's arrows. */
  private marks(ctx: Ctx, s: GameState, now: number): void {
    const u = this.unit;
    const { pal } = this;
    const still = this.reducedMotion;
    for (const m of s.marks) {
      if (!m.on) continue;
      const k = Math.min(1, m.t / m.dur);
      if (m.kind === 'lane') {
        const top = m.dir === 3 ? m.y * u : 0;
        const w = m.w * u;
        const kind = LANE_KIND[m.dir] ?? 'hail';
        ctx.fillStyle = pal.hazard[kind].face;
        ctx.globalAlpha = 0.16 + 0.2 * k;
        ctx.fillRect(m.x * u - w / 2, top, w, FIELD.h * u - top);
        // arrowheads running down it
        ctx.globalAlpha = 0.75;
        const slide = still ? 0 : ((now / 300) % 1) * 2.4;
        for (let i = 0; i < 6; i++) {
          const y = top + (i * 2.4 + slide + 0.6) * u;
          if (y > FIELD.h * u) break;
          ctx.beginPath(); ctx.moveTo(m.x * u - u * 0.22, y); ctx.lineTo(m.x * u, y + u * 0.26); ctx.lineTo(m.x * u + u * 0.22, y); ctx.closePath(); ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (kind === 'icicle') {
          // it hangs at the lane's end and trembles before it lets go
          this.pHaz = kind; this.pR = u * 0.25;
          this.stamp(ctx, kind, m.x * u + (still ? 0 : Math.sin(now / 28) * k * u * 0.06), u * (0.1 + 0.3 * k), u * 0.5, this.paintHazard);
        }
      } else if (m.kind === 'ring') {
        ctx.strokeStyle = pal.warn;
        ctx.globalAlpha = 0.75 * (1 - k * 0.5);
        ctx.lineWidth = u * 0.12;
        ctx.beginPath(); ctx.arc(m.x * u, m.y * u, m.w * u * (0.7 + 0.5 * k), 0, TAU); ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        // three arrowheads across the middle of the field, the way the wind will blow
        ctx.strokeStyle = pal.white; ctx.lineWidth = u * 0.22; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.globalAlpha = still ? 0.85 : 0.55 + 0.4 * Math.sin(now / 110);
        for (let i = -1; i <= 1; i++) {
          const x = (m.x + i * 1.3 * m.dir) * u;
          ctx.beginPath(); ctx.moveTo(x - m.dir * u * 0.4, (m.y - 0.6) * u); ctx.lineTo(x + m.dir * u * 0.3, m.y * u); ctx.lineTo(x - m.dir * u * 0.4, (m.y + 0.6) * u); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    if (Math.abs(s.push) > 0.2) {
      // the wind itself: streaks flying across
      const dir = Math.sign(s.push);
      ctx.strokeStyle = pal.white; ctx.lineWidth = u * 0.06; ctx.lineCap = 'round';
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 9; i++) {
        const y = (1 + i * 1.7) * u;
        const x = ((((still ? 0 : now / 90) * dir + i * 3.7) % 12) + 12) % 12 - 1;
        ctx.beginPath(); ctx.moveTo(x * u, y); ctx.lineTo((x + dir * (0.8 + (i % 3) * 0.3)) * u, y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  /** A wall of cloud from side to side, with its gap. */
  private walls(ctx: Ctx, s: GameState, alpha: number): void {
    const u = this.unit;
    const { pal, surface: sf } = this;
    for (const w of s.walls) {
      if (!w.on) continue;
      const y = lerp(w.py, w.y, alpha) * u;
      // (on its side the field has no bar for a wall to come from under: it fades in)
      const a = this.turned ? clamp((w.y + 1) / 1.3, 0, 1) : 1;
      if (a < 1) ctx.globalAlpha = a;
      const left = (w.gapX - w.gapW / 2) * u;
      const right = (w.gapX + w.gapW / 2) * u;
      const far = sf.fullW;
      for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = pass ? pal.wall.face : pal.wall.edge;
        const dy = pass ? 0 : u * 0.1;
        ctx.beginPath(); ctx.roundRect(-far, y - u * 0.4 + dy, far + left, u * 0.8, u * 0.4); ctx.fill();
        ctx.beginPath(); ctx.roundRect(right, y - u * 0.4 + dy, far, u * 0.8, u * 0.4); ctx.fill();
        ctx.beginPath();
        for (let x = left - u * 0.5; x > -u * 0.5; x -= u * 0.95) { ctx.moveTo(x + u * 0.5, y - u * 0.28 + dy); ctx.arc(x, y - u * 0.28 + dy, u * 0.5, 0, TAU); }
        for (let x = right + u * 0.5; x < FIELD.w * u + u * 0.5; x += u * 0.95) { ctx.moveTo(x + u * 0.5, y - u * 0.28 + dy); ctx.arc(x, y - u * 0.28 + dy, u * 0.5, 0, TAU); }
        ctx.fill();
      }
      // the gap's two posts, so it is seen from far
      ctx.fillStyle = pal.gold.face;
      ctx.beginPath(); ctx.arc(left, y, u * 0.2, 0, TAU); ctx.arc(right, y, u * 0.2, 0, TAU); ctx.fill();
      if (a < 1) ctx.globalAlpha = 1;
    }
  }

  /** The dotted path of a cloud about to swoop, or swooping. */
  private paths(ctx: Ctx, s: GameState): void {
    const u = this.unit;
    let any = false;
    for (const e of s.enemies) {
      if (!e.on || (e.st !== 'tell' && e.st !== 'dive')) continue;
      if (!any) { any = true; ctx.strokeStyle = this.pal.path; ctx.lineWidth = u * 0.13; ctx.lineCap = 'round'; ctx.setLineDash(this.dash); ctx.globalAlpha = 0.8; }
      const ax = e.st === 'tell' ? e.x : e.ax;
      const ay = e.st === 'tell' ? e.y : e.ay;
      ctx.beginPath(); ctx.moveTo(ax * u, ay * u); ctx.bezierCurveTo(e.bx * u, e.by * u, e.cx * u, e.cy * u, e.dx * u, e.dy * u); ctx.stroke();
    }
    if (any) { ctx.setLineDash(this.none); ctx.globalAlpha = 1; }
  }

  /** The rainbow ribbon: a band of light from the rocket, leaning as it sweeps. */
  private ribbon(ctx: Ctx, s: GameState, rx: number, ry: number, now: number): void {
    const u = this.unit;
    const b = beamShot('ribbon', s.rocket.power, 1);
    const half = b.r * u;
    ctx.save();
    ctx.translate(rx * u, (ry - 0.4) * u);
    ctx.rotate(s.rocket.lean);
    const colors = this.pal.rainbow;
    const w = (half * 2) / colors.length;
    ctx.globalAlpha = this.reducedMotion ? 0.6 : 0.55 + 0.12 * Math.sin(now / 70);
    for (let i = 0; i < colors.length; i++) { ctx.fillStyle = colors[i]!; ctx.fillRect(-half + i * w, -11 * u, w + 0.5, 11 * u); }
    ctx.restore();
  }

  private cloud(ctx: Ctx, s: GameState, e: Enemy, alpha: number, now: number): void {
    const u = this.unit;
    const { pal } = this;
    let x = lerp(e.px, e.x, alpha) * u;
    let y = lerp(e.py, e.y, alpha) * u;
    if (this.turned && e.st === 'happy') {
      // a happy cloud floats up the screen, whichever way the field lies (the engine lifts it 2.2 units a second)
      const up = (2.2 * e.t * u) / 60;
      x -= up;
      y += up;
    }
    const r = e.r * u;
    const boss = e.kind === 'boss';
    const laughing = boss && !!s.boss && s.boss.weak > 0;
    // (a big cloud's face says a move is coming: an "oh" while it is told, its hands up)
    const move = boss && s.boss && e.st !== 'happy' && s.boss.t < 200 ? bossMove(s) : null;
    const mood: Mood = e.st === 'happy' ? (e.bored ? 0 : 1) : e.st === 'tell' || (move && s.boss!.t < 38) ? 2 : laughing ? 3 : 0;
    let sx = 1;
    let sy = 1;
    let a = e.hid ? 0.22 : 1;
    const still = this.reducedMotion;
    const hit = s.step - e.hitAt;
    if (e.st === 'happy') {
      a = Math.max(0, 1 - (e.t / 90) * (e.t / 90));
      if (!still) { const k = Math.sin(e.t * 0.5) * 0.1; sx = 1 + k; sy = 1 - k; }
    } else if (hit < 9 && !still) {
      // a giggle: it squashes for a moment
      // (a big cloud, tickled without a pause, only a little: it keeps its own shape)
      const k = (boss ? 0.05 : 0.14) * (1 - hit / 9);
      sx = 1 + k; sy = 1 - k;
    } else if (boss && !still && now - this.bossIn < 420) {
      // it has come to its place: it sinks a little on the air, and is itself again
      const k = 0.16 * Math.cos(((now - this.bossIn) / 420) * Math.PI * 2.5) * (1 - (now - this.bossIn) / 420);
      sx = 1 + k; sy = 1 - k;
    } else if (move && !still && s.boss!.t < 34) { const k = Math.sin((s.boss!.t / 34) * Math.PI) * 0.09; sx = 1 - k * 0.4; sy = 1 + k;
    } else if (laughing && !still) { const k = Math.sin(now / 60) * 0.04; sx = 1 + k; sy = 1 - k; }
    if (a < 1) ctx.globalAlpha = a;
    if (e.kind === 'mirror' && e.st !== 'happy' && e.aux < MIRROR.lifts) {
      // the mirror, held under it: sunbeams and sparks come back from here
      ctx.fillStyle = pal.gold.face; ctx.beginPath(); ctx.ellipse(x, y + r * 1.02, r * 0.92, r * 0.3, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.glass; ctx.beginPath(); ctx.ellipse(x, y + r * 1.02, r * 0.78, r * 0.2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.white; ctx.fillRect(x - r * 0.46, y + r * 0.98, r * 0.34, r * 0.07);
    }
    this.pKind = e.kind; this.pMood = mood; this.pR = r; this.pBoss = this.bossLook < 0 ? s.sky : this.bossLook;
    // (a streaker's lines trail behind it, whichever way it crosses)
    const back = e.kind === 'streaker' && e.dir < 0;
    this.pTurn = -this.tilt + (back ? Math.PI : 0);
    this.stamp(ctx, back ? BACK_KEY[mood]! : this.keyOf(e.kind, mood, this.pBoss), x, y, r * (boss ? 1.8 : 2), this.paintCloud, sx, sy);
    if (boss && this.bossArt) this.hands(ctx, s, e, x, y, r, mood, move !== null && s.boss!.t < 60, laughing, now, a);
    if (e.st !== 'happy') {
      if (e.ice > 0) {
        // the frost round it melts hit by hit
        ctx.globalAlpha = a * (0.2 + 0.07 * e.ice);
        ctx.fillStyle = pal.hazard.flake.face; ctx.beginPath(); ctx.arc(x, y, r * 1.24, 0, TAU); ctx.fill();
        ctx.globalAlpha = a; ctx.strokeStyle = pal.white; ctx.lineWidth = u * 0.06; ctx.beginPath(); ctx.arc(x, y, r * 1.24, 0, TAU); ctx.stroke();
      }
      if (e.kind === 'orbiter') {
        this.pHaz = 'pebble'; this.pR = u * 0.24;
        for (let j = 0; j < 2; j++) this.stamp(ctx, 'pebble-orbit', x + Math.cos(e.aux + j * Math.PI) * 0.95 * u, y + Math.sin(e.aux + j * Math.PI) * 0.42 * u, u * 0.4, this.paintHazard);
      }
      if (e.kind === 'gloomer' && e.aux > 80) {
        ctx.strokeStyle = pal.sulk.plum.light; ctx.lineWidth = u * 0.07; ctx.globalAlpha = a * 0.6 * (1 - (e.aux - 80) / 30);
        ctx.beginPath(); ctx.arc(x, y, u * (0.8 + (e.aux - 80) * 0.03), 0, TAU); ctx.stroke();
      }
      if (e.gift) { this.pR = u * 0.17; this.stamp(ctx, 'present', x + (this.turned ? -r * 0.78 : r * 0.72), y - (this.turned ? r * 0.72 : r * 0.78), u * 0.3, this.paintPresent); }
      if (boss) {
        // how much sulk is left: gold while it laughs (now is the time)
        const w = u * 2.6;
        ctx.save();
        ctx.translate(x, y);
        if (this.tilt) ctx.rotate(this.tilt);
        const top = -r * 1.5;
        ctx.globalAlpha = 0.35; ctx.fillStyle = pal.shade; ctx.beginPath(); ctx.roundRect(-w / 2, top, w, u * 0.2, u * 0.1); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = laughing ? pal.gold.face : pal.white;
        ctx.beginPath(); ctx.roundRect(-w / 2, top, Math.max(u * 0.2, w * clamp(e.hp / e.hp0, 0, 1)), u * 0.2, u * 0.1); ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** A big cloud's two hands: they sway at its sides, go up as a move is told, and hold its belly while it laughs. */
  private hands(ctx: Ctx, s: GameState, e: Enemy, x: number, y: number, r: number, mood: Mood, up: boolean, laughing: boolean, now: number, a: number): void {
    const still = this.reducedMotion;
    if (this.bossSeen !== e.id && e.st === 'form') {
      this.bossSeen = e.id; this.bossIn = now;
      this.shake.kick(this.unit * 0.12);
    }
    const to = e.st === 'happy' || up ? 1 : laughing ? -1 : 0;
    this.lift += (to - this.lift) * (still ? 1 : 0.14);
    const k = this.lift;
    const sway = still ? 0 : Math.sin(now / (laughing ? 70 : 420)) * (laughing ? 0.05 : 0.06);
    this.pBoss = this.bossLook < 0 ? s.sky : this.bossLook; this.pMood = mood === 1 ? 1 : 0; this.pR = r;
    ctx.globalAlpha = a;
    for (const d of [-1, 1]) {
      // (in the cloud's own upright frame, turned with the field)
      const hx = d * r * (k >= 0 ? 1.16 - 0.1 * k : 1.16 + 0.62 * k);
      const hy = r * (k >= 0 ? 0.34 - 1.06 * k : 0.34 - 0.2 * k) + sway * d * r;
      const [sx, sy] = this.turned ? [hy, -hx] : [hx, hy];
      this.stamp(ctx, this.pMood ? 'hand-1' : 'hand-0', x + sx, y + sy, r * 0.45, this.paintHand);
    }
  }

  private shots(ctx: Ctx, s: GameState, alpha: number): void {
    const u = this.unit;
    for (const sh of s.shots) {
      if (!sh.on) continue;
      this.pGift = sh.kind; this.pR = sh.r * u;
      const half = sh.kind === 'sun' ? sh.r * u * 2.4 : sh.r * u * 2.1;
      this.stamp(ctx, SHOT_KEY[sh.kind], lerp(sh.px, sh.x, alpha) * u, lerp(sh.py, sh.y, alpha) * u, half, this.paintShot);
    }
  }

  private picks(ctx: Ctx, s: GameState, alpha: number, now: number): void {
    const u = this.unit;
    const sway = this.reducedMotion ? 0 : 1;
    for (const p of s.picks) {
      if (!p.on) continue;
      const x = lerp(p.px, p.x, alpha) * u;
      const y = lerp(p.py, p.y, alpha) * u;
      if (p.kind === 'drop') { this.pR = u * 0.19; this.stamp(ctx, 'drop', x, y, u * 0.4, this.paintDrop); }
      else { this.pGift = p.kind; this.pR = u * 0.36; this.stamp(ctx, p.kind, x, y, u * 0.5, this.paintGift, 1, 1, sway * Math.sin(now / 240 + p.x) * 0.16); }
    }
  }

  private hazards(ctx: Ctx, s: GameState, alpha: number): void {
    const u = this.unit;
    const still = this.reducedMotion;
    for (const h of s.hazards) {
      if (!h.on) continue;
      const x = lerp(h.px, h.x, alpha) * u;
      const y = lerp(h.py, h.y, alpha) * u;
      if (h.kind === 'meteor') {
        // a shooting star's tail
        ctx.strokeStyle = this.pal.hazard.bolt.face; ctx.lineCap = 'round';
        ctx.globalAlpha = 0.5; ctx.lineWidth = u * 0.24; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - u * 1.3); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // (drawn a little larger than what bumps: a near miss is a miss)
      this.pHaz = h.kind; this.pR = h.r * u * 1.15;
      // it grows out of nothing in a sixth of a second; a star that hangs twinkles until it falls
      const hangs = h.kind === 'star' && h.t < FUSE.star;
      const k = still ? 1 : h.t < 10 ? 0.3 + h.t * 0.07 : hangs ? 1 + 0.14 * Math.sin(h.t * 0.3) : h.kind === 'puff' ? 1 + 0.12 * Math.sin(h.t * 0.6) : 1;
      this.stamp(ctx, h.kind, x, y, h.r * u * (h.kind === 'bolt' || h.kind === 'icicle' ? 2.3 : 2), this.paintHazard, k, k, h.kind === 'snow' || h.kind === 'flake' ? (still ? 0 : h.t * 0.04) : 0);
    }
  }

  private ship(ctx: Ctx, s: GameState, rx: number, ry: number, now: number): void {
    const u = this.unit;
    const { pal } = this;
    const r = s.rocket;
    const still = this.reducedMotion;
    let x = rx * u;
    let y = ry * u;
    const since = Math.max(0, (now - this.endAt) / 1000);
    const lost = s.status === 'lost';
    if (s.status === 'won') {
      // it gathers itself, then up and away, stars behind it
      const k = Math.max(0, since - 0.16);
      y += (still ? 0 : Math.sin(Math.min(1, since / 0.16) * Math.PI) * u * 0.25) - k * k * u * 11;
      // (past a big cloud that has just been made glad, on the side with more room, never over its face)
      if (now - this.gladAt < 5000) x = lerp(rx, this.gladX + (this.gladX < FIELD.w / 2 ? 3 : -3), still ? 1 : easeInOut(clamp(k * 1.7, 0, 1))) * u;
      if (!still && k > 0 && k < 1.2) this.sparks.emit(this.turned ? this.x0 + FIELD.h * u - y : this.x0 + x, this.turned ? this.y0 + x : this.y0 + y + u * 0.7, (Math.random() - 0.5) * u * 3, u * 1.5, Math.random() < 0.5 ? pal.gold.face : pal.white, u * 0.12, 600);
    }
    else if (lost) {
      // down the screen on its parachute, swinging a little
      const down = Math.min(since, 4) * u * 0.9;
      const swing = still ? 0 : Math.sin(since * 2.2) * u * 0.3;
      if (this.turned) { x += down; y -= swing; } else { y += down; x += swing; }
    }
    if (lost) this.stamp(ctx, 'chute', x - (this.turned ? u * 0.3 : 0), y - (this.turned ? 0 : u * 0.3), u * 1.4, this.paintChute);
    else {
      // the engine's flame
      const k = still ? 1 : 0.85 + 0.25 * Math.sin(now / 45);
      const tier = this.parts?.engine ?? 0;
      const len = u * (s.status === 'won' ? 0.9 : 0.42 + tier * 0.035) * k;
      if (tier > 0) for (const d of [-1, 1]) { const ex = x + d * u * (this.rocket === 'bondar' ? 0.38 : this.rocket === 'sapunel' ? 0.3 : this.rocket === 'randunica' ? 0.24 : 0.28); ctx.fillStyle = pal.flameHot; ctx.beginPath(); ctx.moveTo(ex - u * 0.045, y + u * 0.52); ctx.lineTo(ex, y + u * 0.52 + len * 0.7); ctx.lineTo(ex + u * 0.045, y + u * 0.52); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = pal.flame; ctx.beginPath(); ctx.moveTo(x - u * 0.14, y + u * 0.5); ctx.lineTo(x, y + u * 0.5 + len); ctx.lineTo(x + u * 0.14, y + u * 0.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.flameHot; ctx.beginPath(); ctx.moveTo(x - u * 0.07, y + u * 0.5); ctx.lineTo(x, y + u * 0.5 + len * 0.6); ctx.lineTo(x + u * 0.07, y + u * 0.5); ctx.closePath(); ctx.fill();
    }
    // just bumped: it shows through for a moment (a steady see-through when motion is reduced, never a flicker)
    if (r.safe > 0 && !lost) ctx.globalAlpha = still ? 0.55 : 0.5 + 0.3 * Math.sin(now / 70);
    const gust = (now - this.nearAt) / 380;
    const lean = lost ? this.tilt : clamp((r.x - r.px) * 1.6, -0.22, 0.22) + (gust >= 0 && gust < 1 ? Math.sin(gust * Math.PI * 2) * (1 - gust) * 0.42 * this.nearBy : 0);
    this.pHome = lost;
    const hurt = (now - this.bumpAt) / 260;
    const give = still || hurt < 0 || hurt >= 1 ? 0 : 0.2 * Math.sin(hurt * Math.PI * 2) * (1 - hurt);
    this.stamp(ctx, lost ? this.homeKey : this.rocketKey, x, y, u * 1.15, this.paintRocket, 1 + give, 1 - give, lean);
    // the beam leaves its nose with a small glow
    const shot = (now - this.fireAt) / 90;
    if (shot >= 0 && shot < 1 && !still && s.status === 'playing') { ctx.fillStyle = pal.beam[r.beam].light; ctx.globalAlpha = 0.7 * (1 - shot); ctx.beginPath(); ctx.arc(x, y - u * 0.66, u * (0.1 + 0.1 * shot), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (r.bubbles > 1 && s.status === 'playing') {
      // the shield bubble round it (the last one is the hull itself: no ring)
      ctx.strokeStyle = pal.beam.bubble.face; ctx.lineWidth = u * 0.05; ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.arc(x, y - u * 0.04, u * 0.74, 0, TAU); ctx.stroke();
      ctx.strokeStyle = pal.white; ctx.beginPath(); ctx.arc(x, y - u * 0.04, u * 0.64, Math.PI * 1.15, Math.PI * 1.45); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (s.power.magnet > 0 && s.status === 'playing') {
      ctx.strokeStyle = pal.gift.magnet; ctx.lineWidth = u * 0.04; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(x, y, u * (0.95 + (still ? 0 : 0.08 * Math.sin(now / 160))), 0, TAU); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

