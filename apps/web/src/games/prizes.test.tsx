import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { PRIZE_GAMES, loadPrizes } from './prizes';
import { SHELL_STRINGS } from './kit/strings';
import { GAMES } from './registry';

it('every game with looks has its prizes here (the Sky Guardians’ are in their hangar), each with a picture and a sentence of its own', async () => {
  const folders = readdirSync(import.meta.dirname).filter((f) => existsSync(join(import.meta.dirname, f, 'looks.ts')) && f !== 'guardians');
  expect(PRIZE_GAMES).toHaveLength(folders.length);
  for (const id of PRIZE_GAMES) {
    expect(GAMES.some((g) => g.id === id), id).toBe(true);
    const { looks, swatch } = (await loadPrizes(id))!;
    expect(looks[0]!.stars).toBe(0);
    for (const l of looks) {
      const { container, unmount } = render(<>{swatch(l.id)}</>);
      expect(container.querySelector('svg')?.childElementCount, `${id} ${l.id}`).toBeGreaterThan(0);
      unmount();
    }
    const said = looks.slice(1).flatMap((l) => [SHELL_STRINGS.ro.newLook.got(l), SHELL_STRINGS.en.newLook.got(l)]);
    expect(new Set(said).size).toBe(said.length);
  }
  expect(await loadPrizes('sarpele')).toBeUndefined();
});

it('names a prize as a child would be told of it', async () => {
  const say = async (id: string) => (await loadPrizes(id))!.looks.slice(1).map((l) => SHELL_STRINGS.ro.newLook.got(l));
  expect(await say('cartitele')).toEqual(['Ai primit pălăria de paie!', 'Ai primit coronița de flori!', 'Ai primit ochelarii de soare!']);
  expect(await say('turnul')).toEqual(['Ai primit lemnul vopsit!', 'Ai primit lemnul de mesteacăn!', 'Ai primit lemnul auriu!']);
  expect(await say('istetii')).toEqual(['Ai primit cartonașele „Tablă de școală”!', 'Ai primit cartonașele „Cer senin”!', 'Ai primit cartonașele „Stele de aur”!']);
});
