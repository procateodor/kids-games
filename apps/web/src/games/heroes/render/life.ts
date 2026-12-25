import { TAU, clamp, noise, starPath, type Particles } from '../../kit/canvas';
import { GONE_STEPS } from '../engine/game';
import type { FriendFace } from '../../kit/cast';
import { BIG_TELL, BOSSES, HEROES, TELL_MIN } from '../engine/data';
import type { GameEvent, GameState, HeroId, Unit } from '../engine/types';
import { Acts } from './acts';
import { blob, dot, drawHero, heart, oval, registerLife, type Ctx, type Field, type Land, type Pose, type Show, type View } from './art';
import type { Dress } from './backdrop';
import { drawGear } from './gearArt';
import type { Palette } from './palette';

/**
 * What makes the lands and the team look lived in (D-197), a file apart fetched as a match is made ready: what grows
 * and lies on each land's ground, the clouds of its sky and a few things far off (drawn once into the kept backdrop),
 * the camp's gear on the heroes who carry it, and how everyone moves beyond their places (a move begun, a hit felt, the
 * Grumps coming on and going, the stage's end), and a special's banner. Quiet beside what matters for play; without it the lands are plain,
 * the heroes empty-handed and everyone only walks and stands: nothing of the match is missing.
 */

/** A hero's gear at its back foot: a cushion, bells, a pouch, a basket or a hat, at the tier the camp has. */
function worn(ctx: Ctx, slot: number, tier: number, x: number, feet: number, size: number, pal: Palette): void {
  ctx.save();
  ctx.translate(x - size * 0.45, feet - size * 0.19);
  ctx.rotate(-0.16);
  drawGear(ctx, slot, tier, size * 0.46, pal);
  ctx.restore();
}

/* ---------------- the lands ---------------- */

const line = (ctx: Ctx, color: string, w: number, ...p: number[]): void => {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(p[0]!, p[1]!);
  for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!);
  ctx.stroke();
};
type Thing = (ctx: Ctx, x: number, y: number, s: number, i: number, pal: Palette) => void;

