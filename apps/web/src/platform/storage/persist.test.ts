import { afterEach, describe, expect, it, vi } from 'vitest';
import { openPage, playOnce } from '@/test/pages';
import { decidesInSilence } from './persist';

const CHROME = { vendor: 'Google Inc.', userAgentData: { brands: [{ brand: 'Not A Brand' }, { brand: 'Google Chrome' }] } };
const as = (n: { vendor: string; userAgentData?: unknown }) => {
  const persist = vi.fn(async () => true);
  vi.stubGlobal('navigator', { ...n, storage: { persist } });
  return persist;
};
afterEach(() => { vi.unstubAllGlobals(); });

describe('asking the browser to keep the storage', () => {
  it('is silent in Chrome, Edge and Safari; Firefox, and what is not known, would put a question', () => {
    expect(decidesInSilence(CHROME)).toBe(true);
    expect(decidesInSilence({ vendor: 'Google Inc.', userAgentData: { brands: [{ brand: 'Microsoft Edge' }] } })).toBe(true);
    expect(decidesInSilence({ vendor: 'Apple Computer, Inc.' })).toBe(true);
    expect(decidesInSilence({ vendor: '' })).toBe(false);
    expect(decidesInSilence({ vendor: 'Google Inc.', userAgentData: { brands: [{ brand: 'Chromium' }] } })).toBe(false);
  });

  it('happens once a page, when there is something won, and never in front of a child where it asks', async () => {
    const chrome = as(CHROME);
    const p = await openPage();
    const stop = p.follow.startFollowing();
    expect(chrome).not.toHaveBeenCalled();
    playOnce(p); playOnce(p);
    expect(chrome).toHaveBeenCalledOnce();
    stop();
    const firefox = as({ vendor: '' });
    const q = await openPage();
    q.follow.startFollowing()();
    playOnce(q);
    expect(firefox).not.toHaveBeenCalled();
  });
});
