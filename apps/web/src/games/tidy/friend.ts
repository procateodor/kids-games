import type { Friend } from '../kit/friend/types';
import { inReach } from './engine/game';
import { thingToShow } from './engine/hint';
import { ATTRS, type GameEvent, type GameState } from './engine/types';
import type { TidyRenderer } from './render/renderer';

/** What a friend knows of Camara (D-275): the label of the jar a thing really belongs in, which is what the child has to read. */
let wrong: Extract<GameEvent, { type: 'wrong' }> | null = null;

const jar = (s: GameState, i: number, r: TidyRenderer) => { const b = r.binBox(s, i); return { x: b.x + b.w / 2, y: b.y + b.h / 2, r: b.w / 2, w: b.w, h: b.h }; };

export const FRIEND: Friend<GameState, GameEvent, TidyRenderer> = {
  waits: (s) => s.status === 'playing' && s.phase === 'play' && s.things.some((t) => inReach(s, t)),
  begin() { wrong = null; },
  hear(events, _s, feed) {
    for (const e of events) {
      if (e.type === 'sorted' || e.type === 'signs') { wrong = null; feed.near(); }
      else if (e.type === 'wrong') { wrong = e; feed.wrong(`${e.id}`); }
      else if (e.type === 'lift') feed.busy();
    }
  },
  // the thing first; the jar as well once it has gone wrong
  sign(s, _box, r) {
    const way = r && thingToShow(s);
    if (!way) return null;
    const thing = r.thingSpot(s, way.thing);
    return wrong ? [thing, jar(s, way.bin, r)] : [thing];
  },
  tip(s) {
    if (wrong?.twice) return 'tidy.each';
    if (wrong?.full) return 'tidy.count';
    if (!wrong) return 'tidy.drag';
    const way = thingToShow(s);
    const rule = way && s.bins[way.bin]!.rule;
    if (!rule) return null;
    if (rule.other) return 'tidy.other';
    if (rule.each) return 'tidy.each';
    const asks = ATTRS.filter((a) => rule[a] >= 0);
    return asks.length > 1 ? 'tidy.two' : asks[0] ? `tidy.${asks[0]}` : 'tidy.count';
  },
  can: (s) => thingToShow(s) !== null,
  show(s, _box, r) {
    const way = r && thingToShow(s);
    if (!way) return null;
    const from = r.thingSpot(s, way.thing);
    const to = jar(s, way.bin, r);
    return { gestures: [{ do: 'drag', from, to }], lit: [from, to] };
  },
};