const flower = (color: (pal: Palette, i: number) => string): Thing => (ctx, x, y, s, i, pal) => {
  line(ctx, pal.fam[0]!.edge, s * 0.05, x, y, x + s * 0.03, y - s * 0.26);
  blob(ctx, pal.fam[0]!.edge, x + s * 0.08, y - s * 0.08, s * 0.08, s * 0.04, -0.5);
  ctx.fillStyle = color(pal, i); ctx.beginPath();
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU - 0.3; dot(ctx, x + s * 0.03 + Math.cos(a) * s * 0.09, y - s * 0.32 + Math.sin(a) * s * 0.08, s * 0.065); }
  ctx.fill();
  blob(ctx, pal.gold.face, x + s * 0.03, y - s * 0.32, s * 0.055, s * 0.05);
};
const poppy: Thing = (ctx, x, y, s, _i, pal) => {
  line(ctx, pal.fam[0]!.edge, s * 0.05, x, y, x - s * 0.03, y - s * 0.3);
  blob(ctx, pal.cloud.mark, x - s * 0.03, y - s * 0.36, s * 0.14, s * 0.11); blob(ctx, '#3b3b45', x - s * 0.03, y - s * 0.36, s * 0.045, s * 0.04);
};
const mushroom: Thing = (ctx, x, y, s, i, pal) => {
  ctx.fillStyle = '#f3e4cf'; ctx.beginPath(); ctx.roundRect(x - s * 0.06, y - s * 0.18, s * 0.12, s * 0.2, s * 0.05); ctx.fill();
  ctx.fillStyle = i % 2 ? pal.wood.face : pal.cloud.mark; ctx.beginPath(); ctx.ellipse(x, y - s * 0.16, s * 0.18, s * 0.17, 0, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = pal.white; ctx.beginPath(); dot(ctx, x - s * 0.08, y - s * 0.22, s * 0.025); dot(ctx, x + s * 0.04, y - s * 0.26, s * 0.03); dot(ctx, x + s * 0.1, y - s * 0.19, s * 0.02); ctx.fill();
};
const leaf: Thing = (ctx, x, y, s, i, pal) => { const a = noise(i + 7) * 3; blob(ctx, i % 2 ? pal.gold.face : pal.fam[2]!.face, x, y, s * 0.13, s * 0.06, a); line(ctx, pal.gold.edge, s * 0.02, x - Math.cos(a) * s * 0.1, y - Math.sin(a) * s * 0.1, x + Math.cos(a) * s * 0.16, y + Math.sin(a) * s * 0.16); };
const pad: Thing = (ctx, x, y, s, i, pal) => {
  ctx.fillStyle = pal.fam[0]!.edge; ctx.beginPath(); ctx.moveTo(x, y); ctx.ellipse(x, y, s * 0.24, s * 0.1, 0, -0.3, TAU - 0.8); ctx.closePath(); ctx.fill();
  if (i % 2) { ctx.fillStyle = pal.white; ctx.beginPath(); for (let k = -1; k <= 1; k++) oval(ctx, x + k * s * 0.05, y - s * 0.05, s * 0.035, s * 0.08, k * 0.5); ctx.fill(); }
};
const stone: Thing = (ctx, x, y, s, i, pal) => { const k = 0.7 + noise(i + 3) * 0.6; blob(ctx, pal.sulk.grey.edge, x, y, s * 0.17 * k, s * 0.09 * k); blob(ctx, pal.sulk.grey.light, x, y - s * 0.025, s * 0.16 * k, s * 0.08 * k); };
const apple: Thing = (ctx, x, y, s, i, pal) => { blob(ctx, pal.shade, x, y, s * 0.12, s * 0.04); blob(ctx, i % 3 ? pal.cloud.mark : pal.fam[0]!.face, x, y - s * 0.08, s * 0.1, s * 0.09); line(ctx, pal.wood.edge, s * 0.03, x, y - s * 0.16, x + s * 0.03, y - s * 0.22); blob(ctx, pal.fam[0]!.edge, x + s * 0.08, y - s * 0.2, s * 0.06, s * 0.03, -0.4); };
const cone: Thing = (ctx, x, y, s, i, pal) => { const a = (noise(i + 9) - 0.5) * 1.4; ctx.save(); ctx.translate(x, y - s * 0.07); ctx.rotate(a); blob(ctx, pal.wood.edge, 0, 0, s * 0.08, s * 0.12); ctx.fillStyle = pal.wood.light; ctx.beginPath(); for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k += 2) dot(ctx, k * s * 0.03, j * s * 0.05, s * 0.018); ctx.fill(); ctx.restore(); };
const spark: Thing = (ctx, x, y, s, _i, pal) => { ctx.fillStyle = pal.gold.light; ctx.globalAlpha = 0.25; ctx.beginPath(); dot(ctx, x, y - s * 0.2, s * 0.13); ctx.fill(); ctx.globalAlpha = 1; ctx.beginPath(); starPath(ctx, x, y - s * 0.2, s * 0.07); ctx.fill(); };

const white = flower((p) => p.white);
const pink = flower((p, i) => (i % 3 === 0 ? p.white : p.lands[0]!.accent));
/** What lies on each land's ground; the clouds' land has none (its ground is cloud), nor the castle's tiles. */
const ON_GROUND: ReadonlyArray<readonly Thing[]> = [
  [pink, pink, white], [pad, white], [leaf, leaf, mushroom], [poppy, poppy, leaf], [white, stone, pink], [apple, white], [stone, stone, white], [cone, mushroom, cone], [stone, white], [], [spark, spark, white], [],
];

const cloudAt = (ctx: Ctx, x: number, y: number, r: number): void => {
  ctx.beginPath(); ctx.roundRect(x - r * 1.5, y - r * 0.3, r * 3, r * 0.7, r * 0.35); dot(ctx, x - r * 0.5, y - r * 0.3, r * 0.6); dot(ctx, x + r * 0.35, y - r * 0.45, r * 0.75); ctx.fill();
};

