import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AVATAR_KEY as KEY, AVATAR_VERSION, STEPS_BACK, cleanAvatar, emptyAvatar, useAvatar } from './store';
import { DRAWERS, TINTS, type Look } from './types';

/** The page as it reads what is kept. */
const openAvatar = () => void useAvatar.persist.rehydrate();
const look = (hat = 'none', kind = 'fox'): Look => ({
  pieces: { ...(Object.fromEntries(DRAWERS.map((d) => [d, 'none'])) as Look['pieces']), kind, eyes: 'dots', mouth: 'smile', scene: 'meadow', hat },
  tints: Object.fromEntries(TINTS.map((t) => [t, 'red'])) as Look['tints'],
  stance: 'idle',
});
const first = look();
const stored = () => JSON.parse(localStorage.getItem(KEY)!).state;
const hat = () => useAvatar.getState().look?.pieces.hat;

describe('the character kept on the device', () => {
  beforeEach(() => {
    localStorage.clear();
    openAvatar();
  });

  it('is nothing until the child chooses, then every choice is kept at once', () => {
    expect(useAvatar.getState().look).toBeNull();
    useAvatar.getState().wear(look('cap'), first);
    expect(stored().look.pieces.hat).toBe('cap');
    useAvatar.getState().rename({ noun: 'fox', word: 'brave' });
    expect(stored().name).toEqual({ noun: 'fox', word: 'brave' });
  });

  it('goes back look by look to the one the page began with, and forward again', () => {
    const { wear, back, forward } = useAvatar.getState();
    wear(look('cap'), first);
    wear(look('crown'), first);
    back();
    expect(hat()).toBe('cap');
    back();
    expect(hat()).toBe('none');
    back();
    expect(hat()).toBe('none');
    forward();
    forward();
    forward();
    expect(hat()).toBe('crown');
  });

  it('a look put on after going back begins a new way forward, and one put on twice is one step', () => {
    const { wear, back } = useAvatar.getState();
    wear(look('cap'), first);
    wear(look('crown'), first);
    back();
    wear(look('beret'), first);
    wear(look('beret'), first);
    expect(useAvatar.getState().future).toEqual([]);
    back();
    expect(hat()).toBe('cap');
  });

  it('remembers the wish the child saves for until it is put aside, and a broken one is none', () => {
    useAvatar.getState().saveFor('pal/balaur');
    expect(stored().wish).toBe('pal/balaur');
    openAvatar();
    expect(useAvatar.getState().wish).toBe('pal/balaur');
    useAvatar.getState().saveFor(null);
    expect(stored().wish).toBeNull();
    expect([cleanAvatar({ wish: 7 }).wish, cleanAvatar({}).wish]).toEqual([null, null]);
  });

  it('choosing what the first look already has makes the character, with nothing to go back to', () => {
    useAvatar.getState().wear(look(), first);
    expect(useAvatar.getState().look).toEqual(first);
    expect(useAvatar.getState().past).toEqual([]);
  });

  it('keeps the way back after the page is closed, twenty steps of it', () => {
    for (let i = 0; i < STEPS_BACK + 5; i++) useAvatar.getState().wear(look(`hat${i}`), first);
    openAvatar();
    expect(useAvatar.getState().past).toHaveLength(STEPS_BACK);
    useAvatar.getState().back();
    expect(hat()).toBe(`hat${STEPS_BACK + 3}`);
  });

  it('a piece won is told once and stays', () => {
    useAvatar.getState().tellWon(['hat/helmet']);
    const before = useAvatar.getState();
    useAvatar.getState().tellWon(['hat/helmet']);
    expect(useAvatar.getState()).toBe(before);
    useAvatar.getState().tellWon(['hat/helmet', 'back/wings']);
    expect(stored().won).toEqual(['hat/helmet', 'back/wings']);
  });

  it('takes ids it has never heard of as they are: another version of the wardrobe may know them', () => {
    localStorage.setItem(KEY, JSON.stringify({ state: { look: look('from-the-future', 'yeti') }, version: AVATAR_VERSION }));
    openAvatar();
    expect(useAvatar.getState().look).toEqual(look('from-the-future', 'yeti'));
  });

  it('keeps what is whole of a broken value and fills the rest', () => {
    const mended = cleanAvatar({ look: { pieces: { kind: 'fox', hat: 7 }, tints: 'red', stance: 'flying' }, name: { noun: 'fox' }, past: 'x', future: [null, 3, look('cap')], won: ['a', 4, 'a', ''] });
    expect(mended.look?.pieces).toMatchObject({ kind: 'fox', hat: 'none', scene: 'none' });
    expect(Object.keys(mended.look!.pieces).sort()).toEqual([...DRAWERS].sort());
    expect(mended.look?.stance).toBe('idle');
    expect(mended).toMatchObject({ name: null, past: [], won: ['a'] });
    expect(mended.future).toEqual([look('cap')]);
    for (const nothing of [null, undefined, 5, 'x', [], {}, { look: [] }]) expect(cleanAvatar(nothing)).toEqual(emptyAvatar);
  });

  it('begins anew from a value that cannot be read, and keeps a copy of it', () => {
    localStorage.setItem(KEY, '{broken');
    openAvatar();
    expect(useAvatar.getState().look).toBeNull();
    expect(localStorage.getItem(`${KEY}.corrupt`)).toBe('{broken');
  });

  it('lasts for the visit on a device that keeps nothing', () => {
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    useAvatar.getState().wear(look('cap'), first);
    expect(hat()).toBe('cap');
    full.mockRestore();
  });
});
