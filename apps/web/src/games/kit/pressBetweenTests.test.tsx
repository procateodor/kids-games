import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { IntroButtons, IntroFrame } from './Overlays';
import { SHELL_STRINGS } from './strings';

// The presses are kept for the page (strayPress.ts), so they outlast a test; test/setup.ts forgets them after each. The
// two belong together, in this order, in a file with no other presses.
const t = SHELL_STRINGS.ro;

it('taps on a clock of its own, a moment ahead of the real one', async () => {
  // (a worker that has run for less than the second taken off below had its clock set before nought)
  while (performance.now() < 1000) await new Promise((done) => { setTimeout(done, 50); });
  const at = performance.now();
  vi.useFakeTimers();
  vi.advanceTimersByTime(at - 1000);
  for (let k = 0; k < 5; k++) { fireEvent.pointerDown(document.body); vi.advanceTimersByTime(400); }
  vi.useRealTimers();
});

it('and the next test’s panel still takes its first click', async () => {
  const onExit = vi.fn();
  render(<IntroFrame labelledBy="n" foot={<IntroButtons t={t} onStart={() => {}} onExit={onExit} />}><h2 id="n">Primul zbor</h2></IntroFrame>);
  // (by now the real clock is where the last of those taps was)
  await new Promise((done) => { setTimeout(done, 750); });
  fireEvent.click(screen.getByRole('button', { name: t.exit }));
  expect(onExit).toHaveBeenCalled();
});
