import { dealPicture, dealPieces, easier } from './deal';
import { boxOf, keyOf, standsAs, turnsNeeded } from './shapes';
import { SLIPS, type GameConfig, type GameEvent, type GameState, type Piece, type Slip, type Slot } from './types';

/**
 * The rules (D-203). A picture arrives (`in`), waits for the child for as long as it takes (`play`), and once its
 * last piece is in comes alive for a moment (`alive`). There is no clock, there are no lives and nothing is ever
 * lost: a piece let go at an outline it does not fit goes back to the tray, and that is all. A piece fits any
 * outline of its own shape and size when it stands as that outline does; it snaps in when let go near it. After two
 * wrong drops of a piece its outline glows; after three a hand shows the way. A piece put right never moves again.
 * A kind of slip that happened twice (shapes mixed up, sizes, a turn forgotten, a place missed in a shadow) brings
 * one more small picture after the level's own, the same kind of match in an easier form. Input is written into
 * the state by the small functions below, so a test and the bot play exactly as a finger does.
 */
export const STEP_MS = 1000 / 60;
/** A picture's arrival: its pieces pop into the tray. */
export const IN_STEPS = 30;
/** How long a finished picture moves before the level ends (or the practice picture comes). */
export const ALIVE_STEPS = 150;
export const POINTS = { first: 20, later: 10 } as const;
/** A piece snaps to an outline it fits when let go within this share of its own size from the outline's middle. */
export const SNAP = 0.5;
/** Wrong drops of one piece after which its outline glows, and after which the hand shows the way. */
export const GLOW_AFTER = 2;
export const HAND_AFTER = 3;
/** How often a kind of slip may happen before it comes back for practice. */
export const ENCORE_AFTER = 2;

/** The child may act. */
export const playing = (s: GameState): boolean => s.status === 'playing' && s.phase === 'play';
/** Pieces still in the tray. */
export const left = (s: GameState): number => s.pieces.reduce((n, p) => n + (p.at < 0 ? 1 : 0), 0);
/** The level's own pieces put right: what the bar shows (the practice picture moves nothing). */
export const progress = (s: GameState): number => (s.round === 0 ? s.cfg.pieces - left(s) : s.cfg.pieces);
/** Whether a piece fits an outline as it stands now: the same shape and size, standing the same way. */
export const fits = (p: Piece, slot: Slot): boolean => keyOf(p) === keyOf(slot) && standsAs(p.shape, p.rot, slot.rot);
/** The taps a piece still needs to stand as its outline does. */
export const turnsLeft = (s: GameState, p: Piece): number => { const to = targetOf(s, p); return to < 0 ? 0 : turnsNeeded(p.shape, p.rot, s.picture.slots[to]!.rot); };

/**
 * The outline a piece is for: its own while that is empty, else another empty one of its shape and size (equal
 * pieces are interchangeable). -1 once it is placed.
 */
export function targetOf(s: GameState, p: Piece): number {
  if (p.at >= 0) return -1;
  if (s.filled[p.home]! < 0) return p.home;
  const key = keyOf(p);
  return s.picture.slots.findIndex((slot, i) => s.filled[i]! < 0 && keyOf(slot) === key);
}
/** A piece's outline glows after two wrong drops, so does the outline the hand points at. */
export const glows = (s: GameState, slot: number): boolean =>
  s.pieces.some((p) => p.at < 0 && (p.wrongs >= GLOW_AFTER || s.hand === p.id) && targetOf(s, p) === slot);
/** In a shadow: an outline's own edge shows faintly once its piece was dropped wrong (or from the start, in a practice picture). */
export const shown = (s: GameState, slot: number): boolean =>
  s.outline !== 'shadow' || s.reveal || s.pieces.some((p) => p.at < 0 && p.wrongs > 0 && targetOf(s, p) === slot);

function deal(s: GameState, round: number): void {
  const level = s.cfg.level;
  const dealer = { rng: s.rng };
  let turned = level.turned;
  let turns = level.turns;
  let guide = !!level.guide;
  if (round === 0) {
    s.picture = dealPicture(dealer, level.picture);
    s.outline = level.outline;
    s.reveal = false;
  } else {
    const easy = easier(dealer, s.encore!);
    s.picture = easy.picture;
    s.outline = easy.outline;
    s.reveal = easy.reveal;
    ({ turned, turns } = easy);
    guide = s.encore === 'turn';
  }
  s.turning = turned > 0;
  s.pieces = dealPieces(dealer, s.picture, turned, turns, guide);
  s.rng = dealer.rng;
  s.filled = s.picture.slots.map(() => -1);
  s.round = round;
  s.guide = guide;
  s.phase = 'in';
  s.phaseIn = IN_STEPS;
  s.held = -1;
  s.hand = -1;
  s.last = { what: 'none', piece: -1, slot: -1, at: ++s.rev };
  s.pending.push({ type: 'deal', round, guide });
}

