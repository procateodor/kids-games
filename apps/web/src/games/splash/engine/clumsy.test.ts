import { describe, expect, it } from 'vitest';
import { makeClumsyBot } from './bot';
import { LEVELS } from './levels';
import { BASE_LOADOUT } from './save';
import { playStage } from './sim';

/**
 * The first three places walked by a clumsy player (D-198): late, wobbly, standing still too long, in the gear a hero
 * starts with and never dressed any better. It stands for a small child who has not found the camp. What is asked: the
 * first place is mostly won at the first try, and any trail of the three mostly after what the game gives to one who
 * has just lost it.
 */
const CHILDREN = 6;

describe('splash trail: a clumsy player in the first three places', () => {
  it('mostly wins the first place at once, and every trail with the help that comes after a loss', () => {
    const rows = ['trail   first try  after one loss  after two'];
    const sum = [0, 0, 0].map(() => [0, 0, 0]);
    for (const def of LEVELS.slice(0, 24)) {
      const won = [0, 1, 2].map((help) => {
        let n = 0;
        for (let k = 1; k <= CHILDREN; k++) for (const shape of [false, 'low'] as const) if (playStage(def, BASE_LOADOUT, makeClumsyBot(k + help * 100), shape, help).status === 'won') n++;
        return n / (CHILDREN * 2);
      });
      won.forEach((w, i) => { sum[def.unit - 1]![i]! += w / 8; });
      rows.push(`${def.id.padEnd(6)} ${won.map((w) => `${String(Math.round(w * 100)).padStart(9)}%`).join('    ')}`);
      expect(won[2]!, def.id).toBeGreaterThanOrEqual(0.7);
    }
    console.log(rows.join('\n'), sum.map((p) => p.map((w) => w.toFixed(2)).join(' ')).join(' | '));
    expect(sum[0]![0]).toBeGreaterThanOrEqual(0.8);
    expect(sum[1]![0]).toBeGreaterThanOrEqual(0.6);
    expect(sum[0]![1]).toBeGreaterThanOrEqual(0.9);
    expect(sum[1]![1]).toBeGreaterThanOrEqual(0.85);
    expect(sum[2]![1]).toBeGreaterThanOrEqual(0.6);
    expect(sum[2]![2]).toBeGreaterThanOrEqual(0.85);
  }, 120_000);
});
