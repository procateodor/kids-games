import { describe, expect, it } from 'vitest';
import { lookWith, testWardrobe as w } from '@/test/wardrobe';
import { NONE, clothed, describeLook, dressIn, fitLook, mayBeEmpty, paint, putOn, stand, surprise } from './dress';
import { DRAWERS, TINTS, type DrawerId, type Look, type Piece } from './types';

const free = (_: DrawerId, p: Piece) => !p.need;
/** The same row of chances every time, from 0 to 1. */
const chances = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const drawn = (look: Look) => DRAWERS.every((d) => (look.pieces[d] === NONE ? mayBeEmpty(d) : w.drawers[d].some((p) => p.id === look.pieces[d])))
  && TINTS.every((t) => w.colours(t, look).some((c) => c.id === look.tints[t]));

describe('a look the wardrobe can draw', () => {
  it('is left as it is, the very same object, and nobody’s is the first', () => {
    const mine = lookWith({ hat: 'cap', back: 'cape' }, { hat: 'yellow' });
    expect(fitLook(mine, w)).toBe(mine);
    expect(fitLook(null, w)).toBe(w.first);
  });

  it('takes the first look’s piece for one it does not know, and only there', () => {
    const odd = lookWith({ kind: 'yeti', hat: 'sombrero', eyes: NONE, scene: NONE, glasses: 'sun', back: NONE }, { clothes: 'ultraviolet', hat: 'yellow' });
    const fitted = fitLook(odd, w);
    expect(drawn(fitted)).toBe(true);
    expect(fitted.pieces).toMatchObject({ kind: 'fox', hat: NONE, eyes: 'dots', scene: 'meadow', glasses: 'sun', back: NONE });
    expect(fitted.tints).toMatchObject({ clothes: 'blue', hat: 'yellow' });
    expect(odd.pieces.kind).toBe('yeti');
  });

  it('gives a kind one of its own colours when the one kept is another kind’s', () => {
    expect(fitLook(lookWith({ kind: 'frog' }, { body: 'orange' }), w).tints.body).toBe('green');
    expect(fitLook(lookWith({ kind: 'frog' }, { body: 'blue' }), w).tints.body).toBe('blue');
  });
});

describe('putting things on', () => {
  it('changes one drawer and leaves the look it came from alone', () => {
    const before = lookWith();
    const after = putOn(before, 'hat', 'cap', w);
    expect(after.pieces).toEqual({ ...before.pieces, hat: 'cap' });
    expect(before.pieces.hat).toBe(NONE);
    expect(paint(after, 'hat', 'green').tints).toEqual({ ...after.tints, hat: 'green' });
    expect(stand(after, 'cheer')).toEqual({ ...after, stance: 'cheer' });
  });

  it('another kind comes in its own first colour, and one worn a moment ago in the colour it had', () => {
    const blue = lookWith({}, { body: 'blue' });
    const frog = putOn(blue, 'kind', 'frog', w, []);
    expect(frog.tints.body).toBe('green');
    expect(putOn(frog, 'kind', 'fox', w, [blue]).tints.body).toBe('blue');
    expect(putOn(blue, 'kind', 'fox', w, [])).toEqual(blue);
  });

  it('a child comes with hair, unless it is taken off after', () => {
    const child = putOn(lookWith(), 'kind', 'child', w);
    expect(child.pieces.hair).toBe('bob');
    expect(putOn(lookWith({ hair: 'curls' }), 'kind', 'child', w).pieces.hair).toBe('curls');
    expect(putOn(child, 'hair', NONE, w).pieces.hair).toBe(NONE);
  });

  it('a ready-made set changes the clothes; the child’s own face, glasses, friend and place stay', () => {
    const mine = lookWith({ kind: 'frog', hair: 'curls', glasses: 'sun', pal: 'chick', scene: 'beach', back: 'wings', hand: 'kite' }, { body: 'yellow' });
    const gardener = dressIn(mine, w.outfits[0]!, w);
    expect(gardener.pieces).toMatchObject({ kind: 'frog', hair: 'curls', glasses: 'sun', pal: 'chick', scene: 'beach', hat: 'cap', clothes: 'coat', hand: 'flower', back: NONE });
    expect(gardener.tints).toMatchObject({ body: 'yellow', hat: 'yellow', clothes: 'green' });
    expect(dressIn(mine, w.outfits[1]!, w).pieces).toMatchObject({ back: 'cape', glasses: 'round', hat: NONE, clothes: NONE });
  });
});

