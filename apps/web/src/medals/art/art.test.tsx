import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAMES } from '@/games/registry';
import { ACHIEVEMENTS } from '@/platform/gamification';
import { Medal, type Made } from '.';

afterEach(cleanup);
const MADE: readonly (Made | null)[] = [null, 'leaf', 'wood', 'silver', 'gold', 'crystal'];
const IDS = [...GAMES.map((g) => g.id), ...ACHIEVEMENTS.map((a) => a.id)];

describe('the medals', () => {
  it('has a picture for every game and every feat, and nothing for another', () => {
    for (const id of IDS) expect(render(<Medal id={id} made="gold" />).container.querySelector('g[transform] g[transform]')?.childElementCount, id).toBeGreaterThan(0);
    expect(render(<Medal id="altceva" made="gold" />).container.innerHTML).toBe('');
  });
  it('is drawn in whole numbers and plain colours in every material, whole, small, empty and half risen, and React has nothing to say of it', () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const id of IDS) for (const made of MADE) {
      const { container, unmount } = render(<><Medal id={id} made={made} size={96} /><Medal id={id} made={made} size={28} risen={0.5} /></>);
      expect(container.innerHTML, `${id} ${made}`).not.toMatch(/NaN|undefined|Infinity|null/);
      // (a pale print is mixed from the drawing's own colours, so each must be a hex one)
      for (const e of container.querySelectorAll('[fill], [stroke]')) for (const a of ['fill', 'stroke']) expect(e.getAttribute(a) ?? 'none', id).toMatch(/^(none|#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})$/);
      unmount();
    }
    expect(said).not.toHaveBeenCalled();
    said.mockRestore();
  });
  it('shows a medal to come in both: pale above, its colours below', () => {
    const { container } = render(<Medal id="sarpele" made="silver" risen={0.5} />);
    expect(container.querySelector('clipPath')).not.toBeNull();
    expect(container.querySelector('[data-made="silver"]')!.innerHTML).toContain('var(--card)');
    expect(render(<Medal id="sarpele" made="silver" />).container.innerHTML).not.toContain('var(--card)');
    expect(render(<Medal id="sarpele" made="silver" risen={0} />).container.querySelector('clipPath')).toBeNull();
  });
});
