import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useGamificationStore } from '@/platform/gamification';
import { readGameSave } from '../../kit/save';
import { GameSound } from '../../kit/sound';
import { Camp } from '../camp/Camp';
import { CampCard } from '../camp/CampCard';
import { HEROES_LEVEL_COUNT } from '../count';
import { HERO_IDS } from '../engine/data';
import { EMPTY_SAVE, readSave, type Save } from '../engine/save';
import { HEROES_LAYOUT, HEROES_LEVELS, heroesModule } from '../index';
import type { HeroId } from '../engine/types';
import { bestTeam, createGame, ready, release, tick } from '../engine/game';
import { configFromLevel } from '../engine/config';
import { LEVELS } from '../engine/levels';
import { STRINGS } from '../strings';
import { HeroesRenderer } from '../render/renderer';
import { HeroesGame, cheerOf, readHud } from './HeroesGame';
import { PlaceBoard } from './PlaceBoard';

// jsdom has no 2D canvas: the land stays blank and the rest of the game still works
beforeAll(async () => {
  // (the camp's dialog is fetched when first opened: on a busy machine that alone can outlast a test's patience)
  await import('./CampDialog');
  await import('./Portraits');
  await import('./news');
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});
beforeEach(() => { act(() => { useGamificationStore.getState().reset(); }); });
afterEach(() => { vi.useRealTimers(); });
/** What a press has just asked for is here and drawn: no wait below is then a race of the machine against a second. */
const fetched = () => act(async () => { await import('./CampDialog'); });

const keep = (save: Partial<Save>) => act(() => { useGamificationStore.getState().saveGame('eroii', { ...EMPTY_SAVE, ...save }); });
const kept = () => readGameSave('eroii', readSave);
const board = () => screen.getByRole('img', { name: /^(Așezarea echipei|Meci|Placing the team|Match)/ }).getAttribute('aria-label') ?? '';
/** The 3-2-1: each number is a timer of its own, set once the last has shown. */
const countDown = () => { for (let i = 0; i < 9; i++) act(() => { vi.advanceTimersByTime(400); }); };
const wait = (ms: number) => { for (let t = 0; t < ms; t += 250) act(() => { vi.advanceTimersByTime(250); }); };
const cell = (i: number) => document.querySelector<HTMLButtonElement>(`[data-cell="${i}"]`)!;
const chip = (id: string) => document.querySelector<HTMLButtonElement>(`[data-chip="${id}"]`)!;
const portraits = () => Array.from(document.querySelectorAll<HTMLButtonElement>('[data-portrait]'));
const begin = (ui: React.ReactElement) => { const r = render(ui); fireEvent.click(screen.getByRole('button', { name: 'Start' })); countDown(); return r; };

