import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { isPlain, unzoom } from './zoom';

const meta = () => document.querySelector<HTMLMetaElement>('meta[name="viewport"]')!;
const scale = (n: number) => vi.stubGlobal('visualViewport', { scale: n });
beforeEach(() => { vi.useFakeTimers(); document.head.innerHTML = '<meta name="viewport" content="width=device-width, initial-scale=1">'; });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.head.innerHTML = ''; });

it('an enlarged page is told once that it is as large as it can be, and may be enlarged again after', () => {
  scale(3.3);
  expect(isPlain()).toBe(false);
  const was = meta().content;
  unzoom();
  unzoom();
  expect(meta().content).toBe(`${was}, initial-scale=1.0001, maximum-scale=1.0001`);
  vi.advanceTimersByTime(400);
  expect(meta().content).toBe(was);
  const stop = unzoom();
  stop();
  expect(meta().content).toBe(was);
});
it('a page that is not enlarged is left as it is', () => {
  scale(1.001);
  const was = meta().content;
  unzoom();
  expect([isPlain(), meta().content]).toEqual([true, was]);
});