export function createGame(cfg: GameConfig): GameState {
  const s: GameState = {
    cfg, rng: cfg.seed >>> 0, status: 'playing', step: 0, timeMs: 0,
    round: 0, picture: { key: '', w: 1, h: 1, slots: [], alive: 'grow' }, outline: 'colour', reveal: false, turning: false, guide: false,
    pieces: [], filled: [], phase: 'in', phaseIn: 0, held: -1, hand: -1,
    misses: 0, firsts: 0, slips: { shape: 0, size: 0, turn: 0, place: 0 }, encore: null,
    score: 0, streak: 0, maxStreak: 0,
    last: { what: 'none', piece: -1, slot: -1, at: 0 }, rev: 0, pending: [],
  };
  deal(s, 0);
  return s;
}

/* ---------------- what a touch does ---------------- */

const tray = (s: GameState, id: number): Piece | null => {
  const p = s.pieces[id];
  return playing(s) && p && p.at < 0 ? p : null;
};
const mark = (s: GameState, what: GameState['last']['what'], piece: number, slot = -1): void => { s.last = { what, piece, slot, at: ++s.rev }; };

/** A piece is taken (chosen): a tap on an outline then puts it there. Another piece taken before goes back. */
export function take(s: GameState, id: number): boolean {
  if (!tray(s, id)) return false;
  if (s.held !== id) { s.held = id; s.rev++; s.pending.push({ type: 'take', piece: id }); }
  return true;
}

/** The piece taken is put back down. */
export function letGo(s: GameState): void {
  if (s.held >= 0) { s.held = -1; s.rev++; }
}

/** A piece in the tray turns a quarter, clockwise (only where pieces turn at all). */
export function turn(s: GameState, id: number): boolean {
  const p = tray(s, id);
  if (!p || !s.turning) return false;
  p.rot++;
  mark(s, 'turn', id);
  s.pending.push({ type: 'turn', piece: id });
  return true;
}

/** A touch that asks for nothing and costs nothing (an outline tapped with no piece taken). */
export function nope(s: GameState): void {
  if (!playing(s)) return;
  mark(s, 'nope', -1);
  s.pending.push({ type: 'nope' });
}

const boxed = (slot: Slot, x: number, y: number): boolean => { const b = boxOf(slot); return Math.abs(x - slot.x) <= b.w / 2 && Math.abs(y - slot.y) <= b.h / 2; };
const far = (slot: Slot, x: number, y: number): number => Math.hypot(x - slot.x, y - slot.y);

/** What kind of slip a piece at an outline it does not fit is. */
function slipOf(s: GameState, p: Piece, slot: Slot): Slip {
  if (keyOf(p) === keyOf(slot)) return 'turn';
  if (s.outline === 'shadow' && !s.reveal) return 'place';
  return p.shape === slot.shape ? 'size' : 'shape';
}

/**
 * Where a piece let go with its middle at `x`, `y` of the picture would go: `fit`, the empty outline it snaps into
 * (the nearest it fits within half its own size of the outline's middle, or anywhere on a large outline), else
 * `miss`, the empty outline it was let go at without fitting; both -1 away from every outline.
 */
export function aim(s: GameState, p: Piece, x: number, y: number): { fit: number; miss: number } {
  const slots = s.picture.slots;
  const reach = Math.max(1.2, SNAP * Math.max(p.w, p.h));
  let fit = -1;
  let miss = -1;
  for (let i = 0; i < slots.length; i++) {
    if (s.filled[i]! >= 0) continue;
    const slot = slots[i]!;
    const d = far(slot, x, y);
    if (fits(p, slot)) {
      if ((d <= reach || boxed(slot, x, y)) && (fit < 0 || d < far(slots[fit]!, x, y))) fit = i;
    } else if (boxed(slot, x, y) || (keyOf(p) === keyOf(slot) && d <= reach)) {
      // (the piece's own outline, standing another way, counts before any other: that is the slip to tell the child about)
      const own = keyOf(p) === keyOf(slot);
      const was = miss >= 0 && keyOf(p) === keyOf(slots[miss]!);
      if (miss < 0 || (own && !was) || (own === was && d < far(slots[miss]!, x, y))) miss = i;
    }
  }
  return fit >= 0 ? { fit, miss: -1 } : { fit, miss };
}

