import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useGamificationStore } from '@/platform/gamification';
import { readGameSave } from '../../kit/save';
import { GameSound } from '../../kit/sound';
import { Camp } from '../camp/Camp';
import { CampCard } from '../camp/CampCard';
import { ARENA_LEVEL_COUNT } from '../count';
import { GEAR, HATS, xpForLevel } from '../engine/data';
import { chanceOf, choose, createGame, tick } from '../engine/game';
import { LEVELS, configFromLevel, limitOf } from '../engine/levels';
import type * as LevelsModule from '../engine/levels';
import { EMPTY_SAVE, cornerOf, fullStats, levelOfSave, pointsLeft, readSave, type Save } from '../engine/save';
import { ARENA_LAYOUT, ARENA_LEVELS, arenaModule } from '../index';
import { ArenaGame, helps } from './ArenaGame';
import { PLACES } from './MoveTray';

// one test shortens a match so the referee's call comes after a few turns; every other test plays at the real length
const knob = vi.hoisted(() => ({ limit: 0 }));
vi.mock('../engine/levels', async (original) => {
  const real = await original<typeof LevelsModule>();
  const configFromLevel: typeof real.configFromLevel = (...args) => {
    const cfg = real.configFromLevel(...args);
    return knob.limit > 0 ? { ...cfg, limit: knob.limit } : cfg;
  };
  return { ...real, configFromLevel };
});

// jsdom has no 2D canvas: the picture stays blank and the rest of the game still works
beforeAll(async () => {
  // (the camp's dialog is fetched when first opened: on a busy machine that alone can outlast a test's patience)
  await import('./CampDialog');
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});
beforeEach(() => { act(() => { useGamificationStore.getState().reset(); }); });
afterEach(() => { vi.useRealTimers(); knob.limit = 0; });
/** What a press has just asked for is here and drawn: no wait below is then a race of the machine against a second. */
const fetched = () => act(async () => { await import('./CampDialog'); });

const keep = (save: Partial<Save>) => act(() => { useGamificationStore.getState().saveGame('turnirul', { ...EMPTY_SAVE, made: true, ...save }); });
const kept = () => readGameSave('turnirul', readSave);
const board = () => document.querySelector('canvas[role="img"]')?.getAttribute('aria-label') ?? '';
/** The 3-2-1: each number is a timer of its own, set once the last has shown. */
const countDown = () => { for (let i = 0; i < 9; i++) act(() => { vi.advanceTimersByTime(400); }); };
const wait = (ms: number) => { for (let t = 0; t < ms; t += 250) act(() => { vi.advanceTimersByTime(250); }); };
const key = (name: RegExp) => screen.getByRole('button', { name });
const line = () => document.querySelector('[data-line] > span:last-child')?.textContent ?? '';
/** Waits (in the game's own time) until it is the child's turn again. */
const myTurn = () => { for (let i = 0; i < 40 && !/E rândul tău\.$|It is your turn\.$/.test(board()); i++) wait(250); };

