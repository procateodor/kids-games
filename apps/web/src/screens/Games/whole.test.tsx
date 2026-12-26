import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GAMES } from '@/games/registry';
import { EndlessCard } from './EndlessCard';
import { whole } from './whole';

const shown = (s: string) => s.replaceAll('\u2060-\u2060', '=');

describe('a word with a short tail after its hyphen („bate-ți”)', () => {
  it('stays in one piece where a line ends; other hyphens may still break', () => {
    expect(shown(whole('Bate-ți recordul: s-au dus, dă-le într-o parte. Baloane-scut, 5-7.'))).toBe('Bate=ți recordul: s=au dus, dă=le într=o parte. Baloane-scut, 5-7.');
  });

  it('is drawn so on the endless card', async () => {
    const game = GAMES.find((g) => g.id === 'sarpele')!;
    const { endless } = await game.load();
    render(<EndlessCard game={game} endless={endless!} locale="ro" onPlay={() => {}} />);
    expect(shown(document.body.textContent ?? '')).toContain('bate=ți recordul');
  });
});
