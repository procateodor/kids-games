import { describe, expect, it } from 'vitest';
import { botTurn } from './bot';
import { configForEndless, configFromLevel } from './config';
import { BETWEEN_MS, LOOK_MS, POINTS, STEP_MS, SWAP_WARN_MS, createGame, pairPoints, partnerOf, tick, turn } from './game';
import { CARD_MAX, CARD_MIN, SHAPES, cellOf, fitGrid, holeOf, slotAt, stepFrom } from './layout';
import { levelById } from './levels';
import { adventureStars, outcomeOf } from './scoring';
import { FRIENDS, THING_OF, friendOf, isFriend, type Card, type GameConfig, type GameState, type PairsEvent } from './types';

const level = (id: string, seed = 7): GameConfig => configFromLevel(levelById(id)!, seed);
/** A plain board for the rules: `pairs` pairs, no peek, nothing else asked. */
const plain = (pairs: number, more: Partial<GameConfig> = {}): GameConfig => ({
  mode: 'adventure', levelId: 'test', seed: 5, boards: [{ pairs, kind: 'same', peekMs: 0 }], turnLimit: 0, clockMs: 0, clockPerPairMs: 0,
  clockCapMs: 0, clockPerMistakeMs: 0, mistakeBudget: 0, swapEveryMs: 0, par: { three: 1, two: 2 }, ...more,
});
const steps = (s: GameState, ms: number): PairsEvent[] => {
  const all: PairsEvent[] = [];
  for (let i = 0; i < Math.ceil(ms / STEP_MS); i++) all.push(...tick(s));
  return all;
};
/** The two cards of pair `n`, and a card of another pair. */
const pairOf = (s: GameState, n: number): [Card, Card] => s.cards.filter((c) => c.pair === n) as [Card, Card];
const types = (ev: readonly PairsEvent[]) => ev.map((e) => e.type);

describe('the deal', () => {
  it('lays every pair twice over the slots, the same for the same seed', () => {
    const s = createGame(plain(6));
    expect(s.cards).toHaveLength(12);
    expect(s.cards.map((c) => c.slot).sort((a, b) => a - b)).toEqual([...Array(12).keys()]);
    for (let p = 0; p < 6; p++) {
      const [a, b] = pairOf(s, p);
      expect(a.face).toBe(b.face);
      expect(partnerOf(s, a)).toBe(b);
    }
    expect(s.cards.every((c) => !c.up && !c.matched && !c.seen)).toBe(true);
    expect(createGame(plain(6)).cards).toEqual(s.cards);
    expect(createGame(plain(6, { seed: 6 })).cards.map((c) => c.slot)).not.toEqual(s.cards.map((c) => c.slot));
  });

  it('shows the friends first, and their things once a board has more pairs than friends', () => {
    const small = createGame(plain(5));
    expect(small.cards.every((c) => isFriend(c.face))).toBe(true);
    const big = createGame(plain(12));
    const faces = new Set(big.cards.map((c) => c.face));
    expect(faces.size).toBe(12);
    for (const who of FRIENDS) expect(faces.has(who)).toBe(true);
  });

  it('on a board of friends and things, a pair is a friend and what is theirs', () => {
    const s = createGame(plain(7, { boards: [{ pairs: 7, kind: 'belong', peekMs: 0 }] }));
    for (let p = 0; p < 7; p++) {
      const [a, b] = pairOf(s, p);
      const friend = isFriend(a.face) ? a : b;
      const thing = friend === a ? b : a;
      expect(isFriend(friend.face) && !isFriend(thing.face)).toBe(true);
      expect(thing.face).toBe(THING_OF[friendOf(friend.face)]);
      expect(friendOf(thing.face)).toBe(friend.face);
    }
  });
});

describe('the peek', () => {
  it('shows every card, then turns them all down; the clock waits for it', () => {
    const s = createGame(plain(3, { boards: [{ pairs: 3, kind: 'same', peekMs: 2000 }], clockMs: 30_000 }));
    expect(s.stage).toBe('peek');
    expect(s.cards.every((c) => c.up && c.seen)).toBe(true);
    expect(types(steps(s, 1900))).toEqual([]);
    expect(types(steps(s, 200))).toEqual(['peekEnd']);
    expect(s.stage).toBe('play');
    expect(s.cards.every((c) => !c.up && c.seen)).toBe(true);
    expect(s.clockMs).toBeGreaterThan(29_800);
  });

  it('ends at once on a press, which turns no card', () => {
    const s = createGame(plain(2, { boards: [{ pairs: 2, kind: 'same', peekMs: 3000 }] }));
    expect(types(turn(s, 0))).toEqual(['peekEnd']);
    expect(s.cards.every((c) => !c.up)).toBe(true);
    expect(s.picked).toEqual([]);
  });
});