describe('ArenaGame', () => {
  test('shows the match, its goal, the stars, both corners and the camp’s key before the start; pauses and resumes', () => {
    vi.useFakeTimers();
    keep({});
    const onExit = vi.fn();
    render(<ArenaGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={() => {}} hearts={4} />);
    const panel = screen.getByRole('dialog', { name: 'Primii pași' });
    expect(within(panel).getByText(/^Liga 1/)).toBeInTheDocument();
    // (the line's whole text: a little word tied on by a hyphen stands in a span of its own, kit/whole.tsx)
    expect(within(panel).getByText((_, e) => !!e?.matches('li > span') && e.textContent === 'Împinge rivalul de pe buștean sau obosește-l de tot.')).toBeInTheDocument();
    expect(within(panel).getByText('Nu lăsa echilibrul să scadă sub o treime')).toBeInTheDocument();
    expect(within(panel).getByText(/^Câștigă în cel mult \d+ ture$/)).toBeInTheDocument();
    expect(within(panel).getByText(/^Rival: /)).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Tabăra' })).toBeInTheDocument();
    expect(board()).toMatch(/^Turnirul\. Bușteanul are 9 locuri\. Tura 1 din \d+\. Tu ești pe locul 4, .+ pe locul 6\. Tu: echilibru \d+ din \d+, suflu \d+ din \d+\. /);
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    countDown();
    expect(screen.getByRole('group', { name: 'Mișcările tale' })).toBeInTheDocument();
    // Space belongs to the keys of the tray, so it does not pause; Escape does
    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(board()).toMatch(/^Turnirul, în pauză\./);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
  });

  test('each key of the tray shows the true chance and the breath it costs; a number key takes a turn and the move is told', () => {
    vi.useFakeTimers();
    keep({});
    render(<ArenaGame mode="adventure" levelId="u1-3" locale="ro" seed={5} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    myTurn();
    // the same match made by hand: what the engine will draw against is what the key says
    const level = LEVELS[2]!;
    const twin = createGame(configFromLevel(level, cornerOf(kept()), 5, 0));
    const keys = within(screen.getByRole('group', { name: 'Mișcările tale' })).getAllByRole('button');
    expect(keys).toHaveLength(level.moves.length);
    PLACES.filter((id) => level.moves.includes(id)).forEach((id, i) => {
      expect(keys[i]).toHaveAttribute('data-move', id);
      expect(keys[i]!.textContent).toContain(`${chanceOf(twin, 0, id)}%`);
    });
    // far apart, a push cannot be made: the key says why and pressing it takes no turn
    const push = key(/^Împinge: /);
    expect(push).toHaveAttribute('aria-disabled', 'true');
    expect(push.getAttribute('aria-label')).toMatch(/Acum nu se poate: ești prea departe/);
    const before = board();
    fireEvent.click(push);
    expect(board()).toBe(before);
    expect(line()).toContain('ești prea departe');
    // „Înainte” is the first key: 1 takes it
    expect(key(/^Înainte: reușește sigur, nu costă suflu/)).not.toHaveAttribute('aria-disabled');
    fireEvent.keyDown(window, { key: '1' });
    wait(500);
    expect(line()).toBe('Faci un pas înainte.');
    expect(board()).toMatch(/Tu ești pe locul 5, /);
    // while the move is shown and the rival thinks, the keys wait
    expect(key(/^Înainte: /)).toHaveAttribute('aria-disabled', 'true');
    myTurn();
    expect(board()).toMatch(/E rândul tău\.$/);
    expect(screen.getByText('Rândul tău')).toBeInTheDocument();
  });

  test('the arrows move the focus along the tray and Enter presses the key in focus', () => {
    vi.useFakeTimers();
    keep({});
    render(<ArenaGame mode="adventure" levelId="u1-3" locale="en" seed={3} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    myTurn();
    const keys = within(screen.getByRole('group', { name: 'Your moves' })).getAllByRole('button');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(keys[0]).toHaveFocus();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(keys[1]).toHaveFocus();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(keys[0]).toHaveFocus();
    fireEvent.click(keys[0]!);
    wait(500);
    expect(line()).toBe('You step forward.');
    expect(board()).toMatch(/^The Tournament\. The log has 9 spots\. Turn 2 of \d+\. You are on spot 5, /);
  });

  test('with the focus on no key, Enter and Space bring it to the tray instead of doing nothing', () => {
    vi.useFakeTimers();
    keep({});
    render(<ArenaGame mode="adventure" levelId="u1-1" locale="ro" seed={2} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    myTurn();
    (document.activeElement as HTMLElement).blur();
    const before = board();
    fireEvent.keyDown(document.body, { key: ' ' });
    expect(document.activeElement).toBe(key(/^Înainte: /));
    // (it only shows where the keys are: the move is the next press)
    wait(500);
    expect(board()).toBe(before);
  });

  test('a key that would end the match says how, with a splash or a white flag on it and in its name', () => {
    vi.useFakeTimers();
    keep({ cleared: 20, xp: xpForLevel(14) });
    render(<ArenaGame mode="adventure" levelId="u1-6" locale="ro" seed={4} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    const seen = new Set<string>();
    for (let i = 0; i < 60 && !screen.queryByRole('dialog'); i++) {
      myTurn();
      const badge = document.querySelector<HTMLElement>('[data-ends]');
      const on = (id: string) => document.querySelector<HTMLElement>(`[data-move=${id}]:not([aria-disabled])`);
      if (badge) {
        const how = badge.dataset.ends!;
        expect(badge.closest('button')!.getAttribute('aria-label')).toContain(how === 'pond' ? 'Dacă reușește, rivalul ajunge în iaz' : 'Dacă reușește, rivalul ridică steagul alb');
        seen.add(how);
      }
      const go = badge?.closest('button') ?? on('push') ?? on('tap') ?? on('fwd') ?? on('rest');
      if (go) fireEvent.click(go);
      wait(250);
    }
    expect(seen.size).toBeGreaterThan(0);
  });

  test('the very first Start opens the champion’s maker: an animal, a nickname from the lists, then the match', async () => {
    render(<ArenaGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(kept().made).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    await fetched();
    const maker = await screen.findByRole('dialog', { name: 'Fă-ți campionul' });
    // nothing is typed anywhere
    expect(maker.querySelector('input, textarea')).toBeNull();
    fireEvent.click(within(maker).getByRole('button', { name: 'Vulpiță' }));
    expect(kept().animal).toBe(3);
    const nick = maker.querySelector('[data-nick]')!.textContent;
    fireEvent.click(within(maker).getByRole('button', { name: 'Primul cuvânt: următorul' }));
    fireEvent.click(within(maker).getByRole('button', { name: 'Al doilea cuvânt: cel dinainte' }));
    expect(maker.querySelector('[data-nick]')!.textContent).not.toBe(nick);
    expect(kept().nick).toEqual([5, 1]);
    // closing the maker without its key leaves the match waiting and the maker to come again
    expect(kept().made).toBe(false);
    fireEvent.click(within(maker).getByRole('button', { name: 'Gata, la buștean!' }));
    expect(kept().made).toBe(true);
    expect(screen.queryByRole('dialog', { name: 'Primii pași' })).not.toBeInTheDocument();
  });

  test('the camp opens from the start panel, and the waiting match takes the champion as it is then', async () => {
    keep({ xp: xpForLevel(4), animal: 1 });
    render(<ArenaGame mode="adventure" levelId="u1-2" locale="en" onExit={() => {}} onFinish={() => {}} />);
    const before = Number(/You: balance \d+ of (\d+)/.exec(board())![1]);
    expect(screen.getByText('9 points to place')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Camp' }));
    await fetched();
    const camp = await screen.findByRole('dialog', { name: 'Camp' });
    for (let i = 0; i < 3; i++) fireEvent.click(within(camp).getByRole('button', { name: 'Place a point in Guard' }));
    expect(kept().pts[3]).toBe(3);
    const after = Number(/You: balance \d+ of (\d+)/.exec(board())![1]);
    expect(after).toBe(before + 9);
  });

  test('the bot wins the first match; the prize and the experience go home to the camp', async () => {
    await import('../engine/bot');
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<ArenaGame mode="adventure" levelId="u1-1" locale="ro" autopilot onExit={() => {}} onFinish={onFinish} onNext={() => {}} />);
    for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); });
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 480 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true });
    const save = kept();
    expect(save.cleared).toBe(1);
    expect(Number(save.stars[0])).toBeGreaterThanOrEqual(1);
    expect(save.coins).toBeGreaterThan(0);
    expect(save.xp).toBeGreaterThan(0);
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByText('Nivel terminat!')).toBeInTheDocument();
    expect(screen.getByText('Bănuți')).toBeInTheDocument();
    expect(screen.getByText(`+${save.coins}`)).toBeInTheDocument();
  }, 60_000);

  test.each([
    ['with nothing to place or to pay for', 0, 0, ''],
    ['with coins for gear', 0, 500, ' În tabără poți lua echipament mai bun.'],
    ['with points still to place', 3, 37, ' În tabără ai 6 puncte de pus, ca să fii mai puternic.'],
  ])('a lost match is kind: it costs no coin, says what would help and brings the crowd behind the next try (%s)', (_, level, coins, camp) => {
    vi.useFakeTimers();
    keep({ coins, ...(level ? { xp: xpForLevel(level) } : {}) });
    const onFinish = vi.fn();
    // a brand-new champion against the last league's champion, only ever resting
    render(<ArenaGame mode="adventure" levelId="u12-8" locale="ro" seed={2} onExit={() => {}} onFinish={onFinish} />);
    expect(screen.getByText(/^Mișcarea campionului: /)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 1200 && !onFinish.mock.calls.length; i++) {
      if (/E rândul tău\.$/.test(board())) fireEvent.click(key(/^Odihnă: /));
      act(() => { vi.advanceTimersByTime(250); });
    }
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ won: false, stars: 0 });
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByText(/^(Pleoșc! Ai ajuns în iaz|Ai fluturat steagul alb)$/)).toBeInTheDocument();
    expect(screen.getByText((words) => words.endsWith(`Data viitoare publicul te susține (+15% la fiecare șansă) și îți împrumută putere.${camp}`))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mai încearcă' })).toBeInTheDocument();
    expect(document.querySelector('[data-tray]:not([data-leaving])')).toBeNull();
    const save = kept();
    expect(save.coins).toBe(coins);
    // (what waits in the camp can be taken right there)
    expect(!!screen.queryByRole('button', { name: 'Tabăra' })).toBe(!!camp);
    expect(save.cleared).toBe(0);
    expect(save.sup).toEqual([96, 1]);
  }, 60_000);
});

