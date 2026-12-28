import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CHARACTER_IDS } from '@poiana/ui';
import { DUO_KEY, FIRST_FACES, cleanFaces, facesOf, helperFor, rowOf, useDuo, withFace, type Kid, type Kids, type Who } from './store';

beforeEach(() => act(() => useDuo.setState({ ...FIRST_FACES, mine: true, first: undefined, second: undefined })));

describe('the two friends', () => {
  it('are never the same one: taking the other’s hands one’s own over', () => {
    expect(withFace({ left: 'tup', right: 'mimi' }, 'left', 'mimi')).toEqual({ left: 'mimi', right: 'tup' });
    expect(withFace({ left: 'tup', right: 'mimi' }, 'right', 'oac')).toEqual({ left: 'tup', right: 'oac' });
    for (const left of CHARACTER_IDS) for (const who of CHARACTER_IDS) {
      const now = withFace({ left, right: CHARACTER_IDS.find((id) => id !== left)! }, 'left', who);
      expect(now.left).toBe(who);
      expect(now.right).not.toBe(who);
    }
  });

  it('stay on this device, and nothing else of the two does', () => {
    act(() => useDuo.getState().choose('right', 'nori'));
    expect(JSON.parse(localStorage.getItem(DUO_KEY)!)).toEqual({ state: { left: 'tup', right: 'nori', mine: true }, version: 1 });
  });

  it('the first player is the child’s own character where there is one, until they pick a friend, and again when they pick it', () => {
    const now = (own: boolean) => facesOf(useDuo.getState(), [{ id: '', face: 'tup', who: own ? 'kid:' : 'tup' }]);
    expect(now(false)).toEqual({ left: 'tup', right: 'martinel' });
    expect(now(true)).toEqual({ left: 'kid:', right: 'martinel' });
    act(() => useDuo.getState().choose('right', 'tup')); // (the friend under it makes room, and the character stays)
    expect(now(true)).toEqual({ left: 'kid:', right: 'tup' });
    act(() => useDuo.getState().choose('left', 'tup'));
    expect(now(true)).toEqual({ left: 'tup', right: 'martinel' });
    act(() => useDuo.getState().choose('left', 'kid:'));
    expect(now(true)).toEqual({ left: 'kid:', right: 'martinel' });
    expect(now(false).left).toBe('tup');
  });

  it('an only child is the friend who stands in for them, whichever that is, until another is picked in its place', () => {
    const kids: Kids = [{ id: 'x', face: 'martinel', who: 'martinel' }];
    const now = () => { const { left, right } = facesOf(useDuo.getState(), kids); return [left, right]; };
    const pick = (side: 'left' | 'right', who: Who) => { act(() => useDuo.getState().choose(side, who, kids)); return now(); };
    expect(now()).toEqual(['martinel', 'tup']);
    expect(pick('right', 'nori')).toEqual(['martinel', 'nori']);
    expect(pick('right', 'martinel')).toEqual(['nori', 'martinel']);
    expect(pick('left', 'martinel')).toEqual(['martinel', 'nori']);
    expect(pick('left', 'oac')).toEqual(['oac', 'nori']);
    expect(pick('right', 'oac')).toEqual(['nori', 'oac']);
    // whatever is picked in whatever order: it stands where it was picked, and never twice
    for (const a of CHARACTER_IDS) for (const b of CHARACTER_IDS) {
      expect(pick('left', a)[0]).toBe(a);
      const [left, right] = pick('right', b);
      expect([right, left === right]).toEqual([b, false]);
    }
  });

  it.each([null, 'x', {}, { left: 'tup' }, { left: 'tup', right: 'tup' }, { left: 'tup', right: 'somebody' }])('what else was stored is let go: %j', (stored) => {
    expect(cleanFaces(stored)).toEqual(FIRST_FACES);
  });

  it('a friend who is not one of them finishes the bridge', () => {
    for (const left of CHARACTER_IDS) for (const right of CHARACTER_IDS) if (left !== right) expect([left, right]).not.toContain(helperFor({ left, right }));
  });
});

