import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { useRef } from 'react';
import { usePinnedTint, useSolidHeader } from './headerTint';

const strips = () => [...document.querySelectorAll<HTMLElement>('[data-header-tint]')];
const meta = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content;
const rgb = (c: string) => c.match(/\d+/g)!.map(Number);
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

function Page({ pinned, colour = 'rgb(88, 204, 2)', tone = 'brand', still = false }: { pinned: boolean; colour?: string; tone?: string; still?: boolean }) {
  const bar = useRef<HTMLDivElement>(null);
  useSolidHeader();
  usePinnedTint(pinned, bar, tone, still);
  return <div ref={bar}><header data-slot="unit-banner" style={{ backgroundColor: colour }} /></div>;
}

describe('the header is one solid colour (D-232)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout', 'clearTimeout'] });
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    document.head.insertAdjacentHTML('beforeend', '<meta name="theme-color" content="#FFFFFF">');
    document.body.style.backgroundColor = 'rgb(255, 255, 255)';
  });
  afterEach(() => {
    cleanup();
    document.querySelector('meta[name="theme-color"]')?.remove();
    document.body.removeAttribute('style');
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('stands in the page’s colour before a unit bar pins, with a ground under the phone’s own status bar', () => {
    render(<Page pinned={false} />);
    wait(500);
    expect(strips()).toHaveLength(1);
    expect(strips()[0]!.style.backgroundColor).toBe('rgb(255, 255, 255)');
    expect((strips()[0]!.firstChild as HTMLElement).style.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(meta()).toBe('rgb(255, 255, 255)');
  });

  it('blends to the bar’s colour as it pins and back as it lets go, always solid', () => {
    const { rerender } = render(<Page pinned={false} />);
    wait(500);
    for (const [pinned, end] of [[true, 'rgb(88, 204, 2)'], [false, 'rgb(255, 255, 255)']] as const) {
      const before = meta();
      rerender(<Page pinned={pinned} />);
      wait(64);
      const half = meta();
      expect(strips()).toHaveLength(1);
      expect(half).not.toBe(before);
      expect(half).not.toBe(end);
      expect(rgb(half)[2]).toBeGreaterThan(2);
      wait(500);
      expect(meta()).toBe(end);
      expect(strips()[0]!.style.backgroundColor).toBe(end);
    }
  });

  it('keeps step with the bar’s own fade from one unit to the next', () => {
    const { rerender, container } = render(<Page pinned />);
    wait(500);
    rerender(<Page pinned tone="gold" colour="rgb(170, 202, 1)" />);
    wait(32);
    expect(meta()).toBe('rgb(170, 202, 1)');
    container.querySelector<HTMLElement>('[data-slot="unit-banner"]')!.style.backgroundColor = 'rgb(255, 200, 0)';
    wait(32);
    expect(meta()).toBe('rgb(255, 200, 0)');
    expect(strips()[0]!.style.backgroundColor).toBe('rgb(255, 200, 0)');
  });

  it('changes at once with motion off, and leaves nothing behind', () => {
    const { rerender, unmount } = render(<Page pinned={false} still />);
    wait(500);
    rerender(<Page pinned still />);
    expect(meta()).toBe('rgb(88, 204, 2)');
    unmount();
    expect(strips()).toHaveLength(0);
    expect(meta()).toBe('rgb(255, 255, 255)');
  });
});
