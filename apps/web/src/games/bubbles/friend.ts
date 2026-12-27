import type { Friend, Point } from '../kit/friend/types';
import { bestShot, type Shot } from './engine/bot';
import { COLS, NEXT, SHOOT, cellX, cellY, newTrace, trace } from './engine/game';
import type { GameEvent, GameState } from './engine/types';
import type { BubblesRenderer } from './render/renderer';

/** What a friend knows of Bulele (D-275). The shot it speaks of is the engine's own (`bestShot`), traced to where it lands. */
const T = newTrace();
let seen: { s: GameState; key: string; shot: Shot | null } | null = null;
/** The best shot for the pond as it is: looked for once, not at every asking. With a long breath taken in there is none to show: the picture marks all it would take. */
function shotOf(s: GameState): Shot | null {
  const key = `${s.fired}.${s.rev}.${s.cur}.${s.next}.${s.loaded}`;
  if (seen?.s !== s || seen.key !== key) seen = { s, key, shot: s.loaded ? null : bestShot(s) };
  return seen.shot;
}

/** The field's bubbles in the box's pixels, by the renderer's own way back. */
function toBox(r: BubblesRenderer): (x: number, y: number) => Point {
  const { x: x0, y: y0 } = r.fieldPoint(0, 0);
  const unit = 1 / (r.fieldPoint(1, 0).x - x0);
  return (x, y) => ({ x: (x - x0) * unit, y: (y - y0) * unit, r: unit * 0.5 });
}
const spots = (s: GameState, cells: readonly number[], at: ReturnType<typeof toBox>) => cells.map((i) => at(cellX(s, Math.floor(i / COLS), i % COLS), cellY(s, Math.floor(i / COLS))));

export const FRIEND: Friend<GameState, GameEvent, BubblesRenderer> = {
  waits: (s) => s.status === 'playing' && !s.shot.on,
  // (two shots that pop nothing are how a good player lays the next one: three are not)
  rules: { wrongs: [3, 4, 6] },
  begin() { seen = null; },
  hear(events, s, feed) {
    for (const e of events) {
      if (e.type === 'burst' || e.type === 'cleared' || e.type === 'swept') feed.near();
      else if (e.type === 'miss') feed.wrong(`${s.fired}`);
      else if (e.type === 'shoot' || e.type === 'swap' || e.type === 'load' || e.type === 'breathe') feed.busy();
    }
  },
  sign(s, _box, r) {
    const shot = r && shotOf(s);
    if (!shot?.pops.length) return null;
    const at = toBox(r);
    return shot.swap ? [at(NEXT.x, NEXT.y)] : spots(s, shot.pops.slice(0, 3), at);
  },
  tip(s) {
    const shot = shotOf(s);
    if (!shot) return null;
    if (!shot.pops.length) return 'bubbles.beside';
    if (shot.swap) return 'bubbles.swap';
    if (trace(s, shot.angle, T).bounces) return 'bubbles.wall';
    if (s.cfg.goal.kind === 'flies') return 'bubbles.flies';
    return 'bubbles.two';
  },
  can: (s) => shotOf(s) !== null,
  show(s, _box, r) {
    const shot = r && shotOf(s);
    if (!shot) return null;
    const at = toBox(r);
    trace(s, shot.angle, T);
    // the finger goes along the way as far as it is straight, and not so far that it hides where the bubble goes
    const [x, y] = [T.pts[2]!, T.pts[3]!];
    const k = Math.min(1, 5 / Math.hypot(x - SHOOT.x, y - SHOOT.y)) * 0.92;
    const to = at(SHOOT.x + (x - SHOOT.x) * k, SHOOT.y + (y - SHOOT.y) * k);
    return {
      gestures: [...(shot.swap ? [{ do: 'press' as const, from: at(NEXT.x, NEXT.y) }] : []), { do: 'drag', from: at(SHOOT.x, SHOOT.y - 0.6), to }],
      // (what is to be done next stays lit: the bubble that waits, and the one place, not all that will pop)
      lit: [...(shot.swap ? [at(NEXT.x, NEXT.y)] : []), ...spots(s, [shot.cell], at)],
    };
  },
};
