import { render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

/** A browser with these answers, a list in it, and a way to give the list another width. */
async function listIn(can: (what: string) => boolean) {
  vi.useFakeTimers();
  vi.resetModules();
  const seen: (() => void)[] = [];
  vi.stubGlobal('CSS', { supports: can });
  vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { seen.push(cb); } observe() { seen.at(-1)!(); } disconnect() {} });
  const wide = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(600);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { return { height: 100 + Number(this.textContent) } as DOMRect; });
  const { useUnseen } = await import('./unseen');
  function List({ of }: { of: number[] }) { const ref = useRef<HTMLUListElement>(null); useUnseen(ref, of.join()); return <ul ref={ref}>{of.map((n) => <li key={n}>{n}</li>)}</ul>; }
  const page = render(<List of={[1, 2]} />);
  const styles = () => [...page.container.querySelectorAll('li')].map((li) => [li.style.contentVisibility, li.style.containIntrinsicHeight]);
  return { styles, widen: (to: number) => { wide.mockReturnValue(to); seen.at(-1)!(); }, show: (of: number[]) => page.rerender(<List of={of} />), leave: page.unmount };
}

describe('the cards that are off the screen', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

  it('are laid out first, then left out, each with the height it had; a new width or another list lays them out again', async () => {
    const { styles, widen, show } = await listIn(() => true);
    expect(styles().map(([v]) => v ?? '')).toEqual(['', '']);
    vi.advanceTimersByTime(1000);
    expect(styles()).toEqual([['auto', 'auto 101px'], ['auto', 'auto 102px']]);
    widen(900);
    expect(styles().map(([v]) => v)).toEqual(['', '']);
    vi.advanceTimersByTime(1000);
    expect(styles().map(([v]) => v)).toEqual(['auto', 'auto']);
    show([7, 1]);
    vi.advanceTimersByTime(1000);
    expect(styles()).toEqual([['auto', 'auto 107px'], ['auto', 'auto 101px']]);
  });

  it('are drawn as ever where the browser would cut what stands out of a card', async () => {
    const { styles } = await listIn((what) => what === 'content-visibility');
    vi.advanceTimersByTime(1000);
    expect(styles().map(([v]) => v ?? '')).toEqual(['', '']);
  });
});