describe('turning cards', () => {
  it('a pair stays up and scores; a row of pairs without a mistake scores more', () => {
    const s = createGame(plain(3));
    const [a, b] = pairOf(s, 0);
    expect(types(turn(s, a.id))).toEqual(['up']);
    expect(types(turn(s, a.id))).toEqual([]);
    const ev = turn(s, b.id);
    expect(types(ev)).toEqual(['up', 'pair']);
    expect(a.matched && b.matched && a.up && b.up).toBe(true);
    expect(s.score).toBe(POINTS.pair);
    const [c, d] = pairOf(s, 1);
    turn(s, c.id); turn(s, d.id);
    expect(s.streak).toBe(2);
    expect(s.score).toBe(POINTS.pair + pairPoints(2));
    expect(types(turn(s, a.id))).toEqual([]);
    expect(s.turns).toBe(2);
  });

  it('two that differ turn back after a look', () => {
    const s = createGame(plain(3));
    const [a] = pairOf(s, 0);
    const [c] = pairOf(s, 1);
    turn(s, a.id);
    expect(types(turn(s, c.id))).toEqual(['up', 'miss']);
    expect(a.up && c.up).toBe(true);
    expect(types(steps(s, LOOK_MS - 100))).toEqual([]);
    expect(steps(s, 200)).toEqual([{ type: 'down', a: a.id, b: c.id }]);
    expect(a.up || c.up).toBe(false);
    expect(s.picked).toEqual([]);
  });

  it('a third press is never lost: it turns the two back at once and turns the new card', () => {
    const s = createGame(plain(3));
    const [a] = pairOf(s, 0);
    const [c] = pairOf(s, 1);
    const [e] = pairOf(s, 2);
    turn(s, a.id); turn(s, c.id);
    expect(types(turn(s, e.id))).toEqual(['down', 'up']);
    expect(a.up || c.up).toBe(false);
    expect(e.up).toBe(true);
    expect(s.picked).toEqual([e.id]);
    // and a press on one of the two being looked at only turns them back
    turn(s, a.id);
    expect(types(turn(s, a.id))).toEqual(['down']);
    expect(s.picked).toEqual([]);
    // nothing is left to turn back later
    expect(types(steps(s, LOOK_MS * 2))).toEqual([]);
  });

  it('counts a mistake only when the player had seen enough to know better', () => {
    const s = createGame(plain(4));
    const [a, a2] = pairOf(s, 0);
    const [b, b2] = pairOf(s, 1);
    const [c] = pairOf(s, 2);
    // two cards nobody has seen: no mistake
    turn(s, a.id);
    expect(turn(s, b.id).at(-1)).toMatchObject({ type: 'miss', mistake: false });
    // the second card had been seen and is not the partner: a mistake
    turn(s, c.id);
    expect(turn(s, a.id).at(-1)).toMatchObject({ type: 'miss', mistake: true });
    expect(s.mistakes).toBe(1);
    // a2 has not been seen, but its partner has, and another card is turned: a mistake
    turn(s, a2.id);
    expect(turn(s, b2.id).at(-1)).toMatchObject({ type: 'miss', mistake: true });
    expect(s.mistakes).toBe(2);
    // a mistake ends the row of pairs
    turn(s, a.id); turn(s, a2.id);
    expect(s.streak).toBe(1);
    turn(s, b.id); turn(s, b2.id);
    expect(s.streak).toBe(2);
    turn(s, c.id); turn(s, a.id);
    expect(s.streak).toBe(2);
    expect(s.maxStreak).toBe(2);
  });

  it('the level is won with the last pair, with points for speed', () => {
    const s = createGame(plain(2));
    for (const p of [0, 1]) { const [a, b] = pairOf(s, p); turn(s, a.id); expect(s.status).toBe('playing'); turn(s, b.id); }
    expect(s.status).toBe('won');
    expect(s.score).toBe(POINTS.pair + pairPoints(2) + POINTS.second * 12);
    expect(adventureStars(s)).toBe(3);
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', won: true, stars: 3, maxCombo: 2, xp: 25 });
    expect(types(turn(s, 0))).toEqual([]);
    expect(types(tick(s))).toEqual([]);
  });

  it('stars follow the mistakes', () => {
    const s = createGame(plain(2));
    s.status = 'won';
    s.mistakes = 1; expect(adventureStars(s)).toBe(3);
    s.mistakes = 2; expect(adventureStars(s)).toBe(2);
    s.mistakes = 3; expect(adventureStars(s)).toBe(1);
    s.status = 'lost'; expect(adventureStars(s)).toBe(0);
  });
});

