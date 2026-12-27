import { act, render } from '@testing-library/react';
import { useQuietly } from './quiet';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test('a file is asked for by itself, not in the first moment, and one that fails is let go', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('requestIdleCallback', undefined);
  // @ts-expect-error (Safari has none)
  delete window.requestIdleCallback;
  const ask = vi.fn(() => Promise.reject(new Error('no net')));
  const Card = () => { useQuietly(ask); return null; };
  const { unmount } = render(<Card />);
  expect(ask).not.toHaveBeenCalled();
  await act(async () => { await vi.advanceTimersByTimeAsync(1100); });
  expect(ask).toHaveBeenCalledTimes(1);
  unmount();
  // gone before the quiet moment: nothing is asked for
  render(<Card />).unmount();
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expect(ask).toHaveBeenCalledTimes(1);
});