const dress: Dress = (ctx, land, box, horizon, u, pal, index, sky) => {
  const w = box.r - box.l;
  if (sky) {
    // (a few clouds, the same each time; by night there are stars instead)
    if (index > 8) return;
    ctx.fillStyle = pal.white; ctx.globalAlpha = land.night ? 0.12 : 0.55;
    const n = Math.max(2, Math.round(w / (u * 4.5)));
    for (let i = 0; i < n; i++) cloudAt(ctx, box.l + ((i + 0.15 + noise(index * 9 + i) * 0.7) / n) * w, box.t + (horizon - box.t) * (0.16 + noise(index * 5 + i + 40) * 0.42), u * (0.26 + noise(i + index + 60) * 0.24));
    ctx.globalAlpha = 1;
    return;
  }
  if (index === 9 || index === 11) return;
  // tufts of grass and the land's own things, on a loose lattice, larger as they come nearer
  const things = ON_GROUND[index] ?? [];
  const step = u * 1.5;
  const rows = Math.ceil((box.b - horizon) / (step * 0.8));
  const cols = Math.ceil(w / step);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * 31 + c * 7 + index * 13;
      const y = horizon + (r + 0.25 + noise(i) * 0.6) * step * 0.8;
      const x = box.l + (c + 0.1 + noise(i + 1) * 0.8) * step;
      if (y > box.b) continue;
      const s = u * (0.62 + (0.6 * (y - horizon)) / Math.max(1, box.b - horizon));
      const roll = noise(i + 2);
      if (roll < 0.42) { for (let k = -1; k <= 1; k++) line(ctx, land.ground2, s * 0.06, x + k * s * 0.05, y, x + k * s * 0.13, y - s * (k ? 0.16 : 0.24)); }
      else if (roll < 0.72 && things.length && y < (box.low ?? box.b)) things[(r + c) % things.length]!(ctx, x, y, s, i, pal);
    }
  }
};

/* ---------------- how everyone moves ---------------- */

/** Up to so many on the field, the picture comes closer. */
const FEW = 7;
const POSE: Pose = { dx: 0, dy: 0, row: 0, k: 1, turn: 0, mood: null };
const rest = (p: Pose): Pose => { p.dx = p.dy = p.row = p.turn = 0; p.k = 1; p.mood = null; return p; };
class Motion implements Show {
  private readonly acts: Acts;
  /** How full each one's bar was drawn last (by its number). */
  private readonly had = new Float32Array(64).fill(NaN);
  constructor(field: Field) { this.acts = new Acts(field); }
  private dt = 0;
  private now = 0;
  private calm = false;
  /** How far each one leans into its move just now (heroes by their portrait, then Grumps by their number): a step back, then forward. */
  private readonly lunge = new Float32Array(24);
  /** When the Grumps came on (they walk in; below 0: not yet), when the run ended, and the confetti still to come. */
  private enterAt = -1;
  private thud = false;
  private endAt = -1e9;
  private won = false;
  private party = 0;
  private partyAt = 0;
  private x = 0;
  private y = 0;

  /** How close the picture is (0: the whole field), what it looks at (across, and by rows), and the view it gives. */
  private close = 0;
  private readonly at = [0, 12, 0, 2];
  /** How far the whole field's picture has slid across, in steps of the field, to have those who play in the middle. */
  private slid = 0;
  private readonly view: View = { size: 48, unitX: 32, x0: 0, gap: 40, top: 0, push: 0 };
  /**
   * While only a few are on the field (at most seven, no boss) the picture comes closer: taller bodies, the rows they
   * stand in spread over the meadow, and across only as much of the field as they need. It eases there and back; with
   * the motion off it goes there at once and does not follow them about.
   *
   * With more of them, or a big Grump, the picture stays as wide as the field and only slides (D-233): a big Grump drives
   * the team to the field's edge, where on a phone held upright they stood in a heap with their bars cut off, and half
   * the meadow empty. With the motion off it moves by whole strides, once they have gone far.
   */
  near(s: GameState, land: Land): View {
    const { at, view, calm } = this;
    let n = 0; let l = 12; let r = 0; let a = 2; let b = 0; let boss = false;
    for (const u of s.units) {
      if (!u.alive && (u.side || !u.hero) && u.goneT <= 0) continue;
      n++; if (u.boss >= 0) boss = true;
      l = Math.min(l, u.x); r = Math.max(r, u.x); a = Math.min(a, u.hy, u.y); b = Math.max(b, u.hy, u.y);
    }
    const few = s.stage === 'match' && n > 0 && n <= FEW && !boss && s.cfg.mode !== 'endless';
    const ease = (rate: number): number => (calm ? 1 : 1 - Math.exp(-this.dt * rate));
    const aside = s.stage === 'match' && n > 0 ? 6 - (l + r) / 2 : 0;
    if (!calm) this.slid += (aside - this.slid) * ease(1.2);
    else if (Math.abs(aside - this.slid) > 1.5) this.slid = aside;
    const x0 = land.x0 + this.slid * land.unitX;
    if (!few && this.close < 0.004) { this.close = 0; at[0] = 0; at[1] = 12; return Object.assign(view, land, { x0 }); }
    this.close += ((few ? 1 : 0) - this.close) * ease(3);
    if (few && s.status === 'playing') {
      const want = [calm ? 1.2 : l, calm ? 10.8 : r, a, b];
      for (let i = 0; i < 4; i++) at[i]! += (want[i]! - at[i]!) * ease(i < 2 ? 1.6 : 3);
    }
    const [x1, x2, y1, y2] = at as [number, number, number, number];
    const rows = Math.max(1, y2 - y1);
    const size = clamp(Math.min(land.size * 1.5, land.h / (rows + 2.4)), land.size, 128);
    const step = clamp((land.w - size * 2) / Math.max(2.5, x2 - x1), land.unitX, size * 1.1);
    // the first row stands on the grass with its bar under the bar of the screen, the last above the portraits
    const first = Math.max(land.horizon + size * 0.5, size * 1.5);
    const last = land.h - size * 0.4;
    const gap = Math.min((last - first) / rows, size * 2);
    const top = first + Math.max(0, last - first - gap * (y2 - y1)) * 0.4 - gap * y1;
    // two who meet stand clear of each other: a Grump is wider than a hero
    const push = clamp((size * 1.3 - step) / 2, 0, size * 0.32);
    const mix = (from: number, to: number): number => from + (to - from) * this.close;
    view.size = mix(land.size, size); view.unitX = mix(land.unitX, step); view.gap = mix(land.gap, gap); view.top = mix(land.top, top); view.push = mix(land.push, push);
    view.x0 = mix(x0, land.left + land.w / 2 - ((x1 + x2) / 2) * step);
    return view;
  }

