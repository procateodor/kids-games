import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { render, waitFor } from '@testing-library/react';
import { characterIds, getCharacter, hasCharacter } from '../registry';
import { CharacterRenderer } from '../CharacterRenderer';

/** Mascots are discovered from `<id>.character.ts` files (games plan §3, P0 item 1). */
describe('character registry', () => {
  it('finds one registration per file, named by its id', () => {
    const files = readdirSync(join(import.meta.dirname, '..')).filter((f) => /\.character\.tsx?$/.test(f)).map((f) => f.split('.')[0]).sort();
    expect(characterIds().sort()).toEqual(files);
    expect(files).toEqual(expect.arrayContaining(['ilinca', 'martinel', 'tup']));
    for (const id of characterIds()) {
      const d = getCharacter(id);
      expect(d.id).toBe(id);
      expect(d.Art).toBeTruthy();
      expect(d.box.width).toBeGreaterThan(0);
    }
  });
  it('an unknown id draws Țup, never an error', () => {
    expect(hasCharacter('nobody')).toBe(false);
    expect(getCharacter('nobody').id).toBe('tup');
    const { container } = render(<CharacterRenderer character="nobody" size={90} />);
    expect(container.querySelector('[data-character="tup"]')).toBeTruthy();
  });
  it('draws the shell mascots at once, in their own box', () => {
    const { container } = render(<CharacterRenderer character="martinel" size={260} />);
    const root = container.querySelector<HTMLElement>('[data-character="martinel"]')!;
    expect(root.style.width).toBe('220px');
    expect(root.querySelector('[data-part="head-group"]')).toBeTruthy();
  });
  it('loads a lazily drawn mascot on first use and keeps its box meanwhile', async () => {
    const { container } = render(<CharacterRenderer character="ilinca" size={160} pose="cheer" />);
    const root = container.querySelector<HTMLElement>('[data-character="ilinca"]')!;
    expect(root.style.width).toBe('200px');
    await waitFor(() => expect(root.querySelector('[data-part="segment-0"]')).toBeTruthy());
  });
});
