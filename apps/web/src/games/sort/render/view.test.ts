import { layoutFor, liftedAt, slotAt, type Layout } from './layout';
import { BoardView, type Places } from './view';

const FRAME = 1000 / 60;

/** A board of five baskets with things in the first three, each with an element of its own; `play` lets frames go by. */
function board(still = false) {
  const view = new BoardView();
  view.setStill(still);
  const layout = layoutFor(390, 560, 5);
  view.setLayout(layout);
  const places: Places = { baskets: [[0, 1, 2, 3], [4, 5], [6], [], []], held: null, lifted: 0 };
  const els = Array.from({ length: 7 }, (_, id) => { const el = document.createElement('div'); view.attach(id, el); return el; });
  view.sync(places, null);
  let now = 1000;
  view.draw(now);
  const at = (id: number) => {
    const m = /translate3d\((-?[\d.]+)px, ?(-?[\d.]+)px/.exec(els[id]!.style.transform)!;
    return { x: Number(m[1]), y: Number(m[2]) };
  };
  const frame = () => view.draw(now += FRAME);
  const play = (ms: number) => { for (let i = 0; i < ms / FRAME; i++) frame(); };
  /** Frames until nothing moves any more, in ms. */
  const rest = () => { let n = 0; while (view.busy() && n < 200) { frame(); n++; } return n * FRAME; };
  const lift = (n: number) => view.sync({ ...places, held: 0, lifted: n }, new Map(places.baskets[0]!.slice(-n).map((id) => [id, { way: 'rise' as const }])));
  return { view, layout, places, els, at, frame, play, rest, lift };
}
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe('the things on their way', () => {
  it('a run a finger drags comes to the finger in a moment, without a leap', () => {
    const b = board();
    b.lift(1);
    b.play(200);
    const hung = b.at(3);
    // the finger is far from where the lifted thing hangs: at the foot of the basket
    const finger = { x: 60, y: 420 };
    b.view.drag(finger);
    expect(gap(b.at(3), hung)).toBeLessThan(0.05);
    const far = gap(hung, { x: finger.x, y: finger.y });
    let last = b.at(3);
    let most = 0;
    for (let i = 0; i < 9; i++) { b.frame(); const p = b.at(3); most = Math.max(most, gap(p, last)); last = p; }
    expect(most).toBeLessThan(far * 0.4);
    // it is at the finger now, and stays with it to the pixel
    const held = b.at(3);
    b.view.drag({ x: finger.x + 80, y: finger.y - 30 });
    expect(b.at(3).x - held.x).toBeCloseTo(80, 1);
    expect(b.at(3).y - held.y).toBeCloseTo(-30, 1);
  });

  it('on a slow device the lower things of a dragged run hang under the top one all the same', () => {
    // (a spring this stiff, taken in one step of 50 ms, throws a thing twice as far on every frame)
    const b = board();
    b.lift(4);
    b.play(200);
    b.view.drag({ x: 200, y: 300 });
    let now = 5000;
    b.view.draw(now);
    for (let i = 0; i < 40; i++) {
      b.view.drag({ x: 200 + (i % 2) * 6, y: 300 });
      b.view.draw(now += 50);
      for (const id of [2, 1, 0]) expect(Math.abs(b.at(id).x - b.at(3).x)).toBeLessThan(40);
    }
  });

  it('lifted and left there it begins to bob from where it stopped, and the finger takes it from where it is seen', () => {
    const b = board();
    b.lift(1);
    let last = b.at(3);
    let most = 0;
    for (let i = 0; i < 90; i++) { b.frame(); const p = b.at(3); if (i > 9) most = Math.max(most, gap(p, last)); last = p; }
    // (without that a hung thing leapt by the height of its bob, twice)
    expect(most).toBeLessThan(0.4);
    for (let k = 0; k < 6; k++) {
      b.play(140);
      const seen = b.at(3);
      b.view.drag({ x: 60, y: 420 });
      expect(gap(b.at(3), seen)).toBeLessThan(0.05);
      b.view.drag(null);
      b.play(500);
    }
  });

  it('the lower things of a run swing under the top one and come to rest beneath it', () => {
    const b = board();
    b.lift(3);
    b.play(200);
    b.view.drag({ x: 60, y: 300 });
    b.play(300);
    b.view.drag({ x: 260, y: 300 });
    b.frame();
    const [top, second, third] = [b.at(3), b.at(2), b.at(1)];
    expect(second.x).toBeLessThan(top.x - 20);
    expect(third.x).toBeLessThanOrEqual(second.x);
    b.play(700);
    expect(Math.abs(b.at(2).x - b.at(3).x)).toBeLessThan(1);
    expect(Math.abs(b.at(1).x - b.at(3).x)).toBeLessThan(1);
    expect(b.at(2).y).toBeGreaterThan(b.at(3).y);
  });

  it('let go over nothing it glides home, the longer the further, also after the phone was turned', () => {
    const near = board();
    near.lift(1);
    near.play(200);
    near.view.drag({ x: 60, y: 60 });
    near.play(200);
    near.view.drag(null);
    const short = near.rest();
    const far = board();
    far.lift(1);
    far.play(200);
    far.view.drag({ x: 370, y: 540 });
    far.play(200);
    far.view.drag(null);
    const long = far.rest();
    expect(long).toBeGreaterThan(short + 80);
    expect(long).toBeLessThan(420);

    const turned = board();
    turned.lift(1);
    turned.play(200);
    turned.view.drag({ x: 200, y: 300 });
    const wide: Layout = layoutFor(800, 300, 5);
    turned.view.setLayout(wide);
    turned.view.drag(null);
    turned.play(500);
    expect(gap(turned.at(3), liftedAt(wide, 0, 0))).toBeLessThan(4);
  });

  it('what is in the hand is over what is on its way, and that over what rests; higher things rest over lower ones', () => {
    const b = board();
    const z = (id: number) => Number(b.els[id]!.style.zIndex);
    expect(z(1)).toBeGreaterThan(z(0));
    b.lift(1);
    expect(z(3)).toBeGreaterThan(z(2));
    // it goes to the last basket while another is lifted
    b.view.sync({ baskets: [[0, 1, 2], [4, 5], [6], [], [3]], held: 1, lifted: 1 }, new Map([[3, { way: 'arc' }], [5, { way: 'rise' }]]));
    expect(z(5)).toBeGreaterThan(z(3));
    expect(z(3)).toBeGreaterThan(z(2));
    b.rest();
    expect(z(3)).toBe(0);
  });

  it('a thing lands with its weight: it gives, the pile under it gives less, and all stand as they were a moment later', () => {
    const b = board();
    b.lift(1);
    b.play(200);
    b.view.sync({ baskets: [[0, 1, 2], [4, 5, 3], [6], [], []], held: null, lifted: 0 }, new Map([[3, { way: 'arc' }]]));
    let most = [1, 1, 1];
    for (let i = 0; i < 60; i++) {
      b.frame();
      most = [3, 5, 4].map((id, k) => Math.min(most[k]!, Number(/scale\([\d.]+, ?([\d.]+)\)/.exec(b.els[id]!.style.transform)?.[1] ?? 1)));
    }
    expect(most[0]).toBeLessThan(0.9);
    expect(most[1]).toBeLessThan(0.97);
    expect(most[1]).toBeGreaterThan(most[0]!);
    expect(most[2]).toBeGreaterThan(most[1]!);
    expect(gap(b.at(3), slotAt(b.layout, 1, 2))).toBeLessThan(0.1);
    expect(b.els[5]!.style.transform).not.toContain('scale');
  });

  it('with reduced motion everything is at once where it belongs', () => {
    const b = board(true);
    b.lift(2);
    expect(gap(b.at(3), liftedAt(b.layout, 0, 0))).toBeLessThan(0.1);
    b.view.drag({ x: 200, y: 300 });
    expect(b.at(2).x).toBeCloseTo(b.at(3).x, 1);
    b.view.drag(null);
    expect(gap(b.at(3), liftedAt(b.layout, 0, 0))).toBeLessThan(0.1);
    expect(b.view.busy()).toBe(false);
  });
});
