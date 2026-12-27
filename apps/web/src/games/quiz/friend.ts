import type { Friend } from '../kit/friend/types';
import { current, thinking } from './engine/game';
import { crossOut, toCross } from './engine/hint';
import type { GameEvent, GameState } from './engine/types';

/**
 * What a friend knows of Istetii (D-275). A question takes its time to be read, so the help waits longer here; and two questions in a row that
 * went wrong bring it at once. It crosses out one answer a question, two in a round that has been lost before.
 */
const FINGERS = new Set(['add', 'sub', 'addpic', 'subpic', 'times', 'share', 'next']);
const ALOUD = new Set(['letter', 'first', 'rhyme', 'syll', 'opp', 'alpha']);
let missed = 0;
/** After three rounds that were lost the friend stands by at every question. */
let least = 0;
let crossed = -1;
let times = 0;

const left = (s: GameState): boolean => toCross(s) >= 0 && (crossed !== s.index || times < (s.spare + s.spared > 0 ? 2 : 1));

export const FRIEND: Friend<GameState, GameEvent> = {
  waits: (s) => s.status === 'playing' && s.phase === 'ask' && !s.golden && !thinking(s),
  begin(s) { least = s.spare + s.spared > 2 ? 2 : 0; missed = least; crossed = -1; times = 0; },
  rules: { sign: 22, tip: 34, show: 50, latest: 34 },
  hear(events, _s, feed) {
    for (const e of events) {
      if (e.type === 'question' || e.type === 'golden') { feed.near(); for (let i = 0; i < (missed > 1 ? 5 : missed ? 2 : 0); i++) feed.wrong(`${i}`); }
      else if (e.type === 'answered') { missed = e.right ? least : missed + 1; feed.near(); }
      else if (e.type === 'spared') feed.wrong('spared');
      else if (e.type === 'half' || e.type === 'hint' || e.type === 'asked') feed.did();
    }
  },
  tip(s) {
    const q = current(s);
    if (ALOUD.has(q.idea)) return 'quiz.say';
    if (q.picture?.kind === 'things') return 'quiz.count';
    if (FINGERS.has(q.idea)) return 'quiz.fingers';
    // (a picture that shows the answer, and not just the thing that is asked about)
    if (q.picture && q.picture.kind !== 'thing') return 'quiz.look';
    return 'quiz.not';
  },
  can: left,
  // the friend crosses it out on the table: that is the showing
  show(s) {
    if (!left(s) || !crossOut(s)) return null;
    times = crossed === s.index ? times + 1 : 1;
    crossed = s.index;
    return { gestures: [] };
  },
};
