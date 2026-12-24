import { DEFAULT_DIFFICULTY } from '@/games/kit/types';
import { GAMES } from '@/games/registry';
import { QUEST_POOL, contribution, type QuestKind } from '@/platform/gamification/quests';
import { QUEST_GAMES, questGame } from './questGame';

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
      const anywhere = (['endless', 'adventure'] as const).some((mode) => contribution(kind, { ...o, mode } as never, 1) > 0);
      expect([kind, !!QUEST_GAMES[kind as QuestKind]]).toEqual([kind, !anywhere]);
    }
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
