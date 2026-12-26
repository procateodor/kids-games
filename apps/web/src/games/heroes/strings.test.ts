import { describe, expect, it } from 'vitest';
import * as camp from './camp/strings';
import { HEROES_LEVELS, heroesModule } from './index';
import { SHELL_STRINGS } from '../kit/strings';
import { LEVELS } from './engine/levels';
import { STRINGS } from './strings';
import { ADVICE } from './ui/news';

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
  const all = [...texts(own), ...texts(camp), ...texts(HEROES_LEVELS.map((l) => [l.title, l.goal])), ...texts(LEVELS.map((l) => l.tip)), ...texts([heroesModule.units.map((u) => [u.title, u.about]), heroesModule.endless])];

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

  it('say a moment well caught and a special into nothing in a word or two beside the bar, and the whole of it to a screen reader', () => {
    for (const l of ['ro', 'en'] as const) {
      const t = STRINGS[l];
      for (const short of [t.call.caught, t.call.weak, t.call.tell, t.call.tellGreat, t.match.now]) expect(short.split(' ').length).toBeLessThanOrEqual(3);
      expect(t.say.caught.soft('Martinel')).toContain('Martinel');
      expect(t.say.caught.stop('Zuzu')).not.toBe(t.say.caught.after('Zuzu'));
      expect(t.say.pattern('Norilă', true, false)).not.toBe(t.say.pattern('Norilă', false, true));
      expect(t.match.portrait('Țup', 'Salt', 100, 'ready', 'good')).not.toBe(t.match.portrait('Țup', 'Salt', 100, 'ready', ''));
      expect(t.match.portrait('Țup', 'Salt', 100, 'ready', 'weak')).not.toBe(t.match.portrait('Țup', 'Salt', 100, 'ready', ''));
    }
    expect(STRINGS.ro.call.caught).toBe('Bine prins!');
    expect(STRINGS.en.call.caught).toBe('Well caught!');
  });

  it('give the camp’s advice kindly: one thing with its price and what is held, no hurry and no must', () => {
    expect(ADVICE.ro.level(14, 400, 760)).toBe('Urcă echipa la nivelul 14: 400 de bănuți, ai 760.');
    expect(ADVICE.en.level(14, 400, 760)).toBe('Raise the team to level 14: 400 coins, you have 760.');
    const pushy = /\b(repede|grăbește|acum|trebuie|ultima|doar azi|hurry|quick|now|must|last chance|only today|before)\b/i;
    for (const l of ['ro', 'en'] as const) {
      const a = ADVICE[l];
      const said = [a.hero, a.star('Țup', 2, 1, 3), a.talent(4, 6), a.level(2, 45, 60), a.gear(a.roles.guard, 120, 300), a.replay('Poiana', 12), a.saving(45, 10), STRINGS[l].lost.again, STRINGS[l].lost.gentler, STRINGS[l].intro.weak];
      for (const t of said) { expect(t).not.toMatch(pushy); expect(t).not.toMatch(/\d+\s?(s|sec|min)\b/); }
    }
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