describe('what a level may ask', () => {
  it('a count of tries: the run is lost when they are spent with pairs left', () => {
    const s = createGame(plain(3, { turnLimit: 2 }));
    const [a] = pairOf(s, 0);
    const [b] = pairOf(s, 1);
    const [c] = pairOf(s, 2);
    turn(s, a.id); turn(s, b.id);
    expect(s.turnsLeft).toBe(1);
    turn(s, c.id);
    expect(types(turn(s, a.id))).toEqual(['up', 'miss', 'lose']);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('turns');
    expect(outcomeOf(s)).toMatchObject({ won: false, stars: 0, xp: 0, cause: 'turns' });
  });

  it('the last try may still find the last pair', () => {
    const s = createGame(plain(2, { turnLimit: 2 }));
    for (const p of [0, 1]) { const [a, b] = pairOf(s, p); turn(s, a.id); turn(s, b.id); }
    expect(s.status).toBe('won');
  });

  it('a clock: the run is lost when it runs out', () => {
    const s = createGame(plain(3, { clockMs: 2000 }));
    expect(types(steps(s, 1900))).toEqual([]);
    expect(types(steps(s, 200))).toEqual(['lose']);
    expect(s.cause).toBe('time');
    expect(s.clockMs).toBe(0);
  });

  it('a mistake takes a little off the clock, and a card turned for the first time takes nothing', () => {
    const s = createGame(plain(3, { clockMs: 10_000, clockPerMistakeMs: 3000 }));
    const [a] = pairOf(s, 0);
    const [b] = pairOf(s, 1);
    const [c] = pairOf(s, 2);
    turn(s, a.id); turn(s, b.id);
    expect(s.clockMs).toBe(10_000);
    // (a press on a third card turns the two back, so each try below starts from cards lying down)
    turn(s, c.id); turn(s, a.id);
    expect(s.mistakes).toBe(1);
    expect(s.clockMs).toBe(7000);
    turn(s, b.id); turn(s, c.id);
    turn(s, a.id); turn(s, b.id);
    expect(s.mistakes).toBe(3);
    expect(s.status).toBe('playing');
    expect(s.clockMs).toBe(1000);
    turn(s, c.id);
    expect(types(turn(s, a.id))).toEqual(['up', 'miss', 'lose']);
    expect(s.cause).toBe('time');
  });

  it('cards that trade places: two are marked, then they do, and the pairs are still the pairs', () => {
    const s = createGame(plain(6, { swapEveryMs: 3000 }));
    const before = s.cards.map((c) => c.slot);
    const warn = steps(s, 3100).find((e) => e.type === 'swapWarn');
    expect(warn).toBeDefined();
    if (warn?.type !== 'swapWarn') return;
    expect(s.cards[warn.a]!.pair).not.toBe(s.cards[warn.b]!.pair);
    expect(s.cards.map((c) => c.slot)).toEqual(before);
    expect(steps(s, SWAP_WARN_MS + 50)).toContainEqual({ type: 'swap', a: warn.a, b: warn.b });
    expect(s.cards[warn.a]!.slot).toBe(before[warn.b]);
    expect(s.cards[warn.b]!.slot).toBe(before[warn.a]);
    expect(s.cards.map((c) => c.slot).sort((x, y) => x - y)).toEqual([...Array(12).keys()]);
  });

  it('a trade picks a card the player has seen, and is off when one of the two finds its pair first', () => {
    const s = createGame(plain(6, { swapEveryMs: 3000 }));
    const [a, a2] = pairOf(s, 0);
    const [b] = pairOf(s, 1);
    turn(s, a.id); turn(s, b.id);
    const warn = steps(s, 3100).find((e) => e.type === 'swapWarn');
    if (warn?.type !== 'swapWarn') throw new Error('no trade was announced');
    expect([a.id, b.id]).toContain(warn.a);
    const marked = s.cards[warn.a]!;
    turn(s, marked.id);
    expect(types(turn(s, partnerOf(s, marked).id))).toEqual(['up', 'pair', 'swapOff']);
    expect(s.swap).toBeNull();
    expect(types(steps(s, SWAP_WARN_MS + 100))).toEqual([]);
    expect(a2.matched || partnerOf(s, b).matched).toBe(true);
  });

  it('no trade once too few cards lie face down', () => {
    const s = createGame(plain(2, { swapEveryMs: 1000 }));
    const [a, b] = pairOf(s, 0);
    turn(s, a.id); turn(s, b.id);
    expect(types(steps(s, 6000))).toEqual([]);
  });
});

