import { TAU, starPath, type Particles } from '../../kit/canvas';
import { CAST_INK, FRIENDS, drawFriend, type FriendFace, type FriendId } from '../../kit/cast';
import { HEROES } from '../engine/data';
import type { Family, GameEvent, GameState, GrumpId, HeroId, Unit } from '../engine/types';
import type { Dress } from './backdrop';
import type { Palette, Tint, Tone } from './palette';

/**
 * What Heroes of the Meadow draws (D-197), flat and round like the rest of Poiana: the heroes (the seven friends by
 * the kit's own drawing, the thirteen new ones by render/artHeroes.ts, which comes when one of them is first needed),
 * the Grumps (small sulky storm sprites: a cloud of a body, a frown, and one thing that tells each kind apart) and the
 * small signs. The looks of the kinds past the first land and the bosses are in render/artFar.ts, fetched with the
 * second land; until a look has come its Grump wears the plain one.
 */
export type Ctx = CanvasRenderingContext2D;
/** A Grump's face: 0 sulky, 1 cheered up, 2 puffing up (a boss about to move). */
export type Mood = 0 | 1 | 2;

export const dot = (ctx: Ctx, x: number, y: number, r: number): void => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); };
export const oval = (ctx: Ctx, x: number, y: number, rx: number, ry: number, turn = 0): void => { ctx.moveTo(x + rx * Math.cos(turn), y + rx * Math.sin(turn)); ctx.ellipse(x, y, rx, ry, turn, 0, TAU); };
export function blob(ctx: Ctx, color: string, x: number, y: number, rx: number, ry: number, turn = 0): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  oval(ctx, x, y, rx, ry, turn);
  ctx.fill();
}
export function pair(ctx: Ctx, color: string, x: number, y: number, rx: number, ry: number, turn = 0): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  oval(ctx, -x, y, rx, ry, -turn);
  oval(ctx, x, y, rx, ry, turn);
  ctx.fill();
}

/* ---------------- what comes later ---------------- */

export type HeroPainter = (ctx: Ctx, id: HeroId, u: number, f: Readonly<FriendFace>, now: number) => void;
export type BossPainter = (ctx: Ctx, id: number, r: number, mood: Mood, pal: Palette, t: number) => void;
/** The outline of a body of its own, `r` to each side: its path, begun and left for the caller to fill. */
export type Shape = (ctx: Ctx, r: number, t: number) => void;
/** A kind's look: its tint, how wide and tall its cloud is or the outline it has instead of a cloud, and the thing that tells it apart (drawn over the body, or under it). `y`: how much lower than usual its face is. */
export interface Look { tint: Tint; wide?: number; tall?: number; shape?: Shape; y?: number; over?(ctx: Ctx, r: number, mood: Mood, pal: Palette, t: number, tone: Tone): void; under?(ctx: Ctx, r: number, mood: Mood, pal: Palette, t: number, tone: Tone): void; plain?: boolean }

let heroArt: HeroPainter | null = null;
let bossArt: BossPainter | null = null;
/** Goes up each time more art has come: a small picture drawn before that draws itself again. */
export let artVersion = 0;
const waiting = new Set<() => void>();
export function onArt(heard: () => void): () => void { waiting.add(heard); return () => { waiting.delete(heard); }; }
const came = (): void => { artVersion++; for (const heard of waiting) heard(); };