/**
 * The empty outline a finger at `x`, `y` of the picture points at, or -1 when none is left. On a small screen the
 * places to touch are larger than the outlines and overlap, so it is the point that counts: the outline it lies in
 * (one the taken piece fits first, then the smallest: a window before its wall), else the nearest.
 */
export function pointed(s: GameState, x: number, y: number): number {
  const p = s.pieces[s.held];
  let best = -1;
  let least = Infinity;
  s.picture.slots.forEach((slot, i) => {
    if (s.filled[i]! >= 0) return;
    // (each group's costs stay below the next one's: no picture is a thousand units wide)
    const cost = !boxed(slot, x, y) ? 2000 + far(slot, x, y) : p && fits(p, slot) ? far(slot, x, y) : 1000 + slot.w * slot.h;
    if (cost < least) { least = cost; best = i; }
  });
  return best;
}

/**
 * A piece is let go with its middle at `x`, `y` of the picture. Near an empty outline it fits it snaps in:
 * `right`. At another empty outline it goes back to the tray and the slip is counted: `wrong`. Anywhere else it
 * simply goes back: `back`.
 */
export function dropAt(s: GameState, id: number, x: number, y: number): 'right' | 'wrong' | 'back' | 'none' {
  const p = tray(s, id);
  if (!p) return 'none';
  const slots = s.picture.slots;
  const { fit: best, miss: aimed } = aim(s, p, x, y);
  if (best >= 0) {
    const first = p.wrongs === 0;
    const points = first ? POINTS.first : POINTS.later;
    p.at = best;
    s.filled[best] = id;
    s.held = -1;
    // the hand has shown its one piece: the idea was shown once
    if (s.hand === id || s.guide) { s.hand = -1; s.guide = false; }
    s.score += points;
    s.streak = first ? s.streak + 1 : 0;
    if (s.streak > s.maxStreak) s.maxStreak = s.streak;
    if (first && s.round === 0) s.firsts++;
    mark(s, 'right', id, best);
    const rest = left(s);
    s.pending.push({ type: 'right', piece: id, slot: best, first, points, left: rest });
    if (rest === 0) {
      s.phase = 'alive';
      s.phaseIn = ALIVE_STEPS;
      if (s.round === 0) {
        // what went wrong twice comes once more, in an easier form
        let most = ENCORE_AFTER - 1;
        for (const slip of SLIPS) if (s.slips[slip] > most) { most = s.slips[slip]; s.encore = slip; }
      }
      s.pending.push({ type: 'alive', round: s.round });
    }
    return 'right';
  }
  if (aimed < 0) {
    mark(s, 'back', id);
    s.pending.push({ type: 'back', piece: id });
    return 'back';
  }
  const slip = slipOf(s, p, slots[aimed]!);
  p.wrongs++;
  s.streak = 0;
  if (s.round === 0) { s.misses++; s.slips[slip]++; }
  if (p.wrongs >= HAND_AFTER) s.hand = id;
  mark(s, 'wrong', id, aimed);
  s.last.slip = slip;
  s.pending.push({ type: 'wrong', piece: id, slot: aimed, slip, glow: p.wrongs >= GLOW_AFTER, hand: p.wrongs >= HAND_AFTER });
  return 'wrong';
}

/** A piece is put at an outline (a tap on it, a key): as if let go at its middle. */
export function dropOn(s: GameState, id: number, slot: number): 'right' | 'wrong' | 'back' | 'none' {
  const to = s.picture.slots[slot];
  return to ? dropAt(s, id, to.x, to.y) : 'none';
}

/* ---------------- a step ---------------- */

const EVENTS: GameEvent[] = [];

/** One step. Time only moves what is being shown; nothing is ever lost by waiting. */
export function tick(s: GameState): readonly GameEvent[] {
  const events = EVENTS;
  events.length = 0;
  if (s.status !== 'playing') return events;
  s.step++;
  s.timeMs += STEP_MS;
  if (s.pending.length) { for (const e of s.pending) events.push(e); s.pending.length = 0; }
  if (s.phase === 'play') return events;
  if (--s.phaseIn > 0) return events;
  if (s.phase === 'in') {
    s.phase = 'play';
    // a level that shows its idea: the hand takes the first piece of the tray
    if (s.guide) s.hand = s.pieces.find((p) => p.cell === 0)!.id;
    s.rev++;
    events.push({ type: 'ready' });
  } else if (s.round === 0 && s.encore) {
    deal(s, 1);
    for (const e of s.pending) events.push(e);
    s.pending.length = 0;
  } else {
    s.status = 'won';
    s.rev++;
    events.push({ type: 'won' });
  }
  return events;
}
