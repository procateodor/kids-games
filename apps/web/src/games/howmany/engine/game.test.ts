import { describe, expect, it } from 'vitest';
import { botMove, seen } from './bot';
import { configFromLevel } from './config';
import { cardsFor, easier, type Dealer } from './deal';
import {
  HINT_AFTER, IN_STEPS, IN_STEPS_LONG, MAX_ENCORES, OUT_STEPS, POINTS, STEP_MS, TELL_LEAD, TELL_PACE,
  addOne, asking, cardsOpen, createGame, current, done, have, pickCard, pickSide, progress, putIn, shook, takeBack, tapThing, tellAt, tellSaid, tellTotal, tick,
} from './game';
import { levelById } from './levels';
import { XP, adventureStars, fewMisses, firstTries, goalProgress, outcomeOf, xpFor } from './scoring';
import type { GameEvent, GameState } from './types';

const game = (id: string, seed = 7): GameState => createGame(configFromLevel(levelById(id)!, seed));

/** Steps the game and gathers what it tells. */
function run(s: GameState, steps: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < steps; i++) out.push(...tick(s));
  return out;
}
/** Steps until the task waits for the child. */
function toAsk(s: GameState): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < 400 && !asking(s) && s.status === 'playing'; i++) out.push(...tick(s));
  return out;
}
const types = (events: readonly GameEvent[]): string[] => events.map((e) => e.type);
/** The index of a card that is wrong, and of the one that is right. */
const wrongCard = (s: GameState): number => current(s).cards.findIndex((c, i) => c !== current(s).answer && !s.off[i]);
const rightCard = (s: GameState): number => current(s).cards.indexOf(current(s).answer);
/** Answers the task that waits, rightly, through the same input as a finger. */
function solve(s: GameState): void {
  for (let i = 0; i < 4000 && s.phase !== 'out' && s.status === 'playing'; i++) { botMove(s); tick(s); }
}
/** Lets the cheer pass and the next task arrive and wait. */
function onward(s: GameState): GameEvent[] {
  const out = run(s, OUT_STEPS);
  out.push(...toAsk(s));
  return out;
}

describe('a task', () => {
  it('arrives, waits for as long as it takes, cheers and gives way to the next', () => {
    const s = game('u1-2');
    expect(s.status).toBe('playing');
    expect(s.phase).toBe('in');
    expect(asking(s)).toBe(false);
    // the task is told with the first step; nothing can be touched while it arrives
    const first = tick(s);
    expect(first[0]).toMatchObject({ type: 'task', kind: 'count', form: 'count' });
    expect(tapThing(s, 0)).toBe(false);
    const arriving = run(s, IN_STEPS - 1);
    expect(types(arriving)).toEqual(['ask']);
    expect(s.phase).toBe('ask');
    // an hour of waiting changes nothing: there is no clock
    const before = { score: s.score, misses: s.misses, at: s.at };
    expect(run(s, 60 * 60)).toEqual([]);
    expect({ score: s.score, misses: s.misses, at: s.at }).toEqual(before);
    expect(s.timeMs).toBeCloseTo((IN_STEPS + 3600) * STEP_MS, 3);
    solve(s);
    expect(s.phase).toBe('out');
    expect(asking(s)).toBe(false);
    const next = run(s, OUT_STEPS);
    expect(types(next).filter((x) => x === 'task')).toHaveLength(1);
    expect(s.at).toBe(1);
    expect(s.phase).toBe('in');
  });

  it('where a thing comes or goes, or two groups join, the arrival is longer: it is there to be watched', () => {
    for (const id of ['u3-4', 'u6-1']) {
      const s = game(id);
      run(s, IN_STEPS + 1);
      expect(s.phase, id).toBe('in');
      run(s, IN_STEPS_LONG - IN_STEPS - 1);
      expect(s.phase, id).toBe('ask');
    }
  });

  it('ends the level after its last task, and then nothing moves', () => {
    const s = game('u1-2');
    let won = 0;
    for (let i = 0; i < 20000 && s.status === 'playing'; i++) { botMove(s); won += tick(s).filter((e) => e.type === 'won').length; }
    expect(s.status).toBe('won');
    expect(won).toBe(1);
    const step = s.step;
    expect(tick(s)).toEqual([]);
    expect(s.step).toBe(step);
    expect(tapThing(s, 0)).toBe(false);
    expect(pickCard(s, 0)).toBe(false);
    expect(progress(s)).toBe(s.cfg.tasks);
  });
});

