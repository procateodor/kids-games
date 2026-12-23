import { describe, expect, it } from 'vitest';
import * as camp from './camp/strings';
import { HEROES_LEVELS, heroesModule } from './index';
import { SHELL_STRINGS } from '../kit/strings';
import { STRINGS } from './strings';

/** Every text under a value: strings as they are, and what a function of counts and names says for a few of them. */
function texts(v: unknown, out: string[] = [], depth = 0): string[] {
  if (typeof v === 'string') out.push(v);
  else if (typeof v === 'function') {
    for (const args of [[1, 1, 'Țup', 1], [2, 3, 'Zuzu', 2], [25, 40, 'Martinel și Oac', 0]]) {
      try { texts((v as (...a: unknown[]) => unknown)(...args), out, depth + 1); } catch { /* a function of something else (a board, a state): the UI tests read those */ }
    }
  } else if (v && typeof v === 'object' && depth < 8) for (const x of Object.values(v)) texts(x, out, depth + 1);
  return out;
}

describe('the words of Heroes of the Meadow', () => {
  // (the game's own words: what every game shares is the kit's to keep)
  const own = (['ro', 'en'] as const).map((l) => Object.fromEntries(Object.entries(STRINGS[l]).filter(([k, v]) => (SHELL_STRINGS[l] as unknown as Record<string, unknown>)[k] !== v && k !== 'stats')));
  const all = [...texts(own), ...texts(camp), ...texts(HEROES_LEVELS.map((l) => [l.title, l.goal])), ...texts([heroesModule.units.map((u) => [u.title, u.about]), heroesModule.endless])];

  it('are many, in both languages', () => {
    expect(all.length).toBeGreaterThan(500);
    expect(Object.keys(STRINGS).sort()).toEqual(['en', 'ro']);
    expect(Object.keys(camp.CAMP).sort()).toEqual(['en', 'ro']);
    expect(camp.SPECIAL_ABOUT.tup.ro).not.toBe(camp.SPECIAL_ABOUT.tup.en);
  });

  it('have no word of a rough game', () => {
    const rough = /\b(die|dies|hit|hits|war|wars)\b|\b(fight|kill|enemy|enemies|weapon|damage|dead|death|attack|hurt|battle|luptă|lupta|lupte|omoară|dușman|inamic|armă|arme|moare|mort|atac|rănit|rănește|lovește|lovitură|bătălie|război)\w*/i;
    for (const t of all) expect(t).not.toMatch(rough);
  });

  it('name no money, no chance draw, no waiting clock and no coming back tomorrow', () => {
    const shop = /\b(lei|leu|ron|euro?|usd|dollars?|real money|bani adevărați|premium|gems?|diamante?|gacha|loot|lucky draw|la noroc|summon|invocă|stamina|energie|daily|zilnic|streak|come back|revino|ads?|reclam[ăe]|subscribe|abonament)\b|[€$£]/i;
    for (const t of all) expect(t).not.toMatch(shop);
  });

  it('say every hero’s special and trait, every talent and every piece of gear', () => {
    expect(Object.keys(camp.SPECIAL_ABOUT)).toHaveLength(20);
    expect(Object.keys(camp.TRAIT_ABOUT)).toHaveLength(20);
    expect(camp.TALENTS).toHaveLength(12);
    expect(camp.GEAR_NAMES).toHaveLength(5);
    expect(camp.TIER_NAMES).toHaveLength(5);
    for (const t of [...Object.values(camp.SPECIAL_ABOUT), ...Object.values(camp.TRAIT_ABOUT), ...camp.TALENTS.flatMap((x) => [x.name, x.about])]) {
      expect(t.ro.length).toBeGreaterThan(2);
      expect(t.en.length).toBeGreaterThan(2);
    }
  });
});
