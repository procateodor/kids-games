import { describe, expect, it } from 'vitest';
import { makeClumsyBot } from './bot';
import { LEVELS } from './levels';
import { BASE_LOADOUT, BRANCHES, EMPTY_SAVE, TREE, loadoutOf } from './save';
import { playStage } from './sim';

/**
 * The first three places walked by a clumsy player (D-198): late, wobbly, standing still too long, in the gear a hero
 * starts with and never dressed any better. It stands for a small child who has not found the camp. What is asked: the
 * first place is mostly won at the first try, and any trail of the three mostly after what the game gives to one who
 * has just lost it.
 */
const CHILDREN = 6;

describe('splash trail: a clumsy player in the first three places', () => {
  // (for each place: the share won at the first try, after one loss and after two, at the least; 0 where nothing is asked)
  it.each([[1, [0.8, 0.9, 0]], [2, [0.6, 0.85, 0]], [3, [0, 0.6, 0.85]]] as const)('place %i: often enough at once, and every trail with the help that comes after a loss', (unit, least) => {
    const rows = ['trail   first try  after one loss  after two'];
    const sum = [0, 0, 0];
    const trails = LEVELS.filter((l) => l.unit === unit);
    expect(trails).toHaveLength(8);
    for (const def of trails) {
      const won = [0, 1, 2].map((help) => {
        let n = 0;
        for (let k = 1; k <= CHILDREN; k++) for (const shape of [false, 'low'] as const) if (playStage(def, BASE_LOADOUT, makeClumsyBot(k + help * 100), shape, help).status === 'won') n++;
        return n / (CHILDREN * 2);
      });
      won.forEach((w, i) => { sum[i]! += w / 8; });
      rows.push(`${def.id.padEnd(6)} ${won.map((w) => `${String(Math.round(w * 100)).padStart(9)}%`).join('    ')}`);
      expect(won[2]!, def.id).toBeGreaterThanOrEqual(0.7);
    }
    console.log(rows.join('\n'), sum.map((w) => w.toFixed(2)).join(' '));
    least.forEach((share, i) => { expect(sum[i]!, `${i} losses before`).toBeGreaterThanOrEqual(share); });
  }, 120_000);

  it.each([['u4-2', 60], ['u4-4', 60], ['u5-3', 96], ['u5-4', 144]] as const)('%s, where a Mudling still new comes among all the others, is won by most at the first try, in the first gear raised as far as the path pays for by then', (id, children) => {
    const def = LEVELS.find((l) => l.id === id)!;
    const gear = loadoutOf({ ...EMPTY_SAVE, tiers: { sprayer: 2, hat: 2, boots: 2, pack: 2 }, talents: BRANCHES.flatMap((b) => TREE[b].slice(0, 2)) });
    let won = 0;
    // (the same share as seven in twelve, of many more children: twelve swung by three from one deal of the dice to another, and in the fifth place, won by seven in ten, sixty still by eight)
    for (let k = 1; k <= children; k++) if (playStage(def, gear, makeClumsyBot(k)).status === 'won') won++;
    expect(won).toBeGreaterThanOrEqual((children * 7) / 12);
  });
});