describe('the first matches, for a child who cannot read', () => {
  const shown = () => within(screen.getByRole('group', { name: 'Mișcările tale' })).getAllByRole('button').filter((k) => !k.classList.contains('invisible')).map((k) => k.getAttribute('data-move'));
  const hand = () => document.querySelector('[data-point]')?.getAttribute('data-point') ?? null;
  const at = (levelId: string) => {
    vi.useFakeTimers();
    keep({});
    render(<ArenaGame mode="adventure" levelId={levelId} locale="ro" seed={3} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    myTurn();
  };

  test('a move pressed out of turn is heard as a soft knock, and does nothing (D-243)', () => {
    const knock = vi.spyOn(GameSound.prototype, 'knock');
    at('u1-1');
    fireEvent.click(key(/^Înainte: /));
    expect(knock).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: '1' });
    expect(knock).toHaveBeenCalledTimes(1);
    knock.mockRestore();
  });

  test('only the keys that help are there, without a number, and the hand is on the one to press; it comes back to a child who waits', () => {
    at('u1-1');
    expect(shown()).toEqual(['fwd', 'rest']);
    expect(key(/^Înainte: /).textContent).not.toContain('%');
    expect(hand()).toBe('fwd');
    fireEvent.click(key(/^Înainte: /));
    wait(250);
    expect(hand()).toBeNull();
    myTurn();
    expect(shown()).toEqual(['push', 'rest']);
    expect(hand()).toBe('push');
    fireEvent.click(key(/^Împinge: /));
    wait(750);
    myTurn();
    // made once already: the child is left to it, and after six seconds of nothing the hand is back
    expect(hand()).toBeNull();
    wait(6250);
    expect(hand()).not.toBeNull();
  });

  test('from the third match on every key and its chance is there, and no hand', () => {
    at('u1-3');
    expect(shown()).toEqual(['fwd', 'back', 'hop', 'push', 'rest', 'tap', 'shove']);
    expect(key(/^Înainte: /).textContent).toContain('100%');
    wait(7000);
    expect(hand()).toBeNull();
  });

  test('a move’s key has the same place in every match: a new one comes after those there were', () => {
    let had: string[] = [];
    for (const level of LEVELS) {
      const now = PLACES.filter((id) => level.moves.includes(id));
      expect(now.slice(0, had.length)).toEqual(had);
      expect(now).toHaveLength(level.moves.length);
      had = now;
    }
  });

  test('whoever does only what the hand shows wins both', () => {
    for (const level of LEVELS.slice(0, 2)) for (let seed = 1; seed <= 20; seed++) {
      const s = createGame(configFromLevel(level, cornerOf(EMPTY_SAVE), seed, 0));
      const known = new Set<'tap'>();
      for (let i = 0; i < 20000 && s.status === 'playing'; i++) {
        if (s.phase === 'choose' && s.turn === 0 && !s.pick) { const m = helps(s, known); if (m === 'tap') known.add(m); expect(choose(s, m)).toBe(true); }
        tick(s);
      }
      expect(s.status, `${level.id} ${seed}`).toBe('won');
    }
  });
});

