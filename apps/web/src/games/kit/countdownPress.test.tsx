import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { usePad } from './gamepad';
import { Hud } from './Hud';
import { Countdown } from './Overlays';
import { SHELL_STRINGS } from './strings';

const moved: Keyframe[][] = [];
beforeEach(() => { moved.length = 0; });
/** jsdom animates nothing: what is asked of the countdown's own box is noted. */
const watch = () => { document.querySelector('.fixed')!.animate = ((frames: Keyframe[]) => { moved.push(frames); }) as unknown as Element['animate']; };
afterEach(() => { Reflect.deleteProperty(navigator, 'getGamepads'); vi.useRealTimers(); });
const show = (still: boolean) => { const r = render(<><Hud t={SHELL_STRINGS.en} title="One" progress={null} chips={[]} muted still canPause onPause={() => {}} onExit={() => {}} onToggleSound={() => {}} /><button>arrow</button><Countdown n={2} t={SHELL_STRINGS.en} still={still} /></>); watch(); return r; };

test('a press during the 3-2-1 is answered by the number: it hops, once for each press, and not for a key of the bar', () => {
  show(false);
  fireEvent.pointerDown(document.body);
  fireEvent.keyDown(window, { key: 'ArrowLeft' });
  fireEvent.keyDown(window, { key: 'ArrowLeft', repeat: true });
  expect(moved).toHaveLength(2);
  // (the bar's keys are the bar's; the arrows some games draw under the board are the game's)
  fireEvent.pointerDown(screen.getAllByRole('button')[0]!);
  expect(moved).toHaveLength(2);
  fireEvent.pointerDown(screen.getByRole('button', { name: 'arrow' }));
  expect(moved).toHaveLength(3);
  expect(moved[0]!.some((f) => 'scale' in f)).toBe(true);
});

test('with motion off the number only blinks, and once it is gone nothing answers', () => {
  const { unmount } = show(true);
  fireEvent.pointerDown(document.body);
  expect(moved).toHaveLength(1);
  expect(moved[0]!.some((f) => 'scale' in f || 'transform' in f)).toBe(false);
  unmount();
  fireEvent.pointerDown(document.body);
  expect(moved).toHaveLength(1);
});

test('a gamepad, which sends the page nothing of its own, is answered too', () => {
  vi.useFakeTimers();
  let down = false;
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [{ index: 0, connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: down && i === 0, value: 0 })) }] });
  function Game() { usePad({ phase: () => 'countdown', pause: () => {}, resume: () => {} }); return <Countdown n={2} t={SHELL_STRINGS.en} still={false} />; }
  render(<Game />);
  watch();
  vi.advanceTimersByTime(60);
  down = true;
  vi.advanceTimersByTime(60);
  expect(moved).toHaveLength(1);
});
