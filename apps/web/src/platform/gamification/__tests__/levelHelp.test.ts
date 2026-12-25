import { describe, expect, it } from 'vitest';
import { openPage, type Page } from '@/test/pages';
import { selectLevelHelp } from '../selectors';

const lose = (p: Page) => p.game.getState().recordOutcome({
  gameId: 'norisor', mode: 'adventure', levelId: 'u1-1', won: false, stars: 0, score: 10, foodEaten: 0, maxLength: 0, durationMs: 9000, powerUpsUsed: 0, xp: 0,
});
const help = (p: Page) => selectLevelHelp(p.game.getState().data, 'norisor', 'u1-1');

describe('the help promised after a loss (D-246)', () => {
  it('outlives the page, and is that child’s own: the other child on the device meets the level as it is', async () => {
    const p = await openPage();
    lose(p); lose(p);
    expect(help(await openPage())).toBe(2);
    const kid = p.family.addKid('mimi');
    if (typeof kid === 'string') throw new Error(kid);
    p.family.play(kid.id);
    const other = await openPage();
    expect(other.who).toBe(kid.id);
    expect(help(other)).toBe(0);
    const before = localStorage.getItem('poiana.gamification.v1');
    lose(other);
    expect(help(await openPage())).toBe(1);
    expect(localStorage.getItem('poiana.gamification.v1')).toBe(before);
  });
});