describe('the score', () => {
  test('counts a nudge as it lands, not as it is chosen', () => {
    vi.useFakeTimers();
    // (the picture says when a nudge lands: here it draws, on a context that keeps nothing)
    const nothing: unknown = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing), set: () => true, apply: () => nothing });
    const draws = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => nothing) as unknown as typeof HTMLCanvasElement.prototype.getContext);
    onTestFinished(() => { draws.mockRestore(); });
    keep({});
    render(<ArenaGame mode="adventure" levelId="u1-1" locale="ro" seed={3} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    const score = () => Number(/\d+/.exec(screen.getAllByText(/^Scor$/i)[0]!.parentElement!.textContent)![0]);
    let early = 0;
    let landed = 0;
    for (let turn = 0; turn < 8 && !landed; turn++) {
      myTurn();
      const push = key(/^Împinge: /);
      fireEvent.click(push.hasAttribute('aria-disabled') ? key(/^Înainte: /) : push);
      const was = [score(), line()] as const;
      // (the line tells it as it lands: until then the bar keeps it to itself)
      for (let i = 0; i < 60 && line() === was[1]; i++) { if (score() !== was[0]) early++; act(() => { vi.advanceTimersByTime(17); }); }
      wait(500);
      if (score() > was[0]) landed++;
    }
    expect(landed).toBe(1);
    expect(early).toBe(0);
  });
});

