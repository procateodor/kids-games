import { describe, expect, it } from 'vitest';
import { botMove } from './bot';
import { GOLDEN, NEXT_AFTER, SPARK_ROW, answer, applyBoosts, canUse, createGame, current, next, tick } from './game';
import { EXTRAS_FROM, LEVELS, levelById } from './levels';
import { adventureStars, allRight, noHelp, outcomeOf, perfectScore } from './scoring';
import type { GameConfig, GameEvent, GameState, Question } from './types';

const question = (n: number): Question => ({ key: `q${n}`, idea: 'test', text: `Question ${n}?`, options: ['one', 'two', 'three', 'four'], right: n % 4, why: `Fact ${n}.` });
const round = (o: Partial<GameConfig> & { n?: number } = {}): GameConfig => ({
  mode: 'adventure', levelId: 'test', seed: 7, questions: Array.from({ length: o.n ?? 7 }, (_, i) => question(i)), need: 5, lifelines: ['half', 'friend'], extras: true, ...o,
});
const steps = (s: GameState, n = 1): GameEvent[] => { const out: GameEvent[] = []; for (let i = 0; i < n; i++) out.push(...tick(s)); return out; };
const pick = (s: GameState, right: boolean): GameEvent[] => { const q = current(s); answer(s, right ? q.right : (q.right + 1) % 4); return steps(s); };
const on = (s: GameState): GameEvent[] => { steps(s, NEXT_AFTER); next(s); return steps(s); };
const play = (s: GameState, rights: readonly boolean[]): GameState => { for (const r of rights) { pick(s, r); on(s); } return s; };

describe('the spark (D-254)', () => {
  it('comes with the fourth right answer in a row, and gives the next slip one more choice', () => {
    const s = play(createGame(round()), [true, true, true]);
    expect(s.spark).toBe(false);
    expect(pick(s, true).map((e) => e.type)).toEqual(['answered', 'spark']);
    expect(SPARK_ROW).toBe(4);
    on(s);
    const q = current(s);
    const slip = (q.right + 1) % 4;
    expect(pick(s, false)).toEqual([{ type: 'spared', option: slip, spark: true }]);
    expect(s).toMatchObject({ spark: false, sparked: 1, spared: 0, phase: 'ask', index: 4, streak: 0 });
    expect(s.hidden[slip]).toBe(true);
    expect(pick(s, true)[0]).toMatchObject({ type: 'answered', right: true, streak: 1 });
    on(s);
    // the next one counts
    expect(pick(s, false)[0]).toMatchObject({ type: 'answered', right: false });
  });

  it('costs the star for a round with no slip, but not the one for a round without help; the quests count it', () => {
    const s = play(createGame(round()), [true, true, true, true]);
    pick(s, false);
    play(s, [true, true, true]);
    expect(s.status).toBe('won');
    expect([allRight(s), noHelp(s), adventureStars(s)]).toEqual([false, true, 2]);
    expect(outcomeOf(s).powerUpsUsed).toBe(1);
  });

  it('goes before a chance that was lent, is one at a time, and does not come with the last question', () => {
    const s = createGame(round({ n: 10, need: 7 }));
    applyBoosts(s, ['chance']);
    play(s, [true, true, true, true]);
    pick(s, false);
    expect(s).toMatchObject({ spare: 1, sparked: 1 });
    const long = createGame(round({ n: 9 }));
    const seen: GameEvent[] = [];
    for (let i = 0; i < 9; i++) { seen.push(...pick(long, true)); on(long); }
    expect(seen.filter((e) => e.type === 'spark')).toHaveLength(1);
    const four = play(createGame(round({ n: 4, need: 3 })), [true, true, true]);
    expect(pick(four, true).map((e) => e.type)).toEqual(['answered']);
  });

  it('is brought in, with its tip, by the first unit’s fifth round, and there is none before', () => {
    expect(LEVELS.filter((l) => !l.extras).map((l) => l.id)).toEqual(['u1-1', 'u1-2', 'u1-3', 'u1-4']);
    expect(levelById(`u1-${EXTRAS_FROM}`)!.tip!.ro).toContain('scânteie');
    const s = play(createGame(round({ extras: undefined })), [true, true, true]);
    expect(pick(s, true).map((e) => e.type)).toEqual(['answered']);
  });
});

describe('the golden question (D-254)', () => {
  const reviewed = (rights: readonly boolean[], cfg = round()): GameState => play(createGame(cfg), rights);

  it('asks one of the facts just read again once more, its answers in another order, after a round that is won', () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = reviewed([true, false, true, false, true, true, true], round({ seed }));
      expect(s.phase).toBe('review');
      expect(on(s)).toEqual([{ type: 'golden' }]);
      const q = current(s);
      const was = s.cfg.questions.find((x) => x.key === q.key)!;
      expect(['q1', 'q3']).toContain(q.key);
      expect(q.options[q.right]).toBe(was.options[was.right]);
      expect(q.right).not.toBe(was.right);
      expect([...q.options].sort()).toEqual([...was.options].sort());
      expect(canUse(s, 'half') || canUse(s, 'friend')).toBe(false);
    }
  });

  it('only gives: known, it is worth its points; not known, nothing changes', () => {
    for (const known of [true, false]) {
      const s = reviewed([true, false, true, true, true, true, true]);
      on(s);
      const { score, right, picks } = s;
      expect(pick(s, known)).toEqual([{ type: 'goldenAnswered', right: known, points: known ? GOLDEN : 0 }]);
      expect(on(s)).toEqual([{ type: 'won', perfect: false }]);
      expect(s).toMatchObject({ right, picks, score: score + (known ? GOLDEN : 0), known });
      expect(adventureStars(s)).toBe(2);
    }
  });

  it('does not make a round with a slip worth more than one without', () => {
    for (let slip = 0; slip < 7; slip++) {
      const s = reviewed(Array.from({ length: 7 }, (_, i) => i !== slip));
      on(s);
      pick(s, true);
      expect(s.score, `slip ${slip}`).toBeLessThanOrEqual(perfectScore(7));
    }
  });

  it('does not come after a round not won, nor after one with nothing new', () => {
    const lost = reviewed([true, false, false, false, true, true, true]);
    expect(on(lost)).toEqual([{ type: 'lost' }]);
    const s = createGame(round());
    for (let i = 0; i < 6000 && s.status === 'playing'; i++) { botMove(s); expect(tick(s).some((e) => e.type === 'golden')).toBe(false); }
    expect(s.status).toBe('won');
  });

  it('the bot answers it and the round ends', () => {
    const s = reviewed([true, false, true, true, true, true, true]);
    for (let i = 0; i < 600 && s.status === 'playing'; i++) { botMove(s); tick(s); }
    expect(s).toMatchObject({ status: 'won', known: true });
  });
});
