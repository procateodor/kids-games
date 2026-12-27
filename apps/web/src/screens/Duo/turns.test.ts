import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, type Difficulty } from '@/games/kit/types';
import { GAMES } from '@/games/registry';
import { LILIES, liliesFor } from './match';
import { fitsTwo, playsAtOnce } from './paths';
import { DUO_STRINGS } from './strings';
import { GOOD_THING, GRACE_MS, MOST_MS, TURNS, TURN_MS, atOnce, isTurnOver, playedIn, pointsOf, ruleOf, shortened, spent, type Run, type TurnRule } from './turns';

/** Each game's folder, by its id. */
const FOLDER: Readonly<Record<string, string>> = {
  sarpele: 'snake', autostrada: 'highway', racheta: 'rocket', dealuri: 'hills', bolidul: 'jet', norisor: 'cloud', goana: 'runner', zidul: 'bricks', cartitele: 'moles', culesul: 'catch',
  perechile: 'pairs', livada: 'match', cosurile: 'sort', peticele: 'blocks', turnul: 'stack', bulele: 'bubbles', trosc: 'snap',
};
const ids = Object.keys(TURNS);
const moves = ruleOf('sarpele')!;
const acts: TurnRule = { acts: { of: 3, from: ['built', 'slips'], rest: (run) => run.phase === 'moving' }, marks: moves.marks };

describe('the games two can play', () => {
  it('are the ones the pages offer, and each is a game of the registry with a run without end', () => {
    expect(GAMES.filter((g) => fitsTwo(g.id)).map((g) => g.id).sort()).toEqual([...ids].sort());
    for (const id of ids) expect(GAMES.find((g) => g.id === id)?.facets.modes).toContain('endless');
  });

  it.each(ids)('%s: four marks at every pace, each higher than the one before', (id) => {
    for (const pace of DIFFICULTIES) {
      const marks = TURNS[id]!.marks[pace];
      expect(marks).toHaveLength(LILIES - 1);
      expect(marks[0]).toBeGreaterThan(0);
      for (let i = 1; i < marks.length; i++) expect(marks[i]).toBeGreaterThan(marks[i - 1]!);
    }
  });

  it.each(ids)('%s: has its own words for what a turn gathers, in both languages', (id) => {
    for (const s of Object.values(DUO_STRINGS)) {
      const thing = s.things[id]!;
      expect(thing.most(7)).toContain('7');
      expect(thing.best(1)).not.toBe(thing.best(2));
      expect(thing.row !== undefined).toBe(TURNS[id]!.row !== undefined);
    }
  });
});

it('the games both can play at the same time are marked so on the pages that lead to them', () => {
  expect(GAMES.filter((g) => playsAtOnce(g.id)).map((g) => g.id).sort()).toEqual(ids.filter((id) => ruleOf(id)!.both).sort());
});

// (points of simulated children in such a round: one who presses at a rhythm of their own, and a good one)
it.each([['sarpele', [150, 150, 150], [1400, 1400, 1400]], ['norisor', [305, 400, 385], [1460, 1945, 2160]], ['autostrada', [285, 475, 810], [920, 1510, 3415]],
  ['bolidul', [355, 510, 690], [1480, 3110, 3300]], ['racheta', [30, 34, 34], [1200, 1240, 1300]],
  ['culesul', [540, 940, 710], [1380, 3190, 3280]], ['zidul', [120, 130, 180], [350, 530, 620]], ['cartitele', [370, 340, 220], [1100, 1600, 2140]], ['turnul', [370, 260, 220], [1820, 1660, 1520]],
  ['dealuri', [1630, 380, 230], [3490, 3510, 2940]], ['bulele', [490, 310, 140], [2510, 1670, 1780]], ['livada', [400, 250, 250], [3450, 2170, 2170]]] as const)('two on one tablet are told apart, and neither goes without a lily: %s', (game, weak, good) => {
  const { marks } = atOnce(ruleOf(game)!);
  for (const [i, pace] of (['calm', 'classic', 'turbo'] as const).entries()) {
    expect(liliesFor(marks[pace], 0)).toBe(1);
    expect(liliesFor(marks[pace], good[i]!) - liliesFor(marks[pace], weak[i]!)).toBeGreaterThanOrEqual(2);
  }
});
it('a game without marks of its own for two at once is played to those of a turn', () => {
  expect(atOnce(ruleOf('goana')!)).toBe(ruleOf('goana'));
});