describe('tap to count', () => {
  it('gives each thing the next number, in whatever order they are touched, and the last number ends the task', () => {
    const s = game('u1-2');
    toAsk(s);
    const t = current(s);
    expect(t.form).toBe('count');
    const order = Array.from({ length: t.n }, (_, i) => t.n - 1 - i);
    const told: GameEvent[] = [];
    order.forEach((i, k) => {
      expect(tapThing(s, i)).toBe(true);
      expect(s.marks[i]).toBe(k + 1);
      told.push(...tick(s));
    });
    const counts = told.filter((e) => e.type === 'count');
    expect(counts.map((e) => e.type === 'count' && e.n)).toEqual(order.map((_, k) => k + 1));
    expect(counts.at(-1)).toMatchObject({ last: true, n: t.n });
    expect(told.find((e) => e.type === 'right')).toMatchObject({ first: true, points: POINTS.first, n: t.n });
    expect(s.phase).toBe('out');
    expect(s.tapped).toBe(t.n);
  });

  it('a thing counted already only wobbles: it costs nothing and counts nothing', () => {
    const s = game('u1-2', 3);
    toAsk(s);
    // (a task of two things or more)
    while (current(s).n < 2) { solve(s); onward(s); }
    expect(tapThing(s, 0)).toBe(true);
    expect(shook(s, 'thing', 0)).toBe(false);
    expect(tapThing(s, 0)).toBe(false);
    expect(types(tick(s))).toEqual(['count', 'nope']);
    expect(shook(s, 'thing', 0)).toBe(true);
    expect(shook(s, 'thing', 1)).toBe(false);
    expect(s.count).toBe(1);
    expect(s.misses).toBe(0);
    expect(s.wrongs).toBe(0);
    // nothing outside the group can be touched
    expect(tapThing(s, -1)).toBe(false);
    expect(tapThing(s, current(s).n)).toBe(false);
  });

  it('where cards follow, they take a press only once everything is counted', () => {
    const s = game('u1-6');
    toAsk(s);
    const t = current(s);
    expect(t.form).toBe('countAsk');
    expect(cardsOpen(s)).toBe(false);
    expect(pickCard(s, rightCard(s))).toBe(false);
    for (let i = 0; i < t.n; i++) tapThing(s, i);
    expect(s.phase).toBe('ask');
    expect(cardsOpen(s)).toBe(true);
    expect(tick(s).filter((e) => e.type === 'count').at(-1)).toMatchObject({ last: true });
    expect(pickCard(s, rightCard(s))).toBe(true);
    expect(s.phase).toBe('out');
    // a counting task has no sides and no basket
    expect(pickSide(s, 0)).toBe(false);
    expect(putIn(s, 0)).toBe(false);
  });
});

