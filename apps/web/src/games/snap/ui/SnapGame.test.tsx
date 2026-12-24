import { act, fireEvent, render, screen } from '@testing-library/react';
import { STRINGS } from '../strings';
import { configFromLevel, createGame, tick } from '../engine/game';
import { configForEndless } from '../engine/endless';
import { LEVELS } from '../engine/levels';
import { fetchArt } from '../render/packs';
import { SNAP_LEVEL_COUNT } from '../count';
import { snapModule } from '..';
import { Hands } from './hands';
import { PAD_KEY } from '../../kit/TouchPad';
import { KEY, leftOf, SnapGame } from './SnapGame';

// (the first place's art is there, as it is once its card has been read)
beforeAll(async () => { HTMLCanvasElement.prototype.getContext = () => null; await fetchArt({ ...configFromLevel(LEVELS[0]!), cloth: false }); });
const nop = () => {};
const board = () => screen.getByRole('img', { name: /^(Trosc|Snap)!/ });
const go = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

test('endless counts the spoiled orders down to none, and only then is it over', () => {
  // (a key held through whatever comes, let go now and then: careless enough to spoil three)
  const s = createGame(configForEndless('turbo', 3));
  const seen = new Set([leftOf(s)]);
  for (let n = 0; n < 60 * 400 && s.status === 'playing'; n++) { s.input.push = n % 126 < 120 ? 1 : 0; tick(s); seen.add(leftOf(s)); expect(leftOf(s) > 0).toBe(s.status === 'playing'); }
  expect([...seen]).toEqual([3, 2, 1, 0]);
});

describe('Snap! on the page', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  test('a held Space snaps the first thing; it is said, and the next one is announced with its rule', () => {
    render(<SnapGame mode="adventure" levelId="u1-1" locale="ro" onExit={nop} onFinish={nop} />);
    expect(screen.getByText('Rupe 4 lucruri pentru picnic.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    go(1800);
    expect(board().getAttribute('aria-label')).toBe('Trosc! 0 din 4. Grisina. Îndoaie până se rupe. 3 scăpări rămase. Scor 0.');
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    go(1000);
    fireEvent.keyUp(window, { key: ' ', code: 'Space' });
    expect(screen.getByText('Grisina: gata! 1 din 4.')).toBeTruthy();
    go(1200);
    expect(screen.getByText('Covrigul uscat. Îndoaie până se rupe.')).toBeTruthy();
  });

  test('the board’s own key does the same with a press, and a click from a switch bends it a little', () => {
    render(<SnapGame mode="adventure" levelId="u1-1" locale="en" onExit={nop} onFinish={nop} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    go(1800);
    const key = screen.getByRole('button', { name: STRINGS.en.push });
    fireEvent.pointerDown(key, { pointerId: 1, button: 0 });
    go(1000);
    fireEvent.pointerUp(key, { pointerId: 1 });
    expect(screen.getByText('The breadstick: done! 1 of 4.')).toBeTruthy();
    go(1200);
    for (let i = 0; i < 9; i++) { fireEvent.click(key, { detail: 0 }); go(260); }
    go(1600);
    expect(board().getAttribute('aria-label')).toContain('2 of 4');
  });

  test('a level lost twice begins with more room for crumbs, and says so', () => {
    expect(snapModule.eases).toBe(true);
    render(<SnapGame mode="adventure" levelId="u1-1" locale="en" help={2} onExit={nop} onFinish={nop} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    go(1800);
    expect(board().getAttribute('aria-label')).toContain('5 slips left');
  });

  test('a lost level says what to try next: the line of the last slip', () => {
    render(<SnapGame mode="adventure" levelId="u4-1" locale="ro" onExit={nop} onFinish={nop} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    go(1800);
    // the icicle asks for a slow hand; Space held down is not
    for (let i = 0; i < 6; i++) { fireEvent.keyDown(window, { key: ' ', code: 'Space' }); go(1200); fireEvent.keyUp(window, { key: ' ', code: 'Space' }); go(500); }
    go(4000);
    expect(screen.getByText(STRINGS.ro.lost)).toBeTruthy();
    expect(screen.getAllByText(STRINGS.ro.slip.crumble.line).some((q) => !q.closest('[aria-live]'))).toBe(true);
  });

  test('a pause lets go of what was held', () => {
    render(<SnapGame mode="adventure" levelId="u1-1" locale="en" onExit={nop} onFinish={nop} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    go(1800);
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    go(60);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: STRINGS.en.push })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: STRINGS.en.resume }));
    go(5000);
    expect(board().getAttribute('aria-label')).toContain('0 of 4');
  });
});

