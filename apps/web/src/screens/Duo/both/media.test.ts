import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fitMedia, forHalf, forSize } from './media';

const YES = '(min-width: 0px)';
const NO = '(max-width: 0px)';

describe('a question about the window, asked of a half', () => {
  it.each([
    ['(min-width: 48rem)', NO], ['(max-width: 600px)', YES], ['(width >= 30rem)', YES], ['(width < 40rem)', YES], ['(orientation: landscape)', NO], ['(orientation: portrait)', YES],
    ['(30rem <= height < 60rem)', YES], ['(max-height: 500px) and (orientation: landscape)', `${NO} and ${NO}`],
    ['(prefers-reduced-motion: reduce)', '(prefers-reduced-motion: reduce)'], ['(pointer: coarse) and (min-width: 700px)', `(pointer: coarse) and ${NO}`], ['not all and (width >= 40rem)', `not all and ${NO}`],
  ])('%s', (query, answer) => expect(forSize(query, 512, 768)).toBe(answer));
  it('the window’s own units and insets are parts of the half', () => {
    expect(forHalf('clamp(4rem, 14vmin, 8rem)')).toBe('clamp(4rem, calc(var(--half-min) * 14), 8rem)');
    expect(forHalf('62svh')).toBe('calc(var(--half-h) * 62)');
    expect(forHalf('max(8px, env(safe-area-inset-left))')).toBe('max(8px, var(--inset-left, env(safe-area-inset-left)))');
    expect(forHalf('var(--view) 10px')).toBe('var(--view) 10px');
  });
});

describe('the page while the halves stand', () => {
  const own = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = vi.fn((query: string) => Object.assign(new EventTarget(), { media: query, matches: query === YES, onchange: null })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => { fitMedia(null); window.matchMedia = own; });
  it('answers for the half, tells whoever listens when it changes, and is put back', () => {
    const before = window.matchMedia;
    fitMedia([512, 768]);
    const wide = window.matchMedia('(orientation: landscape)');
    const heard = vi.fn();
    wide.addEventListener('change', heard);
    expect(wide.matches).toBe(false);
    fitMedia([768, 512]);
    expect(wide.matches).toBe(true);
    expect(heard).toHaveBeenCalledTimes(1);
    fitMedia(null);
    expect(window.matchMedia).toBe(before);
    expect(document.documentElement.style.getPropertyValue('--half-w')).toBe('');
  });
  it('asks the browser once for each question, however many rounds are played', () => {
    const browser = window.matchMedia as unknown as ReturnType<typeof vi.fn>;
    for (let round = 0; round < 5; round++) {
      fitMedia([512, 768]);
      for (let i = 0; i < 4; i++) expect(window.matchMedia('(pointer: coarse)').media).toBe('(pointer: coarse)');
      fitMedia(null);
    }
    // (asked anew as the halves come and go, and each time the old answer is let go)
    expect(browser.mock.calls.length).toBeLessThanOrEqual(10);
    const drops = vi.spyOn(EventTarget.prototype, 'removeEventListener');
    fitMedia([512, 768]);
    expect(drops).toHaveBeenCalledTimes(1);
    drops.mockRestore();
  });
});