describe('number cards', () => {
  it('a wrong card costs nothing: it steps back, the game counts aloud, and the right one still earns', () => {
    const s = game('u1-5');
    toAsk(s);
    const t = current(s);
    expect(t.kind).toBe('howmany');
    expect(tellTotal(t)).toBe(t.answer);
    const w = wrongCard(s);
    expect(pickCard(s, w)).toBe(true);
    expect(s.off[w]).toBe(true);
    expect(shook(s, 'card', w)).toBe(true);
    expect(s.score).toBe(0);
    expect(s.misses).toBe(1);
    expect(s.phase).toBe('ask');
    expect(types(tick(s))).toEqual(['wrong']);
    // the card that stepped back takes no second press
    expect(pickCard(s, w)).toBe(false);
    expect(s.misses).toBe(1);
    // the host's line is heard out first, then one number at a time is counted aloud, up to the answer and no further
    expect(run(s, TELL_LEAD - 2).filter((e) => e.type === 'tell')).toEqual([]);
    const tells = run(s, TELL_PACE * (t.answer + 3)).filter((e) => e.type === 'tell');
    expect(tells.map((e) => e.type === 'tell' && e.n)).toEqual(Array.from({ length: t.answer }, (_, i) => i + 1));
    expect(tells.at(-1)).toMatchObject({ last: true });
    expect(s.told).toBe(t.answer);
    expect(pickCard(s, rightCard(s))).toBe(true);
    expect(tick(s).find((e) => e.type === 'right')).toMatchObject({ first: false, points: POINTS.later });
    expect(s.score).toBe(POINTS.later);
    expect(s.firsts).toBe(0);
    expect(s.done).toBe(1);
  });

  it('a second wrong card, once the counting is over, has it counted again: the line says „together” and means it', () => {
    const s = game('u2-2');
    toAsk(s);
    while (current(s).cards.length < 3) { solve(s); onward(s); }
    const { answer } = current(s);
    pickCard(s, wrongCard(s));
    run(s, tellAt(answer, answer) + 5);
    expect(s.told).toBe(answer);
    pickCard(s, wrongCard(s));
    expect(run(s, tellAt(answer, answer) + 5).filter((e) => e.type === 'tell')).toHaveLength(answer);
  });

  it('counts slowly enough to be said and followed; past ten the full ten goes by quickly and unsaid', () => {
    const at = (total: number): number[] => Array.from({ length: total }, (_, i) => tellAt(i + 1, total));
    for (const total of [1, 5, 10, 13, 20]) {
      at(total).forEach((step, i, all) => {
        // a number that is said has more than half a second to itself
        if (i && tellSaid(i, total)) expect((step - all[i - 1]!) * STEP_MS, `${total}: ${i}`).toBeGreaterThan(600);
      });
      expect(at(total).at(-1)! * STEP_MS, `${total}`).toBeLessThan(10_000);
      expect(tellSaid(total, total)).toBe(true);
    }
  });

  it('beside a row of numbers there is still a choice to make: three cards at least where the level has that many', () => {
    // 4 5 6 _ in a range to seven: 7 has no free neighbour near, the cards used to be 7 and 3 alone
    for (let seed = 1; seed <= 40; seed++) {
      expect(cardsFor({ rng: seed }, 7, 3, [1, 7], true, [4, 5, 6, 7])).toHaveLength(3);
      expect(cardsFor({ rng: seed }, 15, 4, [10, 15], false, [12, 13, 14, 15])).toHaveLength(3);
      expect(cardsFor({ rng: seed }, 20, 4, [1, 20], false, [17, 18, 19, 20])).toHaveLength(4);
    }
  });

  it(`after ${HINT_AFTER} wrong tries the right card is pointed at`, () => {
    const s = game('u2-2');
    toAsk(s);
    // (a task with three cards, so that two can be wrong)
    while (current(s).cards.length < 3) { solve(s); onward(s); }
    pickCard(s, wrongCard(s));
    expect(s.hint).toBe(false);
    expect(tick(s)[0]).toMatchObject({ type: 'wrong', hint: false });
    pickCard(s, wrongCard(s));
    expect(s.hint).toBe(true);
    expect(tick(s)[0]).toMatchObject({ type: 'wrong', hint: true });
    pickCard(s, rightCard(s));
    expect(s.hint).toBe(false);
    expect(pickCard(s, -1)).toBe(false);
    expect(pickCard(s, 9)).toBe(false);
  });

  it('never offers two equal cards, always offers the right one, and keeps to the range it is given', () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const [lo, hi] of [[1, 3], [1, 5], [1, 10], [10, 15], [1, 20]] as const) {
        const d = { rng: seed };
        const answer = lo + (seed % (hi - lo + 1));
        for (const want of [2, 3, 4]) {
          const cards = cardsFor(d, answer, want, [lo, hi], seed % 2 === 0);
          expect(new Set(cards).size, `${seed} ${lo}-${hi}`).toBe(cards.length);
          expect(cards).toContain(answer);
          expect(cards.length).toBe(Math.min(want, hi - lo + 1));
          for (const c of cards) { expect(c).toBeGreaterThanOrEqual(lo); expect(c).toBeLessThanOrEqual(hi); }
        }
        // sorted where asked
        const sorted = cardsFor(d, answer, 3, [lo, hi], true);
        expect(sorted).toEqual([...sorted].sort((a, b) => a - b));
        // a number to keep off the cards stays off them
        const skip = answer === lo ? lo + 1 : answer - 1;
        expect(cardsFor(d, answer, 2, [lo, hi], false, [skip])).not.toContain(skip);
      }
    }
  });
});