test('pictures that never come do not hold a level up: it is played plain', async () => {
  vi.useFakeTimers();
  const packs = await import('../render/packs');
  const never = vi.spyOn(packs, 'fetchArt').mockReturnValue(new Promise(() => {}));
  render(<SnapGame mode="adventure" levelId="u8-1" locale="en" onExit={nop} onFinish={nop} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  go(8000);
  fireEvent.keyDown(window, { key: ' ', code: 'Space' });
  go(1500);
  fireEvent.keyUp(window, { key: ' ', code: 'Space' });
  go(1500);
  expect(never).toHaveBeenCalled();
  expect(board().getAttribute('aria-label')).toContain('1 of 6');
  vi.useRealTimers(); never.mockRestore();
});

test('the board’s own key is as big as the kit’s', () => { expect(KEY).toBe(PAD_KEY); });

describe('the hands', () => {
  const input = () => ({ grip: false, raw: 0, push: 0 as -1 | 0 | 1, auto: true, side: 0 as -1 | 0 | 1, take: -1 });
  test('a finger bends by how far it goes, inwards too; the end it holds is its side; a third finger is a palm', () => {
    const h = new Hands(); const i = input();
    expect(h.grab(1, 40, 300, 200, false)).toBe(true);
    h.move(1, 40, 350); h.write(i, 100, null, 0);
    expect(i).toMatchObject({ grip: true, raw: 0.5, side: -1 });
    h.move(1, 90, 350); h.write(i, 100, null, 0);
    expect(i.raw).toBeCloseTo(0.8);
    h.grab(2, 360, 300, 200, false); h.move(2, 360, 390); h.write(i, 100, null, 0);
    expect(i).toMatchObject({ side: 1 });
    expect(h.grab(3, 100, 100, 200, false)).toBe(false);
    h.clear(); h.write(i, 100, null, 0);
    expect(i).toMatchObject({ grip: false, raw: 0, push: 0 });
  });
  test('the shortest press of a key counts for one step', () => {
    const h = new Hands(); const i = input();
    h.keyDown(' '); h.keyUp(' ');
    h.write(i, 100, null, 0); expect(i.push).toBe(1);
    h.write(i, 100, null, 0); expect(i.push).toBe(0);
  });
  test('a stick pushed right down is a whole pull, one to the side bends that half; A is the key; a trigger a pull', () => {
    const h = new Hands(); const i = input();
    const pad = { x: 0, y: 1, a: false, b: false, start: false };
    h.write(i, 100, pad, 0); expect(i.raw).toBeCloseTo(1.5);
    h.write(i, 100, { ...pad, x: -1, y: 0 }, 0); expect(i).toMatchObject({ side: -1, grip: true });
    h.write(i, 100, { ...pad, y: 0, a: true }, 0); expect(i).toMatchObject({ push: 1, grip: false });
    h.write(i, 100, { ...pad, y: 0 }, 1); expect(i.raw).toBeCloseTo(1.5);
    h.write(i, 100, { ...pad, y: 0 }, -0.5); expect(i.raw).toBeCloseTo(-0.75);
  });
});

test('the words are there in both languages, for every rule and thing', () => {
  for (const loc of ['ro', 'en'] as const) {
    const t = STRINGS[loc];
    for (const line of [...Object.values(t.rule), ...Object.values(t.word), ...Object.values(t.thing), ...Object.values(t.slip).flatMap((q) => [q.brief, q.line]), t.lineOff(1), t.lineOff(2), t.starSlips(0), t.starSlips(1), t.starSlips(2), t.row(3), t.combo(2), t.slipsAllowed(1)]) expect(line.length).toBeGreaterThan(2);
  }
  expect(snapModule.levels.map((l) => l.id)).toHaveLength(SNAP_LEVEL_COUNT);
});
