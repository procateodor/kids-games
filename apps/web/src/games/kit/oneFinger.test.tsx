import { act, fireEvent, render, screen } from '@testing-library/react';
import { GAMES } from '../registry';
import { layoutFor } from '../blocks/render/layout';
import { GameSound } from './sound';

/*
 * Two fingers, a resting palm and a pause in the middle of a drag, in the games played with one finger (D-210). The
 * boards are real, laid out for a phone (390 by 600), on a canvas that draws nothing; what a touch asks of a game is
 * read from the calls to its engine.
 */

vi.setConfig({ testTimeout: 60_000 });

const log = vi.hoisted(() => [] as string[]);
/** An engine whose functions named here write down that they were called, and with what. */
const told = vi.hoisted(() => (...names: string[]) => async (original: () => Promise<Record<string, unknown>>) => {
  const real = await original();
  const out = { ...real };
  for (const n of names) {
    const f = real[n] as (...a: unknown[]) => unknown;
    out[n] = (...a: unknown[]) => { log.push([n, ...a.slice(1).filter((x) => typeof x === 'number').map((x) => Math.round(x as number))].join(' ')); return f(...a); };
  }
  return out;
});
vi.mock('../bubbles/engine/game', told('fire', 'swap', 'aimToward'));
vi.mock('../bricks/engine/game', told('aimAt', 'serve'));
vi.mock('../catch/engine/game', told('aimAt'));
vi.mock('../care/engine/game', told('pointAt'));
vi.mock('../match/engine/game', told('swipe', 'tapCell'));
vi.mock('../tidy/engine/game', told('lift', 'dropInto'));
vi.mock('../snake/engine/game', told('queueTurn'));
vi.mock('../blocks/engine/game', told('place'));
vi.mock('../words/engine/game', told('tap', 'submit'));
vi.mock('../runner/engine/game', async (original: () => Promise<Record<string, unknown>>) => { const real = await told('act')(original); const f = real.act as (...a: unknown[]) => unknown; return { ...real, act: (...a: unknown[]) => { asked.push(String(a[1])); return f(...a); } }; });
const take = () => log.splice(0);
/** What was asked of the Dash, by name. */
const asked: string[] = [];

const nothing: unknown = new Proxy(function () { /* a 2D context: every call gives it back */ }, {
  get: (_t, p) => (p === Symbol.toPrimitive ? () => 0 : p === 'width' ? 10 : p === 'data' ? new Uint8ClampedArray(4) : p === 'then' ? undefined : nothing),
  apply: () => nothing, set: () => true, construct: () => nothing as object,
});
beforeAll(() => {
  vi.stubGlobal('Path2D', nothing);
  HTMLCanvasElement.prototype.getContext = (() => nothing) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  for (const [k, v] of [['clientWidth', 390], ['clientHeight', 600]] as const) Object.defineProperty(HTMLElement.prototype, k, { configurable: true, get: () => v });
  HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, right: 390, bottom: 600, width: 390, height: 600, x: 0, y: 0, toJSON() { /* unused */ } });
});
afterAll(() => { vi.unstubAllGlobals(); });
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