  reset(): void { this.close = this.slid = 0; this.at[0] = this.at[2] = 0; this.at[1] = 12; this.at[3] = 2; this.come(); this.endAt = -1e9; this.party = 0; this.thud = false; this.lunge.fill(0); }
  come(): void { this.enterAt = -1; this.acts.clear(); this.had.fill(NaN); }
  end(won: boolean, x: number, y: number, now: number): void { this.endAt = now; this.won = won; this.acts.over(); if (won) this.cheer(x, y, now); }
  told(events: readonly GameEvent[], now: number, calm: boolean): readonly GameEvent[] { return this.acts.start(events, now, calm); }
  holds(id: number): boolean { return this.acts.holds(id); }
  share(u: Unit): number {
    if (this.acts.busy(u.id)) return -1;
    const k = u.id % 64;
    const to = clamp(u.hp / u.max, 0, 1);
    const had = this.had[k]!;
    return (this.had[k] = Number.isNaN(had) || this.calm ? to : this.acts.holds(u.id) ? had : had + (to - had) * Math.min(1, this.dt * 11));
  }
  under(ctx: Ctx, pal: Palette, sf: { left: number; top: number; fullW: number; fullH: number }): void { this.acts.under(ctx, this.now, pal, sf.left, sf.top, sf.fullW, sf.fullH); }
  cheer(x: number, y: number, now: number): void { this.party = 3; this.partyAt = now + 120; this.x = x; this.y = y; }

  frame(s: GameState, dt: number, now: number, calm: boolean): void {
    this.dt = dt; this.now = now; this.calm = calm;
    this.acts.frame(s, now, calm);
    if (this.enterAt < 0 && s.units.length > 0) { this.enterAt = now; this.thud = !calm && s.units.some((u) => u.boss >= 0); }
  }
  landed(): boolean {
    if (this.acts.thud) { this.acts.thud = false; return true; }
    if (!this.thud || this.now - this.enterAt < 520) return false;
    this.thud = false;
    return true;
  }
  /** The specials' acts, and three handfuls of confetti, one after another. */
  air(ctx: Ctx, sparks: Particles, pal: Palette, S: number): void {
    this.acts.air(ctx, this.now, pal);
    if (this.party <= 0 || this.now < this.partyAt) return;
    this.party--; this.partyAt = this.now + 200;
    if (!this.calm) sparks.burst(this.x + (1 - this.party) * S * 1.5, this.y - (this.party & 1) * S * 0.6, pal.rainbow[this.party * 2]!, 10, S * 4.4, S * 0.1, { life: 850, gravity: S * 5, square: true });
  }

