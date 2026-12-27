import type { Friend, Point } from '../kit/friend/types';
import { trayTools } from './engine/game';
import { wayOn, type Way } from './engine/hint';
import type { GameEvent, GameState } from './engine/types';
import type { CareRenderer } from './render/renderer';

/** What a friend knows of Baia (D-275): the tool or the treat that helps now, and the place to rub. */
let missed = false;

const place = (s: GameState, r: CareRenderer, way: Way): Point => {
  if (way.do === 'feed') { const { x, y } = r.slotAt(way.i, s.friend.choices.length); return { x, y, r: 34 }; }
  return { x: r.boardX(way.x), y: r.boardY(way.y), r: r.boardX(way.r) - r.boardX(0) };
};
const toolPlace = (s: GameState, r: CareRenderer, way: Way): Point | null => {
  if (way.do === 'feed' || !way.tool) return null;
  const tray = trayTools(s);
  const { x, y } = r.slotAt(tray.indexOf(way.tool), tray.length);
  return { x, y, r: 34 };
};

export const FRIEND: Friend<GameState, GameEvent, CareRenderer> = {
  waits: (s) => s.status === 'playing' && (s.phase === 'wash' || s.phase === 'feed'),
  begin() { missed = false; },
  hear(events, _s, feed) {
    for (const e of events) {
      if (e.type === 'stage' || e.type === 'fed' || e.type === 'friend' || e.type === 'arrive') { missed = false; feed.near(); }
      else if (e.type === 'nope') { missed = true; feed.wrong('tool'); }
      else if (e.type === 'refuse') feed.wrong('food');
      else if (e.type === 'tool' || e.type === 'work') feed.busy();
    }
  },
  // (a tool or a treat to take pulses on the tray by itself; the place to rub did not)
  sign(s, _box, r) {
    const way = r && wayOn(s);
    return way && way.do === 'rub' && !way.tool ? [place(s, r, way)] : null;
  },
  tip(s) {
    const way = wayOn(s);
    if (!way) return null;
    if (way.do === 'feed') return 'care.food';
    // (which tool, where another is in hand or was tried; how it is rubbed, where the right one is)
    return way.tool || missed ? `care.${way.tool ?? s.tool}` : 'care.rub';
  },
  can: (s) => wayOn(s) !== null,
  show(s, _box, r) {
    const way = r && wayOn(s);
    if (!way) return null;
    const at = place(s, r, way);
    if (way.do === 'feed') return { gestures: [{ do: 'press', from: at }], lit: [at] };
    const tool = toolPlace(s, r, way);
    const wide = Math.max(18, (at.r ?? 24) * 0.8);
    return {
      gestures: [...(tool ? [{ do: 'press' as const, from: tool }] : []), { do: 'drag', from: { ...at, x: at.x - wide }, to: { ...at, x: at.x + wide } }],
      lit: tool ? [tool, at] : [at],
    };
  },
};
