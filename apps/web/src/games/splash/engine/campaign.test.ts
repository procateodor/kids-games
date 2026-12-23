import { describe, expect, it } from 'vitest';
import { makeBot } from './bot';
import { LEVELS } from './levels';
import { EMPTY_SAVE, ITEM_IDS, ITEMS, loadoutOf, owns, type Save } from './save';
import { adventureStars } from './scoring';
import { after, playStage, worth } from './sim';

/**
 * The whole path walked by a simulated player (D-198): a sharp one, who looks all the time and spends its drops by
 * the camp's plain rule. It must finish every trail at the first try with what the path has given it by then, and the
 * camp must not be bought out long before the path's end. The table it prints is the economy's curve.
 */
describe('splash trail: the simulated path, a sharp player', () => {
  it.each([['upright', false], ['on their side, for a wide screen', true], ['long and low, for a phone held sideways', 'low']] as const)('with the rooms %s: finishes every trail at the first try, mostly with three stars, and is not done with the camp before the last place', (_, wide) => {
    let save: Save = EMPTY_SAVE;
    const rows: string[] = ['trail   time  par  splats stars  gathered  bank  worth(36)'];
    let stars = 0;
    let threes = 0;
    const short: number[] = [];
    const worthAt: number[] = [];
    for (const def of LEVELS) {
      const s = playStage(def, loadoutOf(save), makeBot(), wide);
      expect(s.status, def.id).toBe('won');
      const got = adventureStars(s);
      // a little trail from the first one on, not a glimpse of one
      if (def.unit <= 3) short.push(s.timeMs / 1000);
      stars += got;
      if (got === 3) threes++;
      save = after(save, def.stage, s);
      worthAt.push(worth(save));
      if (def.index === 1 || def.index === 8) rows.push(`${def.id.padEnd(6)} ${String(Math.round(s.timeMs / 1000)).padStart(4)}s ${String(def.par).padStart(4)}s ${String(s.splats).padStart(5)} ${String(got).padStart(5)} ${String(Math.floor(s.coins)).padStart(9)} ${String(save.coins).padStart(5)} ${String(worth(save)).padStart(6)}`);
    }
    console.log(`rooms ${wide === 'low' ? 'low' : wide ? 'wide' : 'upright'}\n${rows.join('\n')}`);
    expect(threes).toBeGreaterThanOrEqual(72);
    expect(stars).toBeGreaterThanOrEqual(232);
    expect(Math.min(...short)).toBeGreaterThanOrEqual(36);
    expect(short.reduce((a, b) => a + b, 0) / short.length).toBeGreaterThanOrEqual(48);
    // the camp grows all along the path: something bought in every place, and not everything before the last
    for (let u = 1; u < 10; u++) expect(worthAt[u * 8 + 7]!, `place ${u + 1}`).toBeGreaterThan(worthAt[u * 8 - 1]!);
    expect(worthAt[63]!).toBeLessThan(34);
    expect(worthAt[79]!).toBeGreaterThanOrEqual(30);
    expect(ITEM_IDS.filter((id) => ITEMS[id].stage !== undefined).every((id) => owns(save, id))).toBe(true);
  }, 120_000);
});
