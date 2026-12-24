import { describe, expect, it } from 'vitest';
import { BOT, botMove } from './bot';
import { configFromLevel } from './config';
import { HINT_ODDS, HINT_STEPS, MAX_MULTIPLIER, NEXT_AFTER, POINTS, answer, applyBoosts, canAnswer, canNext, canUse, createGame, current, lifeline, missed, multiplier, next, thinking, tick } from './game';
import { adventureStars, allRight, goalProgress, noHelp, outcomeOf, perfectScore, xpFor } from './scoring';
import type { GameConfig, GameEvent, GameState, Lifeline, Question } from './types';

/** A round made by hand: question `n`'s right answer is at place `n % 4`. */
const question = (n: number): Question => ({ key: `q${n}`, idea: 'test', text: `Question ${n}?`, options: ['one', 'two', 'three', 'four'], right: n % 4, why: `Fact ${n}.` });
const round = (o: Partial<GameConfig> & { n?: number } = {}): GameConfig => ({
  mode: 'adventure', levelId: 'test', seed: 7, questions: Array.from({ length: o.n ?? 7 }, (_, i) => question(i)), need: 5, lifelines: ['half', 'friend'], ...o,
});
/** Steps, with what happened in them (the engine hands out one array again and again: copied here). */
function steps(s: GameState, n = 1): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < n; i++) out.push(...tick(s));
  return out;
}
/** Answers the question on the table, rightly or not, and goes on to the next (or to the end). */
function reply(s: GameState, right: boolean): GameEvent[] {
  const q = current(s);
  answer(s, right ? q.right : (q.right + 1) % 4);
  const ev = steps(s);
  steps(s, NEXT_AFTER);
  next(s);
  return [...ev, ...steps(s)];
}
const play = (s: GameState, rights: readonly boolean[]) => { for (const r of rights) reply(s, r); return s; };

describe('a round after two lost ones', () => {
  it('forgives a wrong answer: it goes, the question waits, and the round can still be won, without the stars for a round with no slip', () => {
    const s = createGame(round());
    applyBoosts(s, ['chance']);
    answer(s, 1);
    expect(steps(s)).toEqual([{ type: 'spared', option: 1 }]);
    expect(s).toMatchObject({ phase: 'ask', index: 0, spare: 0, spared: 1, right: 0, picks: [], hidden: [false, true, false, false] });
    expect(canAnswer(s, 1)).toBe(false);
    play(s, [true, true, true, true, true, true, true]);
    expect(s).toMatchObject({ status: 'won', right: 7 });
    expect([allRight(s), noHelp(s), adventureStars(s)]).toEqual([false, false, 1]);
    // the next slip counts
    const once = createGame(round());
    applyBoosts(once, ['chance']);
    answer(once, 1);
    steps(once);
    answer(once, 2);
    expect(steps(once)[0]).toMatchObject({ type: 'answered', right: false });
  });
});

describe('a question', () => {
  it('waits for an answer, shows it with its fact, and goes on only when asked', () => {
    const s = createGame(round());
    expect(s).toMatchObject({ status: 'playing', phase: 'ask', index: 0, picked: -1, score: 0, streak: 0 });
    expect(steps(s, 600)).toEqual([]);
    expect(s.phase).toBe('ask');
    answer(s, current(s).right);
    expect(steps(s)).toEqual([{ type: 'answered', right: true, option: 0, points: 10, streak: 1 }]);
    expect(s).toMatchObject({ phase: 'shown', picked: 0, right: 1, score: 10, gained: 10 });
    // nothing more can be picked, and no help taken, once the answer is shown
    expect(canAnswer(s, 1)).toBe(false);
    expect(canUse(s, 'half')).toBe(false);
    answer(s, 1);
    lifeline(s, 'half');
    expect(steps(s, 5)).toEqual([]);
    expect(s.picks).toEqual([0]);
  });

  it('takes „next” only a moment after the answer, so a key pressed twice does not skip the fact', () => {
    const s = createGame(round());
    answer(s, 0);
    steps(s);
    expect(canNext(s)).toBe(false);
    next(s);
    expect(steps(s, NEXT_AFTER - 1)).toEqual([]);
    expect(s.index).toBe(0);
    steps(s);
    expect(canNext(s)).toBe(true);
    next(s);
    expect(steps(s)).toEqual([{ type: 'question', index: 1 }]);
    expect(s).toMatchObject({ phase: 'ask', index: 1, picked: -1, hint: -1 });
    expect(s.hidden).toEqual([false, false, false, false]);
  });

  it('ignores an answer that is not one of the four', () => {
    const s = createGame(round());
    for (const bad of [-1, 4, 1.5, Number.NaN]) answer(s, bad);
    expect(s.input).toBeNull();
    expect(steps(s, 3)).toEqual([]);
  });

  it('raises `rev` with every change the screen shows, and only then', () => {
    const s = createGame(round());
    steps(s, 30);
    expect(s.rev).toBe(0);
    answer(s, 0);
    steps(s);
    expect(s.rev).toBe(1);
    steps(s, 30);
    expect(s.rev).toBe(1);
  });
});