export function registerHeroArt(paint: HeroPainter): void { heroArt = paint; came(); }
export function registerFarArt(looks: Partial<Record<GrumpId, Look>>, boss: BossPainter): void { Object.assign(LOOKS, looks); bossArt = boss; came(); }
let heroesAsked: Promise<unknown> | null = null;
let farAsked: Promise<unknown> | null = null;
/** Fetches the thirteen new heroes' pictures (once). */
export const wantHeroArt = (): Promise<unknown> => (heroesAsked ??= import('./artHeroes').then((m) => registerHeroArt(m.paintHero)).catch(() => { heroesAsked = null; }));
/** Fetches the later Grumps' looks, the bosses and the later lands' backdrops (once). */
export const wantFarArt = (): Promise<unknown> => (farAsked ??= import('./artFar').then((m) => m.register()).catch(() => { farAsked = null; }));
/** The camp's gear on whoever carries it, and what the lands' ground and sky are dressed with (render/life.ts). */
/** Where one of the picture's bodies is drawn beside its own place (`dx` across, `dy` up, `row` how much lower its ground is, in pixels), its squash, how far it is turned, and its mood if it has one of its own just now. */
export interface Pose { dx: number; dy: number; row: number; k: number; turn: number; mood: number | null }
/** What the show asks of the picture: how tall a body stands, where whoever is at a place is drawn, a row's ground; and it tells it what a special did, as it lands. */
export interface Field { readonly size: number; readonly font: string; spot(x: number, y: number, id?: number): number; py(y: number): number; onEvents(events: readonly GameEvent[], now: number): void }
/** Where the field stands on the picture: how tall a body is, a step across and where the first one is, how far apart the rows are and where the first one is, and how far each team is drawn back so two who meet stand face to face. */
export interface View { size: number; unitX: number; x0: number; gap: number; top: number; push: number }
/** The view of the whole field, and the room it has: from the left, across, down, and where the land begins. */
export interface Land extends View { left: number; w: number; h: number; horizon: number }
/** Everyone's motion: how a move is begun, a hit felt, a special acted out, the Grumps come on and go, and the stage's end. */
export interface Show {
  /** A step's reports on their way to the picture: gives back what is told now (what a special did waits until it lands). */
  told(events: readonly GameEvent[], now: number, calm: boolean): readonly GameEvent[];
  /** Whether a special is still on its way to someone. */
  holds(id: number): boolean;
  /** How full someone's bar is drawn: it glides, and waits for a special that is on its way. Below 0: no bar (it is away from its place). */
  share(u: Unit): number;
  /** What lies under everyone. */
  under(ctx: Ctx, pal: Palette, sf: { left: number; top: number; fullW: number; fullH: number }): void;
  frame(s: GameState, dt: number, now: number, calm: boolean): void;
  /** The view now: closer while only a few are on the field. */
  near(s: GameState, land: Land): View;
  hero(u: Unit, at: number, slot: number, S: number): Pose;
  grump(u: Unit, at: number, S: number): Pose;
  reset(): void; come(): void; end(won: boolean, x: number, y: number, now: number): void; cheer(x: number, y: number, now: number): void;
  /** Once, as a boss's first jump or a heavy special lands. */
  landed(): boolean;
  /** What is over everyone: the specials' acts, and confetti still to come. */
  air(ctx: Ctx, sparks: Particles, pal: Palette, S: number): void;
}
export interface Life {
  Show: new (field: Field) => Show;
  /** A special's banner between `left` and `right`, `k` of the way through its second (-1: it stands still). */
  banner(ctx: Ctx, id: HeroId, name: string, left: number, right: number, y: number, h: number, k: number, font: string, now: number, pal: Palette): void;
  worn(ctx: Ctx, slot: number, tier: number, x: number, feet: number, size: number, pal: Palette): void;
  dress: Dress;
  /** The little signs beside someone's bar, what a Grump that tells its move wears, and what a hero throws. */
  signs(ctx: Ctx, u: Unit, x: number, top: number, S: number, now: number, calm: boolean, pal: Palette): void;
  telling(ctx: Ctx, u: Unit, x: number, y: number, tall: number, step: number, S: number, font: string, pal: Palette): void;
  thrown(ctx: Ctx, u: Unit, k: number, x: number, y: number, S: number, pal: Palette): void;
}
export let life: Life | null = null;
export function registerLife(more: Life): void { life = more; came(); }
let lifeAsked: Promise<unknown> | null = null;
/** Fetches them (once). */
export const wantLife = (): Promise<unknown> => (lifeAsked ??= import('./life').catch(() => { lifeAsked = null; }));
export const isFriend = (id: HeroId): id is FriendId => (FRIENDS as readonly string[]).includes(id);
/** Whether a hero's own picture is here already. */
export const hasHeroArt = (id: HeroId): boolean => isFriend(id) || !!heroArt;

/* ---------------- the heroes ---------------- */

/**
 * A hero standing on (x, feetY), `size` pixels tall to the top of its head (ears and hats rise a little above). `sit`
 * (0 to 1): it has sat down to rest, a little lower and wider.
 */