describe('HeroesGame', () => {
  test('shows the stage, its goal, star rules, rivals, team and power before the start; counts down to the grid; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<HeroesGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Primii Mofturoși' })).toBeInTheDocument();
    // (the line's whole text: a little word tied on by a hyphen stands in a span of its own, kit/whole.tsx)
    expect(screen.getByText((_, e) => !!e?.matches('li > span') && e.textContent === 'Înveselește-i pe cei 2 Mofturoși.')).toBeInTheDocument();
    expect(screen.getByText('Prima victorie: o insignă pentru Țup. Trei stele: încă una.')).toBeInTheDocument();
    expect(screen.getByText('Nimeni nu obosește de tot')).toBeInTheDocument();
    expect(screen.getByText(/^Termină în cel mult \d+ de secunde$/)).toBeInTheDocument();
    expect(screen.getByText(/Mofturel ×2/)).toBeInTheDocument();
    expect(document.querySelector('[data-power]')).toHaveTextContent(/^Puterea echipei: \d+ · recomandat \d+/);
    // the families' wheel is shown wherever a team is chosen, and said in words
    expect(screen.getByRole('img', { name: /^Roata familiilor: Poiana înveselește mai bine Iazul; Iazul înveselește mai bine Pădurea; Pădurea înveselește mai bine Cerul; Cerul înveselește mai bine Poiana\.$/ })).toBeInTheDocument();
    expect(board()).toBe('Așezarea echipei. Echipa ta, în stânga: Țup în față, sus; Ilinca în spate, la mijloc; Martinel în față, la mijloc. Mofturoșii, în dreapta: Mofturel la mijloc; Mofturel sus.');
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    // (no keys of the game's own over the start panel)
    expect(document.querySelector('[data-place]')).toBeNull();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    countDown();
    // the clock is shown from the start (the third star's time while it lasts), and does not run while the team is placed
    expect(screen.getByRole('timer', { name: 'Timp pentru a treia stea: 50' })).toHaveTextContent('50');
    expect(screen.getByRole('heading', { name: /^Așază echipa · 3 din 5$/ })).toBeInTheDocument();
    wait(1500);
    expect(screen.getByRole('timer')).toHaveTextContent('50');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    countDown();
    fireEvent.click(screen.getByRole('button', { name: 'Hai!' }));
    expect(document.querySelector('[data-place]')).toBeNull();
    expect(portraits()).toHaveLength(3);
    wait(2000);
    expect(Number(screen.getByRole('timer').textContent)).toBeLessThan(50);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(board()).toMatch(/^Meci, în pauză\. Timp: \d+ de secunde\. Echipa ta, în stânga: Țup în față, sus, voie bună \d+%, scânteie \d+%; Martinel în față, la mijloc, /);
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
  });

  test('a land’s last stage names its big Grump and who joins after it; the tower shows the difficulty and the record', () => {
    const first = render(<HeroesGame mode="adventure" levelId="u3-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/^Cheer up .+\.$/)).toBeInTheDocument();
    expect(screen.getByText('After a win, Bristle joins the team.')).toBeInTheDocument();
    expect(screen.getByText('Nobody has to sit down for a rest')).toBeInTheDocument();
    first.unmount();
    render(<HeroesGame mode="endless" difficulty="calm" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Calm' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('The Cloud Tower, at an easy pace: gentle floors and a good rest on every fifth.')).toBeInTheDocument();
    expect(screen.getByText('You climb with your own team, floor after floor. Pep carries over from one floor to the next.')).toBeInTheDocument();
    expect(board()).toMatch(/^Placing the team\. Your team, on the left: .+ The Grumps, on the right: /);
  });

  test('a hero is tapped and then a cell; tapped on the grid it is picked up, and tapped again it leaves; B is the best team', () => {
    vi.useFakeTimers();
    begin(<HeroesGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(cell(2)).toHaveAttribute('aria-label', 'În față, sus: Țup');
    expect(cell(0)).toHaveAttribute('aria-label', 'În spate, sus: liber');
    // the bench holds only those who are not on the grid: with the first three friends placed, nobody
    expect(chip('tup')).toBeNull();
    expect(document.querySelector('[data-bench]')).toHaveTextContent('Toți eroii tăi sunt pe grilă.');
    // Țup from his cell to the bottom row's middle
    fireEvent.click(cell(2));
    expect(cell(2)).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelector('[data-place-hint]')).toHaveTextContent('Țup: alege un loc.');
    fireEvent.click(cell(7));
    expect(cell(7)).toHaveAttribute('data-hero', 'tup');
    expect(cell(2)).not.toHaveAttribute('data-hero');
    expect(board()).toContain('Țup la mijloc, jos');
    // onto Martinel's cell: the two change places
    fireEvent.click(cell(7));
    expect(cell(7)).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(cell(5));
    expect(cell(5)).toHaveAttribute('data-hero', 'tup');
    expect(cell(7)).toHaveAttribute('data-hero', 'martinel');
    // picked up and tapped again: off the grid
    fireEvent.click(cell(5));
    fireEvent.click(cell(5));
    expect(cell(5)).not.toHaveAttribute('data-hero');
    expect(screen.getByRole('heading', { name: /2 din 5$/ })).toBeInTheDocument();
    expect(chip('tup')).toHaveAccessibleName('Țup Veselitor, familia Poiana');
    // back from the bench, and off once more
    fireEvent.click(chip('tup'));
    expect(chip('tup')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(cell(5));
    expect(cell(5)).toHaveAttribute('data-hero', 'tup');
    expect(chip('tup')).toBeNull();
    fireEvent.click(cell(5)); fireEvent.click(cell(5));
    // with nobody on the grid the match does not begin
    fireEvent.click(cell(7)); fireEvent.click(cell(7));
    fireEvent.click(cell(3)); fireEvent.click(cell(3));
    fireEvent.click(screen.getByRole('button', { name: 'Hai!' }));
    expect(document.querySelector('[data-place]')).not.toBeNull();
    fireEvent.keyDown(window, { key: 'b' });
    expect(screen.getByRole('heading', { name: /3 din 5$/ })).toBeInTheDocument();
    expect(cell(5)).toHaveAttribute('data-hero', 'martinel');
    fireEvent.click(screen.getByRole('button', { name: 'Cea mai bună echipă' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hai!' }));
    wait(250);
    // whoever stood where is kept for the next stage
    expect(kept().lineup.filter(Boolean)).toHaveLength(3);
    expect(portraits().map((p) => p.getAttribute('aria-label'))).toEqual([
      expect.stringMatching(/^Țup, Salt-tumbă: scânteie \d+%$/), expect.stringMatching(/^Martinel, Îmbrățișare de urs: scânteie \d+%$/), expect.stringMatching(/^Ilinca, Frunza cu rouă: scânteie \d+%$/),
    ]);
  });

  test('a full spark makes its portrait ready; a press or its number releases the special; auto and the pace are switches that are kept', () => {
    vi.useFakeTimers();
    begin(<HeroesGame mode="adventure" levelId="u1-3" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Go!' }));
    const ready = () => portraits().find((p) => p.dataset.ready !== undefined);
    // a portrait that is not ready says how far its spark is, with a soft knock (D-243), and does nothing
    const knock = vi.spyOn(GameSound.prototype, 'knock');
    fireEvent.click(portraits()[0]!);
    expect(knock).toHaveBeenCalledTimes(1);
    knock.mockRestore();
    for (let i = 0; i < 160 && !ready(); i++) wait(250);
    const first = ready()!;
    expect(first).toBeDefined();
    expect(first).toHaveAttribute('aria-label', expect.stringMatching(/: the spark is ready/));
    // (the board is described again at a pause)
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(board()).toMatch(/Sparks ready: /);
    fireEvent.keyDown(window, { key: 'Escape' });
    countDown();
    fireEvent.click(first);
    expect(first).not.toHaveAttribute('data-ready');
    expect(first).toHaveAttribute('aria-label', expect.stringMatching(/: spark 0%$/));
    // the number keys do the same
    for (let i = 0; i < 160 && !ready(); i++) wait(250);
    const slot = portraits().indexOf(ready()!);
    fireEvent.keyDown(window, { key: String(slot + 1) });
    expect(portraits()[slot]).not.toHaveAttribute('data-ready');
    // the switches
    const auto = screen.getByRole('button', { name: 'Auto off: you release the specials' });
    expect(auto).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(auto);
    expect(screen.getByRole('button', { name: 'Auto on: the specials go by themselves, but never at the good moments' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(window, { key: 's' });
    expect(screen.getByRole('button', { name: 'Speed ×2' })).toHaveAttribute('aria-pressed', 'true');
    expect(kept()).toMatchObject({ auto: true, fast: true });
    fireEvent.keyDown(window, { key: 'a' });
    expect(kept().auto).toBe(false);
    // held down, each is one press
    for (const key of ['a', 's']) fireEvent.keyDown(window, { key, repeat: true });
    expect(kept()).toMatchObject({ auto: false, fast: true });
  }, 60_000);

  test('a Grump puffing up is said beside the bar; a second into it a full spark’s sign turns to „Acum!”, and released then it is well caught', () => {
    vi.useFakeTimers();
    keep({ level: 4 });
    begin(<HeroesGame mode="adventure" levelId="u2-2" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Hai!' }));
    const good = () => portraits().find((p) => p.dataset.moment === 'good');
    let told = false;
    for (let i = 0; i < 2400 && !good(); i++) { act(() => { vi.advanceTimersByTime(50); }); told ||= !!screen.queryByText('Se umflă!'); }
    // the Grump said it first: the sign comes a second later, for whoever was looking
    expect(told).toBe(true);
    const now = good()!;
    expect(now).toBeDefined();
    expect(within(now).getByText('Acum!')).toBeInTheDocument();
    expect(now).toHaveAttribute('aria-label', expect.stringMatching(/scânteia e gata\. Moment bun: acum!$/));
    fireEvent.click(now);
    act(() => { vi.advanceTimersByTime(100); });
    expect(screen.getByText('Bine prins!')).toBeInTheDocument();
    expect(board()).toBeTruthy();
    expect(now).not.toHaveAttribute('data-moment');
  }, 60_000);

  test('a gamepad plays too: the cross moves a cursor over the grid and the keys, A presses, B is the best team; in the match A releases a special', () => {
    vi.useFakeTimers();
    const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
    const tap = (i: number) => {
      pad.buttons[i] = { pressed: true, value: 1 };
      act(() => { vi.advanceTimersByTime(100); });
      pad.buttons[i] = { pressed: false, value: 0 };
      act(() => { vi.advanceTimersByTime(100); });
    };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    begin(<HeroesGame mode="adventure" levelId="u1-3" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    // the cursor starts on „Hai!”; the cross moves it (here, with no layout, to the key before and back)
    tap(15);
    const go = screen.getByRole('button', { name: 'Hai!' });
    expect(go).toHaveFocus();
    tap(14);
    expect(screen.getByRole('button', { name: 'Cea mai bună echipă' })).toHaveFocus();
    // up to the grid's hero in front, A picks it up; on to the corner, A puts it down
    for (let i = 0; i < 9 && document.activeElement !== cell(2); i++) tap(14);
    expect(cell(2)).toHaveFocus();
    tap(0);
    expect(cell(2)).toHaveAttribute('aria-pressed', 'true');
    for (let i = 0; i < 6; i++) tap(15);
    expect(cell(8)).toHaveFocus();
    tap(0);
    expect(cell(8)).toHaveAttribute('data-hero', 'tup');
    // B: the best team again
    tap(1);
    expect(cell(8)).not.toHaveAttribute('data-hero');
    // back to „Hai!” and A: the match begins
    go.focus();
    tap(0);
    expect(document.querySelector('[data-place]')).toBeNull();
    // A with nothing in focus goes to the first portrait; once its spark is full, A releases it
    tap(0);
    expect(portraits()[0]).toHaveFocus();
    for (let i = 0; i < 240 && portraits()[0]!.dataset.ready === undefined; i++) wait(250);
    expect(portraits()[0]).toHaveAttribute('data-ready');
    tap(0);
    expect(portraits()[0]).not.toHaveAttribute('data-ready');
    // B switches auto
    tap(1);
    expect(kept().auto).toBe(true);
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: undefined });
  }, 60_000);

  test('with the bot playing the first stage is won, and what it gives goes home to the camp', async () => {
    // (the simulated player is a file apart, fetched when it is asked for: here it is at hand before the clock is taken over)
    await import('../engine/bot');
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const { container } = render(<HeroesGame mode="adventure" levelId="u1-1" locale="ro" autopilot onExit={() => {}} onFinish={onFinish} onNext={() => {}} />);
    for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); });
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 600 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true, stars: 3 });
    const save = kept();
    expect(save.stars).toBe('3');
    expect(save.coins).toBe(52);
    expect(save.sparks).toBe(3);
    // a badge at the first win and one more for three stars
    expect(save.badges.tup).toBe(2);
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByText('Nivel terminat!')).toBeInTheDocument();
    expect(screen.getByText('Bănuți')).toBeInTheDocument();
    expect(screen.getByText('+52')).toBeInTheDocument();
    expect(screen.getAllByText(/2 insigne pentru Țup/).length).toBeGreaterThan(0);
    // once the stage is over no key of the game's own is left over the picture
    expect(container.querySelector('[data-portraits]')).toBeNull();
    expect(container.querySelector('[data-place]')).toBeNull();
  }, 60_000);

  test('the field keeps its place as a match ends and its keys go: it does not jump into their room before the card comes', async () => {
    await import('../engine/bot');
    vi.useFakeTimers();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, { get: () => () => ({ addColorStop: () => {} }), set: () => true }) as never);
    vi.spyOn(HeroesRenderer.prototype, 'draw').mockImplementation(() => {});
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { const top = this.hasAttribute('data-portraits') ? 480 : 0; return new DOMRect(0, top, 390, 600 - top); });
    const rooms = vi.spyOn(HeroesRenderer.prototype, 'setRooms');
    const onFinish = vi.fn();
    render(<HeroesGame mode="adventure" levelId="u1-1" locale="ro" autopilot onExit={() => {}} onFinish={onFinish} onNext={() => {}} />);
    for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); });
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 600 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByText('Nivel terminat!')).toBeInTheDocument();
    expect(document.querySelector('[data-portraits]')).toBeNull();
    expect(rooms.mock.calls.at(-1)).toEqual([0, 120]);
    vi.restoreAllMocks();
  }, 60_000);

  test('once the third star\'s time is over there is no clock until the match\'s own last fifteen seconds: it never jumps up', () => {
    vi.useFakeTimers();
    begin(<HeroesGame mode="adventure" levelId="u1-3" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Go!' }));
    wait(3000);
    expect(screen.getByRole('timer', { name: /^Time for the third star: 5\d$/ })).toBeInTheDocument();
    wait(54_000);
    expect(screen.queryByRole('timer', { name: /third star/ })).toBeNull();
    expect(screen.queryByRole('timer')).toBeNull();
    const hud = (clock: number, timeMs: number) => { const s = createGame(configFromLevel(LEVELS[2]!)); s.clock = clock * 60; s.timeMs = timeMs; return readHud(s, STRINGS.en); };
    expect(hud(80, 200_000).timeLeft).toBeNull();
    expect(hud(15, 200_000).timeLeft).toBe(15);
    expect(hud(120, 1000)).toMatchObject({ timeLeft: null });
  });

  test('the bar moves with every move that cheers, and is full when nobody sulks', () => {
    const s = createGame(configFromLevel(LEVELS[0]!));
    bestTeam(s); ready(s);
    expect(cheerOf(s)).toBe(0);
    let had = 0;
    for (let i = 0; i < 60 * 6; i++) { tick(s); had = Math.max(had, cheerOf(s)); }
    expect(s.cheered).toBe(0);
    expect(had).toBeGreaterThan(5);
    expect(readHud(s, STRINGS.en).goal).toMatchObject({ value: cheerOf(s), max: 100 });
    expect(cheerOf(s)).toBeGreaterThan(0);
    for (let i = 0; i < 60 * 180 && s.status === 'playing'; i++) { for (let k = 0; k < s.team.length; k++) release(s, k); tick(s); }
    expect(s.status).toBe('won');
    expect(cheerOf(s)).toBe(100);
  });

  test('the first stage: a hand is on the first face that glows until it is pressed, and comes back only to a child who waits; none in the third stage', () => {
    vi.useFakeTimers();
    const hand = () => document.querySelector('[data-point]');
    const up = () => portraits().some((p) => p.dataset.ready !== undefined);
    const { unmount } = begin(<HeroesGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Go!' }));
    for (let i = 0; i < 60 && !up(); i++) wait(250);
    const face = hand()!.closest('button')!;
    expect(face.dataset.ready).toBeDefined();
    fireEvent.click(face);
    expect(hand()).toBeNull();
    for (let i = 0; i < 100 && !up(); i++) wait(250);
    expect(hand()).toBeNull();
    wait(6500);
    expect(hand()).not.toBeNull();
    unmount();
    begin(<HeroesGame mode="adventure" levelId="u1-3" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Go!' }));
    for (let i = 0; i < 100 && !up(); i++) wait(250);
    expect(up()).toBe(true);
    expect(hand()).toBeNull();
  }, 60_000);

  test('a team far too weak sits down to rest: the result says so kindly and points to the camp', async () => {
    await import('../engine/bot');
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<HeroesGame mode="adventure" levelId="u9-8" locale="en" autopilot onExit={() => {}} onFinish={onFinish} />);
    for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); });
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 800 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ won: false, cause: 'rest' });
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByText('The team is resting')).toBeInTheDocument();
    // (nothing won yet and nothing in reach: the way on is another try, which will be a little gentler)
    expect(screen.getByText(/^Change the heroes’ places and try again\. Next time the Grumps will be gentler\. \+\d+ coins?\.$/)).toBeInTheDocument();
    // a try still gives a few coins
    expect(kept().coins).toBeGreaterThan(0);
    expect(kept().stars).toBe('');
    expect(kept()).toMatchObject({ lostAt: 72, lostN: 1 });
    // the retry is first and in focus, and the camp is one press away
    expect(screen.getByRole('button', { name: 'Try again' })).toHaveFocus();
    vi.useRealTimers();
    // (a result takes no press in its first moments, kit/strayPress.ts, and it came up on the clock of the test: the real
    // one may read just as much, by chance, so the press is made again until it is taken)
    await waitFor(() => {
      if (!screen.queryByRole('dialog', { name: 'The camp' })) fireEvent.click(screen.getByRole('button', { name: 'The camp' }));
      expect(screen.getByRole('dialog', { name: 'The camp' })).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 60_000);

  test('a stage not won names the one thing in the camp that would help most, with its price and what the child has', async () => {
    await import('../engine/bot');
    vi.useFakeTimers();
    keep({ level: 13, coins: 760, stars: '1'.repeat(11), gear: [3, 3, 3, 3, 3] });
    const onFinish = vi.fn();
    render(<HeroesGame mode="adventure" levelId="u9-8" locale="ro" autopilot onExit={() => {}} onFinish={onFinish} />);
    for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); });
    // under the recommended power the start panel says it too
    expect(document.querySelector('[data-advice]')).toHaveTextContent('Echipa e sub puterea recomandată. Urcă echipa la nivelul 14: 400 de bănuți, ai 760.');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 800 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ won: false });
    act(() => { vi.advanceTimersByTime(2500); });
    const coins = kept().coins;
    expect(coins).toBeGreaterThan(760);
    expect(screen.getByText(new RegExp(`Urcă echipa la nivelul 14: 400 de bănuți, ai ${coins}\\. Data viitoare Mofturoșii vor fi mai blânzi\\.`))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tabăra' })).toBeInTheDocument();
  }, 60_000);

  test('with nothing in reach the start panel names the stage that gives the most coins for another go', () => {
    keep({ level: 13, coins: 30, stars: '1'.repeat(11) });
    render(<HeroesGame mode="adventure" levelId="u9-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(document.querySelector('[data-advice]')).toHaveTextContent(/^The team is under the recommended power\. The stage “.+” gives the most coins when you play it again: \d+\. The camp can help from 120 coins, you have 30\.$/);
    // a team strong enough is told nothing
    expect(document.querySelectorAll('[data-advice]')).toHaveLength(1);
  });

  test('the camp opens from the start panel, and a level bought there counts for the run that waits', async () => {
    keep({ coins: 100 });
    render(<HeroesGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText('100 de bănuți')).toBeInTheDocument();
    const before = Number(/\d+/.exec(document.querySelector('[data-power]')!.textContent ?? '')![0]);
    fireEvent.click(screen.getByRole('button', { name: 'Tabăra' }));
    await fetched();
    const camp = await screen.findByRole('dialog', { name: 'Tabăra' });
    fireEvent.click(await within(camp).findByRole('radio', { name: 'Prăvălie' }));
    fireEvent.click(within(camp).getByRole('button', { name: 'Urcă la nivelul 2, 45 de bănuți' }));
    expect(kept()).toMatchObject({ coins: 55, level: 2 });
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await screen.findByRole('button', { name: 'Start' });
    const after = Number(/\d+/.exec(document.querySelector('[data-power]')!.textContent ?? '')![0]);
    expect(after).toBeGreaterThan(before);
  });
});