describe('the score', () => {
  it('gives 10 points a right answer, times the row it stands in, to five', () => {
    expect([1, 2, 3, 4, 5, 6, 9].map(multiplier)).toEqual([1, 2, 3, 4, 5, 5, 5]);
    expect(multiplier(0)).toBe(1);
    const s = play(createGame(round()), [true, true, true, true, true, true, true]);
    expect(s.score).toBe(POINTS * (1 + 2 + 3 + 4 + 5 + 5 + 5));
    expect(s.score).toBe(perfectScore(7));
    expect(perfectScore(10)).toBe(400);
    expect(s.maxStreak).toBe(7);
    expect(MAX_MULTIPLIER).toBe(5);
  });

  it('starts the row again after an answer that was not right, and takes nothing away', () => {
    const s = createGame(round());
    reply(s, true);
    reply(s, true);
    expect(s.score).toBe(30);
    const ev = reply(s, false);
    expect(ev[0]).toEqual({ type: 'answered', right: false, option: 3, points: 0, streak: 0 });
    expect(s).toMatchObject({ score: 30, streak: 0, maxStreak: 2, right: 2 });
    reply(s, true);
    expect(s.score).toBe(40);
  });
});

describe('the two helps', () => {
  it('„half” takes away two wrong answers, never the right one, once a round', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s = createGame(round({ seed }));
      lifeline(s, 'half');
      expect(steps(s)).toEqual([{ type: 'half' }]);
      const q = current(s);
      expect(s.hidden.filter(Boolean)).toHaveLength(2);
      expect(s.hidden[q.right]).toBe(false);
      expect(s).toMatchObject({ used: 1, left: ['friend'] });
      // an answer taken away cannot be picked
      const gone = s.hidden.indexOf(true);
      expect(canAnswer(s, gone)).toBe(false);
      answer(s, gone);
      expect(steps(s)).toEqual([]);
      // and the help is spent
      expect(canUse(s, 'half')).toBe(false);
      lifeline(s, 'half');
      expect(steps(s)).toEqual([]);
      reply(s, true);
      expect(canUse(s, 'half')).toBe(false);
    }
  });

  it('the friend thinks a moment, then points at an answer still on the table', () => {
    const s = createGame(round());
    lifeline(s, 'friend');
    expect(steps(s)).toEqual([{ type: 'asked' }]);
    expect(thinking(s)).toBe(true);
    expect(steps(s, HINT_STEPS - 1)).toEqual([]);
    const ev = steps(s);
    expect(ev).toEqual([{ type: 'hint', option: s.hint }]);
    expect(thinking(s)).toBe(false);
    expect(s.hint).toBeGreaterThanOrEqual(0);
    expect(s).toMatchObject({ used: 1, left: ['half'] });
  });

  it('the friend is right four times in five, as the game says', () => {
    let right = 0;
    const tries = 3000;
    for (let seed = 1; seed <= tries; seed++) {
      const s = createGame(round({ seed }));
      lifeline(s, 'friend');
      steps(s, HINT_STEPS + 1);
      if (s.hint === current(s).right) right++;
      else expect(s.hint).not.toBe(-1);
    }
    expect(HINT_ODDS).toBe(0.8);
    expect(right / tries).toBeGreaterThan(0.77);
    expect(right / tries).toBeLessThan(0.83);
  });

  it('after „half”, the friend points only at what is left; and „half” after the friend leaves the friend\'s pick', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const a = createGame(round({ seed }));
      lifeline(a, 'half');
      steps(a);
      lifeline(a, 'friend');
      steps(a, HINT_STEPS + 1);
      expect(a.hidden[a.hint]).toBe(false);

      const b = createGame(round({ seed }));
      lifeline(b, 'friend');
      steps(b, HINT_STEPS + 1);
      lifeline(b, 'half');
      steps(b);
      expect(b.hidden[b.hint]).toBe(false);
      expect(b.hidden.filter(Boolean)).toHaveLength(2);
      expect(b.hidden[current(b).right]).toBe(false);
    }
  });

  it('an answer given while the friend still thinks ends the thinking', () => {
    const s = createGame(round());
    lifeline(s, 'friend');
    steps(s, 5);
    answer(s, current(s).right);
    const ev = steps(s, HINT_STEPS + 5);
    expect(ev.map((e) => e.type)).toEqual(['answered']);
    expect(thinking(s)).toBe(false);
  });

  it('a round can come without helps, or with one', () => {
    const none = createGame(round({ lifelines: [] }));
    for (const which of ['half', 'friend'] as Lifeline[]) { expect(canUse(none, which)).toBe(false); lifeline(none, which); }
    expect(steps(none, 3)).toEqual([]);
    const one = createGame(round({ lifelines: ['half'] }));
    expect(canUse(one, 'half')).toBe(true);
    expect(canUse(one, 'friend')).toBe(false);
  });
});

