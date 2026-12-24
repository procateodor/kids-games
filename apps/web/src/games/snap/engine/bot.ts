import { TUNE, easeOf, nextLine } from './game';
import type { GameState, Thing } from './types';

/**
 * A player for the tests and the dev tools' autopilot, in the four ways there are to play: a finger that drags, a stick
 * that is pushed, and one key that is tapped and held (the keyboard's, the pad's, the board's own). Each sees what
 * a child sees (the bend, the light, the marks) and only writes the input, never the thing.
 */
export type Hand = 'drag' | 'stick' | 'key';

/** Steps before it takes hold of a new thing: it looks at it first. */
const LOOK = 18;

/** How far a finger or a stick bends the thing at the `n`th step of its work. */
function pull(t: Thing, n: number, most: number, ease: number): number {
  const ramp = (perSec: number, to = 1.12) => Math.min(to, (n * perSec) / 60);
  switch (t.rule) {
    case 'plain': return ramp(2.2);
    case 'brisk': return ramp(5);
    case 'gentle': return ramp(0.85 * ease);
    case 'hold': return ramp(1.6, t.mark);
    case 'order': return ramp(2.2);
    // bent a little, waiting; pushed on when the light is there
    case 'beat': return t.lit ? 1.05 : Math.min(ramp(1.5), 0.45);
    case 'fro': return Math.min(most, 0.95) * (t.last >= 0 && t.wear > 0 ? -1 : 1);
    case 'spring': return ramp(4, most);
    case 'pile': return ramp(2.4, most);
    // with the friend: pulled as it pulls, eased as it rests
    case 'heave': return t.wind > 0 ? 1.05 : 0;
  }
}

export interface BotMind { index: number; n: number; from: number; at: number; tap: number; raw: number }
export const newMind = (): BotMind => ({ index: -1, n: 0, from: 0, at: 0, tap: 0, raw: 0 });

export function botMove(s: GameState, m: BotMind, hand: Hand = 'drag'): void {
  const i = s.input;
  const t = s.thing;
  i.take = -1;
  if (s.phase === 'pick') {
    // what a friend wishes for, else the first: touched, or gone to with the arrows and taken
    const at = Math.max(0, s.wish);
    m.n = m.index === -9 ? m.n + 1 : 0; m.index = -9;
    i.grip = false; i.raw = 0; i.side = s.eye === at ? 0 : 1; i.push = 0;
    if (m.n > LOOK && m.n % 6 === 0) { if (hand === 'drag') i.take = at; else i.push = 1; }
    return;
  }
  if (m.index !== s.index || s.phase !== 'work') { m.index = s.index; m.n = -LOOK; m.at = -1; m.raw = 0; i.grip = false; i.raw = 0; i.push = 0; i.auto = true; i.side = 0; return; }
  m.n++;
  if (m.n < 0) return;
  // a new line, or the hold lost: let go for a moment, then take hold again
  const line = nextLine(t);
  if (line !== m.at || (t.lock && i.grip)) { m.at = line; m.n = t.lock ? -10 : -6; i.grip = false; i.push = 0; i.raw = 0; m.tap = 0; m.raw = 0; return; }
  if (hand === 'key') { i.push = keyDown(t, m) ? 1 : 0; return; }
  const most = hand === 'stick' ? 1.5 : 1.6;
  let raw = pull(t, m.n, most, easeOf(s));
  if (t.rule === 'fro') raw = m.raw + Math.sign(raw - m.raw) * Math.min(Math.abs(raw - m.raw), 0.12);
  i.side = t.lines.length > 1 && t.lines.findIndex((l) => !l.done) === line ? -1 : 1;
  i.grip = true;
  i.raw = m.raw = Math.max(-most, Math.min(most, raw));
}

/** Whether the one key is down now: held for what wants a push, tapped (down for 5 steps in 24) for what wants care. */
function keyDown(t: Thing, m: BotMind): boolean {
  switch (t.rule) {
    case 'gentle': return m.tap++ % 24 < 5;
    case 'beat': return t.lit || (t.pushAge >= 0 && Math.abs(t.drive) < 0.5);
    // down until it is bent far enough, then up until it is nearly straight
    case 'fro': { if (t.pushAge >= 0 && Math.abs(t.drive) >= TUNE.fro.at && t.last === t.dir) return false; return t.pushAge >= 0 || Math.abs(t.drive) < 0.35; }
    // up to the mark, then left there
    case 'hold': return Math.abs(t.drive) < t.mark;
    case 'heave': return t.wind > 0;
    default: return true;
  }
}