describe('a gamepad', () => {
  test('the cross moves the focus along the tray and A presses the move in focus; a move that cannot be made says why', () => {
    vi.useFakeTimers();
    keep({});
    const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
    const tap = (i: number) => {
      pad.buttons[i] = { pressed: true, value: 1 };
      act(() => { vi.advanceTimersByTime(100); });
      pad.buttons[i] = { pressed: false, value: 0 };
      act(() => { vi.advanceTimersByTime(100); });
    };
    const [A, LEFT, RIGHT] = [0, 14, 15];
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    try {
      render(<ArenaGame mode="adventure" levelId="u1-3" locale="ro" seed={5} onExit={() => {}} onFinish={() => {}} />);
      fireEvent.click(screen.getByRole('button', { name: 'Start' }));
      countDown();
      myTurn();
      const keys = within(screen.getByRole('group', { name: 'Mișcările tale' })).getAllByRole('button');
      const ids = keys.map((k) => k.getAttribute('data-move'));
      // the first press of the cross takes the focus to the first move that can be made
      tap(RIGHT);
      expect(keys[0]).toHaveFocus();
      tap(RIGHT);
      expect(keys[1]).toHaveFocus();
      tap(RIGHT);
      expect(keys[2]).toHaveFocus();
      tap(LEFT);
      tap(LEFT);
      expect(keys[0]).toHaveFocus();
      // on to the push: too far away, so A there takes no turn and the reason is told
      const push = ids.indexOf('push');
      for (let i = 0; i < push; i++) tap(RIGHT);
      expect(keys[push]).toHaveFocus();
      const before = board();
      tap(A);
      expect(board()).toBe(before);
      expect(line()).toContain('ești prea departe');
      // back to „Înainte”: A takes the step
      for (let i = 0; i < push; i++) tap(LEFT);
      expect(keys[0]).toHaveFocus();
      expect(ids[0]).toBe('fwd');
      tap(A);
      wait(500);
      expect(line()).toBe('Faci un pas înainte.');
      expect(board()).toMatch(/Tu ești pe locul 5, /);
    } finally {
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: undefined });
    }
  });
});