describe('the end of a round', () => {
  it('is won with five right of seven: the missed facts are read again first', () => {
    const s = createGame(round());
    play(s, [true, false, true, true, false, true]);
    const ev = reply(s, true);
    expect(ev.at(-1)).toEqual({ type: 'review', missed: 2 });
    expect(s).toMatchObject({ status: 'playing', phase: 'review', right: 5 });
    expect(missed(s).map((q) => q.key)).toEqual(['q1', 'q4']);
    // „next” is taken a moment later here too
    next(s);
    expect(steps(s, NEXT_AFTER - 1)).toEqual([]);
    steps(s);
    next(s);
    expect(steps(s)).toEqual([{ type: 'won', perfect: false }]);
    expect(s.status).toBe('won');
    expect(adventureStars(s)).toBe(2);
    expect(allRight(s)).toBe(false);
    expect(noHelp(s)).toBe(true);
    // a finished round takes nothing more
    answer(s, 0);
    next(s);
    expect(steps(s, 10)).toEqual([]);
  });

  it('is not won with four right: no stars, and a kind way back', () => {
    const s = createGame(round());
    play(s, [true, false, true, false, true, false, true]);
    expect(s.phase).toBe('review');
    steps(s, NEXT_AFTER);
    next(s);
    expect(steps(s)).toEqual([{ type: 'lost' }]);
    expect(s.status).toBe('lost');
    expect(adventureStars(s)).toBe(0);
    const o = outcomeOf(s);
    expect(o).toMatchObject({ mode: 'adventure', levelId: 'test', won: false, stars: 0, xp: 0, foodEaten: 4, cause: 'few' });
  });

  it('with every answer right ends at once, with nothing to read again', () => {
    const s = createGame(round());
    play(s, [true, true, true, true, true, true]);
    const ev = reply(s, true);
    expect(ev.at(-1)).toEqual({ type: 'won', perfect: true });
    expect(missed(s)).toEqual([]);
    expect(adventureStars(s)).toBe(3);
    const o = outcomeOf(s);
    expect(o).toMatchObject({ won: true, stars: 3, score: 250, foodEaten: 7, maxCombo: 7, powerUpsUsed: 0, xp: xpFor(s, 3) });
    expect(o.xp).toBe(25);
    expect(o.cause).toBeUndefined();
  });

  it('gives each star for its own thing: won, all right, no help', () => {
    const helped = createGame(round());
    lifeline(helped, 'half');
    steps(helped);
    play(helped, [true, true, true, true, true, true, true]);
    expect(helped.status).toBe('won');
    expect([allRight(helped), noHelp(helped), adventureStars(helped)]).toEqual([true, false, 2]);

    const both = createGame(round());
    lifeline(both, 'friend');
    steps(both, HINT_STEPS + 1);
    play(both, [true, false, true, true, true, true, true]);
    steps(both, NEXT_AFTER);
    next(both);
    steps(both);
    expect([both.status, adventureStars(both)]).toEqual(['won', 1]);
  });

  it('a big round has ten questions and is won with seven', () => {
    const cfg = round({ n: 10, need: 7 });
    const won = play(createGame(cfg), [true, true, true, false, false, false, true, true, true, true]);
    steps(won, NEXT_AFTER);
    next(won);
    steps(won);
    expect(won.status).toBe('won');
    const lost = play(createGame(cfg), [true, true, true, false, false, false, false, true, true, true]);
    steps(lost, NEXT_AFTER);
    next(lost);
    steps(lost);
    expect(lost.status).toBe('lost');
  });

  it('shows how far the round is by the questions answered', () => {
    const s = createGame(round());
    expect(goalProgress(s)).toEqual({ value: 0, max: 7 });
    reply(s, true);
    reply(s, false);
    expect(goalProgress(s)).toEqual({ value: 2, max: 7 });
  });
});

describe('the bot', () => {
  const run = (cfg: GameConfig, max = 60 * 60 * 5): GameState => {
    const s = createGame(cfg);
    for (let i = 0; i < max && s.status === 'playing'; i++) { botMove(s); tick(s); }
    return s;
  };

  it('reads the right answer, answers after a short pause and wins with three stars', () => {
    const s = run(round());
    expect(s.status).toBe('won');
    expect(adventureStars(s)).toBe(3);
    expect(s.used).toBe(0);
    // a pause before each answer and each „next”: it does not race
    expect(s.steps).toBeGreaterThanOrEqual(7 * (BOT.read + BOT.fact));
  });

  it('is the same round again from the same seed and the same moves', () => {
    const a = run(round({ seed: 5 }));
    const b = run(round({ seed: 5 }));
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('never needs more right answers than there are questions', () => {
    const level = { id: 'x', unit: 1, index: 1, title: { ro: 'x', en: 'x' }, ideas: [['count']], grade: 1, questions: 7, need: 5, lifelines: [] as Lifeline[] };
    expect(configFromLevel(level, [question(0), question(1)]).need).toBe(2);
    expect(configFromLevel(level, round().questions)).toMatchObject({ need: 5, mode: 'adventure', levelId: 'x' });
  });
});