describe('endless', () => {
  it('deals board after board, each with its own shape; a press brings the next sooner', () => {
    const s = createGame(configForEndless('classic', 3));
    expect(s.spec.pairs).toBe(3);
    for (let p = 0; p < 3; p++) { const [a, b] = pairOf(s, p); turn(s, a.id); turn(s, b.id); }
    expect(s.status).toBe('playing');
    expect(s.stage).toBe('between');
    expect(s.boardsDone).toBe(1);
    expect(types(steps(s, BETWEEN_MS - 100))).toEqual([]);
    expect(steps(s, 200)).toEqual([{ type: 'deal', board: 1, party: false }]);
    expect(s.spec.pairs).toBe(4);
    expect(s.cards).toHaveLength(8);
    for (let p = 0; p < 4; p++) { const [a, b] = pairOf(s, p); turn(s, a.id); turn(s, b.id); }
    expect(types(turn(s, 0))).toEqual([]);
    expect(types(tick(s))).toEqual(['deal']);
    expect(s.spec.kind).toBe('belong');
    expect(s.streak).toBe(7);
  });

  it('classic: every pair winds the clock back a little, never past its cap; the clock ends the run', () => {
    const cfg = configForEndless('classic', 3);
    const s = createGame(cfg);
    steps(s, 10_000);
    const [a, b] = pairOf(s, 0);
    turn(s, a.id); turn(s, b.id);
    expect(Math.round(s.clockMs / 1000)).toBe(54);
    const full = createGame(cfg);
    for (let p = 0; p < 3; p++) { const [c, d] = pairOf(full, p); turn(full, c.id); turn(full, d.id); }
    expect(full.clockMs).toBeLessThanOrEqual(cfg.clockCapMs);
    expect(types(steps(s, 60_000)).at(-1)).toBe('lose');
    expect(outcomeOf(s, 5)).toMatchObject({ mode: 'endless', difficulty: 'classic', won: true, newBest: true, score: POINTS.pair, cause: 'time' });
    expect(outcomeOf(s, 500)).toMatchObject({ won: false, newBest: false });
  });

  it('calm: no clock; the run ends when the mistakes allowed are made', () => {
    const cfg = configForEndless('calm', 9);
    const s = createGame(cfg);
    expect(cfg.clockMs).toBe(0);
    turn(s, 0);
    expect(s.stage).toBe('play');
    const [a] = pairOf(s, 0);
    const [b] = pairOf(s, 1);
    for (let i = 0; i < cfg.mistakeBudget; i++) { expect(s.status).toBe('playing'); turn(s, a.id); turn(s, b.id); turn(s, a.id); }
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('mistakes');
  });
});

describe('the bot', () => {
  it('plays through presses, never makes a mistake, and needs at most two tries a pair less one', () => {
    for (const pairs of [2, 3, 6, 10, 12]) {
      for (let seed = 1; seed <= 12; seed++) {
        const s = createGame(plain(pairs, { seed }));
        while (s.status === 'playing' && s.timeMs < 120_000) { const id = botTurn(s); if (id !== null) turn(s, id); tick(s); }
        expect(s.status).toBe('won');
        expect(s.mistakes).toBe(0);
        expect(s.turns).toBeLessThanOrEqual(2 * pairs - 1);
        expect(s.maxStreak).toBe(pairs);
      }
    }
  });

  it('is not fooled by cards that trade places', () => {
    const s = createGame(level('u3-8'));
    let trades = 0;
    while (s.status === 'playing' && s.timeMs < 300_000) {
      // a slow hand, so trades happen while it plays
      const id = s.tick % 240 === 0 ? botTurn({ ...s, tick: 0 }) : null;
      if (id !== null) turn(s, id);
      trades += tick(s).filter((e) => e.type === 'swap').length;
    }
    expect(trades).toBeGreaterThan(2);
    expect(s.status).toBe('won');
    expect(s.mistakes).toBe(0);
  });
});