const pass = (ms: number) => { for (let i = 0; i < ms; i += 100) act(() => { vi.advanceTimersByTime(100); }); };
const open = async (id: string, ready = 4500, level = 'u1-1') => {
  const { Game } = await GAMES.find((g) => g.id === id)!.load();
  render(<Game mode="adventure" levelId={level} locale="en" onExit={() => {}} onFinish={() => {}} seed={3} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(ready);
  take();
  return document.querySelector('[data-board-box]')!;
};
const p = (pointerId: number, x: number, y: number) => ({ pointerId, pointerType: 'touch', button: 0, clientX: x, clientY: y });
const down = (el: Element, id: number, x: number, y: number) => fireEvent.pointerDown(el, p(id, x, y));
const move = (el: Element, id: number, x: number, y: number) => fireEvent.pointerMove(el, p(id, x, y));
const up = (el: Element, id: number, x: number, y: number) => fireEvent.pointerUp(el, p(id, x, y));

describe('a press that cannot do what it asks is heard (D-243)', () => {
  const heard = (name: 'knock' | 'chuckle') => vi.spyOn(GameSound.prototype, name).mockImplementation(() => {});
  afterEach(() => { vi.restoreAllMocks(); });

  test('Dash: a tap beside the runner is a lane that way, on its own lane a jump; a finger that slips as it rests is nothing', async () => {
    const el = await open('goana', 3300);
    const tap = (x: number, dx = 0) => { down(el, 1, x, 200); if (dx) move(el, 1, x + dx, 200); up(el, 1, x + dx, 200); };
    tap(40); tap(195); tap(350);
    expect(asked.splice(0)).toEqual(['left', 'jump', 'right']);
    // (a quick flick is a swipe though it is hardly longer than a tap's slip, D-272; as slow as a rest it is nothing)
    tap(350, 11);
    expect(asked.splice(0)).toEqual(['right']);
    down(el, 1, 350, 200);
    act(() => { vi.advanceTimersByTime(500); });
    move(el, 1, 361, 200); up(el, 1, 361, 200);
    expect(asked).toEqual([]);
  });

  test('Highway: past the road’s edge', async () => {
    const knock = heard('knock');
    await open('autostrada', 200);
    for (let i = 0; i < 5; i++) fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(knock).toHaveBeenCalled();
    const n = knock.mock.calls.length;
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(knock).toHaveBeenCalledTimes(n);
  });

  test('Snake: straight back', async () => {
    const knock = heard('knock');
    await open('sarpele', 200);
    // (on an upright screen the first field is laid on its side: the snake sets out downwards)
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(knock).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(knock).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(knock).toHaveBeenCalledTimes(1);
  });

  test('Orchard: a swipe over the crate’s edge', async () => {
    const knock = heard('knock');
    const el = await open('livada');
    let edges = 0;
    for (let x = 4; x < 120 && !edges; x += 8) { down(el, 1, x, 300); move(el, 1, x - 70, 300); up(el, 1, x - 70, 300); edges = knock.mock.calls.length; }
    expect(edges).toBeGreaterThan(0);
  });

  test('Baskets: a pale helper’s key', async () => {
    const knock = heard('knock');
    await open('cosurile');
    const undo = document.querySelector('[data-tools] [aria-disabled]')!;
    fireEvent.pointerDown(undo, p(1, 5, 5));
    expect(knock).toHaveBeenCalledTimes(1);
  });

  test('Bath: the friend is tickled where it is clean', async () => {
    const chuckle = heard('chuckle');
    const el = await open('baia');
    for (let y = 120; y < 420; y += 30) for (let x = 100; x < 300; x += 30) { down(el, 1, x, y); up(el, 1, x, y); }
    expect(chuckle).toHaveBeenCalled();
  });
});

describe('a finger put down during the 3-2-1', () => {
  /** The middle of the tray's first patch. */
  const patch = () => { const at = layoutFor(390, 600).slots[0]!; return [at.x + at.w / 2, at.y + at.h / 2] as const; };

  test('Patches: kept down, it carries its patch once the play begins', async () => {
    const el = await open('peticele', 800, 'u2-4');
    const [x, y] = patch();
    down(el, 1, x, y);
    pass(4000);
    expect(take()).toEqual([]);
    move(el, 1, 100, 300); move(el, 1, 100, 200);
    up(el, 1, 100, 200);
    pass(300);
    expect(take()).toEqual([expect.stringMatching(/^place 0 /)]);
  });

  test('Patches: lifted before the play begins, it carries nothing, and the next one does', async () => {
    const el = await open('peticele', 800, 'u2-4');
    const [x, y] = patch();
    down(el, 1, x, y); up(el, 1, x, y);
    pass(4000);
    move(el, 1, 100, 200);
    pass(300);
    expect(take()).toEqual([]);
    down(el, 2, x, y); move(el, 2, 100, 300); move(el, 2, 100, 200); up(el, 2, 100, 200);
    pass(300);
    expect(take()).toHaveLength(1);
  });
});

describe('a palm beside the finger', () => {
  test.each(['zidul', 'culesul', 'baia'])('%s: takes nothing, and the finger goes on', async (id) => {
    const el = await open(id);
    down(el, 1, 150, 250);
    move(el, 1, 200, 250);
    take();
    down(el, 2, 20, 280);
    up(el, 2, 20, 280);
    expect(take()).toEqual([]);
    move(el, 1, 230, 260);
    expect(take()).toHaveLength(1);
  });

  test.each(['zidul', 'culesul', 'baia'])('%s: at rest there first, it gives way to a finger that slides', async (id) => {
    const el = await open(id);
    down(el, 1, 20, 280);
    take();
    down(el, 2, 200, 250);
    move(el, 2, 240, 250);
    expect(take()).toHaveLength(1);
  });

  test('Bubbles: does not blow the bubble; the finger that aims does, when it lifts', async () => {
    const el = await open('bulele');
    down(el, 1, 100, 200);
    take();
    down(el, 2, 380, 300);
    up(el, 2, 380, 300);
    expect(take()).toEqual([]);
    move(el, 1, 90, 200);
    up(el, 1, 90, 200);
    expect(take().at(-1)).toBe('fire');
  });

  test.each([['sarpele', 'queueTurn 0'], ['goana', 'act']])('%s: does not lose the swipe', async (id, asked) => {
    const el = await open(id);
    down(el, 1, 300, 300);
    down(el, 2, 10, 590);
    move(el, 1, 300, 200);
    expect(take()).toEqual([asked]);
  });

  test('Highway: a finger that only rested is no tap when it lifts after a swipe', async () => {
    const el = await open('autostrada', 200);
    const lane = () => { fireEvent.keyDown(window, { key: 'Escape' }); const l = /lane (\d)/.exec(screen.getByRole('img', { name: /^The road/ }).getAttribute('aria-label')!)![1]; fireEvent.keyDown(window, { key: 'Escape' }); return l; };
    expect(lane()).toBe('2');
    down(el, 1, 5, 590);
    down(el, 2, 200, 300);
    move(el, 2, 300, 300);
    up(el, 2, 300, 300);
    up(el, 1, 5, 590);
    expect(lane()).toBe('3');
  });

  test('Pantry: a finger resting on a thing does not stop another one that drags', async () => {
    const el = await open('camara');
    const things: Array<[number, number]> = [];
    for (let y = 80; y < 420; y += 20) for (let x = 20; x < 380; x += 20) {
      down(el, 9, x, y);
      const l = take().find((c) => c.startsWith('lift'));
      up(el, 9, x, y);
      if (l && !things.some(([a, b]) => Math.hypot(a - x, b - y) < 90)) things.push([x, y]);
    }
    fireEvent.keyDown(window, { key: 'Backspace' });
    const [rest, other] = things as [[number, number], [number, number]];
    down(el, 1, ...rest);
    take();
    down(el, 2, ...other);
    expect(take()).toEqual([]);
    move(el, 2, other[0], other[1] + 30);
    expect(take()).toHaveLength(1);
  });

  test('Orchard: two hands may tap in turn; a second finger does not end a drag', async () => {
    const el = await open('livada');
    down(el, 1, 195, 300);
    down(el, 2, 330, 300);
    up(el, 2, 330, 300);
    expect(take()).toHaveLength(2);
    move(el, 1, 280, 300);
    expect(take()).toEqual([expect.stringMatching(/^swipe/)]);
  });
});

describe('a tap that wanders, and two hands (D-273)', () => {
  const cancel = (el: Element, id: number, x: number, y: number) => fireEvent.pointerCancel(el, p(id, x, y));
  /** Where a press lifts something, and where one, with it in hand, puts it into a container. */
  const tidy = async () => {
    const el = await open('camara');
    let thing: [number, number] | null = null;
    for (let y = 80; y < 420 && !thing; y += 20) for (let x = 20; x < 380 && !thing; x += 20) { down(el, 9, x, y); up(el, 9, x, y); if (take().some((c) => c.startsWith('lift'))) thing = [x, y]; }
    fireEvent.keyDown(window, { key: 'Backspace' });
    take();
    return { el, thing: thing!, bin: [100, 590] as [number, number] };
  };

  test('Tidy: a press that wandered 14 pixels leaves its thing lifted, and the next tap puts it in; taken away by the system it does not', async () => {
    const { el, thing: [x, y], bin } = await tidy();
    down(el, 1, x, y); move(el, 1, x + 14, y); cancel(el, 1, x + 14, y);
    take();
    down(el, 1, ...bin); up(el, 1, ...bin);
    expect(take()).toEqual([]);
    down(el, 1, x, y); move(el, 1, x + 14, y); up(el, 1, x + 14, y);
    take();
    down(el, 1, ...bin);
    expect(take()).toEqual([expect.stringMatching(/^dropInto/)]);
  });

  test.each([['first', [1, 2]], ['last', [2, 1]]] as const)('Tidy: one hand takes the thing, the other taps its container, the thing’s finger lifting %s', async (_, order) => {
    const { el, thing, bin } = await tidy();
    down(el, 1, ...thing);
    take();
    down(el, 2, ...bin);
    expect(take()).toEqual([]);
    for (const id of order) up(el, id, ...(id === 1 ? thing : bin));
    expect(take()).toEqual([expect.stringMatching(/^dropInto/)]);
  });

  test('Tidy: a palm that rests on a container puts nothing in', async () => {
    const { el, thing, bin } = await tidy();
    down(el, 1, ...thing);
    down(el, 2, ...bin);
    move(el, 2, bin[0], bin[1] - 40);
    take();
    up(el, 2, bin[0], bin[1] - 40);
    expect(take()).toEqual([]);
  });

  test('Patches: a tap that wandered takes the patch in hand; two hands plant it', async () => {
    const el = await open('peticele', 4500, 'u2-4');
    const l = layoutFor(390, 600);
    const at = l.slots[0]!;
    const [x, y] = [at.x + at.w / 2, at.y + at.h / 2];
    down(el, 1, x, y); move(el, 1, x + 14, y); up(el, 1, x + 14, y);
    // (weeds stand about the plot: a tap where the patch does not fit leaves it in hand)
    const plot: Array<[number, number]> = [];
    for (let py = 60; py < 420; py += 40) for (let px = 40; px < 380; px += 40) plot.push([px, py]);
    const planted = (tap: (at: [number, number]) => void) => plot.some((to) => { tap(to); pass(300); return take().some((c) => c.startsWith('place')); });
    expect(planted((to) => { down(el, 1, ...to); up(el, 1, ...to); })).toBe(true);
    pass(1500);
    const next = l.slots[1]!;
    const lie = [next.x + next.w / 2, next.y + next.h / 2] as const;
    // (one hand on the patch, the other on the plot, and the first to land is the first to lift; one in hand already would be put back)
    expect(planted((to) => { down(el, 1, ...lie); down(el, 2, ...to); up(el, 1, ...lie); up(el, 2, ...to); })).toBe(true);
  });

  test('Orchard: 12 pixels are a swipe, a flick too; the second thumb’s tap counts though the first has lifted', async () => {
    const el = await open('livada');
    down(el, 1, 195, 300); take(); move(el, 1, 206, 300);
    expect(take()).toEqual([]);
    move(el, 1, 208, 300);
    expect(take()).toEqual([expect.stringMatching(/^swipe .* 1 0$/)]);
    up(el, 1, 208, 300);
    pass(1500);
    take();
    down(el, 1, 195, 300); down(el, 2, 330, 300); up(el, 1, 195, 300);
    take();
    up(el, 2, 330, 300);
    expect(take()).toEqual([expect.stringMatching(/^tapCell/)]);
  });

  test.each([['first', [1, 2]], ['last', [2, 1]]] as const)('Words: two thumbs in turn, both letters are taken, the one that landed first lifting %s', async (_, order) => {
    await (await import('../words/ui/table')).fetchTable('en');
    const el = await open('cuvintel');
    const letters = new Map<string, [number, number]>();
    for (let y = 150; y < 600; y += 30) for (let x = 20; x < 380 && letters.size < 2; x += 30) {
      down(el, 9, x, y); up(el, 9, x, y);
      const got = take().find((c) => c.startsWith('tap'));
      if (got && !letters.has(got)) letters.set(got, [x, y]);
      fireEvent.keyDown(window, { key: 'Backspace' });
    }
    take();
    const [a, b] = [...letters.values()] as [[number, number], [number, number]];
    down(el, 1, ...a); down(el, 2, ...b);
    for (const id of order) up(el, id, ...(id === 1 ? a : b));
    expect(take()).toEqual([...letters.keys()]);
  });
});

describe('a pause in the middle of a drag', () => {
  test('Orchard: the drag is over, under the menu and after it', async () => {
    const el = await open('livada');
    down(el, 1, 195, 300);
    take();
    fireEvent.keyDown(window, { key: 'Escape' });
    move(el, 1, 280, 300);
    fireEvent.keyDown(window, { key: 'Escape' });
    pass(3500);
    move(el, 1, 200, 300);
    move(el, 1, 290, 300);
    up(el, 1, 290, 300);
    expect(take()).toEqual([]);
  });

  test('Bubbles: a finger kept down under the menu blows nothing when it lifts', async () => {
    const el = await open('bulele');
    down(el, 1, 100, 200);
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'Escape' });
    pass(3500);
    take();
    up(el, 1, 100, 200);
    expect(take()).toEqual([]);
  });
});

