import { render } from '@testing-library/react';
import { GAMES } from './registry';

/** What a game keeps in files of its own comes with the route (`GameModule.brings`): its first picture is the game. */
test.each(['cuvintel', 'istetii'])('%s stands there from its first picture, once what it brings is here', async (id) => {
  const game = GAMES.find((g) => g.id === id)!;
  const module = await game.load();
  const Game = module.Game;
  const props = { mode: 'adventure', levelId: module.levels[0]!.id, locale: 'ro', onExit: () => {}, onFinish: () => {} } as const;
  const before = render(<Game {...props} />);
  expect(before.queryByRole('dialog')).toBeNull();
  before.unmount();
  await module.brings!('ro');
  const now = render(<Game {...props} />);
  expect(now.getByRole('dialog')).toBeInTheDocument();
  now.unmount();
});
