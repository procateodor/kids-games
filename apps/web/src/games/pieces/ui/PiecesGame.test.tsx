import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PIECES_LEVEL_COUNT } from '../count';
import { configFromLevel } from '../engine/config';
import { aim, createGame, fits, targetOf, turnsLeft } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { PICTURES } from '../engine/pictures';
import { boxOf } from '../engine/shapes';
import type { GameState, Piece } from '../engine/types';
import { PIECES_LEVELS, piecesModule } from '../index';
import { GameSound } from '../../kit/sound';
import { STRINGS } from '../strings';
import { layout, toBoard } from './layout';
import { HOSTS, PiecesGame } from './PiecesGame';

// whole levels are played here, frame by frame: more than vitest's five seconds on a busy machine
vi.setConfig({ testTimeout: 60_000 });

// jsdom has no 2D canvas: the table behind the board stays blank and the board still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

/** Time passes a little at a time, as frames do: the countdown and the loop go on between renders. */
const wait = (ms: number) => { for (let at = 0; at < ms; at += 100) act(() => { vi.advanceTimersByTime(100); }); };
function until(done: () => boolean, ms = 8000): void {
  for (let at = 0; at < ms && !done(); at += 100) wait(100);
  expect(done()).toBe(true);
}
const board = () => document.querySelector<HTMLElement>('[data-board]')!;
const line = () => document.querySelector<HTMLElement>('[data-line]')!.textContent ?? '';
const piece = (id: number) => board().querySelector<HTMLButtonElement>(`button[data-piece="${id}"]`)!;
const slot = (i: number) => board().querySelector<HTMLButtonElement>(`button[data-slot="${i}"]`);
const at = (id: number) => Number(piece(id).dataset.at);
const press = (key: string) => fireEvent.keyDown(document.activeElement ?? window, { key });
/** The game a seed deals: the one on the screen deals the same. */
const dealt = (id: string, seed: number): GameState => createGame(configFromLevel(levelById(id)!, seed));
/** An empty outline a piece does not fit. */
const wrongFor = (s: GameState, p: Piece): number => s.picture.slots.findIndex((q) => !fits(p, q) && q.shape !== p.shape);

function show(id: string, seed: number, locale: 'ro' | 'en' = 'ro') {
  const on = { onExit: vi.fn(), onFinish: vi.fn() };
  render(<PiecesGame mode="adventure" levelId={id} locale={locale} seed={seed} {...on} />);
  return on;
}
/** Past the start panel and the 3-2-1, until the picture waits. */
function begin(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  wait(3400);
  until(() => board()?.dataset.phase === 'play');
  wait(100);
}
const pointer = (x: number, y: number, pointerType = 'mouse') => ({ pointerId: 1, pointerType, button: 0, clientX: x, clientY: y });
/** Drags a piece to a point of the board, with the click a browser sends after it. */
function drag(id: number, x: number, y: number, type = 'mouse'): void {
  const el = piece(id);
  fireEvent.pointerDown(el, pointer(5, 5, type));
  fireEvent.pointerMove(el, pointer(40, 40, type));
  expect(board().querySelector('[data-ghost]')).not.toBeNull();
  fireEvent.pointerMove(el, pointer(x, y, type));
  fireEvent.pointerUp(el, pointer(x, y, type));
  fireEvent.click(el, { detail: 1 });
  wait(100);
  expect(board().querySelector('[data-ghost]')).toBeNull();
}