describe('more or fewer', () => {
  it('the other group costs nothing: it steps back and both are shown with their numbers', () => {
    const s = game('u3-2');
    toAsk(s);
    const t = current(s);
    expect(t.form).toBe('fewer');
    expect(tellTotal(t)).toBe(0);
    expect(s.teach).toBe(-1);
    expect(pickSide(s, 1 - t.answer)).toBe(true);
    expect(s.off[1 - t.answer]).toBe(true);
    expect(s.teach).toBe(0);
    expect(shook(s, 'side', 1 - t.answer)).toBe(true);
    expect(pickSide(s, 1 - t.answer)).toBe(false);
    expect(pickSide(s, 2)).toBe(false);
    // the cards' own press does nothing here
    expect(pickCard(s, 0)).toBe(false);
    expect(pickSide(s, t.answer)).toBe(true);
    expect(s.phase).toBe('out');
    expect(s.misses).toBe(1);
  });

  it('two number cards are compared the same way', () => {
    const s = game('u6-3');
    toAsk(s);
    const t = current(s);
    expect(t.form).toBe('moreNum');
    expect(t.groups).toHaveLength(0);
    expect(t.cards).toHaveLength(2);
    expect(t.answer).toBe(t.cards[0]! > t.cards[1]! ? 0 : 1);
    expect(seen(t)).toBe(t.answer);
    expect(pickSide(s, t.answer)).toBe(true);
    expect(s.firsts).toBe(1);
  });
});

