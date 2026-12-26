import { StrictMode, useRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { endlessRun } from './help';
import { COUNT_MS, GO_MS, RESULT_DELAY_MS, useAnnouncer } from './run';
import { onBoard, useGameSession, useRenderer, type Session, type SessionSpec } from './session';
import type { GameSound } from './sound';
import { SHELL_STRINGS } from './strings';
import type { GameOutcome, GameProps } from './types';

/*
 * The session every game since D-183 stands on, with the smallest game there is: a step is a step, and the test says
 * when the run ends. What a game's own tests see of the session depends on that game; these are its promises to all.
 */
interface Toy { cfg: { mode: string }; status: 'playing' | 'won' | 'lost'; ends: 'won' | 'lost' | null; score: number; seed: number; steps: number; given: string[] }
interface Bar { score: number }
type Spec = SessionSpec<Toy, string, Bar>;

const t = SHELL_STRINGS.ro;
const START = 3 * COUNT_MS + GO_MS + 50;
const AGAIN = COUNT_MS + GO_MS + 50;
const LOST = RESULT_DELAY_MS.lost + 100;
/** In small steps: each number of the countdown is set going only once the one before is drawn. */
const wait = (ms: number) => { for (let gone = 0; gone < ms; gone += 50) act(() => { vi.advanceTimersByTime(50); }); };

function toy(props: Partial<GameProps> = {}, over: Partial<Spec> = {}) {
  const runs: Toy[] = [];
  const finished: GameOutcome[] = [];
  const exit = vi.fn();
  const sound = { unlock: vi.fn(), count: vi.fn(), record: vi.fn() };
  let session!: Session<Toy, Bar>;
  function Game() {
    session = useGameSession<Toy, string, Bar>({
      props: { mode: 'adventure', levelId: 'u1-1', locale: 'ro', onExit: exit, onFinish: (o) => { finished.push(o); }, ...props },
      t, sound: sound as unknown as GameSound, stepMs: 20,
      create: (seed) => { const s: Toy = { cfg: { mode: props.mode ?? 'adventure' }, status: 'playing', ends: null, score: 0, seed, steps: 0, given: [] }; runs.push(s); return s; },
      tick: (s) => { s.steps++; if (s.ends) s.status = s.ends; return []; },
      outcome: (s) => ({ mode: props.mode ?? 'adventure', levelId: 'u1-1', won: s.status === 'won', stars: s.status === 'won' ? 1 : 0, score: s.score, durationMs: s.steps * 20, xp: 1 }),
      emptyHud: { score: 0 }, readHud: (s) => ({ score: s.score }), sameHud: (a, b) => a.score === b.score,
      describe: (s, paused) => (paused ? 'pauză' : `${s.steps} pași`), draw: () => {},
      ...over,
    });
    return <div data-game><div data-board-box tabIndex={-1} /><button type="button" ref={session.pauseKey}>{t.hud.pause}</button></div>;
  }
  const view = render(<StrictMode><Game /></StrictMode>);
  return { finished, exit, sound, runs, view, now: () => session, run: () => runs.at(-1)!, tell: (what: (s: Session<Toy, Bar>) => void) => { act(() => { what(session); }); } };
}
/** A game past its start panel and its 3, 2, 1. */
function playing(...args: Parameters<typeof toy>) {
  const g = toy(...args);
  g.tell((s) => s.start());
  wait(START);
  expect(g.now().phase).toBe('playing');
  return g;
}

beforeEach(() => { vi.useFakeTimers({ now: Date.UTC(2026, 11, 14, 10) }); });
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe('a run and its result', () => {
  it('is counted once, though the pause comes up in its last moment', () => {
    const g = playing();
    g.run().ends = 'lost';
    wait(100);
    g.tell((s) => s.pause());
    wait(LOST);
    expect(g.now()).toMatchObject({ phase: 'over', outcome: { won: false } });
    g.view.unmount();
    expect(g.finished).toHaveLength(1);
  });

  it('is counted once when an endless run is left: by the key that leaves, then by the page going', () => {
    const g = playing({ mode: 'endless' });
    g.run().score = 90;
    endlessRun.keep();
    g.view.unmount();
    expect(g.finished.map((o) => o.score)).toEqual([90]);
  });

  it('begun again before its card has come, the new run is not covered by the old one’s card', () => {
    const g = playing();
    g.run().ends = 'lost';
    wait(100);
    g.tell((s) => s.pause());
    g.tell((s) => s.restart());
    wait(LOST + AGAIN);
    expect(g.now()).toMatchObject({ phase: 'playing', outcome: null });
  });

  it.each([['adventure', 'the same level'], ['endless', 'another run']] as const)('tried again (%s) it counts from 1 and is %s', (mode, which) => {
    const g = playing({ mode });
    const { seed } = g.run();
    g.run().ends = 'lost';
    wait(LOST);
    g.tell((s) => s.restart());
    expect(g.now().count).toBe(1);
    wait(AGAIN);
    expect(g.now().phase).toBe('playing');
    expect(g.run().seed === seed).toBe(which === 'the same level');
  });

  it('with no hearts left „again” asks for hearts and begins nothing', () => {
    const onOutOfHearts = vi.fn();
    const g = playing({ hearts: 0, onOutOfHearts });
    g.run().ends = 'lost';
    wait(LOST);
    const made = g.runs.length;
    g.tell((s) => s.restart());
    expect([onOutOfHearts.mock.calls.length, g.now().phase, g.runs.length]).toEqual([1, 'over', made]);
  });

  it('CONTINUE opens the next level, and leaves where there is none', () => {
    const onNext = vi.fn();
    const g = toy({ onNext });
    g.tell((s) => s.next());
    expect([onNext.mock.calls.length, g.exit.mock.calls.length]).toEqual([1, 0]);
    const last = toy();
    last.tell((s) => s.next());
    expect(last.exit).toHaveBeenCalledTimes(1);
  });

  it('a record passed has its tune, once', () => {
    const g = playing({ mode: 'endless', bestScore: 100 });
    g.run().score = 99;
    wait(200);
    expect(g.sound.record).not.toHaveBeenCalled();
    g.run().score = 101;
    wait(200);
    expect(g.sound.record).toHaveBeenCalledTimes(1);
  });
});

describe('what a run begins with', () => {
  const boosts: Spec['boosts'] = { kinds: ['shield', 'chance'], apply: (s, kinds) => { s.given.push(...kinds); } };

  it('the boosts paid for that it offers, said as it starts; the run after it has none', () => {
    const g = toy({ mode: 'endless', boosts: ['chance', 'slow'] }, { boosts });
    g.tell((s) => s.start());
    expect(g.run().given).toEqual(['chance']);
    wait(START);
    expect(g.now().callout?.text).toBe(t.shop.boostsOn([t.boost.chance.name]));
    g.tell((s) => s.pause());
    g.tell((s) => s.restart());
    expect(g.run().given).toEqual([]);
  });

  it('the help after losing, given as it is said', () => {
    const g = playing({ help: 2 }, { boosts });
    expect(g.run().given).toEqual(['chance', 'chance']);
    expect(g.now().callout?.text).toBe(t.easier.given(2));
  });

  it('no 3, 2, 1 where nothing moves until the child does', () => {
    const g = toy({}, { unhurried: true });
    g.tell((s) => s.start());
    expect(g.now().count).toBe(0);
    wait(GO_MS + 50);
    expect(g.now().phase).toBe('playing');
  });
});

describe('the pause', () => {
  it('is followed by what there is to do, in a game that speaks; a start and another try by the word alone', () => {
    const g = playing({}, { ask: () => 'Numără merele.' });
    expect(g.now().said.trim()).toBe(t.go);
    g.tell((s) => s.pause());
    g.tell((s) => s.resume());
    wait(START);
    expect(g.now().said.trim()).toBe(`${t.go} Numără merele.`);
    g.tell((s) => s.pause());
    g.tell((s) => s.restart());
    wait(START);
    expect(g.now().said.trim()).toBe(t.go);
  });

  it('nothing goes on behind it, and the focus is on the pause key once play goes on', () => {
    const g = playing();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(g.now()).toMatchObject({ phase: 'paused', boardLabel: 'pauză' });
    const { steps } = g.run();
    wait(3000);
    expect(g.run().steps).toBe(steps);
    fireEvent.keyDown(document.body, { key: 'p' });
    expect(g.now()).toMatchObject({ phase: 'countdown', count: 3 });
    wait(START + 200);
    expect(screen.getByRole('button', { name: t.hud.pause })).toHaveFocus();
    expect(g.run().steps).toBeGreaterThan(steps);
  });

  it('Space is the game’s own where it asks for it, and the board has the focus there', () => {
    const g = playing({}, { spaceActs: true });
    fireEvent.keyDown(document.body, { key: ' ' });
    expect(g.now().phase).toBe('playing');
    g.tell((s) => s.pause());
    g.tell((s) => s.resume());
    wait(10);
    expect(document.querySelector('[data-board-box]')).toHaveFocus();
  });

  it('comes on the way out as well: the game does not run on under what comes next', () => {
    const g = playing();
    g.tell((s) => s.exit());
    expect([g.now().phase, g.exit.mock.calls.length]).toEqual(['paused', 1]);
  });

  it('comes when the window or the tab is left', () => {
    const g = playing();
    fireEvent.blur(window);
    expect(g.now().phase).toBe('paused');
    g.tell((s) => s.resume());
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    fireEvent(document, new Event('visibilitychange'));
    expect(g.now().phase).toBe('paused');
  });

  it('a key held as it comes is not held after it', () => {
    const g = playing();
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
    fireEvent.keyDown(document.body, { key: 'D' });
    expect([g.now().held('ArrowLeft'), g.now().held('d')]).toEqual([true, true]);
    g.tell((s) => s.pause());
    g.tell((s) => s.resume());
    wait(START);
    expect([g.now().held('ArrowLeft'), g.now().held('d')]).toEqual([false, false]);
  });
});

it('the browser’s own keys (Ctrl+P, Alt and an arrow) are not the game’s', () => {
  const onKeyDown = vi.fn(() => true);
  const g = playing({}, { onKeyDown });
  fireEvent.keyDown(document.body, { key: 'ArrowLeft', altKey: true });
  fireEvent.keyDown(document.body, { key: 'ArrowLeft', metaKey: true });
  fireEvent.keyDown(document.body, { key: 'p', ctrlKey: true });
  expect([onKeyDown.mock.calls.length, g.now().phase]).toEqual([0, 'playing']);
  fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
  expect(onKeyDown).toHaveBeenCalledTimes(1);
});

it('the board in words follows the play, now and then', () => {
  const g = playing();
  const first = g.now().boardLabel;
  wait(1600);
  const second = g.now().boardLabel;
  expect(second).toMatch(/^\d+ pași$/);
  expect(second).not.toBe(first);
  wait(300);
  expect(g.now().boardLabel).toBe(second);
});

it('the renderer hears of reduced motion switched on while the game is open', () => {
  const made: Array<{ reducedMotion: boolean }> = [];
  function Board({ still }: { still: boolean }) {
    const wrap = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    useRenderer(wrap, canvas, still, () => { const r = { reducedMotion: false, setPalette: () => {}, resize: () => {} }; made.push(r); return r; }, () => null);
    return <div ref={wrap}><canvas ref={canvas} /></div>;
  }
  const { rerender } = render(<Board still={false} />);
  rerender(<Board still />);
  expect(made.map((r) => r.reducedMotion)).toEqual([true]);
});

it('a finger on the board: not on a key that lies over it, and of a mouse only the first button', () => {
  const box = document.createElement('div');
  const canvas = { current: document.createElement('canvas') };
  const press = (target: Element, o: { pointerType: string; button: number }) => onBoard({ currentTarget: box, target, ...o } as unknown as Parameters<typeof onBoard>[0], canvas);
  expect([press(box, { pointerType: 'touch', button: 0 }), press(canvas.current, { pointerType: 'mouse', button: 0 })]).toEqual([true, true]);
  expect([press(document.createElement('button'), { pointerType: 'touch', button: 0 }), press(canvas.current, { pointerType: 'mouse', button: 2 })]).toEqual([false, false]);
});

it('the same words told twice are read twice: a live region that does not change is not read', () => {
  let say: (words: string, force?: boolean) => void = () => {};
  function Teller() { const a = useAnnouncer(); say = a.say; return <p role="status">{a.said}</p>; }
  render(<Teller />);
  const heard = [1, 2, 3].map(() => { act(() => say('Încă o dată!', true)); return screen.getByRole('status').textContent!; });
  expect(new Set(heard.map((w) => w.trim()))).toEqual(new Set(['Încă o dată!']));
  expect([heard[0] !== heard[1], heard[1] !== heard[2]]).toEqual([true, true]);
});