describe('things that are dragged', () => {
  const pieces = () => [...document.querySelectorAll<HTMLButtonElement>('button[data-piece]')];
  const drags = (el: Element, id: number) => { down(el, id, 50, 50); move(el, id, 120, 120); return document.querySelector('[data-ghost]') !== null; };

  test('Pieces: a piece put in its place under a finger leaves the others free to drag', async () => {
    await open('bucatele', 6000);
    const [a, b] = pieces() as [HTMLButtonElement, HTMLButtonElement];
    fireEvent.click(a);
    down(a, 1, 50, 50);
    fireEvent.click([...document.querySelectorAll<HTMLButtonElement>('button[data-slot][data-key]')].find((s) => s.dataset.key === a.dataset.key)!);
    pass(300);
    expect(a).toBeDisabled();
    up(a, 1, 50, 50);
    expect(drags(b, 2)).toBe(true);
  });

  test('Pieces: a drag cut by a pause, its finger lifted where nothing heard it, leaves no ghost and can begin again', async () => {
    await open('bucatele', 6000);
    expect(drags(pieces()[0]!, 1)).toBe(true);
    fireEvent(window, new Event('blur'));
    pass(200);
    expect(document.querySelector('[data-ghost]')).toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });
    pass(3500);
    expect(drags(pieces()[1]!, 2)).toBe(true);
  });

  test('Pieces: the turn key lies over a corner of its piece: a tap on it turns, a drag from it carries the piece', async () => {
    await open('bucatele', 6000, 'u5-6');
    const key = () => document.querySelector<HTMLElement>('[data-turn]')!;
    const p0 = pieces().find((b) => { fireEvent.click(b); pass(100); return key() !== null; })!;
    expect(key().dataset.turn).toBe(p0.dataset.piece);
    const art = () => p0.innerHTML;
    const was = art();
    down(key(), 1, 50, 50);
    up(key(), 1, 50, 50);
    fireEvent.click(key(), { detail: 1 });
    pass(400);
    expect(art()).not.toBe(was);
    expect(drags(key(), 2)).toBe(true);
  });

  test('Baskets: a run already lifted can be dragged; pressed and let go on the spot, it goes back', async () => {
    await open('cosurile');
    const b = document.querySelector<HTMLButtonElement>('[data-basket="0"]')!;
    down(b, 1, 50, 300);
    up(b, 1, 50, 300);
    expect(b).toHaveAttribute('aria-pressed', 'true');
    down(b, 1, 50, 300);
    move(b, 1, 150, 300);
    expect(b).toHaveAttribute('aria-pressed', 'true');
    up(b, 1, 5, 5); // over nothing: it stays lifted
    expect(b).toHaveAttribute('aria-pressed', 'true');
    down(b, 1, 50, 300);
    up(b, 1, 50, 300);
    expect(b).toHaveAttribute('aria-pressed', 'false');
  });
});