describe('several children of the device', () => {
  const kid = (id: string, face: Kid['face'], made = true): Kid => ({ id, face, who: made ? `kid:${id}` : face });
  const mara = kid('', 'tup'), luca = kid('luca', 'oac'), ana = kid('ana', 'mimi', false), dan = kid('dan', 'nori');
  const FAMILY = [mara, luca, ana, dan, kid('eva', 'sori'), kid('ion', 'ilinca')];
  const sit = (kids: Kids) => { const { left, right } = facesOf(useDuo.getState(), kids); return [left, right]; };
  const pick = (side: 'left' | 'right', who: Who, kids: Kids) => { act(() => useDuo.getState().choose(side, who, kids)); return sit(kids); };

  it('come first in both rows: the one who plays now on the left, the others on the right; never more than eight', () => {
    expect(rowOf([mara, luca], 'left')).toEqual(['kid:', 'kid:luca', 'tup', 'martinel', 'ilinca', 'mimi', 'nori', 'sori']);
    expect(rowOf([mara, luca], 'right')).toEqual(['kid:luca', 'kid:', 'tup', 'martinel', 'ilinca', 'mimi', 'nori', 'sori']);
    // (Ana has made no character: she is the friend her parent chose, once)
    expect(rowOf([ana, mara], 'left').slice(0, 2)).toEqual(['mimi', 'kid:']);
    expect(rowOf([mara, ana], 'right').filter((who) => who === 'mimi')).toHaveLength(1);
    for (let n = 2; n <= 6; n++) for (let first = 0; first < n; first++) for (const side of ['left', 'right'] as const) {
      const kids = FAMILY.slice(0, n);
      const row = rowOf([kids[first]!, ...kids.filter((_, i) => i !== first)], side);
      expect(row.length).toBeLessThanOrEqual(8);
      expect(new Set(row).size).toBe(row.length);
      expect(row.slice(0, n).sort()).toEqual(kids.map((k) => k.who).sort());
    }
  });

  it('the one who plays now sits on the left, another child on the right; the second one is found again, and it is all that is kept of them', () => {
    expect(sit([mara, luca, ana])).toEqual(['kid:', 'kid:luca']);
    expect(pick('right', 'mimi', [mara, luca, ana])).toEqual(['kid:', 'mimi']);
    expect(JSON.parse(localStorage.getItem(DUO_KEY)!).state).toEqual({ ...FIRST_FACES, mine: true, second: 'ana' });
    // it is Ana's turn on the device, which is a new page: she is the first, and not her own second
    act(() => useDuo.setState({ first: undefined }));
    expect(sit([ana, mara, luca])).toEqual(['mimi', 'kid:']);
  });

  it('may change places, and a friend may take any of the two', () => {
    const kids = [mara, luca];
    expect(pick('left', 'kid:luca', kids)).toEqual(['kid:luca', 'kid:']);
    expect(pick('right', 'kid:luca', kids)).toEqual(['kid:', 'kid:luca']);
    expect(pick('right', 'nori', kids)).toEqual(['kid:', 'nori']);
    expect(pick('left', 'nori', kids)).toEqual(['nori', 'kid:']);
    expect(pick('left', 'sori', kids)).toEqual(['sori', 'kid:']);
    expect(pick('right', 'mimi', kids)).toEqual(['sori', 'mimi']);
  });

  it('are never the same one twice, whatever is picked in whatever order', () => {
    const kids = FAMILY.slice(0, 4);
    for (const a of rowOf(kids, 'left')) for (const b of rowOf(kids, 'right')) for (const c of rowOf(kids, 'left')) {
      const [, before] = pick('right', b, kids);
      expect(before).toBe(b);
      for (const [left, right] of [pick('left', a, kids), pick('left', c, kids)]) expect(left).not.toBe(right);
      expect(sit(kids)[0]).toBe(c);
    }
  });

  it('one who has gone since leaves the place to another, and the last one there is plays with a friend', () => {
    pick('right', 'mimi', [mara, luca, ana]);
    expect(sit([mara, luca])).toEqual(['kid:', 'kid:luca']);
    expect(sit([mara])).toEqual(['kid:', 'martinel']);
    // (a friend who gave their place up to a child’s character meanwhile)
    pick('right', 'nori', [mara, luca]);
    expect(sit([mara, dan])).toEqual(['kid:', 'kid:dan']);
  });
});
