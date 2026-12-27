import { render, screen } from '@testing-library/react';
import { STRINGS } from '../strings';
import { EMPTY_HUD, Hud } from './Hud';

const noop = () => {};

test('where the band has no room left, the chances are one clover and its number, so that the pills stay off the pause key', () => {
  const { container } = render(
    <Hud t={STRINGS.ro} hud={{ ...EMPTY_HUD, lives: 2, maxLives: 3, combo: 5, powers: [{ kind: 'magnet', left: 1 }, { kind: 'double', left: 1 }] }} fruit="carrot" title="Ploaie de fructe"
      muted still canPause onPause={noop} onExit={noop} onToggleSound={noop} />,
  );
  const chip = screen.getByRole('img', { name: STRINGS.ro.hud.chances(2) });
  expect(chip).toBe(container.querySelector('[data-chances]'));
  // (`data-stack`: the band's last measure when the pills do not fit, kit/Hud.tsx)
  const small = 'group-data-stack/band:hidden';
  expect([...chip.querySelectorAll('svg')].map((c) => c.classList.contains(small))).toEqual([false, true, true]);
  expect(chip.querySelector('svg')).not.toHaveClass('opacity-30');
  const number = chip.querySelector('span')!;
  expect(number).toHaveTextContent('2');
  expect(number).toHaveClass('hidden', 'group-data-stack/band:inline');
});