describe('the child kind always wears clothes', () => {
  const naked = lookWith({ kind: 'child', clothes: NONE });
  const worn = (look: Look) => look.pieces.clothes;

  it('whichever way it comes: stored so, stored with clothes nobody knows, changed to from an animal without any, taken off, a set without clothes', () => {
    expect(worn(fitLook(naked, w))).toBe('shirt');
    expect(worn(fitLook(lookWith({ kind: 'child', clothes: 'toga' }), w))).toBe('shirt');
    expect(worn(putOn(lookWith({ clothes: NONE }), 'kind', 'child', w))).toBe('shirt');
    expect(worn(putOn(lookWith({ kind: 'child', clothes: 'coat' }), 'clothes', NONE, w))).toBe('shirt');
    expect(worn(dressIn(lookWith({ kind: 'child', clothes: 'coat' }), w.outfits[1]!, w))).toBe('shirt');
    expect(mayBeEmpty('clothes', 'child')).toBe(false);
  });

  it('surprised a thousand times too', () => {
    let look = lookWith({ kind: 'child' });
    let children = 0;
    for (let i = 1; i <= 1000; i++) {
      look = surprise(look, w, free, chances(i));
      if (look.pieces.kind === 'child') { children += 1; expect(worn(look)).not.toBe(NONE); }
    }
    expect(children).toBeGreaterThan(100);
  });

  it('and keeps what it has; an animal may go without', () => {
    const coat = lookWith({ kind: 'child', clothes: 'coat' });
    expect(clothed(coat, () => true)).toBe(coat);
    expect(worn(fitLook(lookWith({ clothes: NONE }), w))).toBe(NONE);
    expect(mayBeEmpty('clothes', 'fox')).toBe(true);
  });
});

describe('„Surprinde-mă”', () => {
  it('mixes only what the child has, always into a look that can be drawn, awake', () => {
    let look = lookWith();
    for (let i = 1; i <= 400; i++) {
      look = surprise(look, w, free, chances(i));
      expect(drawn(look)).toBe(true);
      for (const d of DRAWERS) expect(w.drawers[d].find((p) => p.id === look.pieces[d])?.need).toBeUndefined();
      expect(['sleep', 'think']).not.toContain(look.stance);
    }
  });

  it('comes to a won piece as soon as it is the child’s', () => {
    const seen = new Set(Array.from({ length: 200 }, (_, i) => surprise(lookWith(), w, () => true, chances(i + 1)).pieces.hat));
    expect(seen).toEqual(new Set(['cap', 'beanie', 'helmet', 'crown', NONE]));
  });

  it('is clearly another look each time: another kind, another place, another stance, the clothes in two colours', () => {
    for (let i = 1; i <= 100; i++) {
      const before = lookWith({ hat: 'cap' });
      const after = surprise(before, w, free, chances(i));
      for (const d of ['kind', 'eyes', 'mouth', 'scene'] as const) expect(after.pieces[d]).not.toBe(before.pieces[d]);
      expect(after.stance).not.toBe(before.stance);
      expect(after.tints.clothes).not.toBe(after.tints.hat);
      expect(after.tints.back).toBe(after.tints.hat);
    }
  });
});

it('a look can be told in words, what it wears and where it stands', () => {
  expect(describeLook(lookWith({ hat: 'cap', pal: 'chick' }), w, 'ro')).toBe('fox, cap, shirt, chick, meadow');
});
