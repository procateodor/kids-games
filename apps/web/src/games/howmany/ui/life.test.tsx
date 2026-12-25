import { act, render } from '@testing-library/react';
import { UNIT_COUNT } from '../engine/levels';
import { Cloth, Feast, Flyer, Hop, Sparks, flightMs, lineAt, type Flight } from './life';

/** jsdom plays no animations: what an element is asked to do is noted here, and ended by hand. */
interface Played { el: Element; frames: Keyframe[]; opts: KeyframeAnimationOptions; onfinish: (() => void) | null; cancel(): void }
let played: Played[] = [];
beforeEach(() => {
  played = [];
  Element.prototype.animate = function animate(this: Element, frames: Keyframe[], opts: KeyframeAnimationOptions) {
    const one: Played = { el: this, frames, opts, onfinish: null, cancel: () => { /* nothing runs */ } };
    played.push(one);
    return one as unknown as Animation;
  } as unknown as typeof Element.prototype.animate;
});
afterEach(() => { Reflect.deleteProperty(Element.prototype, 'animate'); });

const move = (k: Keyframe | undefined): [number, number] => {
  const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(String(k?.transform));
  return [Number(m?.[1]), Number(m?.[2])];
};
const flight = (over: Partial<Flight> = {}): Flight => ({ id: 1, what: 0, tint: undefined, from: { x: 300, y: 500, size: 72 }, to: { x: 80, y: 560, size: 36 }, lean: 0.2, ...over });

describe('what moves on the table', () => {
  test('a thing jumps when it is counted, once for each count, and never by itself', () => {
    const { rerender } = render(<Hop n={0} still={false}><i /></Hop>);
    expect(played).toHaveLength(0);
    rerender(<Hop n={1} still={false}><i /></Hop>);
    // (the thing, and its shadow on the cloth)
    expect(played).toHaveLength(2);
    rerender(<Hop n={1} still={false}><b /></Hop>);
    rerender(<Hop n={0} still={false}><i /></Hop>);
    expect(played).toHaveLength(2);
    rerender(<Hop n={1} still={false}><i /></Hop>);
    expect(played).toHaveLength(4);
  });

  test('a flight begins where the hand let go, as the thing hung there, ends in its place at its size, and says so once', () => {
    const onEnd = vi.fn();
    const f = flight();
    render(<Flyer f={f} onEnd={onEnd} />);
    const [way] = played;
    expect(move(way!.frames[0])).toEqual([0, 0]);
    expect(String(way!.frames[0]!.transform)).toContain('rotate(0.200rad) scale(1.000)');
    expect(move(way!.frames.at(-1))).toEqual([f.to.x - f.from.x, f.to.y - f.from.y]);
    expect(String(way!.frames.at(-1)!.transform)).toContain('rotate(0.000rad) scale(0.500)');
    // in between it is over the straight way: it is thrown, not pulled
    const mid = move(way!.frames[5]);
    expect(mid[1]).toBeLessThan((f.to.y - f.from.y) / 2 - 15);
    expect(onEnd).not.toHaveBeenCalled();
    act(() => way!.onfinish?.());
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(1);
  });

  test('a flight takes longer the farther it goes, and is never slow', () => {
    const near = flightMs(flight({ to: { x: 290, y: 480, size: 72 } }));
    const far = flightMs(flight());
    expect(near).toBeGreaterThanOrEqual(200);
    expect(far).toBeGreaterThan(near);
    expect(flightMs(flight({ to: { x: 3000, y: 0, size: 72 } }))).toBeLessThanOrEqual(420);
  });

  test('where nothing can be animated a flight is over at once, and under reduced motion nothing plays at all', () => {
    Reflect.deleteProperty(Element.prototype, 'animate');
    const onEnd = vi.fn();
    render(<Flyer f={flight()} onEnd={onEnd} />);
    expect(onEnd).toHaveBeenCalledWith(1);
    const calls = vi.fn();
    Element.prototype.animate = calls as unknown as typeof Element.prototype.animate;
    const { rerender } = render(<Hop n={0} still><i /></Hop>);
    rerender(<Hop n={1} still><i /></Hop>);
    render(<Sparks fire={1} still reach={30} />);
    render(<Feast who="tup" size={100} still />);
    expect(calls).not.toHaveBeenCalled();
    expect(document.querySelectorAll('[data-paper]').length).toBeGreaterThan(10);
  });

  test('the line hangs from post to post and is lowest in the middle, wherever a card is pegged', () => {
    const l = { w: 360, top: 40, sag: 20 };
    expect(lineAt(l, 12)).toBeCloseTo(40);
    expect(lineAt(l, 348)).toBeCloseTo(40);
    expect(lineAt(l, 180)).toBeCloseTo(60);
    for (let x = 20; x < 180; x += 10) expect(lineAt(l, x + 10)).toBeGreaterThan(lineAt(l, x));
  });

  test('every chapter has a cloth of its own colour, and nothing on it is read aloud', () => {
    const inks = new Set<string>();
    for (let unit = 1; unit <= UNIT_COUNT; unit++) {
      const { container } = render(<Cloth unit={unit} />);
      const cloth = container.querySelector<HTMLElement>('[data-cloth]')!;
      expect(cloth).toHaveAttribute('aria-hidden');
      const colors = new Set(cloth.outerHTML.match(/--color-(?!card)[a-z]+-\d+/g));
      expect(colors.size).toBe(1);
      inks.add([...colors][0]!);
    }
    expect(inks.size).toBe(UNIT_COUNT);
  });
});
