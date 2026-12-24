import { describe, expect, it } from 'vitest';
import { advise, teamWaits } from './advice';
import { GEAR_PRICES, levelPrice } from './data';
import { LEVELS } from './levels';
import { EMPTY_SAVE, REPLAY_SHARE, type Save } from './save';

const save = (more: Partial<Save> = {}): Save => ({ ...EMPTY_SAVE, ...more });
/** The first `n` stages won with one star each. */
const won = (n: number): string => '1'.repeat(n);

describe('what the camp would do next', () => {
  it('the sign that something waits says which screen has it, and rests when there is nothing to pay with', () => {
    expect(teamWaits(save())).toBeNull();
    expect(teamWaits(save({ stars: won(5) }))).toBeNull();
    expect(teamWaits(save({ stars: '3333' }))).toBe('team');
    expect(teamWaits(save({ coins: levelPrice(1) }))).toBe('shop');
  });

  it('names the team’s next level when the coins pay for it, with its price and what is held', () => {
    expect(advise(save({ coins: levelPrice(1) + 5 }))).toEqual({ kind: 'level', to: 2, price: levelPrice(1), have: levelPrice(1) + 5 });
    const far = advise(save({ level: 13, coins: 760, stars: won(11), gear: [3, 3, 3, 3, 3] }));
    expect(far).toEqual({ kind: 'level', to: 14, price: levelPrice(13), have: 760 });
  });

  it('weighs a level against the gear of a role that plays, by the power each coin brings, and never names gear nobody wears', () => {
    // at a high level a level is dear: the first tier of gear brings more for its price
    const a = advise(save({ level: 30, coins: GEAR_PRICES[0]! + 10 }));
    expect(a.kind).toBe('gear');
    if (a.kind !== 'gear') return;
    expect(a.price).toBe(GEAR_PRICES[0]);
    // (the three starters are a guard, a cheerer and a helper)
    expect(['guard', 'cheer', 'help']).toContain(a.role);
    // every gear that plays at its last tier: only the level is left
    const b = advise(save({ level: 5, coins: 100_000, gear: [5, 5, 0, 5, 0] }));
    expect(b.kind).toBe('level');
  });

  it('puts first what costs no coins: a hero to choose, a star of friendship the badges pay for, a talent the points pay for', () => {
    expect(advise(save({ coins: 100_000, stars: '3'.repeat(4) }))).toEqual({ kind: 'hero' });
    expect(advise(save({ coins: 100_000, badges: { martinel: 1 } }))).toEqual({ kind: 'star', hero: 'martinel', to: 2, price: 1, have: 1 });
    // (a badge of someone who does not play is not named)
    expect(advise(save({ badges: { martinel: 1 }, lineup: ['tup', 'ilinca', '', '', '', '', '', '', ''] })).kind).not.toBe('star');
    expect(advise(save({ coins: 100_000, sparks: 4 }))).toEqual({ kind: 'talent', price: 4, have: 4 });
  });

  it('names the free places on the grid before what costs anything, while somebody waits beside it', () => {
    const three = ['tup', 'ilinca', 'martinel', '', '', '', '', '', ''] as const;
    expect(advise(save({ coins: 100_000, heroes: { ...EMPTY_SAVE.heroes, zuzu: 1 }, lineup: [...three] }))).toEqual({ kind: 'seat', n: 1 });
    // everyone is on it, or the grid was never touched (the best team is placed then): nothing to say
    expect(advise(save({ lineup: [...three] })).kind).toBe('none');
    expect(advise(save({ heroes: { ...EMPTY_SAVE.heroes, zuzu: 1 } })).kind).toBe('none');
  });

  it('with nothing in reach names the stage already won that gives the most coins when played again, and what the coins are kept for', () => {
    const a = advise(save({ level: 13, coins: 30, stars: won(11) }));
    const most = Math.max(...LEVELS.slice(0, 11).map((l) => Math.round(l.coins * REPLAY_SHARE)));
    expect(a).toMatchObject({ kind: 'replay', coins: most, have: 30 });
    if (a.kind !== 'replay') return;
    expect(a.stage).toBeGreaterThan(0);
    expect(a.stage).toBeLessThanOrEqual(11);
    expect(Math.round(LEVELS[a.stage - 1]!.coins * REPLAY_SHARE)).toBe(most);
    // the cheapest thing the coins are kept for
    expect(a.wants).toBe(Math.min(levelPrice(13), GEAR_PRICES[0]!));
    // nothing won yet: nothing to name
    expect(advise(save())).toEqual({ kind: 'none' });
  });

  it('is the same for the same save, and changes nothing in it', () => {
    const s = save({ level: 7, coins: 300, stars: won(20), badges: { tup: 2 } });
    const copy = JSON.stringify(s);
    expect(advise(s)).toEqual(advise(s));
    expect(JSON.stringify(s)).toBe(copy);
  });
});