export function drawHero(ctx: Ctx, id: HeroId, x: number, feetY: number, size: number, f: Readonly<FriendFace>, now: number, pal: Palette): void {
  const u = size / 2.6;
  if (isFriend(id)) { drawFriend(ctx, id, x, feetY - u, u, f, now); return; }
  ctx.save();
  ctx.translate(x, feetY);
  if (f.stretch !== 1) ctx.scale(1 / Math.sqrt(f.stretch), f.stretch);
  ctx.translate(0, -u);
  if (heroArt) heroArt(ctx, id, u, f, now);
  else {
    // its picture is still on the way: a round friend in its family's colour
    const tone = pal.fam[HEROES[id].fam]!;
    ctx.fillStyle = tone.face;
    ctx.beginPath(); ctx.roundRect(-0.9 * u, -1 * u, 1.8 * u, 1.95 * u, 0.86 * u); ctx.fill();
    grumpFace(ctx, u, 1, pal, -0.2 * u, f.blink);
  }
  ctx.restore();
}

/* ---------------- the Grumps ---------------- */

function cloudPath(ctx: Ctx, r: number, wide: number, tall: number): void {
  ctx.beginPath();
  dot(ctx, -0.5 * r * wide, 0.12 * r, 0.5 * r);
  dot(ctx, 0.52 * r * wide, 0.14 * r, 0.48 * r);
  dot(ctx, -0.2 * r * wide, -0.34 * r * tall, 0.52 * r * tall);
  dot(ctx, 0.3 * r * wide, -0.22 * r * tall, 0.44 * r * tall);
  ctx.roundRect(-0.94 * r * wide, 0.08 * r, 1.88 * r * wide, 0.68 * r, 0.34 * r);
}

/** A Grump's face: slanted brows and a frown while it sulks, round cheeks and a smile once it is cheered up. */
export function grumpFace(ctx: Ctx, r: number, mood: Mood, pal: Palette, y = 0.16 * r, blink = 0): void {
  const ex = 0.3 * r;
  const er = 0.1 * r;
  const open = Math.max(0.15, 1 - blink);
  ctx.fillStyle = CAST_INK;
  ctx.beginPath();
  oval(ctx, -ex, y, er, er * (mood === 1 ? 0.9 : open));
  oval(ctx, ex, y, er, er * (mood === 1 ? 0.9 : open));
  ctx.fill();
  ctx.strokeStyle = CAST_INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.4, 0.07 * r);
  ctx.beginPath();
  if (mood === 1) {
    ctx.moveTo(-0.2 * r, y + 0.26 * r); ctx.quadraticCurveTo(0, y + 0.5 * r, 0.2 * r, y + 0.26 * r);
    ctx.stroke();
    pair(ctx, pal.cheek, 0.5 * r, y + 0.2 * r, 0.13 * r, 0.09 * r);
    return;
  }
  // the brows come down towards the middle
  ctx.moveTo(-ex - 0.16 * r, y - 0.26 * r); ctx.lineTo(-ex + 0.14 * r, y - 0.15 * r);
  ctx.moveTo(ex + 0.16 * r, y - 0.26 * r); ctx.lineTo(ex - 0.14 * r, y - 0.15 * r);
  if (mood === 2) { ctx.stroke(); ctx.fillStyle = CAST_INK; ctx.beginPath(); oval(ctx, 0, y + 0.36 * r, 0.12 * r, 0.15 * r); ctx.fill(); return; }
  ctx.moveTo(-0.18 * r, y + 0.42 * r); ctx.quadraticCurveTo(0, y + 0.26 * r, 0.18 * r, y + 0.42 * r);
  ctx.stroke();
}

const curl = (ctx: Ctx, r: number, tone: Tone): void => {
  ctx.strokeStyle = tone.edge;
  ctx.lineWidth = Math.max(2, 0.1 * r);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0.02 * r, -1.02 * r, 0.16 * r, Math.PI * 0.5, Math.PI * 2.1);
  ctx.stroke();
};

/** The looks of the kinds: the first land's here, the others' from render/artFar.ts. */
const LOOKS: Partial<Record<GrumpId, Look>> = {
  mof: { tint: 'grey', over: (ctx, r, _m, _p, _t, tone) => curl(ctx, r, tone) },
  plici: {
    tint: 'rain', wide: 0.92,
    under: (ctx, r, mood, pal, t) => {
      // it drips while it sulks
      if (mood === 1) return;
      ctx.fillStyle = pal.fam[1]!.face;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) { const k = (t / 700 + i / 3) % 1; oval(ctx, (i - 1) * 0.5 * r, (0.86 + k * 0.4) * r, 0.07 * r, 0.11 * r); }
      ctx.fill();
    },
  },
  puf: {
    tint: 'warm', wide: 1.12, tall: 1.1,
    over: (ctx, r, mood, pal) => { if (mood !== 1) pair(ctx, pal.cheek, 0.62 * r, 0.34 * r, 0.2 * r, 0.16 * r); },
  },
  mini: { tint: 'grey', plain: true },
};

