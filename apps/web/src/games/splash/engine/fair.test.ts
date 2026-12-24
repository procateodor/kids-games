import { describe, expect, it } from 'vitest';
import { makeClumsyBot } from './bot';
import { LEVELS } from './levels';
import { EMPTY_SAVE, ITEM_IDS, ITEMS, loadoutOf } from './save';
import { rulesKept } from './scoring';
import { playStage, spend } from './sim';

/** The drops a child has gathered by the start of each place (simulated); the camp's plain rule spends them. */
const DROPS = [0, 272, 695, 1235, 1915, 2753, 3748, 4945, 6314, 7908] as const;

describe('the second star of the trails', () => {
  it('asks for a clean trail at first and forgives more along the path, never more than a little', () => {
    for (const l of LEVELS) {
      expect(l.splats, l.id).toBeGreaterThanOrEqual(2);
      expect(l.splats, l.id).toBeLessThanOrEqual(8);
      if (l.unit < 3) expect(l.splats, l.id).toBeLessThanOrEqual(3);
    }
  });

  it.each(DROPS.map((drops, i) => [i + 1, drops] as const))('place %i: a child of average hands, in the clothes it has by then, has it about every other time', (place, drops) => {
    const trails = LEVELS.filter((l) => l.unit === place);
    const cleared = trails[0]!.stage - 1;
    // (with the gear the trails won so far have given)
    const owned = ITEM_IDS.filter((id) => (ITEMS[id].stage ?? Infinity) <= cleared);
    const loadout = loadoutOf(spend({ ...EMPTY_SAVE, cleared, owned, coins: drops }));
    let won = 0;
    let stars = 0;
    for (const def of trails) for (let k = 0; k < 3; k++) {
      const s = playStage(def, loadout, makeClumsyBot(def.stage * 13 + k, { every: 30, wobble: 0.6, late: 16, dither: 0.2 }));
      if (s.status === 'won') { won++; if (rulesKept(s)[0]) stars++; }
    }
    expect(won).toBeGreaterThanOrEqual(18);
    expect(stars / won).toBeGreaterThanOrEqual(0.45);
  });
});
