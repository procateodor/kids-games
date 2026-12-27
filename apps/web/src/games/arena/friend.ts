import { spotOf, spotsOf } from '../kit/friend/spots';
import type { Friend } from '../kit/friend/types';
import { bestMove, moveWorth } from './engine/bot';
import { callFor, canUse, chanceOf, gap, ownReady, turnsLeft, wobbly } from './engine/game';
import type { GameEvent, GameState, MoveId } from './engine/types';

/**
 * What a friend knows of Bușteanul (D-274). The match waits for the child at each turn; a move is a wrong try where another one was
 * clearly better then, whatever the dice made of it. The hand is on the key that helps now.
 */
/** How much worse than the best a move is before it counts. */
const CLEAR = 24;
let turn = -1;
let best: MoveId = 'rest';
let worth = new Map<MoveId, number>();

const waits = (s: GameState): boolean => s.status === 'playing' && s.phase === 'choose' && s.turn === 0 && !s.pick && !s.out;
/** The move that helps now, weighed once a turn. */
function weigh(s: GameState): MoveId {
  if (turn !== s.turns) {
    turn = s.turns;
    best = bestMove(s);
    worth = new Map([...s.cfg.moves, ...(ownReady(s) ? ['own' as const] : [])].filter((m) => canUse(s, 0, m)).map((m) => [m, moveWorth(s, m)]));
  }
  return best;
}
const key = (box: HTMLElement, m: MoveId) => spotOf(box, `[data-move="${m}"]`);

export const FRIEND: Friend<GameState, GameEvent> = {
  waits: (s) => { if (!waits(s)) return false; weigh(s); return true; },
  begin() { turn = -1; worth.clear(); },
  // (weighing up a move takes a while)
  rules: { sign: 12, tip: 20, show: 32 },
  hear(events, _s, feed) {
    for (const e of events) {
      if (e.type !== 'act' || e.a.who !== 0) continue;
      const lost = (worth.get(best) ?? 0) - (worth.get(e.a.move) ?? 0);
      if (e.a.move !== best && lost > CLEAR) feed.wrong(e.a.move); else feed.did();
    }
  },
  sign: (s, box) => (waits(s) ? spotsOf(key(box, weigh(s))) : null),
  tip(s) {
    const m = weigh(s);
    if (turnsLeft(s) <= 3 && callFor(s).winner === 1 && m === 'push') return 'arena.last';
    if (m === 'own') return 'arena.own';
    if (m === 'rest') return 'arena.rest';
    if (m === 'brace') return wobbly(s.side[0]) ? 'arena.wobbly' : 'arena.brace';
    // (the key under the light carries its own chance: „a big number” is said only of a big one)
    if (m === 'shove' && gap(s) === 2) return 'arena.reach';
    if (m === 'push' || m === 'tap' || m === 'shove') return chanceOf(s, 0, m) >= 65 ? 'arena.sure' : m === 'shove' ? 'arena.strong' : null;
    return (m === 'fwd' || m === 'hop') && gap(s) > 1 ? 'arena.near' : null;
  },
  tips: {
    ro: {
      'arena.last': 'Se termină turele: împinge acum, să stai mai în față.',
      'arena.own': 'Ai trei flori: folosește mișcarea ta, reușește sigur!',
      'arena.rest': 'Odihnește-te o tură: fără suflu nu poți împinge.',
      'arena.wobbly': 'Te clatini! Proptește-te, apoi împingi din nou.',
      'arena.brace': 'Proptește-te acum: ghiontul lui te mișcă mai puțin.',
      'arena.sure': 'Împinge când scrie un număr mare pe tastă.',
      'arena.reach': 'Brânciul ajunge la el și de la doi pași.',
      'arena.strong': 'Brânciul e cel mai tare, dar uneori dă greș.',
      'arena.near': 'Fă un pas înainte: de aici nu ajungi la el.',
    },
    en: {
      'arena.last': 'Few turns left: push now to be further ahead.',
      'arena.own': 'You have three flowers: make your own move, it always works!',
      'arena.rest': 'Rest for one turn: without breath you cannot push.',
      'arena.wobbly': 'You are wobbling! Brace first, then push again.',
      'arena.brace': 'Brace now: his next nudge moves you less.',
      'arena.sure': 'Push when the number on the key is big.',
      'arena.reach': 'A shove reaches him from two steps away.',
      'arena.strong': 'A shove is the strongest, but it sometimes misses.',
      'arena.near': 'Take a step forward: you cannot reach him yet.',
    },
  },
  can: waits,
  show(s, box) {
    const at = key(box, weigh(s));
    return at && { gestures: [{ do: 'press', from: at }], lit: [at] };
  },
};