/** The cloud of a body: its lip, then its face over it. */
export function cloudBody(ctx: Ctx, r: number, wide: number, tall: number, tone: Tone): void {
  ctx.fillStyle = tone.edge;
  ctx.save(); ctx.translate(0, 0.09 * r); cloudPath(ctx, r, wide, tall); ctx.fill(); ctx.restore();
  ctx.fillStyle = tone.face;
  cloudPath(ctx, r, wide, tall);
  ctx.fill();
}

/** A body with an outline of its own: its lip, then its face over it. */
export function shapeBody(ctx: Ctx, r: number, t: number, shape: Shape, tone: Tone): void {
  ctx.fillStyle = tone.edge;
  ctx.save(); ctx.translate(0, 0.09 * r); shape(ctx, r, t); ctx.fill(); ctx.restore();
  ctx.fillStyle = tone.face;
  shape(ctx, r, t);
  ctx.fill();
}

/** A Grump about (0, 0), its cloud `r` to each side; `t` the clock in ms. A happy one is bright whatever its kind. */
export function drawGrump(ctx: Ctx, kind: GrumpId, r: number, mood: Mood, pal: Palette, t: number, blink = 0): void {
  const look = LOOKS[kind] ?? LOOKS.mof!;
  const tone = mood === 1 ? pal.happy : pal.sulk[look.tint];
  const wide = look.wide ?? 1;
  const tall = look.tall ?? 1;
  look.under?.(ctx, r, mood, pal, t, tone);
  if (look.shape) shapeBody(ctx, r, t, look.shape, tone); else cloudBody(ctx, r, wide, tall, tone);
  grumpFace(ctx, r, mood, pal, (0.16 + (look.y ?? 0)) * r, blink);
  look.over?.(ctx, r, mood, pal, t, tone);
}

/** A boss: its own picture once it has come, a big Grumbler until then. */
export function drawBoss(ctx: Ctx, id: number, r: number, mood: Mood, pal: Palette, t: number): void {
  if (bossArt) bossArt(ctx, id, r, mood, pal, t); else drawGrump(ctx, 'mof', r, mood, pal, t);
}

/* ---------------- small signs ---------------- */

/** A family's sign in white on a disc of its colour: a flower (meadow), a drop (pond), a fir (forest), a star (sky). */
export function famSign(ctx: Ctx, fam: Family, x: number, y: number, r: number, pal: Palette): void {
  const tone = pal.fam[fam]!;
  ctx.fillStyle = tone.edge;
  ctx.beginPath(); dot(ctx, x, y + r * 0.12, r); ctx.fill();
  ctx.fillStyle = tone.face;
  ctx.beginPath(); dot(ctx, x, y, r); ctx.fill();
  ctx.fillStyle = pal.white;
  ctx.beginPath();
  const k = r * 0.58;
  if (fam === 0) { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * TAU; dot(ctx, x + Math.cos(a) * k * 0.62, y + Math.sin(a) * k * 0.62, k * 0.42); } }
  else if (fam === 1) { ctx.moveTo(x, y - k * 1.1); ctx.bezierCurveTo(x + k * 1.2, y + k * 0.2, x + k * 0.7, y + k, x, y + k); ctx.bezierCurveTo(x - k * 0.7, y + k, x - k * 1.2, y + k * 0.2, x, y - k * 1.1); }
  else if (fam === 2) { ctx.moveTo(x, y - k * 1.1); ctx.lineTo(x + k * 0.95, y + k * 0.55); ctx.lineTo(x + k * 0.22, y + k * 0.55); ctx.lineTo(x + k * 0.22, y + k); ctx.lineTo(x - k * 0.22, y + k); ctx.lineTo(x - k * 0.22, y + k * 0.55); ctx.lineTo(x - k * 0.95, y + k * 0.55); ctx.closePath(); }
  else starPath(ctx, x, y, k * 1.15);
  ctx.fill();
}

export function heart(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.5, y, x - r, y - r * 1.1, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r, y - r * 1.1, x + r * 1.5, y, x, y + r * 0.9);
}
