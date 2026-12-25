import { describe, expect, it } from 'vitest';
import { SCENE_IDS } from '@/screens/Landing/scenes';
import enShell from '@poiana/i18n/locales/en/shell.json';
import roShell from '@poiana/i18n/locales/ro/shell.json';
import { GAME_ICONS } from './icons';
import { GAMES, gameById, gameBySlug, gamePath, playEndlessPath, playLevelPath } from './registry';

describe('the games registry', () => {
  it('lists each game once, by an id and a slug of its own', () => {
    expect(GAMES.map((g) => g.id)).toEqual(['sarpele', 'autostrada', 'racheta', 'dealuri', 'bolidul', 'norisor', 'perechile', 'goana', 'peticele', 'cosurile', 'zidul', 'cartitele', 'culesul', 'livada', 'turnul', 'bulele', 'baia', 'camara', 'istetii', 'paznicii', 'turnirul', 'stropii', 'eroii', 'catesunt', 'bucatele', 'trosc', 'cuvintel']);
    expect(new Set(GAMES.map((g) => g.slug)).size).toBe(GAMES.length);
    for (const g of GAMES) {
      expect(gameById(g.id)).toBe(g);
      expect(gameBySlug(g.slug)).toBe(g);
      expect(g.slug).toMatch(/^[a-z]+$/);
    }
    expect(gameBySlug('nu-exista')).toBeUndefined();
  });

  it('has an icon for every game and none left over (icons.tsx, D-201)', () => {
    expect(Object.keys(GAME_ICONS).sort()).toEqual(GAMES.map((g) => g.id).sort());
  });

  it('gives every game its addresses', () => {
    expect(gamePath('autostrada')).toBe('/jocuri/autostrada/');
    expect(playLevelPath('autostrada', 'u1-1')).toBe('/joaca/autostrada/nivel/u1-1');
    expect(playEndlessPath('sarpele', 'calm')).toBe('/joaca/sarpele/fara-sfarsit/calm');
  });

  it.each(GAMES.map((g) => [g.id, g] as const))('%s: has its words in both languages, a scene on the landing and a description for its page', (_id, g) => {
    for (const text of [g.title, g.tagline]) { expect(text.ro.length).toBeGreaterThan(0); expect(text.en.length).toBeGreaterThan(0); }
    expect(SCENE_IDS).toContain(g.landing.scene);
    const key = g.seoDescription.replace(/^seo\./, '') as keyof typeof roShell.seo;
    expect(typeof roShell.seo[key]).toBe('string');
    expect(typeof enShell.seo[key]).toBe('string');
    // a search result's description is cut at about 160 characters
    expect((roShell.seo[key] as string).length).toBeLessThanOrEqual(160);
  });

  it.each(GAMES.map((g) => [g.id, g] as const))('%s: loads the game the entry describes', async (_id, g) => {
    const m = await g.load();
    expect(m.levels).toHaveLength(g.levelCount);
    expect(m.layout.flatMap((u) => u.levels)).toEqual(m.levels.map((l) => l.id));
    expect(m.units.map((u) => u.unit)).toEqual([...new Set(m.levels.map((l) => l.unit))]);
    // a game made of levels only has no endless mode, and its facets say so (D-193)
    expect(g.facets.modes).toEqual(m.endless ? ['levels', 'endless'] : ['levels']);
    if (m.endless) expect(m.endless.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
    expect(typeof m.Game).toBe('function');
  });
});