describe('a turn of movement', () => {
  const at = (timeMs: number): Run => ({ status: 'playing', score: 100, timeMs });

  it('ends on the next good thing after its time, never in the middle of nothing', () => {
    expect(isTurnOver(moves, at(TURN_MS - 1), 500)).toBe(false);
    expect(isTurnOver(moves, at(TURN_MS), 0)).toBe(false);
    expect(isTurnOver(moves, at(TURN_MS + 900), GOOD_THING - 1)).toBe(false); // metres
    expect(isTurnOver(moves, at(TURN_MS + 900), GOOD_THING)).toBe(true); // a fruit
  });

  it('and a few seconds later all the same, so the other child does not wait', () => {
    expect(isTurnOver(moves, at(TURN_MS + GRACE_MS - 1), 0)).toBe(false);
    expect(isTurnOver(moves, at(TURN_MS + GRACE_MS), 0)).toBe(true);
  });

  it('empties its ring in step with the time, and no further', () => {
    expect([0, TURN_MS / 2, TURN_MS, TURN_MS * 2].map((ms) => spent(moves, at(ms)))).toEqual([0, 0.5, 1, 1]);
  });
});

describe('a turn of thinking', () => {
  const at = (built: number, slips: number, phase = 'moving', timeMs = 1000): Run => ({ status: 'playing', score: 0, timeMs, built, slips, phase });

  it('ends once its acts are done and the last one has come to rest', () => {
    expect(isTurnOver(acts, at(2, 0), 0)).toBe(false);
    expect(isTurnOver(acts, at(2, 1, 'falling'), 0)).toBe(false);
    expect(isTurnOver(acts, at(2, 1), 0)).toBe(true);
  });

  it('or once it has gone on for long enough, whatever is left to do', () => {
    expect(isTurnOver(acts, at(1, 0, 'moving', MOST_MS), 0)).toBe(true);
    expect(isTurnOver(acts, at(1, 0, 'falling', MOST_MS), 0)).toBe(false);
    expect(isTurnOver(acts, at(1, 0, 'falling', MOST_MS + GRACE_MS), 0)).toBe(true);
  });

  it('empties its ring by the acts, or by the time where that is farther along', () => {
    expect(spent(acts, at(1, 0))).toBeCloseTo(1 / 3);
    expect(spent(acts, at(0, 0, 'moving', MOST_MS * 0.8))).toBeCloseTo(0.8);
    expect(spent(acts, at(7, 0))).toBe(1);
  });
});

describe('what a turn leaves', () => {
  it('its lilies by the marks of the pace it was played at', () => {
    const run = (score: number): Run => ({ status: 'won', score, timeMs: 1 });
    const outcome = { score: 0, foodEaten: 6, maxLength: 9 };
    expect(playedIn(moves, 'calm', moves.marks.calm, run(1700), outcome)).toEqual({ lilies: 3, plain: 3, points: 1700, count: 6, row: 9 });
    expect(playedIn(moves, 'classic', moves.marks.classic, run(1700), outcome)).toEqual({ lilies: 5, plain: 5, points: 1700, count: 6, row: 9 });
    // (eased marks open more, and how many the game's own would have is kept beside them)
    expect(playedIn(moves, 'calm', moves.marks.calm.map((m) => m / 2), run(1700), outcome)).toMatchObject({ lilies: 5, plain: 3 });
    // (a run that ended before its first step is known by its report alone)
    expect(playedIn(moves, 'calm', moves.marks.calm, null, { score: 1650 })).toEqual({ lilies: 3, plain: 3, points: 1650, count: 0, row: 0 });
    expect(playedIn(ruleOf('perechile')!, 'calm', ruleOf('perechile')!.marks.calm, null, { score: 900 })).toEqual({ lilies: 1, plain: 1, points: 0, count: 0, row: 0 });
  });

  it('a shortened turn is the same turn, shorter', () => {
    expect(isTurnOver(shortened(moves, 2), { status: 'playing', score: 9, timeMs: 2000 }, 20)).toBe(true);
    expect(shortened(ruleOf('livada')!, 2).acts!.of).toBe(2);
    expect(shortened(ruleOf('livada')!, 2).marks).toBe(ruleOf('livada')!.marks);
  });
});

/* ---------- on the real games ---------- */