  /** Whoever begins a move draws a little back, then goes into it, and comes back softly. */
  private reach(i: number, act: number): number {
    const to = act <= 0 ? 0 : 1 - act / 14 < 0.45 ? -0.5 : 1.3;
    return (this.lunge[i] = this.lunge[i]! + (to - this.lunge[i]!) * Math.min(1, this.dt * 16));
  }

  hero(u: Unit, at: number, slot: number, S: number): Pose {
    const p = rest(POSE);
    if (this.acts.pose(u.id, p, this.now)) return p;
    const over = this.now - this.endAt;
    if (over < 4000) p.mood = this.won ? 1 : 0.1;
    if (this.calm) return p;
    const since = at - u.hitAt;
    if (since < 12) p.k = 1 - 0.16 * Math.cos(since * 0.8) * (1 - since / 12);
    const go = this.reach(slot % 8, u.act);
    p.dx = S * 0.2 * go;
    p.k *= 1 + 0.05 * go;
    // a friend's special has just reached it: a hop for joy
    const gift = (this.now - this.acts.got[u.id % 64]!) / 340;
    if (gift < 1) { p.dy = Math.sin(gift * Math.PI) * S * 0.3; p.k *= 1 - 0.2 * Math.cos(gift * Math.PI * 2) * (1 - gift); p.mood = 1; }
    if (over < 4000 && this.won) {
      // the stage is won: they jump for joy, one after another
      const k = Math.abs(Math.sin(Math.max(0, over / 190 - slot * 0.5)));
      p.dy = k * S * 0.34;
      p.k *= 0.94 + 0.12 * k;
    } else if (gift >= 1 && u.act <= 0 && Math.abs(u.x - u.px) > 0.002) p.dy = Math.abs(Math.sin(this.now / 90 + slot)) * S * 0.06;
    return p;
  }

  grump(u: Unit, at: number, S: number): Pose {
    const p = rest(POSE);
    if (this.calm) return p;
    const boss = u.boss >= 0;
    // a special on its way to it: it knows nothing yet. Then it is felt: pressed flat, and pushed back a little
    const held = this.acts.holds(u.id);
    const hit = (this.now - this.acts.got[u.id % 64]!) / 16.7;
    if (!u.alive && !held) {
      // cheered up: it dances off its own way
      const k = Math.min(hit, GONE_STEPS - u.goneT + (at - Math.floor(at)));
      p.dy = Math.abs(Math.sin(k * 0.24)) * S * 0.36;
      p.dx = (k / GONE_STEPS) ** 2 * S * 1.6;
      return p;
    }
    if (held) p.mood = 0;
    const since = held ? 99 : at - u.hitAt;
    if (hit < 24) { p.k = 1 - (boss ? 0.14 : 0.3) * Math.cos(hit * 0.55) * (1 - hit / 24); p.dx = S * (boss ? 0.1 : 0.28) * Math.sin((hit / 24) * Math.PI) * (1 - hit / 24); }
    else if (since < 12) p.k = 1 - (boss ? 0.08 : 0.16) * Math.cos(since * 0.8) * (1 - since / 12);
    p.dx += -S * 0.2 * this.reach(8 + (u.id % 16), u.act);
    if (u.act <= 0) p.dy = Math.abs(Math.sin(this.now / 260 + u.id)) * S * 0.03;
    // it comes on from its own side: in small hops, a boss in one jump that lands with a thud
    const come = clamp((this.now - this.enterAt - (u.id % 4) * (boss ? 0 : 60)) / (boss ? 520 : 420), 0, 1);
    if (come < 1) { p.dx += (1 - come) * S * 3; p.dy = Math.abs(Math.sin(come * Math.PI * (boss ? 1 : 2))) * S * (boss ? 1.3 : 0.4); }
    else if (boss) { const k = (this.now - this.enterAt - 520) / 360; if (k < 1) p.k *= 1 - 0.16 * Math.cos(k * Math.PI * 1.5) * (1 - k); }
    return p;
  }
}