describe('where the cards lie', () => {
  it('a 4 × 3 board on a tall screen becomes 3 × 4, and every card keeps its neighbours', () => {
    const wide = fitGrid(6, 900, 600);
    expect([wide.cols, wide.rows]).toEqual([4, 3]);
    const tall = fitGrid(6, 360, 560);
    expect([tall.cols, tall.rows]).toEqual([3, 4]);
    for (let slot = 0; slot < 12; slot++) {
      const a = cellOf(slot, 6, wide);
      const b = cellOf(slot, 6, tall);
      expect([b.col, b.row]).toEqual([a.row, a.col]);
      expect(slotAt(a.col, a.row, 6, wide)).toBe(slot);
      expect(slotAt(b.col, b.row, 6, tall)).toBe(slot);
    }
  });

  it('fits every shape into every screen, the cards never under a finger\'s size from a small phone up', () => {
    for (const pairs of Object.keys(SHAPES).map(Number)) {
      for (const [w, h] of [[320, 340], [375, 600], [820, 900], [1280, 660], [2560, 1300], [760, 260]] as const) {
        const g = fitGrid(pairs, w, h);
        expect(g.cols * g.rows).toBeGreaterThanOrEqual(pairs * 2);
        expect(g.x0).toBeGreaterThanOrEqual(0);
        expect(g.y0).toBeGreaterThanOrEqual(0);
        expect(g.x0 + g.cols * g.cardW + (g.cols - 1) * g.gap).toBeLessThanOrEqual(w);
        expect(g.y0 + g.rows * g.cardH + (g.rows - 1) * g.gap, `${pairs} pairs on ${w}×${h}`).toBeLessThanOrEqual(h);
        expect(g.cardH).toBeGreaterThanOrEqual(g.cardW);
        // (twelve pairs are 24 cards: on the smallest phone of all, 320 × 480, they come out a little under it)
        expect(g.cardW, `${pairs} pairs on ${w}×${h}`).toBeGreaterThanOrEqual(pairs > 10 && w < 375 ? 48 : h < 340 ? 40 : CARD_MIN);
      }
    }
  });

  it('keeps a desktop\'s cards up to a 1440-pixel screen, and grows them with a screen of television size (D-176)', () => {
    // a desktop and a 2560 × 1440 screen: the cap holds
    expect(fitGrid(2, 1800, 860).cardW).toBe(CARD_MAX);
    expect(fitGrid(2, 2500, 1260).cardW).toBe(CARD_MAX);
    // 3840 × 2160 and 7680 × 4320 at one device pixel per CSS pixel: the cards grow in step with the board
    const four = fitGrid(2, 3800, 1950);
    const eight = fitGrid(2, 7600, 3950);
    expect(four.cardW).toBeGreaterThan(CARD_MAX * 1.4);
    expect(eight.cardW).toBeGreaterThan(four.cardW * 1.9);
    for (const g of [four, eight]) expect(g.y0 + g.rows * g.cardH + (g.rows - 1) * g.gap).toBeLessThanOrEqual(g === four ? 1950 : 3950);
  });

  it('seven pairs lie round an empty middle cell, which the arrow keys step over', () => {
    expect(holeOf(7)).toBe(7);
    expect(holeOf(6)).toBe(-1);
    const g = fitGrid(7, 900, 600);
    expect([g.cols, g.rows]).toEqual([5, 3]);
    expect(slotAt(2, 1, 7, g)).toBe(-1);
    const cells = new Set(Array.from({ length: 14 }, (_, slot) => { const c = cellOf(slot, 7, g); return `${c.col},${c.row}`; }));
    expect(cells.size).toBe(14);
    expect(cells.has('2,1')).toBe(false);
    const left = slotAt(1, 1, 7, g);
    expect(cellOf(stepFrom(left, 1, 0, 7, g), 7, g)).toEqual({ col: 3, row: 1 });
    expect(stepFrom(slotAt(0, 0, 7, g), -1, 0, 7, g)).toBe(slotAt(0, 0, 7, g));
    expect(cellOf(stepFrom(slotAt(2, 0, 7, g), 0, 1, 7, g), 7, g)).toEqual({ col: 2, row: 2 });
  });
});