describe('PiecesGame', () => {
  test('shows the level, its goal, its tip and its star rules before the start; pauses and leaves', () => {
    const on = show('u5-1', 3);
    const def = levelById('u5-1')!;
    expect(screen.getByRole('dialog', { name: def.title.ro })).toBeInTheDocument();
    expect(screen.getByText(STRINGS.ro.noClock)).toBeInTheDocument();
    expect(screen.getByText(def.tip!.ro)).toBeInTheDocument();
    expect(screen.getByText('4 bucățele de pus la loc. Contururile au toate aceeași culoare. O bucățică stă întoarsă.')).toBeInTheDocument();
    expect(board()).toBeNull();
    begin();
    expect(board()).not.toHaveAttribute('inert');
    press('Escape');
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(board()).toHaveAttribute('inert');
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(on.onExit).toHaveBeenCalled();
    expect(on.onFinish).not.toHaveBeenCalled();
  });

  test('says the same in English, with English quotation marks everywhere', () => {
    show('u7-2', 3, 'en');
    expect(screen.getByRole('dialog', { name: 'The Whale · 4 pieces' })).toBeInTheDocument();
    expect(screen.getByText('4 pieces to put in place. Only the picture’s shadow shows.')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Your play table' })).toBeInTheDocument();
    for (const l of LEVELS) expect(`${l.title.en} ${l.tip?.en ?? ''}`, l.id).not.toMatch(/[„«»]/);
  });

  test('a piece dragged to a wrong outline goes back and costs nothing; dragged near its own it snaps in for good', () => {
    const s = dealt('u2-3', 2);
    show('u2-3', 2);
    begin();
    // (jsdom lays nothing out: the board stands at 0, 0 and measures 360 by 560)
    const l = layout({ w: 360, h: 560 }, s.picture, [...s.pieces].sort((a, b) => a.cell - b.cell), s.turning);
    // (a large piece snaps from far off, even from over another outline: one that truly misses there is taken)
    const missAt = (q: Piece) => s.picture.slots.find((o) => aim(s, q, o.x, o.y).miss >= 0);
    const p = s.pieces.find((q) => missAt(q))!;
    const bad = missAt(p)!;
    const no = toBoard(l, bad.x, bad.y);
    drag(p.id, no.x, no.y);
    expect(at(p.id)).toBe(-1);
    expect(line()).toBe('Caută conturul cu aceeași formă.');
    // let go away from every outline: simply back, with nothing said
    drag(p.id, 2, 555);
    expect(at(p.id)).toBe(-1);
    // a little off the middle of its own outline: it snaps
    const home = s.picture.slots[targetOf(s, p)]!;
    const yes = toBoard(l, home.x + 0.4, home.y - 0.4);
    drag(p.id, yes.x, yes.y);
    expect(at(p.id)).toBe(targetOf(s, p));
    expect(piece(p.id)).toBeDisabled();
    // the click that ended the drag was not a tap, and the next real tap is not swallowed
    const other = s.pieces.find((q) => q.id !== p.id)!;
    fireEvent.pointerDown(piece(other.id), pointer(5, 5));
    fireEvent.pointerUp(piece(other.id), pointer(5, 5));
    fireEvent.click(piece(other.id), { detail: 1 });
    wait(100);
    expect(piece(other.id)).toHaveAttribute('aria-pressed', 'true');
  });

  test('a tap that wanders a little is still a tap: the piece stays in hand, a second one lets it go; a longer way is a drag (D-273)', () => {
    const s = dealt('u2-3', 2);
    show('u2-3', 2);
    begin();
    const p = s.pieces[0]!;
    const wander = (by: number) => {
      const el = piece(p.id);
      fireEvent.pointerDown(el, pointer(5, 555, 'touch'));
      fireEvent.pointerMove(el, pointer(5 + by, 555, 'touch'));
      fireEvent.pointerUp(el, pointer(5 + by, 555, 'touch'));
      wait(100);
    };
    wander(14);
    expect(at(p.id)).toBe(-1);
    expect(piece(p.id)).toHaveAttribute('aria-pressed', 'true');
    wander(20);
    expect(piece(p.id)).toHaveAttribute('aria-pressed', 'false');
    wander(40);
    expect(piece(p.id)).toHaveAttribute('aria-pressed', 'false');
  });

  test('a piece already in the picture, touched, chuckles and gives a small shake; with a piece in hand it stays out of the way', () => {
    const chuckle = vi.spyOn(GameSound.prototype, 'chuckle').mockImplementation(() => {});
    const shaken: Array<string | null> = [];
    Object.defineProperty(Element.prototype, 'animate', { configurable: true, value(this: Element) { if (this.matches('[data-piece]')) shaken.push(this.getAttribute('data-piece')); return { cancel: () => {}, finished: Promise.resolve() }; } });
    Object.defineProperty(Element.prototype, 'getAnimations', { configurable: true, value: () => [] });
    try {
      const s = dealt('u2-3', 2);
      show('u2-3', 2);
      begin();
      const l = layout({ w: 360, h: 560 }, s.picture, [...s.pieces].sort((a, b) => a.cell - b.cell), s.turning);
      const [p, other] = s.pieces as [Piece, Piece];
      const home = s.picture.slots[targetOf(s, p)]!;
      const c = toBoard(l, home.x, home.y);
      const touch = () => { fireEvent.pointerDown(board().querySelector('[data-card]')!, pointer(c.x, c.y, 'touch')); };
      touch();
      expect(chuckle).not.toHaveBeenCalled();
      drag(p.id, c.x, c.y);
      expect(at(p.id)).toBeGreaterThanOrEqual(0);
      shaken.length = 0;
      touch();
      expect([chuckle.mock.calls.length, shaken]).toEqual([1, [String(p.id)]]);
      fireEvent.click(piece(other.id), { detail: 0 });
      expect(piece(other.id)).toHaveAttribute('aria-pressed', 'true');
      touch();
      expect(chuckle).toHaveBeenCalledTimes(1);
      expect(piece(other.id)).toHaveAttribute('aria-pressed', 'true');
    } finally { cleanup(); chuckle.mockRestore(); for (const k of ['animate', 'getAnimations']) Reflect.deleteProperty(Element.prototype, k); }
  });

  test('a finger let go on a small outline puts the piece in, though the piece hangs above the finger', () => {
    const s = dealt('u1-2', 2);
    show('u1-2', 2);
    begin();
    const l = layout({ w: 360, h: 560 }, s.picture, [...s.pieces].sort((a, b) => a.cell - b.cell), s.turning);
    const p = s.pieces.reduce((a, b) => (boxOf(a).h < boxOf(b).h ? a : b));
    const home = s.picture.slots[targetOf(s, p)]!;
    const { x, y } = toBoard(l, home.x, home.y);
    // the finger on the outline; then, for the other piece, the piece as it is shown on the outline
    drag(p.id, x, y, 'touch');
    expect(at(p.id)).toBe(targetOf(s, p));
    const q = s.pieces.find((o) => o.id !== p.id)!;
    const there = s.picture.slots[targetOf(s, q)]!;
    const to = toBoard(l, there.x, there.y);
    drag(q.id, to.x, to.y + 84, 'touch');
    expect(at(q.id)).toBe(targetOf(s, q));
  });

  test('a tap on a piece and a tap on its outline do the same; the outline glows after two wrong tries, the hand comes after three', () => {
    const s = dealt('u3-2', 4);
    show('u3-2', 4);
    begin();
    // (this level shows no hand of its own)
    const p = s.pieces.find((q) => wrongFor(s, q) >= 0)!;
    const bad = wrongFor(s, p);
    const home = targetOf(s, p);
    // an outline tapped with nothing taken only says so
    fireEvent.click(slot(bad)!);
    wait(100);
    expect(line()).toBe(STRINGS.ro.pick);
    fireEvent.click(piece(p.id));
    fireEvent.click(slot(bad)!);
    wait(100);
    expect(board().querySelector('[data-glow]')).toBeNull();
    // it stays taken after a miss, to try another
    expect(piece(p.id)).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(slot(bad)!);
    wait(100);
    expect(board().querySelector(`[data-outline="${home}"]`)).toHaveAttribute('data-glow');
    expect(board().querySelector('[data-guide]')).toBeNull();
    fireEvent.click(slot(bad)!);
    wait(100);
    expect(board().querySelector('[data-guide="outline"]')).not.toBeNull();
    expect(line()).toBe(STRINGS.ro.handShows);
    fireEvent.click(slot(home)!);
    wait(100);
    expect(at(p.id)).toBe(home);
    expect(slot(home)).toBeNull();
    expect(board().querySelector('[data-guide]')).toBeNull();
  });

  test('a turned piece fits only once it stands as its outline does: a second tap turns it, and so does its round key', () => {
    // (a level whose hand does not lead the way)
    const id = 'u5-6';
    let seed = 1;
    const turnedIn = (g: GameState) => g.pieces.find((q) => turnsLeft(g, q) >= 2);
    while (!turnedIn(dealt(id, seed))) seed++;
    const s = dealt(id, seed);
    const p = turnedIn(s)!;
    show(id, seed);
    begin();
    const home = targetOf(s, p);
    fireEvent.click(piece(p.id));
    fireEvent.click(slot(home)!);
    wait(100);
    expect(at(p.id)).toBe(-1);
    expect(line()).toBe(STRINGS.ro.help('turn'));
    const turns = turnsLeft(s, p);
    fireEvent.click(piece(p.id));
    for (let i = 1; i < turns; i++) fireEvent.click(screen.getByRole('button', { name: STRINGS.ro.label.turn }));
    wait(100);
    fireEvent.click(slot(home)!);
    wait(100);
    expect(at(p.id)).toBe(home);
  });

  test('a piece standing upright is drawn at its full size, not squeezed to the width it stands in', () => {
    const s = dealt('u7-8', 1);
    show('u7-8', 1);
    begin();
    const p = s.pieces.find((q) => q.shape === 'rect' && q.rot % 2 === 1)!;
    const home = targetOf(s, p);
    fireEvent.click(piece(p.id));
    fireEvent.click(slot(home)!);
    wait(100);
    expect(at(p.id)).toBe(home);
    const art = piece(p.id).querySelector<HTMLElement>('[data-art]')!;
    const svg = art.querySelector('svg')!;
    const b = boxOf(p);
    const k = parseFloat(piece(p.id).style.width) / b.w;
    expect(parseFloat(art.style.width)).toBeCloseTo(b.w * k, 3);
    expect(Number(svg.getAttribute('width'))).toBeCloseTo(p.w * k, 3);
    // (the page's own rule gives every drawing at most its parent's width; this one is longer than its room before it turns)
    expect(svg).toHaveClass('max-w-none', 'absolute');
    expect(parseFloat(svg.style.left)).toBeCloseTo(((b.w - p.w) * k) / 2, 3);
  });

  test('the keys alone finish a level: the arrows walk, Enter takes and puts, R turns; the whole picture leaves no shadow', () => {
    const id = 'u8-5';
    const s = dealt(id, 6);
    const on = show(id, 6);
    begin();
    expect(board().dataset.board).toBe('shadow');
    expect(board().querySelector('[data-shadow]')).not.toBeNull();
    press('ArrowRight');
    expect(board()).toHaveAttribute('data-keys');
    expect(document.activeElement).toHaveAttribute('data-nav');
    for (const p of s.pieces) {
      for (let i = 0; i < 40 && document.activeElement !== piece(p.id); i++) press('ArrowRight');
      expect(piece(p.id)).toHaveFocus();
      for (let i = turnsLeft(s, p); i > 0; i--) press('r');
      // (Enter on a key in focus is the browser's own press of it)
      expect(press('Enter')).toBe(true);
      fireEvent.click(document.activeElement!);
      wait(100);
      const home = [...board().querySelectorAll<HTMLButtonElement>('button[data-slot]')].find((b) => Number(b.dataset.slot) === p.home)!;
      for (let i = 0; i < 40 && document.activeElement !== home; i++) press('ArrowRight');
      expect(home).toHaveFocus();
      fireEvent.click(home);
      wait(100);
      expect(at(p.id), `piece ${p.id}`).toBe(p.home);
    }
    expect(board().dataset.phase).toBe('alive');
    expect(board().querySelector('[data-shadow]')).toBeNull();
    expect(line()).toBe(PICTURES[levelById(id)!.picture]!.said.ro);
    until(() => screen.queryByText('Nivel terminat!') !== null);
    expect(on.onFinish).toHaveBeenCalledWith(expect.objectContaining({ won: true, stars: 3 }));
  });

  test('the finished picture gets a place of its own and lives there until the result; touched, it jumps and nothing else changes', () => {
    const id = 'u2-7';
    const s = dealt(id, 3);
    const on = show(id, 3);
    begin();
    const place = () => board().querySelector('[data-home]');
    for (const p of s.pieces) {
      expect(place()).toBeNull();
      fireEvent.click(piece(p.id));
      for (let i = turnsLeft(s, p); i > 0; i--) fireEvent.click(screen.getByRole('button', { name: STRINGS.ro.label.turn }));
      fireEvent.click(slot(targetOf({ ...s, pieces: s.pieces, filled: s.filled }, p))!);
      p.at = p.home; s.filled[p.home] = p.id;
      wait(100);
    }
    expect(board().dataset.phase).toBe('alive');
    expect(place()).not.toBeNull();
    expect(board().querySelector('[data-edge]')).not.toBeNull();
    expect(board().querySelector('[data-life]')).not.toBeNull();
    const poke = board().querySelector('[data-poke]')!;
    fireEvent.pointerDown(poke, pointer(100, 100, 'touch'));
    fireEvent.pointerDown(poke, pointer(120, 100, 'touch'));
    wait(100);
    // (the sparks of the touch)
    expect(board().querySelector('[data-poked="2"]')).not.toBeNull();
    expect(board().dataset.phase).toBe('alive');
    until(() => screen.queryByText('Nivel terminat!') !== null);
    expect(place()).not.toBeNull();
    expect(on.onFinish).toHaveBeenCalledTimes(1);
    expect(on.onFinish).toHaveBeenCalledWith(expect.objectContaining({ won: true, stars: 3 }));
  });

  test('a gamepad plays: the cross walks, A takes and puts, B turns', () => {
    // (a fake pad: the cross is buttons 12 to 15, A is 0, B is 1)
    const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
    const tap = (i: number) => {
      pad.buttons[i] = { pressed: true, value: 1 };
      act(() => { vi.advanceTimersByTime(100); });
      pad.buttons[i] = { pressed: false, value: 0 };
      act(() => { vi.advanceTimersByTime(100); });
    };
    const [RIGHT, A, B] = [15, 0, 1] as const;
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    try {
      const id = 'u5-6';
      let seed = 1;
      const turnedIn = (g: GameState) => g.pieces.find((q) => turnsLeft(g, q) > 0);
      while (!turnedIn(dealt(id, seed))) seed++;
      const s = dealt(id, seed);
      const p = turnedIn(s)!;
      show(id, seed);
      tap(A);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      wait(3400);
      until(() => board()?.dataset.phase === 'play');
      for (let i = 0; i < 40 && document.activeElement !== piece(p.id); i++) tap(RIGHT);
      expect(piece(p.id)).toHaveFocus();
      tap(A);
      expect(piece(p.id)).toHaveAttribute('aria-pressed', 'true');
      for (let i = turnsLeft(s, p); i > 0; i--) tap(B);
      const home = targetOf(s, p);
      for (let i = 0; i < 40 && document.activeElement !== slot(home); i++) tap(RIGHT);
      expect(slot(home)).toHaveFocus();
      tap(A);
      expect(at(p.id)).toBe(home);
    } finally {
      Reflect.deleteProperty(navigator, 'getGamepads');
    }
  });

  test('a piece is named with its colour agreeing, as it is said aloud when it goes in', () => {
    const { ro, en } = STRINGS;
    const put = (shape: Parameters<typeof ro.shape>[0], hue: Parameters<typeof ro.hue>[0], left: number) => ro.label.put(ro.label.piece(ro.shape(shape), ro.hue(hue), ''), left);
    expect(put('star', 'yellow', 2)).toBe('Stea galbenă. Bine! Au mai rămas două.');
    expect(put('heart', 'red', 1)).toBe('Inimă roșie. Bine! A mai rămas una.');
    expect(put('circle', 'blue', 3)).toBe('Cerc albastru. Bine! Au mai rămas 3.');
    expect(put('right', 'green', 0)).toBe('Triunghi verde cu colț drept. Bine! Imaginea e gata.');
    expect(en.label.put(en.label.piece(en.shape('star'), en.hue('red'), ''), 2)).toBe('Red star. Good! 2 left.');
  });

  test('the module: 64 levels in 8 units, gentle, with no endless mode, and a friend for each unit', () => {
    expect(piecesModule.levels).toHaveLength(PIECES_LEVEL_COUNT);
    expect(PIECES_LEVELS).toHaveLength(64);
    expect(piecesModule.units).toHaveLength(8);
    expect(piecesModule.gentle).toBe(true);
    expect(piecesModule.endless).toBeUndefined();
    expect(HOSTS).toHaveLength(8);
    expect(new Set(HOSTS).size).toBe(7);
  });
});