type State = Run & { picked: unknown[]; input: Record<string, unknown>; queue: unknown[] };
interface Engine {
  createGame(cfg: unknown): State;
  configForEndless(pace: Difficulty, seed: number): unknown;
  tick?(s: State): unknown;
  advance?(s: State): void;
  [name: string]: unknown;
}
const engines = import.meta.glob<Partial<Engine>>(['/src/games/*/engine/{game,config,bot,endless}.ts', '!**/*.test.ts']);
async function engineOf(id: string): Promise<Engine> {
  const parts = ['game', 'config', 'bot', 'endless'].map((file) => engines[`/src/games/${FOLDER[id]}/engine/${file}.ts`]).filter((load) => load !== undefined);
  return Object.assign({}, ...(await Promise.all(parts.map((load) => load())))) as Engine;
}
type Act = (...args: unknown[]) => unknown;
/** How each game's own bot plays one step. */
const BOT: Readonly<Record<string, (e: Record<string, Act>, s: State, n: number, mind: { id?: unknown }) => void>> = {
  sarpele: (e, s) => { const dir = e.botDirection!(s); if (dir !== s.dir) { s.queue.length = 0; e.queueTurn!(s, dir); } },
  autostrada: (e, s, n) => { if (n % 12) return; const a = e.botSteer!(s); if (a) e.steer!(s, a); },
  racheta: (e, s) => { const a = e.botFly!(s) as { left: boolean; right: boolean }; e.setThrust!(s, a.left, a.right); },
  dealuri: (e, s) => { e.setPedal!(s, e.botDrive!(s)); },
  bolidul: (e, s) => { const a = e.botThrust!(s) as { left: boolean; right: boolean }; e.setThrust!(s, a.left, a.right); },
  norisor: (e, s) => { if (e.botPuff!(s)) e.puff!(s); },
  goana: (e, s) => { for (const a of e.botActs!(s, []) as unknown[]) e.act!(s, a); },
  zidul: (e, s) => { e.botMove!(s); }, cartitele: (e, s) => { e.botMove!(s); }, culesul: (e, s) => { e.botMove!(s); },
  livada: (e, s) => { e.botMove!(s); }, turnul: (e, s) => { e.botMove!(s); }, bulele: (e, s) => { e.botMove!(s); },
  perechile: (e, s, n) => { if (n % 36) return; const card = e.botTurn!(s); if (card !== null) e.turn!(s, card); },
  cosurile: (e, s, n) => { if (n % 30) return; const basket = e.botPress!(s); if (basket !== null) e.press!(s, basket); },
  peticele: (e, s, n) => { if (n % 60) return; const m = e.botMove!(s) as { slot: number; x: number; y: number } | null; if (m) e.place!(s, m.slot, m.x, m.y); },
  trosc: (e, s, _, mind) => { mind.id ??= e.newMind!(); e.botMove!(s, mind.id); },
};

describe.each(ids)('a turn of %s', (id) => {
  const rule = TURNS[id]!;

  it('reads counters that the game keeps under these names', async () => {
    const e = await engineOf(id);
    const s = e.createGame(e.configForEndless('calm', 7));
    expect(s.status).toBe('playing');
    for (const counter of ['score', 'timeMs', ...(rule.acts?.from ?? []), rule.opens, rule.tells].filter((name) => name !== undefined)) expect([counter, typeof s[counter]]).toEqual([counter, 'number']);
    expect(pointsOf(rule, s)).toBe(0);
    expect(() => rule.acts?.rest?.(s)).not.toThrow();
  });

  it('ends by its rule while the run is going well, and has opened more than its first lily', async () => {
    const e = await engineOf(id);
    const s = e.createGame(e.configForEndless('calm', 7));
    const mind = {};
    let [score, over] = [0, false];
    for (let n = 0; n < 240 * 80 && s.status === 'playing' && !over; n++) {
      BOT[id]!(e as unknown as Record<string, Act>, s, n, mind);
      (e.tick ?? e.advance)!(s);
      over = isTurnOver(rule, s, (s.score ?? 0) - score);
      score = s.score ?? 0;
    }
    expect([s.status, over]).toEqual(['playing', true]);
    expect(s.timeMs).toBeLessThanOrEqual(rule.acts ? MOST_MS + GRACE_MS + 1000 : TURN_MS + GRACE_MS + 1000);
    if (!rule.acts) expect(s.timeMs).toBeGreaterThanOrEqual(TURN_MS);
    expect(spent(rule, s)).toBe(1);
    expect(playedIn(rule, 'calm', rule.marks.calm, s, { score }).lilies).toBeGreaterThan(1);
  });
});

it('a game of acts is one time for both where they play at once: the quicker child never waits for the other', () => {
  const rule = atOnce(ruleOf('turnul')!);
  expect(ruleOf('turnul')!.acts).toBeDefined();
  expect(isTurnOver(rule, { status: 'playing', timeMs: 20_000, built: 60, slips: 0, phase: 'moving' }, 20)).toBe(false);
  expect(isTurnOver(rule, { status: 'playing', timeMs: TURN_MS, built: 3, slips: 0, phase: 'moving' }, 20)).toBe(true);
});