describe('the basket', () => {
  const basket = (): GameState => { const s = game('u2-5'); toAsk(s); return s; };

  it('takes things one by one, gives the last back, and the green key says "that is how many"', () => {
    const s = basket();
    const t = current(s);
    expect(t.form).toBe('give');
    expect(t.groups[0]!.n).toBeGreaterThan(t.n);
    // nothing in it yet: the green key and the basket only wobble
    expect(done(s)).toBe(false);
    expect(shook(s, 'done')).toBe(true);
    expect(takeBack(s)).toBe(false);
    expect(shook(s, 'basket')).toBe(true);
    expect(types(tick(s))).toEqual(['nope', 'nope']);
    expect(s.misses).toBe(0);
    for (let i = 0; i < t.n; i++) expect(putIn(s, i)).toBe(true);
    expect(have(s)).toBe(t.n);
    // the same thing does not go in twice; nothing outside the heap goes in
    expect(putIn(s, 0)).toBe(false);
    expect(putIn(s, -1)).toBe(false);
    expect(putIn(s, t.groups[0]!.n)).toBe(false);
    expect(tick(s).filter((e) => e.type === 'put').map((e) => e.type === 'put' && e.n)).toEqual(Array.from({ length: t.n }, (_, i) => i + 1));
    expect(takeBack(s)).toBe(true);
    expect(have(s)).toBe(t.n - 1);
    expect(tick(s)).toEqual([{ type: 'back', n: t.n - 1 }]);
    expect(putIn(s, t.n - 1)).toBe(true);
    expect(done(s)).toBe(true);
    expect(s.phase).toBe('out');
    expect(s.firsts).toBe(1);
    // the heap's key belongs to the box of ten
    expect(addOne(s)).toBe(false);
  });

  it('too many or too few costs nothing: the things are paired with the card\'s dots and the child goes on', () => {
    const s = basket();
    const t = current(s);
    for (let i = 0; i <= t.n; i++) putIn(s, i);
    expect(s.paired).toBe(false);
    expect(done(s)).toBe(true);
    expect(s.phase).toBe('ask');
    expect(s.paired).toBe(true);
    expect(s.over).toBe(1);
    expect(s.misses).toBe(1);
    // nothing was taken out of the basket
    expect(have(s)).toBe(t.n + 1);
    expect(run(s, 2).find((e) => e.type === 'wrong')).toMatchObject({ over: 1, hint: false });
    takeBack(s); takeBack(s);
    expect(done(s)).toBe(true);
    expect(s.over).toBe(-1);
    expect(s.hint).toBe(true);
    putIn(s, t.n - 1);
    expect(have(s)).toBe(t.n);
    expect(done(s)).toBe(true);
    expect(s.phase).toBe('out');
    expect(s.score).toBe(POINTS.later);
  });
});

describe('the box of ten', () => {
  it('is filled from the heap one by one and emptied the same way; a full box takes no more', () => {
    const s = game('u5-2');
    toAsk(s);
    const t = current(s);
    expect(t.form).toBe('fill');
    expect(t.boxes).toBe(1);
    for (let i = 0; i < 10; i++) expect(addOne(s)).toBe(true);
    expect(have(s)).toBe(10);
    expect(addOne(s)).toBe(false);
    expect(shook(s, 'heap')).toBe(true);
    expect(s.placed).toBe(10);
    while (have(s) > t.n) expect(takeBack(s)).toBe(true);
    while (have(s) < t.n) addOne(s);
    expect(done(s)).toBe(true);
    expect(s.phase).toBe('out');
    expect(s.misses).toBe(0);
    // the basket's own press does nothing here
    expect(putIn(s, 0)).toBe(false);
    expect(takeBack(s)).toBe(false);
    expect(done(s)).toBe(false);
  });

  it('two boxes hold the numbers past ten', () => {
    const s = game('u7-2');
    toAsk(s);
    const t = current(s);
    expect(t.form).toBe('fill');
    expect(t.boxes).toBe(2);
    expect(t.n).toBeGreaterThanOrEqual(10);
    for (let i = 0; i < t.n; i++) addOne(s);
    expect(done(s)).toBe(true);
    expect(s.firsts).toBe(1);
  });
});

describe('the first task of a new kind is shown', () => {
  it('tap to count: the hand points at the thing to touch', () => {
    const s = game('u1-1');
    expect(current(s).guide).toBe(true);
    toAsk(s);
    expect(s.hint).toBe(true);
    expect(s.queue.filter((t) => t.guide)).toHaveLength(1);
  });

  it('how many: the game counts aloud first, then points at the card', () => {
    const s = game('u1-4');
    const t = current(s);
    expect(t.guide).toBe(true);
    toAsk(s);
    expect(s.teach).toBe(0);
    expect(s.hint).toBe(false);
    const tells = run(s, tellAt(t.answer, t.answer)).filter((e) => e.type === 'tell');
    expect(tells).toHaveLength(t.answer);
    expect(s.hint).toBe(true);
    // a shown task still counts as the child's own
    pickCard(s, rightCard(s));
    expect(s.firsts).toBe(1);
    // the next task of the level is not shown
    onward(s);
    expect(current(s).guide).toBe(false);
    expect(s.teach).toBe(-1);
    expect(s.hint).toBe(false);
    expect(run(s, 200)).toEqual([]);
  });

  it('a level that introduces nothing shows nothing', () => {
    expect(game('u1-2').queue.some((t) => t.guide)).toBe(false);
  });
});