describe('the keys over the picture as the phone turns', () => {
  const real = window.matchMedia;
  afterEach(() => { window.matchMedia = real; });
  const turn = (upright: boolean) => {
    window.matchMedia = ((query: string) => ({ matches: /portrait/.test(query) ? upright : /min-width/.test(query), media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  };

  test('upright the grid’s card and the portraits stand under the field; on its side the card stands at the left and the portraits in one row', () => {
    vi.useFakeTimers();
    turn(true);
    const first = begin(<HeroesGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(document.querySelector('[data-place]')).toHaveAttribute('data-place', 'bottom');
    // (a small upright phone: the grid and the heroes side by side, so the card is low)
    expect(document.querySelector('[data-place]')).toHaveAttribute('data-tight');
    fireEvent.click(screen.getByRole('button', { name: 'Hai!' }));
    expect(document.querySelector('[data-portraits]')).toHaveAttribute('data-portraits', 'stack');
    first.unmount();
    turn(false);
    begin(<HeroesGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(document.querySelector('[data-place]')).toHaveAttribute('data-place', 'side');
    fireEvent.click(screen.getByRole('button', { name: 'Hai!' }));
    expect(document.querySelector('[data-portraits]')).toHaveAttribute('data-portraits', 'row');
  });
});

describe('the bench', () => {
  test('gives a drag that starts along it to the hero while all are in sight, and scrolls when there are more', () => {
    const wide = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(0);
    const { rerender } = render(board(['tup', 'ilinca']));
    const row = document.querySelector<HTMLElement>('[data-bench]')!;
    expect(row.style.touchAction).toBe('none');
    wide.mockReturnValue(600);
    rerender(board(['tup', 'ilinca', 'martinel']));
    expect(row.style.touchAction).toBe('');
    wide.mockRestore();
  });
  const none = () => {};
  const board = (roster: HeroId[]) => (
    <PlaceBoard t={STRINGS.ro} locale="ro" grid={['', '', '', '', '', '', '', '', '']} roster={roster} picked={null} side={false} byKeys={false} boxRef={{ current: null }}
      onPick={none} onCell={none} onDrop={none} onBest={none} onGo={none} />
  );
});

describe('a hero carried by the finger (D-273)', () => {
  /** The grid's cells lie at 100, 170, 240 across and down, 64 wide with 6 between. */
  const lay = (grid: Array<HeroId | ''>) => {
    const onDrop = vi.fn(); const onCell = vi.fn(); const onPick = vi.fn(); const none = () => {};
    const at = (el: Element) => { const n = Number(el.getAttribute('data-cell') ?? NaN); return Number.isNaN(n) ? new DOMRect(0, 0, 390, 600) : new DOMRect(100 + (n % 3) * 70, 100 + Math.floor(n / 3) * 70, 64, 64); };
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { return at(this); });
    render(<PlaceBoard t={STRINGS.ro} locale="ro" grid={grid} roster={['tup', 'ilinca', 'martinel']} picked={null} side={false} byKeys={false} boxRef={{ current: null }}
      onPick={onPick} onCell={onCell} onDrop={onDrop} onBest={none} onGo={none} />);
    return { onDrop, onCell, onPick };
  };
  const p = (pointerId: number, clientX: number, clientY: number) => ({ pointerId, pointerType: 'touch', isPrimary: pointerId === 1, button: 0, clientX, clientY });
  const grid: Array<HeroId | ''> = ['tup', '', '', '', 'ilinca', '', '', '', ''];
  afterEach(() => { vi.restoreAllMocks(); });

  test('let go between two cells it goes into the nearer one, lit on the way; far from all it leaves the grid', () => {
    const { onDrop } = lay(grid);
    fireEvent.pointerDown(cell(0), p(1, 130, 130));
    fireEvent.pointerMove(cell(0), p(1, 165, 312));
    expect(document.querySelector('[data-under]')).toBe(cell(6));
    fireEvent.pointerUp(cell(0), p(1, 165, 312));
    expect(onDrop).toHaveBeenLastCalledWith('tup', 6);
    expect(document.querySelector('[data-under]')).toBeNull();
    fireEvent.pointerDown(cell(0), p(1, 130, 130));
    fireEvent.pointerMove(cell(0), p(1, 130, 560));
    fireEvent.pointerUp(cell(0), p(1, 130, 560));
    expect(onDrop).toHaveBeenLastCalledWith('tup', -1);
  });

  test('a second finger takes nothing from the one that carries; a tap that wandered picks up, once; one taken away does nothing', () => {
    const { onDrop, onCell, onPick } = lay(grid);
    fireEvent.pointerDown(cell(0), p(1, 130, 130));
    fireEvent.pointerMove(cell(0), p(1, 200, 180));
    fireEvent.pointerDown(cell(4), p(2, 200, 200));
    fireEvent.pointerUp(cell(4), p(2, 200, 200));
    fireEvent.pointerUp(cell(0), p(1, 200, 172));
    expect(onDrop.mock.calls).toEqual([['tup', 1]]);
    fireEvent.pointerDown(cell(0), p(1, 130, 130));
    fireEvent.pointerMove(cell(0), p(1, 146, 130));
    fireEvent.pointerUp(cell(0), p(1, 146, 130));
    fireEvent.click(cell(0), { detail: 1 });
    expect(onCell.mock.calls).toEqual([[0]]);
    fireEvent.pointerDown(chip('martinel'), p(1, 60, 500));
    fireEvent.pointerMove(chip('martinel'), p(1, 60, 484));
    fireEvent.pointerCancel(chip('martinel'), p(1, 60, 484));
    expect(onPick).not.toHaveBeenCalled();
    expect(onDrop).toHaveBeenCalledTimes(1);
  });
});

describe('the camp', () => {
  test('its card says who is in the team and opens the screens in place', async () => {
    keep({ coins: 7 });
    render(<CampCard locale="en" />);
    expect(screen.getByRole('heading', { name: 'The camp' })).toBeInTheDocument();
    expect(screen.getAllByText('7 coins').length).toBeGreaterThan(0);
    expect(screen.getByText(/^Team level: 1\. Heroes: 3 of 20\. Stars: 0\./)).toBeInTheDocument();
    const open = screen.getByRole('button', { name: 'Open the camp' });
    expect(open).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(open);
    await fetched();
    expect(await screen.findByRole('radio', { name: 'Team' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Close the camp' })).toHaveAttribute('aria-expanded', 'true');
  });

  test('its card shows quietly that something can be had, until the camp is looked into or the next stage is won', () => {
    keep({ coins: 5000, stars: '111' });
    const { container } = render(<CampCard locale="ro" />);
    const sign = () => container.querySelector('[data-waits]');
    expect(sign()).not.toBeNull();
    expect(screen.getByText('Poți face echipa mai puternică!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Deschide / }));
    expect(sign()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Închide / }));
    expect(sign()).toBeNull();
    keep({ coins: 5000, stars: '1111' });
    expect(sign()).not.toBeNull();
    keep({ coins: 0, stars: '11111' });
    expect(sign()).toBeNull();
  });

  test('the roster shows all twenty heroes from the first day, each with what brings it; a page tells a hero’s move, special and trait', () => {
    render(<Camp locale="ro" />);
    const roster = document.querySelector('[data-roster]')!;
    expect(roster.querySelectorAll('button[data-hero]')).toHaveLength(HERO_IDS.length);
    expect(roster.querySelectorAll('button[data-mine]')).toHaveLength(3);
    // nobody comes by chance: after a named land's big Grump, or by an open choice
    expect(within(roster as HTMLElement).getAllByText(/^Vine după căpetenia din ținutul \d+: .+\.$/)).toHaveLength(10);
    expect(within(roster as HTMLElement).getAllByText('Îl poți alege în tabără: o alegere la fiecare 12 stele.')).toHaveLength(7);
    expect(screen.getByText('Următoarea alegere: la 12 stele (ai 0).')).toBeInTheDocument();
    expect(screen.getByText('Trei dintr-o familie: +12% voie bună')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Zuzu Aruncător Vine după căpetenia din ținutul 1: Poiana\.$/ }));
    expect(screen.getByRole('heading', { name: /^Zuzu · albina cu fluier de miere$/ })).toBeInTheDocument();
    expect(screen.getByText('Vine după căpetenia din ținutul 1: Poiana.')).toBeInTheDocument();
    expect(screen.getByText(/^Aruncă de departe/)).toBeInTheDocument();
    expect(screen.getByText('Cântec de miere')).toBeInTheDocument();
    expect(screen.getByText('Se deschide la nivelul 4 al echipei.')).toBeInTheDocument();
    // (a hero who is not here yet has no stars to raise)
    expect(document.querySelector('[data-friendship]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Înapoi la eroi' }));
    fireEvent.click(screen.getByRole('button', { name: /^Țup Veselitor 1 stea în echipă$/ }));
    expect(screen.getByText(/^Următoarea insignă: ținutul 1, etapa 1 /)).toBeInTheDocument();
  });

  test('a hero’s stars of friendship are raised with its own badges, at the price shown', async () => {
    keep({ badges: { tup: 4 }, level: 3 });
    render(<Camp locale="en" />);
    fireEvent.click(screen.getByRole('button', { name: /^Țup Cheerer 1 star in the team$/ }));
    expect(screen.getByText('4 badges')).toBeInTheDocument();
    expect(screen.getByText('Open.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Raise to 2 stars (1 badge)' }));
    expect(kept()).toMatchObject({ heroes: { tup: 2 }, badges: { tup: 3 } });
    // (a double tap gives one star, not two)
    fireEvent.click(screen.getByRole('button', { name: 'Raise to 3 stars (2 badges)' }));
    expect(kept()).toMatchObject({ heroes: { tup: 2 }, badges: { tup: 3 } });
    await new Promise((done) => { setTimeout(done, 600); });
    fireEvent.click(screen.getByRole('button', { name: 'Raise to 3 stars (2 badges)' }));
    expect(kept()).toMatchObject({ heroes: { tup: 3 }, badges: { tup: 1 } });
    // one badge does not pay for the fourth star: its price is still shown, and what is missing
    expect(screen.queryByRole('button', { name: /^Raise to 4 stars/ })).not.toBeInTheDocument();
    expect(screen.getByText('Raise to 4 stars (3 badges). You need 2 more badges.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '3 stars' })).toBeInTheDocument();
  });

  test('every twelve stars the camp offers three named heroes openly, and the child chooses one', () => {
    keep({ stars: '3333' });
    render(<Camp locale="en" />);
    const choice = document.querySelector('[data-choice]') as HTMLElement;
    expect(within(choice).getByRole('heading', { name: 'Choose a hero' })).toBeInTheDocument();
    expect(within(choice).getAllByRole('button').map((b) => b.textContent)).toEqual(['Choose Libi', 'Choose Shelly', 'Choose Tok']);
    fireEvent.click(within(choice).getByRole('button', { name: 'Choose Shelly' }));
    expect(kept().heroes.testi).toBe(1);
    expect(document.querySelector('[data-choice]')).toBeNull();
    expect(screen.getByText('Next choice: at 24 stars (you have 12).')).toBeInTheDocument();
    expect(screen.getByText('Shelly has joined the team!')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-roster] button[data-mine]')).toHaveLength(4);
  });

  test('with two choices waiting, a double tap takes one hero: the next one slides under the finger', () => {
    keep({ stars: '33333333' });
    render(<Camp locale="en" />);
    const pick = () => within(document.querySelector('[data-choice]') as HTMLElement).getAllByRole('button')[0]!;
    const first = pick().textContent!.replace('Choose ', '');
    const had = Object.keys(kept().heroes ?? {}).length;
    fireEvent.click(pick());
    const one = Object.keys(kept().heroes).length;
    fireEvent.click(pick());
    expect(one).toBeGreaterThan(had);
    expect(Object.keys(kept().heroes)).toHaveLength(one);
    // the focus is on the one who came, not back at the top of the page
    expect(document.activeElement).toHaveAttribute('data-hero');
    expect(document.activeElement).toHaveTextContent(first);
  });

  test('a hero’s page takes the focus along and gives it back; Escape goes back to the team, not out of the camp', async () => {
    render(<CampCard locale="en" />);
    fireEvent.click(screen.getByRole('button', { name: 'Open the camp' }));
    await fetched();
    await screen.findByRole('radio', { name: 'Team' });
    fireEvent.click(screen.getByRole('button', { name: /^Țup Cheerer/ }));
    expect(screen.getByRole('heading', { name: /^Țup/ })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(document.querySelector('[data-hero-page]')).toBeNull();
    expect(screen.getByRole('button', { name: /^Țup Cheerer/ })).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Open the camp' })).toHaveFocus();
  });

  test('the gear of each role shows its tier, what it gives, who wears it and the next tier’s price', () => {
    const rung = vi.spyOn(GameSound.prototype, 'unlock');
    keep({ coins: 500, gear: [0, 2, 5, 0, 0] });
    render(<Camp locale="en" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Gear' }));
    expect(document.querySelectorAll('[data-gear]')).toHaveLength(5);
    expect(screen.getByText('Cushion: nothing yet')).toBeInTheDocument();
    expect(screen.getByText('Jingle Bells with stripes')).toBeInTheDocument();
    expect(screen.getByText('+16% for cheerers')).toBeInTheDocument();
    expect(screen.getByText('Worn by: Martinel.')).toBeInTheDocument();
    expect(screen.getAllByText('You have no heroes of this role yet.')).toHaveLength(2);
    expect(screen.getByText('At the top')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Buy: Cushion with dots, 120 coins' }));
    expect(kept()).toMatchObject({ coins: 380, gear: [1, 2, 5, 0, 0] });
    // (what is paid for rings)
    expect(rung).toHaveBeenCalledTimes(1);
    rung.mockRestore();
    expect(screen.getByText('You got: Cushion with dots.')).toBeInTheDocument();
    // 380 coins do not buy the bells' third tier: its price is shown, and what is missing
    expect(screen.getByRole('button', { name: /^Buy: Jingle Bells/ })).toBeDisabled();
    expect(screen.getByText('320 more coins needed')).toBeInTheDocument();
  });

  test('the shop sells the team’s one level and the talents, each at its shown price; talents are paid with the points stars give', () => {
    keep({ coins: 100, sparks: 16, level: 2 });
    render(<Camp locale="ro" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Prăvălie' }));
    expect(screen.getByText('Deschide darul pentru: Țup, Martinel, Ilinca.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Urcă la nivelul 3, \d+ de bănuți$/ }));
    expect(kept().level).toBe(3);
    expect(document.querySelector('[data-purse=points]')).toHaveTextContent('16 puncte de talent');
    expect(document.querySelectorAll('[data-talent]')).toHaveLength(12);
    // the first of each path is open; the next opens once it is taken
    expect(screen.getAllByText(/Ia întâi talentul de dinainte\.$/)).toHaveLength(9);
    fireEvent.click(screen.getByRole('button', { name: 'Cumpără: Inimi mari, 4 puncte' }));
    expect(kept()).toMatchObject({ sparks: 12, talents: 1 });
    expect(screen.getByText('Talent nou: Inimi mari.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cumpără: Mâini calde, 12 puncte' }));
    expect(kept()).toMatchObject({ sparks: 0, talents: 3 });
    expect(screen.getAllByText('Luat')).toHaveLength(2);
    // nothing in the camp is priced in money
    expect(document.querySelector('[data-camp]')!.textContent).not.toMatch(/\b(lei|leu|ron|eur|euro|usd)\b|[€$£]/i);
  });
});

describe('Heroes of the Meadow for the registry', () => {
  test('lists 96 stages in twelve lands, each with its goal, its badge and who joins, in both languages; the tower and the camp', async () => {
    expect(HEROES_LEVELS).toHaveLength(HEROES_LEVEL_COUNT);
    expect(HEROES_LAYOUT.map((u) => u.levels.length)).toEqual(Array.from({ length: 12 }, () => 8));
    expect(HEROES_LEVELS[0]!.goal).toEqual({
      ro: 'Înveselește-i pe cei 2 Mofturoși. Prima victorie: o insignă pentru Țup. Trei stele: încă una.',
      en: 'Cheer up all 2 Grumps. First win: a badge for Țup. Three stars: one more.',
    });
    expect(HEROES_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(Array.from({ length: 12 }, (_, i) => `u${i + 1}-8`));
    expect(HEROES_LEVELS[7]!.goal.en).toMatch(/After a win, Zuzu joins the team\.$/);
    expect(heroesModule.units).toHaveLength(12);
    expect(heroesModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
    expect(await heroesModule.camp!()).toBe(CampCard);
  });
});
