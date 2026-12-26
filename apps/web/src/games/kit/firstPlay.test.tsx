import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SOUND_ASKS, defaultSettings, useSettings } from '@/platform/settings/settingsStore';
import { FirstKeys } from './firstKeys';
import { Hud } from './Hud';
import { KnowsSteering } from './help';
import { GameIntro } from './GameIntro';
import { PauseMenu } from './Overlays';
import { RESULT_DELAY_MS, resultAfter } from './run';
import { SoundAsk } from './SoundAsk';
import { SHELL_STRINGS } from './strings';

/* What a child who cannot read meets in the first minutes (D-228). */

const t = SHELL_STRINGS.ro;
const noop = () => {};

describe('the feast before a result', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

  it('has two seconds after a win, less where the game has shown it already, one after a loss', () => {
    for (const [won, feasted, ms] of [[true, false, 2000], [true, true, RESULT_DELAY_MS.feasted], [false, false, RESULT_DELAY_MS.lost]] as const) {
      const show = vi.fn();
      resultAfter(won, show, feasted);
      wait(ms - 10);
      expect(show).not.toHaveBeenCalled();
      wait(20);
      expect(show).toHaveBeenCalledTimes(1);
    }
  });

  it('is cut short by a press anywhere, but not by the tapping that ended the play, nor by a key of the bar', () => {
    const show = vi.fn();
    render(<button type="button">bar</button>);
    resultAfter(true, show);
    wait(200);
    fireEvent.pointerDown(document.body);
    wait(700);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'bar' }));
    fireEvent.keyDown(window, { key: ' ', repeat: true });
    fireEvent.keyDown(window, { key: 'm' });
    expect(show).not.toHaveBeenCalled();
    fireEvent.pointerDown(document.body);
    expect(show).toHaveBeenCalledTimes(1);
    wait(3000);
    fireEvent.pointerDown(document.body);
    expect(show).toHaveBeenCalledTimes(1);
  });

  it('is not cut short after a loss, whose reason is still to be seen; what is dropped never comes', () => {
    const show = vi.fn();
    const r = resultAfter(false, show);
    wait(900);
    fireEvent.pointerDown(document.body);
    expect(show).not.toHaveBeenCalled();
    r.drop();
    wait(3000);
    expect(show).not.toHaveBeenCalled();
  });
});

describe('the sound’s question', () => {
  beforeEach(() => useSettings.setState({ ...defaultSettings }));
  afterEach(() => useSettings.setState({ ...defaultSettings }));

  it('is asked by two loudspeakers: who cannot read it can answer', () => {
    render(<SoundAsk t={t} />);
    const [yes, no] = screen.getAllByRole('button');
    expect(yes).toHaveAccessibleName(t.sound.turnOn);
    expect(no).toHaveAccessibleName(t.sound.notNow);
    expect(yes!.querySelector('.lucide-volume-2')).not.toBeNull();
    expect(no!.querySelector('.lucide-volume-x')).not.toBeNull();
    // neither looks chosen before one is touched: they are drawn alike („Da” was filled blue, and START left the game mute)
    expect(yes!.className).toBe(no!.className);
    expect(yes!.className).toContain('face-quiet');
    fireEvent.click(yes!);
    expect(useSettings.getState()).toMatchObject({ muted: false, soundAsked: SOUND_ASKS });
    expect(document.querySelector('[data-sound-ask=yes] .bg-blue-500 .lucide-volume-2')).not.toBeNull();
  });
});

it('every key of the pause has a picture, the way out too', () => {
  render(<PauseMenu t={t} onResume={noop} onRestart={noop} onExit={noop} />);
  for (const key of screen.getAllByRole('button')) expect(key.querySelector('svg'), key.textContent!).not.toBeNull();
});

describe('a finger from the edge of an iPhone’s screen, which has no watcher for „back”', () => {
  const real = window.matchMedia;
  beforeEach(() => { window.matchMedia = ((q: string) => ({ ...real(q), matches: q.includes('pointer: coarse') })) as typeof window.matchMedia; });
  afterEach(() => { window.matchMedia = real; });
  const bar = (canPause: boolean) => <Hud t={t} title="Primul zbor" progress={null} chips={[]} muted still canPause={canPause} onPause={noop} onExit={noop} onToggleSound={noop} />;
  /** Whether the browser may begin its own stroke with this touch. */
  const free = (x: number, on: Element = document.body) => fireEvent.touchStart(on, { touches: [{ clientX: x, clientY: 300 }] });

  it('does not begin the way back while a run goes on; the keys there and the rest of the screen are as they were', () => {
    const { rerender, unmount } = render(bar(true));
    expect([free(6), free(window.innerWidth - 6), free(60)]).toEqual([false, false, true]);
    expect(free(6, screen.getAllByRole('button')[0])).toBe(true);
    rerender(bar(false));
    expect(free(6)).toBe(true);
    rerender(bar(true));
    unmount();
    expect(free(6)).toBe(true);
  });
});

it('a hint that is right on this square alone holds the play at once, every time, until something is pressed', () => {
  const { result } = renderHook(() => new FirstKeys(false));
  const keys = result.current;
  const ctx = new Proxy({}, { get: () => () => undefined, set: () => true }) as unknown as CanvasRenderingContext2D;
  const draw = (need: 'left' | 'right' | null) => keys.draw(ctx, need, 0, 0, 50, 1000, true, 50, true);
  keys.begin(true);
  draw(null);
  expect(keys.waits).toBe(false);
  draw('left');
  expect(keys.waits).toBe(true);
  keys.did('up');
  draw('left');
  expect(keys.waits).toBe(false);
  draw(null);
  draw('right');
  expect(keys.waits).toBe(true);
  keys.did('right');
  draw('right');
  expect(keys.waits).toBe(false);
});

describe('how to steer', () => {
  const card = (known: boolean) => (
    <KnowsSteering.Provider value={known}>
      <GameIntro t={t} eyebrow="1" title="Poiana" goals={[]} stars={['a', 'b', 'c']} coarse controls={{ touch: 'Trage cu degetul.', keys: 'k', caps: [] }} onStart={noop} onExit={noop} />
    </KnowsSteering.Provider>
  );

  it('is seen on the start card until three levels are won, then only heard there; the pause card always shows it', () => {
    const { rerender } = render(card(false));
    expect(screen.getByText('Trage cu degetul.').closest('.sr-only')).toBeNull();
    rerender(card(true));
    // (once, inside the card, for who listens to it)
    expect(screen.getByRole('dialog')).toContainElement(screen.getByText('Trage cu degetul.'));
    expect(screen.getByText('Trage cu degetul.').closest('.sr-only')).not.toBeNull();
    rerender(<PauseMenu t={t} onResume={noop} onRestart={noop} onExit={noop} />);
    expect(screen.getByText('Trage cu degetul.').closest('.sr-only')).toBeNull();
  });
});