describe('the child’s own move (D-285)', () => {
  /** Plays by the keys until a flower more is told, or the match is over. */
  const nudgeOnce = (): void => {
    for (let i = 0; i < 40; i++) {
      myTurn();
      const own = document.querySelector('[data-move="own"]');
      if (own || !document.querySelector('[data-tray]')) return;
      const go = ['push', 'tap', 'fwd', 'rest'].map((m) => document.querySelector<HTMLElement>(`[data-move="${m}"]`)).find((b) => b && !b.hasAttribute('aria-disabled'));
      fireEvent.click(go!);
      wait(1500);
    }
  };
  const open = async (levelId: string, locale: 'ro' | 'en' = 'ro') => {
    keep({ cleared: 7, animal: 2 });
    const view = render(<ArenaGame mode="adventure" levelId={levelId} locale={locale} seed={5} onExit={() => {}} onFinish={() => {}} />);
    await act(async () => { await import('../own'); });
    return view;
  };

  test('the start panel shows in pictures what is done and what comes; before the first champion there is none of it', async () => {
    vi.useFakeTimers();
    const { unmount } = await open('u1-8');
    expect(document.querySelector('[data-how-own]')).toHaveTextContent('Ghionturile reușite deschid flori. Trei flori: mișcarea ta, Saltul mare!');
    // (the match that teaches it shows them on the short card of a first start too)
    expect(document.querySelector('[data-lesson] [data-how-pics]')).not.toBeNull();
    expect(document.querySelector('[data-lesson] button')).toBeNull();
    unmount();
    const later = await open('u2-1');
    expect(document.querySelector('[data-how-own] [data-how-pics]')).not.toBeNull();
    expect(document.querySelector('[data-lesson]')).toBeNull();
    later.unmount();
    await open('u1-7');
    expect(document.querySelector('[data-how-own]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown(); myTurn();
    expect(board()).not.toMatch(/Flori/);
  });

  test('three flowers bring its key, told on the line and to a reader; the key 0 makes it, and it is gone again', async () => {
    vi.useFakeTimers();
    await open('u1-8');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown(); myTurn();
    expect(board()).toContain('Flori deschise: 2 din 3.');
    expect(document.querySelector('[data-move="own"]')).toBeNull();
    expect(key(/^Salută: /)).not.toHaveTextContent('sigur');
    // (nothing to press yet: the key 0 does nothing)
    const before = board();
    fireEvent.keyDown(window, { key: '0' });
    expect(board()).toBe(before);
    nudgeOnce();
    const own = key(/^Saltul mare: /);
    expect(own).toHaveAttribute('aria-keyshortcuts', '0');
    expect(key(/^Salută: reușește sigur/)).toHaveTextContent('sigur');
    expect(own.getAttribute('aria-label')).toMatch(/reușește sigur/);
    expect(board()).toContain('Mișcarea ta e gata: Saltul mare.');
    fireEvent.keyDown(window, { key: '0' });
    wait(1500);
    expect(line()).toMatch(/^Saltul mare: reușit!/);
    expect(document.querySelector('[data-move="own"]')).toBeNull();
  });

  test('the flower that a cheer keeps is on the cheer’s key while the medal lies there, and on the own move’s once the crowd has cheered', async () => {
    vi.useFakeTimers();
    const flowerOn = () => document.querySelector('[data-cheer-flower]')?.closest('[data-move]')?.getAttribute('data-move');
    await open('u2-1');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown(); myTurn();
    expect(flowerOn()).toBeUndefined();
    nudgeOnce(); myTurn();
    expect(flowerOn()).toBe('cheer');
    for (let i = 0; i < 6 && key(/^Salută: /).hasAttribute('aria-disabled'); i++) { fireEvent.click(key(/^Odihnă: /)); wait(1500); myTurn(); }
    fireEvent.click(key(/^Salută: /));
    wait(1500); myTurn();
    expect(document.querySelectorAll('[data-cheer-flower]').length).toBeLessThanOrEqual(1);
    expect(flowerOn()).not.toBe('cheer');
  });

  test('the hand: on the medal where it is met; a match later once on the crowd, then on the medal; at once on the medal where that ends the match', async () => {
    const { lesson } = await import('../own');
    const s = createGame(configFromLevel(LEVELS[8]!, cornerOf(EMPTY_SAVE), 1));
    s.phase = 'choose'; s.turn = 0; s.flowers = 3; s.side[0].pos = 3; s.side[1].pos = 4;
    const none = new Set<never>();
    expect(lesson(s, 8, none)).toBe('own');
    expect(lesson(s, 9, none)).toBe('cheer');
    expect(lesson(s, 9, new Set(['cheer'] as const))).toBe('own');
    expect(lesson(s, 9, new Set(['own'] as const))).toBeNull();
    expect(lesson(s, 10, none)).toBeNull();
    s.side[0].pos = 6; s.side[1].pos = 7;
    expect(lesson(s, 9, none)).toBe('own');
  });

  test('each of the twelve has a voice of its own for it, there once the own moves are fetched', async () => {
    const { voices } = await import('./sound');
    await import('../own');
    const told = Array.from({ length: 12 }, (_, animal) => {
      const heard: unknown[] = [];
      const b = { play: (...a: unknown[]) => heard.push(a), tune: (...a: unknown[]) => heard.push(a) };
      voices.own!(b as unknown as Parameters<NonNullable<typeof voices.own>>[0], animal);
      return JSON.stringify(heard);
    });
    expect(new Set(told).size).toBe(12);
  });

  test('made with the arrows, its key goes and the focus stays in the tray, on the push', async () => {
    vi.useFakeTimers();
    await open('u1-8', 'en');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown(); myTurn();
    nudgeOnce();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    for (let i = 0; i < 12 && document.activeElement?.getAttribute('data-move') !== 'own'; i++) fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(key(/^Great Leap: /)).toHaveFocus();
    fireEvent.click(document.activeElement!);
    wait(1500);
    expect(document.querySelector('[data-move="own"]')).toBeNull();
    expect(key(/^Push: /)).toHaveFocus();
  });
});

describe('the referee’s call', () => {
  test('the match’s length is told before the start and shown in the bar; when the turns run out the referee names the winner, kindly', () => {
    vi.useFakeTimers();
    keep({});
    knob.limit = 4;
    const level = LEVELS[0]!;
    const onFinish = vi.fn();
    render(<ArenaGame mode="adventure" levelId="u1-1" locale="ro" seed={11} onExit={() => {}} onFinish={onFinish} />);
    // the start panel says how long a match is and what happens then (the real length here)
    expect(screen.getByText(new RegExp(`^Cel mult ${limitOf(level.par)} de ture, apoi câștigă cine stă mai în față\\.$`))).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    expect(board()).toMatch(/Tura 1 din 4\./);
    expect(document.body.textContent).toMatch(/0\s*\/\s*4/);
    // (on a phone, where the bar has no room for its numbers, the turn's chip carries them)
    myTurn();
    expect(document.querySelector('[data-line] > span:first-child')).toHaveTextContent(/1\/4$/);
    // the same match by hand, only resting: who the rule names
    const twin = createGame({ ...configFromLevel(level, cornerOf(kept()), 11, 0), limit: 4 });
    for (let i = 0; i < 4000 && twin.status === 'playing'; i++) { if (twin.phase === 'choose' && twin.turn === 0 && !twin.pick) choose(twin, 'rest'); tick(twin); }
    expect(twin.out?.cause).toBe('call');
    const lines: string[] = [];
    for (let i = 0; i < 400 && !onFinish.mock.calls.length; i++) {
      if (/E rândul tău\.$/.test(board())) fireEvent.click(key(/^Odihnă: /));
      act(() => { vi.advanceTimersByTime(250); });
      if (lines.at(-1) !== line()) lines.push(line());
    }
    // it was announced in time, then called
    expect(lines.some((l) => l.includes('Mai ai 3 ture până la fluierul arbitrului. Câștigă cine stă mai în față.'))).toBe(true);
    expect(lines.some((l) => l.includes('Ultima ta tură! Apoi arbitrul fluieră'))).toBe(true);
    expect(lines.at(-1)).toMatch(/^Fluier final! /);
    expect(board()).toMatch(twin.status === 'won' ? /Arbitrul a încheiat meciul: ai câștigat tu\./ : /Arbitrul a încheiat meciul: a câștigat .+\./);
    const out = onFinish.mock.calls[0]![0];
    expect(out.won).toBe(twin.status === 'won');
    act(() => { vi.advanceTimersByTime(2500); });
    if (twin.status === 'won') {
      expect(out.stars).toBe(1);
      expect(lines.at(-1)).toMatch(/, cu o stea\. Frumos jucat!$/);
      expect(screen.getByText('Nivel terminat!')).toBeInTheDocument();
    } else {
      expect(out).toMatchObject({ stars: 0, cause: 'call' });
      expect(lines.at(-1)).toMatch(/ și ia meciul\. Ai ținut bine până la capăt!$/);
      expect(screen.getByText('Fluier final: rivalul stătea mai bine')).toBeInTheDocument();
      expect(screen.getByText(/^Când se termină turele, câștigă cine stă mai în față pe buștean/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Mai încearcă' })).toBeInTheDocument();
      expect(kept().sup).toEqual([1, 1]);
    }
  }, 60_000);
});

describe('the camp', () => {
  test('the card on the game’s page shows the champion and opens the camp’s screens', async () => {
    keep({ coins: 12, nick: [2, 3] });
    render(<CampCard locale="en" />);
    expect(screen.getByRole('heading', { name: 'Camp' })).toBeInTheDocument();
    expect(screen.getByText('12 coins')).toBeInTheDocument();
    const open = screen.getByRole('button', { name: 'Open the camp' });
    expect(open).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(open);
    await fetched();
    expect(await screen.findByRole('radiogroup', { name: 'The camp' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close the camp' })).toHaveAttribute('aria-expanded', 'true');
  });

  test('its card shows quietly that something can be had, until the camp is looked into or the next stage is won', () => {
    keep({ xp: 0, coins: 5000, cleared: 8 });
    const { container } = render(<CampCard locale="ro" />);
    const sign = () => container.querySelector('[data-waits]');
    expect(sign()).not.toBeNull();
    expect(screen.getByText('Ai destui bănuți pentru echipament mai bun!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Deschide / }));
    expect(sign()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Închide / }));
    expect(sign()).toBeNull();
    keep({ coins: 5000, cleared: 9 });
    expect(sign()).not.toBeNull();
    keep({ coins: 0, cleared: 10 });
    expect(sign()).toBeNull();
  });

  test('a double tap in the shop pays once', () => {
    keep({ coins: 1000 });
    render(<Camp locale="en" first="shop" />);
    const buy = screen.getAllByRole('button', { name: /^Buy / })[0]!;
    fireEvent.click(buy);
    const { coins } = kept();
    expect(coins).toBeLessThan(1000);
    fireEvent.click(buy);
    expect(kept().coins).toBe(coins);
  });

  test('points are placed one by one or by the suggestion, and taken back for coins', () => {
    keep({ xp: xpForLevel(3), coins: 100 });
    render(<Camp locale="ro" />);
    expect(screen.getByText('6 puncte de pus')).toBeInTheDocument();
    const was = fullStats(kept())[0];
    fireEvent.click(screen.getByRole('button', { name: 'Pune un punct la Putere' }));
    expect(fullStats(kept())[0]).toBe(was + 1);
    expect(screen.getByText('5 puncte de pus')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sugerează' }));
    expect(pointsLeft(kept())).toBe(0);
    expect(screen.getByRole('button', { name: 'Pune un punct la Putere' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /^Ia punctele înapoi \(25 de bănuți\)$/ }));
    expect(pointsLeft(kept())).toBe(6);
    expect(kept().coins).toBe(75);
    expect(levelOfSave(kept())).toBe(3);
  });

  test('the shop sells at the price shown, says why a thing cannot be bought, and the gear tab puts things on and off', () => {
    const first = GEAR[0]!;
    const rung = vi.spyOn(GameSound.prototype, 'unlock');
    keep({ coins: first.price + 5 });
    render(<Camp locale="en" first="shop" />);
    const row = document.querySelector(`[data-item="${first.id}"]`) as HTMLElement;
    expect(within(row).getByText(String(first.price))).toBeInTheDocument();
    // the next shelf is in view but shut, with its reason
    expect(screen.getAllByText(/^(Opens in League \d+|Needs level \d+|\d+ more coins? needed)$/).length).toBeGreaterThan(0);
    fireEvent.click(within(row).getByRole('button', { name: `Buy Reed Noodle for ${first.price} coins` }));
    expect(kept().coins).toBe(5);
    expect(kept().wear[0]).toBe(0);
    expect(within(row).getByText('You have it')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Gear' }));
    const slot = document.querySelector('[data-slot="noodle"]') as HTMLElement;
    expect(within(slot).getByText('Wearing: Reed Noodle')).toBeInTheDocument();
    fireEvent.click(within(slot).getByRole('button', { name: 'Take off: Reed Noodle' }));
    expect(kept().wear[0]).toBe(-1);
    fireEvent.click(within(slot).getByRole('button', { name: 'Wear: Reed Noodle' }));
    expect(kept().wear[0]).toBe(0);
    // (what is paid for rings; what is only put on does not)
    expect(rung).toHaveBeenCalledTimes(1);
    rung.mockRestore();
  });

  test('the hats: the straw hat first, a champion’s own once it is beaten; bought, worn over the helmet and taken off', () => {
    keep({ coins: 400, cleared: 8 });
    render(<Camp locale="en" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Shop' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hats' }));
    expect(screen.getByText('Just for looks: it changes nothing in a match.')).toBeInTheDocument();
    const names = [...document.querySelectorAll('[data-hat] h3')].map((h) => h.textContent);
    expect(names).toEqual(['Straw Hat', "Quackers' Cap", "Flour's Baker Hat", "Oac's Lily Pad"]);
    expect(screen.getByText('Once you win against Flour')).toBeInTheDocument();
    const cap = HATS[1]!;
    fireEvent.click(screen.getByRole('button', { name: `Buy Quackers' Cap for ${cap.price} coins` }));
    expect(kept()).toMatchObject({ hat: 2, coins: 400 - cap.price });
    expect(cornerOf(kept()).look.hat).toBe(cap.kind);
    fireEvent.click(screen.getByRole('radio', { name: 'Gear' }));
    fireEvent.click(screen.getByRole('button', { name: "Take off: Quackers' Cap" }));
    expect(kept().hat).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: "Wear: Quackers' Cap" }));
    expect(kept().hat).toBe(2);
  });

  test('the trophies show the leagues won and the champions met, and the whole road after the final', () => {
    keep({ cleared: 9, stars: '333222113' });
    const few = render(<Camp locale="ro" first="trophies" />);
    expect(screen.getByText('Ligi câștigate: 1 din 12')).toBeInTheDocument();
    expect(within(document.querySelector('[data-league="1"]') as HTMLElement).getByText('Ligă câștigată', { exact: false })).toBeInTheDocument();
    expect(within(document.querySelector('[data-league="2"]') as HTMLElement).getByText('Îl cunoști când ajungi la el.')).toBeInTheDocument();
    expect(within(document.querySelector('[data-league="5"]') as HTMLElement).getByText('Încă n-ai ajuns aici.')).toBeInTheDocument();
    expect(document.querySelector('[data-road]')).toBeNull();
    few.unmount();
    keep({ cleared: 96, stars: '3'.repeat(96) });
    render(<Camp locale="ro" first="trophies" />);
    expect(screen.getByText('Ai câștigat Marea Finală! Iată tot drumul tău.')).toBeInTheDocument();
    expect(screen.getAllByRole('list', { name: 'Meciurile ligii' })).toHaveLength(12);
    expect(screen.getAllByText('24 din 24 stele', { exact: false })).toHaveLength(12);
  });
});

describe('the module', () => {
  test('lists 96 matches in twelve leagues, each with its goal in both languages, the camp, and no endless mode', async () => {
    expect(ARENA_LEVEL_COUNT).toBe(96);
    expect(ARENA_LEVELS).toHaveLength(ARENA_LEVEL_COUNT);
    expect(arenaModule.units).toHaveLength(12);
    expect(ARENA_LAYOUT.flatMap((u) => u.levels)).toEqual(ARENA_LEVELS.map((l) => l.id));
    expect(ARENA_LEVELS[0]!.id).toBe('u1-1');
    expect(ARENA_LEVELS[95]!.id).toBe('u12-8');
    for (const l of ARENA_LEVELS) {
      expect(l.goal.ro.length).toBeGreaterThan(10);
      expect(l.goal.en.length).toBeGreaterThan(10);
      expect(l.goal.ro).not.toBe(l.goal.en);
      expect(l.boss).toBe(l.index === 8);
    }
    expect(arenaModule.endless).toBeUndefined();
    expect(arenaModule.gentle).toBeUndefined();
    expect(await arenaModule.camp!()).toBeDefined();
    for (const u of arenaModule.units) expect(u.friends).toHaveLength(2);
  });
});