describe('what went wrong comes back once more, easier', () => {
  it('two tasks on, as the same task with the same numbers, in a row, all alike, with two cards', () => {
    const s = game('u2-2');
    toAsk(s);
    const before = s.queue.length;
    const t = current(s);
    expect(t.cards.length).toBe(3);
    pickCard(s, wrongCard(s));
    pickCard(s, rightCard(s));
    expect(s.queue.length).toBe(before + 1);
    expect(s.encores).toBe(1);
    const e = s.queue[s.at + 2]!;
    expect(e.easy).toBe(true);
    expect(e.guide).toBe(false);
    expect(e.form).toBe(t.form);
    expect(e.n).toBe(t.n);
    expect(e.answer).toBe(t.answer);
    expect(e.what).not.toBe(t.what);
    expect(e.cards).toHaveLength(2);
    expect(e.cards).toContain(t.answer);
    expect(e.cards.length).toBeLessThan(t.cards.length);
    for (const g of e.groups) {
      expect(g.lay).toBe('line');
      expect(new Set(g.tints).size).toBe(1);
      expect(new Set(g.sizes).size).toBe(1);
      expect(g.what).toBe(e.what);
    }
    // the bar does not move back, and the task brought back does not move it on
    expect(goalProgress(s)).toEqual({ value: 1, max: s.cfg.tasks });
    onward(s); solve(s); onward(s);
    expect(current(s)).toBe(e);
    const done0 = s.done;
    const firsts0 = s.firsts;
    solve(s);
    expect(s.done).toBe(done0);
    expect(s.firsts).toBe(firsts0);
    expect(s.score).toBe(POINTS.later + POINTS.first * 2);
  });

  it('a task brought back is not brought back again, however it goes', () => {
    const s = game('u2-2');
    toAsk(s);
    pickCard(s, wrongCard(s));
    pickCard(s, rightCard(s));
    onward(s); solve(s); onward(s);
    expect(current(s).easy).toBe(true);
    const length = s.queue.length;
    pickCard(s, wrongCard(s));
    pickCard(s, rightCard(s));
    expect(s.queue.length).toBe(length);
    expect(s.encores).toBe(1);
    expect(s.misses).toBe(2);
  });

  it('the last task comes back at the very end, and the level ends after it', () => {
    const s = game('u1-5');
    toAsk(s);
    while (s.at < s.cfg.tasks - 1) { solve(s); onward(s); }
    pickCard(s, wrongCard(s));
    pickCard(s, rightCard(s));
    expect(s.queue.length).toBe(s.cfg.tasks + 1);
    expect(s.queue.at(-1)!.easy).toBe(true);
    // every task of the level's own is done, yet the bar waits for the level to end
    expect(s.done).toBe(s.cfg.tasks);
    expect(progress(s)).toBe(s.cfg.tasks - 1);
    onward(s);
    expect(s.status).toBe('playing');
    solve(s);
    run(s, OUT_STEPS);
    expect(s.status).toBe('won');
    expect(progress(s)).toBe(s.cfg.tasks);
  });

  it(`at most ${MAX_ENCORES} in a level: it stays short however it goes`, () => {
    const s = game('u2-2');
    for (let i = 0; i < 40000 && s.status === 'playing'; i++) { botMove(s, true); tick(s); }
    expect(s.status).toBe('won');
    expect(s.encores).toBe(MAX_ENCORES);
    expect(s.queue.length).toBe(s.cfg.tasks + MAX_ENCORES);
    expect(s.queue.filter((t) => t.easy)).toHaveLength(MAX_ENCORES);
  });

  it('the basket comes back with fewer spare things and its dots to pair with from the start', () => {
    const s = game('u2-5');
    toAsk(s);
    const t = current(s);
    for (let i = 0; i <= t.n; i++) putIn(s, i);
    done(s);
    takeBack(s);
    done(s);
    const e = s.queue[s.at + 2]!;
    expect(e.form).toBe('give');
    expect(e.groups[0]!.n).toBe(Math.min(t.groups[0]!.n, t.n + 1));
    onward(s); solve(s); onward(s);
    expect(current(s)).toBe(e);
    expect(s.paired).toBe(true);
    expect(s.over).toBe(0);
  });

  it('two groups come back with their numbers shown from the start', () => {
    const s = game('u3-1');
    toAsk(s);
    const t = current(s);
    pickSide(s, 1 - t.answer);
    pickSide(s, t.answer);
    onward(s); solve(s);
    run(s, OUT_STEPS);
    expect(current(s).easy).toBe(true);
    expect(s.teach).toBe(-1);
    toAsk(s);
    expect(s.teach).toBe(0);
    expect(current(s).groups.map((g) => g.n)).toEqual(t.groups.map((g) => g.n));
  });

  it('is the same for the same seed', () => {
    const t = game('u4-8', 5).queue[0]!;
    const a: Dealer = { rng: 99, lastN: t.n, lastWhat: t.what };
    const b: Dealer = { rng: 99, lastN: t.n, lastWhat: t.what };
    expect(easier(a, t)).toEqual(easier(b, t));
    expect(a.rng).toBe(b.rng);
  });
});