/** The little clouds and gifts beside someone's bar, and the stars round a dazzled head. */
function signs(ctx: Ctx, u: Unit, x: number, top: number, S: number, now: number, calm: boolean, pal: Palette): void {
  const r = S * 0.09;
  if (u.dazeT > 0) {
    ctx.fillStyle = pal.cloud.daze;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) { const a = (calm ? 0 : now / 260) + (i / 3) * TAU; starPath(ctx, x + Math.cos(a) * S * 0.34, top - S * 0.02 + Math.sin(a) * S * 0.09, r * 1.3, a); }
    ctx.fill();
  }
  let at = x + S * 0.5;
  const sign = (color: string): void => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(at, top + S * 0.3, r, 0, TAU); ctx.fill(); at -= r * 2.4; };
  if (u.slowT > 0) sign(pal.cloud.slow);
  if (u.gloomT > 0) sign(pal.cloud.gloom);
  if (u.markT > 0) sign(pal.cloud.mark);
  if (u.boostT > 0) sign(pal.cloud.boost);
  if (u.hasteT > 0) sign(pal.cloud.haste);
}

/**
 * A Grump that tells its move: a ring round it that closes as the move comes (the moment to catch), thicker for a
 * boss and for a great move, in the shield's colour once a shield has gone up in time; and an exclamation mark.
 */
function telling(ctx: Ctx, u: Unit, x: number, y: number, tall: number, step: number, S: number, font: string, pal: Palette): void {
  const all = u.boss >= 0 ? Math.max(BOSSES[u.boss]?.tell ?? TELL_MIN, TELL_MIN) : BIG_TELL;
  const left = clamp((u.tell - (step - Math.floor(step))) / all, 0, 1);
  const great = u.boss >= 0 || u.great;
  const r = tall * 0.62 + S * (great ? 1.1 : 0.7) * left;
  ctx.strokeStyle = u.soft < 1 ? pal.shield : great ? pal.sulk.storm.face : pal.cloud.mark;
  ctx.lineWidth = Math.max(2, S * (great ? 0.09 : 0.06));
  ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  // (what is left of the telling, as an arc: it reads with the motion off too)
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = Math.max(3, S * 0.14);
  ctx.beginPath(); ctx.arc(x, y, tall * 0.62, -Math.PI / 2, -Math.PI / 2 + TAU * left); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.inkText;
  ctx.font = `900 ${Math.round(S * (great ? 0.5 : 0.38))}px ${font}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('!', x, y - tall * 0.62 - S * 0.42);
}

/** What a hero throws, `k` of the way: a heart, a star, a ball. */
function thrown(ctx: Ctx, u: Unit, k: number, x: number, y: number, S: number, pal: Palette): void {
  ctx.fillStyle = u.role === 'help' ? pal.pep : u.role === 'toss' ? pal.fam[u.fam]!.face : pal.fam[u.fam]!.light;
  ctx.beginPath();
  if (u.role === 'help') heart(ctx, x, y, S * 0.12); else if (u.role === 'trick') starPath(ctx, x, y, S * 0.14, k * 6); else ctx.arc(x, y, S * 0.1, 0, TAU);
  ctx.fill();
}

/** A special's banner: the hero's portrait and the special's name, for a second, at the top of the field. */
function banner(ctx: Ctx, id: HeroId, name: string, left: number, right: number, y: number, h: number, k: number, font: string, now: number, pal: Palette): void {
  ctx.font = `900 ${Math.round(Math.max(15, h * 0.4))}px ${font}`;
  const w = Math.min(right - left - 16, h * 1.5 + ctx.measureText(name).width + h * 0.5);
  const slide = k < 0 ? 0 : k < 0.12 ? 1 - k / 0.12 : k > 0.88 ? (k - 0.88) / 0.12 : 0;
  const x = left + (right - left - w) / 2 - slide * right * 0.3;
  ctx.globalAlpha = 1 - slide;
  const tone = pal.fam[HEROES[id].fam]!;
  ctx.fillStyle = tone.edge; ctx.beginPath(); ctx.roundRect(x, y + 4, w, h, h / 2); ctx.fill();
  ctx.fillStyle = tone.face; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = pal.white; ctx.beginPath(); ctx.arc(x + h / 2, y + h / 2, h * 0.42, 0, TAU); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(x + h / 2, y + h / 2, h * 0.42, 0, TAU); ctx.clip();
  drawHero(ctx, id, x + h / 2, y + h * 1.02, h * 0.9, GLAD, now, pal);
  ctx.restore();
  ctx.fillStyle = pal.white;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(name, x + h * 1.15, y + h / 2 + 1, w - h * 1.4);
  ctx.globalAlpha = 1;
}
const GLAD: FriendFace = { blink: 0, mood: 1, lookX: 0, lookY: 0, stretch: 1 };

registerLife({ worn, dress, banner, signs, telling, thrown, Show: Motion });
