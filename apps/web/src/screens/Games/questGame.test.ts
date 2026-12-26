import { DEFAULT_DIFFICULTY } from '@/games/kit/types';
import { GAMES } from '@/games/registry';
import { QUEST_POOL, contribution, type QuestKind } from '@/platform/gamification/quests';
import { readFileSync, readdirSync } from 'node:fs';
import { NO_BOOSTS, QUEST_GAMES, boostGame, questGame } from './questGame';

describe('the game a quest leads to', () => {
  it('the one played last of those that answer it, else the first; none where any game will do', () => {
    expect(questGame('combo', {})?.id).toBe('sarpele');
    expect(questGame('combo', { goana: 5, sarpele: 2, perechile: 9 })?.id).toBe('goana');
    expect(questGame('length', { turnul: 9 })?.id).toBe('sarpele');
    for (const kind of ['xp', 'wins', 'perfectLevels', 'playMs'] as const) expect(questGame(kind, {})).toBeNull();
  });

  it('every quest that names something of a game has games for it, each with an endless mode', () => {
    for (const kind of new Set(QUEST_POOL.map((q) => q.kind))) {
      const o = { mode: 'endless' as const, won: true, stars: 3 as const, score: 0, foodEaten: 0, maxLength: 0, powerUpsUsed: 0, durationMs: 1, xp: 1, gameId: 'x' };
      // (what a run without that thing adds nothing to, in either mode)
      const anywhere = (['endless', 'adventure'] as const).some((mode) => [false, true].some((won) => contribution(kind, { ...o, mode } as never, 1, won, ['x']) > 0))
        // (done on the child's character, not in a game)
        || kind === 'dress';
      expect([kind, !!QUEST_GAMES[kind as QuestKind]]).toEqual([kind, !anywhere]);
    }
  });

  it('for different games it leads to one not played today, never met before if there is one, and good for every age', () => {
    const all = Object.fromEntries(GAMES.map((g, i) => [g.id, 100 + i]));
    expect(questGame('games', {}, ['sarpele'])?.id).toBe('autostrada');
    expect(questGame('games', { ...all, norisor: 0 }, ['sarpele'])?.id).toBe('norisor');
    expect(questGame('games', { ...all, zidul: 5, goana: 6 }, ['zidul'])?.id).toBe('goana');
    for (const g of GAMES) expect(questGame('games', { ...all, [g.id]: 1 }, [])!.facets.ages).toContain('3-6');
    expect(questGame('games', {}, GAMES.map((g) => g.id))).toBeNull();
  });

  it('for powers it never leads to the snake, whose short run meets hardly one', () => {
    expect(questGame('powerUps', { sarpele: 9 })?.id).toBe('culesul');
    expect(questGame('powerUps', { sarpele: 9, zidul: 3 })?.id).toBe('zidul');
  });

  it('its games are there and open without hearts', async () => {
    for (const id of new Set(Object.values(QUEST_GAMES).flat())) {
      const game = GAMES.find((g) => g.id === id)!;
      expect(game.facets.modes).toContain('endless');
      expect((await game.load()).endless!.difficulties.some((d) => d.id === DEFAULT_DIFFICULTY)).toBe(true);
    }
  }, 60_000);
});

describe('the game the gems’ card leads to for its boosts', () => {
  it('the endless one played last, never one that sells none', () => {
    expect(boostGame({}).id).toBe('sarpele');
    expect(boostGame({ goana: 5, sarpele: 2 }).id).toBe('goana');
    expect(boostGame({ goana: 5, eroii: 9, baia: 10 }).id).toBe('goana');
  });

  it('the games without boosts are the ones named', () => {
    const registry = readFileSync('src/games/registry.ts', 'utf8');
    const folders = [...registry.matchAll(/id: '(\w+)',[\s\S]*?import\('\.\/(\w+)'\)/g)].map((m) => [m[1]!, m[2]!] as const);
    expect(folders).toHaveLength(GAMES.length);
    const sells = (folder: string) => readdirSync(`src/games/${folder}/ui`).some((f) => f.endsWith('.tsx') && !f.includes('test') && /boostOffers|boosts=\{game\.offers/.test(readFileSync(`src/games/${folder}/ui/${f}`, 'utf8')));
    const without = folders.filter(([id, folder]) => GAMES.find((g) => g.id === id)!.facets.modes.includes('endless') && !sells(folder)).map(([id]) => id);
    expect(without.sort()).toEqual([...NO_BOOSTS].sort());
  });
});