describe('the stars reward care, never speed', () => {
  it('three for a level played with care, however long it takes', () => {
    const s = game('u2-2');
    toAsk(s);
    // a long look at every task
    for (let i = 0; i < 4000 && s.status === 'playing'; i++) {
      if (asking(s)) run(s, 60 * 30);
      solve(s);
      run(s, OUT_STEPS + IN_STEPS_LONG);
    }
    expect(s.status).toBe('won');
    expect(adventureStars(s)).toBe(3);
    expect(fewMisses(s) && firstTries(s)).toBe(true);
    const o = outcomeOf(s);
    expect(o).toMatchObject({ won: true, stars: 3, mode: 'adventure', levelId: 'u2-2', score: s.cfg.tasks * POINTS.first, foodEaten: s.cfg.tasks, maxCombo: s.cfg.tasks, powerUpsUsed: 0, xp: XP.base + 3 * XP.perStar });
    expect(o.durationMs).toBe(Math.round(s.timeMs));
  });

  it('one star for finishing, one for few wrong tries, one for nearly every task at the first try', () => {
    const s = game('u2-2');
    expect(adventureStars(s)).toBe(0);
    expect(xpFor(s, 0)).toBe(0);
    expect(outcomeOf(s)).toMatchObject({ won: false, stars: 0, xp: 0 });
    toAsk(s);
    // one slip: still within what the level allows
    pickCard(s, wrongCard(s));
    for (let i = 0; i < 40000 && s.status === 'playing'; i++) { botMove(s); tick(s); }
    expect(s.misses).toBe(1);
    expect(s.firsts).toBe(s.cfg.tasks - 1);
    expect(s.cfg.par).toEqual({ misses: 3, first: s.cfg.tasks - 1 });
    expect(adventureStars(s)).toBe(3);
    expect(s.maxStreak).toBe(s.cfg.tasks);

    const careless = game('u2-2');
    for (let i = 0; i < 40000 && careless.status === 'playing'; i++) { botMove(careless, true); tick(careless); }
    expect(careless.status).toBe('won');
    expect(careless.misses).toBeGreaterThan(careless.cfg.par.misses);
    expect(fewMisses(careless)).toBe(false);
    expect(firstTries(careless)).toBe(false);
    expect(adventureStars(careless)).toBe(1);
    // every task was still done, and each still earned
    expect(careless.done).toBe(careless.cfg.tasks);
    expect(careless.score).toBeGreaterThan(0);
  });
});
