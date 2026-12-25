import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyData, useGamificationStore } from '@/platform/gamification';
import { storageStatus } from '@/platform/storage/safeStorage';
import { testWardrobe as w } from '@/test/wardrobe';
import { buyPiece } from './buy';
import { avatarKey, emptyAvatar, useAvatar } from './store';

const have = (gems: number) => useGamificationStore.setState({ data: { ...emptyData(), gems } });
const gems = () => useGamificationStore.getState().data.gems;
const kept = () => (JSON.parse(localStorage.getItem(avatarKey()) ?? '{"state":{"won":[]}}') as { state: { won: string[] } }).state.won;

beforeEach(() => { localStorage.clear(); useAvatar.setState(emptyAvatar); });
afterEach(() => { vi.restoreAllMocks(); useGamificationStore.getState().reset(); });

describe('a piece bought with gems', () => {
  it('is paid once and is the child’s for good, on the device too', () => {
    have(100);
    expect(buyPiece(w, 'glasses', 'threeD')).toBe('bought');
    expect([gems(), kept()]).toEqual([40, ['glasses/threeD']]);
  });

  it('is never paid for twice, however fast the key is hit', () => {
    have(200);
    expect([1, 2, 3].map(() => buyPiece(w, 'glasses', 'threeD'))).toEqual(['bought', 'owned', 'owned']);
    expect(gems()).toBe(140);
  });

  it('short of gems, or not for sale, changes nothing', () => {
    have(59);
    expect(buyPiece(w, 'glasses', 'threeD')).toBe('short');
    expect(buyPiece(w, 'hat', 'cap')).toBe('owned');
    expect(buyPiece(w, 'hat', 'helmet')).toBe('owned');
    expect([gems(), kept(), useAvatar.getState().won]).toEqual([59, [], []]);
  });

  it('that the device has no room to keep is not paid for', () => {
    have(100);
    const set = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === avatarKey()) throw new DOMException('full', 'QuotaExceededError');
      set.call(this, key, value);
    });
    expect(buyPiece(w, 'glasses', 'threeD')).toBe('not-kept');
    expect([gems(), useAvatar.getState().won]).toEqual([100, []]);
  });

  it('on a device that keeps nothing is bought like everything else there: for this visit', () => {
    have(100);
    storageStatus.available = false;
    expect(buyPiece(w, 'glasses', 'threeD')).toBe('bought');
    storageStatus.available = true;
    expect(gems()).toBe(40);
  });

  it('that cannot be paid after all is not given', () => {
    have(100);
    vi.spyOn(useGamificationStore.getState(), 'spendGems').mockReturnValue({ ok: false, reason: 'not-enough-gems' });
    expect(buyPiece(w, 'glasses', 'threeD')).toBe('short');
    expect([gems(), kept()]).toEqual([100, []]);
  });
});
