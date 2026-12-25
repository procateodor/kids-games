import { afterEach, expect, it, vi } from 'vitest';
import { lookWith } from '@/test/wardrobe';
import { dressUp, settle } from './moves';

/* How each piece comes on. jsdom has no `animate`, so the moves asked for are written down here. */
const moves: { piece: string | null; frames: Keyframe[]; ms: number; cancel: ReturnType<typeof vi.fn> }[] = [];
Element.prototype.animate = function (this: Element, frames: Keyframe[], { duration }: { duration: number }) {
  const move = { piece: this.getAttribute('data-piece'), frames, ms: duration, cancel: vi.fn() };
  moves.push(move);
  return move as unknown as Animation;
} as never;
afterEach(() => { settle(); moves.length = 0; });

const figure = () => {
  const el = document.createElement('div');
  el.innerHTML = '<svg><g data-part="arm-l"><g data-piece="clothes"/></g><g data-piece="clothes"/><g data-piece="hat"/><g data-piece="pal"/></svg>';
  return el;
};

it('new clothes are on from the first moment: nobody stands undressed, not even for a blink', () => {
  dressUp(figure(), lookWith({ kind: 'child' }), lookWith({ kind: 'child', clothes: 'coat' }));
  const clothes = moves.filter((m) => m.piece === 'clothes');
  expect(clothes).toHaveLength(1);
  expect(clothes.flatMap((m) => m.frames).filter((f) => 'opacity' in f || 'translate' in f)).toEqual([]);
});

it('a new choice cuts the last one short, and none is longer than half a second', () => {
  const el = figure();
  dressUp(el, lookWith(), lookWith({ hat: 'cap' }));
  const [hat] = moves;
  expect(hat!.piece).toBe('hat');
  dressUp(el, lookWith({ hat: 'cap' }), lookWith({ hat: 'cap', pal: 'cat' }));
  expect(hat!.cancel).toHaveBeenCalled();
  expect(moves.filter((m) => m.ms > 500)).toEqual([]);
});
