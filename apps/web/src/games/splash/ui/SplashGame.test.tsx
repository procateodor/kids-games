import { act, fireEvent, render, screen } from '@testing-library/react';
import { useGamificationStore } from '@/platform/gamification';
import { readGameSave } from '../../kit/save';
import { Camp } from '../camp/Camp';
import { CampCard } from '../camp/CampCard';
import { SPLASH_LEVEL_COUNT } from '../count';
import { EMPTY_SAVE, readSave, type Save } from '../engine/save';
import { SPLASH_LAYOUT, SPLASH_LEVELS, splashModule } from '../index';
import { SplashGame } from './SplashGame';

// jsdom has no 2D canvas: the room stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});
beforeEach(() => { act(() => { useGamificationStore.getState().reset(); }); });
afterEach(() => { vi.useRealTimers(); });

const keep = (save: Partial<Save>) => act(() => { useGamificationStore.getState().saveGame('stropii', { ...EMPTY_SAVE, ...save }); });
const kept = () => readGameSave('stropii', readSave);
const board = () => screen.getByRole('img', { name: /(Camera jocului|The game's room)/ }).getAttribute('aria-label') ?? '';
/** The 3-2-1: each number is a timer of its own, set once the last has shown. */
const countDown = () => { for (let i = 0; i < 9; i++) act(() => { vi.advanceTimersByTime(400); }); };
const wait = (ms: number) => { for (let t = 0; t < ms; t += 250) act(() => { vi.advanceTimersByTime(250); }); };

describe('SplashGame', () => {
  test('shows the trail, its goal, star rules, the hero and the Mudlings before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<SplashGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Primii pași' })).toBeInTheDocument();
    expect(screen.getByText('Spală Noroieții din 2 camere.')).toBeInTheDocument();
    expect(screen.getByText('Pierde cel mult o strălucire')).toBeInTheDocument();
    expect(screen.getByText('Oac')).toBeInTheDocument();
    expect(screen.getByText('Noroieții de aici')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tabăra' })).toBeInTheDocument();
    expect(board()).toBe('Camera jocului, văzută de sus. Camera 1 din 2: a rămas un Noroieț. 4 din 4 străluciri. 0 abilități. 0 puncte.');
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    countDown();
    wait(250);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(board()).toMatch(/^Pauză\. Camera jocului, văzută de sus\. Camera 1 din 2/);
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
  });

  test('a place’s last trail names its big Mudling; the long trail shows the difficulty and the record', () => {
    const first = render(<SplashGame mode="adventure" levelId="u3-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/ waits in the last room\.$/)).toBeInTheDocument();
    expect(screen.getByText('Lose at most one shine')).toBeInTheDocument();
    first.unmount();
    render(<SplashGame mode="endless" difficulty="calm" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Calm' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Gentle Mudlings and two more shine. Room after room, as far as you can.')).toBeInTheDocument();
    // the calm trail gives two shine more than the hero has
    expect(board()).toMatch(/^The game's room, seen from above\. Room 1: .* 6 of 6 shine\./);
  });

  test('standing still washes the room, the gate opens, and a walk through it leads to the next room', () => {
    vi.useFakeTimers();
    render(<SplashGame mode="adventure" levelId="u1-1" locale="en" seed={5} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    // nothing is pressed: the sprayer works by itself
    for (let i = 0; i < 120 && !/clean, the gate/.test(board()); i++) wait(500);
    expect(board()).toContain('Room 1 of 2: clean, the gate at the top is open.');
    // up the middle and through the gate
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    for (let i = 0; i < 40 && !/Room 2 of 2/.test(board()); i++) wait(500);
    fireEvent.keyUp(window, { key: 'ArrowUp' });
    expect(board()).toContain('Room 2 of 2');
  }, 60_000);

  test('when the bar fills the room waits and three skills are offered as keys; one is taken with a number key', () => {
    vi.useFakeTimers();
    render(<SplashGame mode="adventure" levelId="u1-4" locale="ro" seed={5} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    expect(screen.getByText('Abilități 0')).toBeInTheDocument();
    for (let i = 0; i < 240 && !screen.queryByRole('dialog'); i++) wait(250);
    const cards = screen.getByRole('dialog', { name: 'Alege o abilitate' });
    const keys = cards.querySelectorAll('button[data-skill]');
    expect(keys).toHaveLength(3);
    // each card says its name, its tier and what it does
    for (const key of keys) expect(key).toHaveAccessibleName(/^.+\. ?(Obișnuită|Rară|Specială)\. ?.+\.$/);
    // (the board is described anew every second and a half)
    wait(2000);
    expect(keys[0]).toHaveFocus();
    expect(board()).toMatch(/^Alegi o abilitate\. Camera jocului/);
    // the room waits for the choice
    const before = board();
    wait(2000);
    expect(board()).toBe(before);
    fireEvent.keyDown(window, { key: '2' });
    wait(500);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Abilități 1')).toBeInTheDocument();
    wait(2000);
    expect(board()).toContain(' 1 abilitate.');
  }, 60_000);

  test('a card is taken with a press as well', () => {
    vi.useFakeTimers();
    render(<SplashGame mode="adventure" levelId="u1-4" locale="en" seed={9} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 240 && !screen.queryByRole('dialog'); i++) wait(250);
    const cards = screen.getByRole('dialog', { name: 'Choose a skill' });
    wait(500);
    fireEvent.click(cards.querySelectorAll('button[data-skill]')[2]!);
    wait(500);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Skills 1')).toBeInTheDocument();
  }, 60_000);

  test('the camp opens from the start panel, and a talent learnt there counts for the trail that waits', async () => {
    keep({ coins: 100 });
    render(<SplashGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText(/100 de stropi/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tabăra' }));
    expect(await screen.findByRole('dialog', { name: 'Tabăra' })).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('radio', { name: 'Talente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Învață Curat, pentru 50 de stropi' }));
    expect(kept()).toMatchObject({ coins: 50, talents: ['shine1'] });
    // fifty drops do not buy the next one: its price is still shown, and what is missing
    expect(screen.getByRole('button', { name: 'Învață Prosop moale, pentru 140 de stropi' })).toBeDisabled();
    expect(screen.getByText('Mai trebuie 90 de stropi')).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    // back at the start panel, the board behind it is described as the hero stands now
    await screen.findByRole('button', { name: 'Start' });
    expect(board()).toContain('5 din 5 străluciri.');
  });

  test('with the bot walking, the first trail is finished and its drops go home to the camp', async () => {
    // (the simulated player is a file apart, fetched when it is asked for: here it is at hand before the clock is taken over)
    await import('../engine/bot');
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<SplashGame mode="adventure" levelId="u1-1" locale="ro" autopilot onExit={() => {}} onFinish={onFinish} onNext={() => {}} />);
    for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); });
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 400 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true, stars: 3 });
    const save = kept();
    expect(save.cleared).toBe(1);
    expect(save.stars[0]).toBe('3');
    // a first finish and three new stars give their drops on top of what was gathered
    expect(save.coins).toBeGreaterThanOrEqual(11 + 6);
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByText('Nivel terminat!')).toBeInTheDocument();
    expect(screen.getByText('Stropi')).toBeInTheDocument();
    // once the trail is over, nothing of the game's own is left over the room
    expect(document.querySelector('[data-skill-cards]')).toBeNull();
    expect(document.querySelector('[data-side-pills]')).toBeNull();
  }, 60_000);

  test('a trail that gives a piece of gear says so at its first finish', async () => {
    await import('../engine/bot');
    keep({ cleared: 7, stars: '3333333' });
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<SplashGame mode="adventure" levelId="u1-8" locale="en" autopilot onExit={() => {}} onFinish={onFinish} />);
    for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); });
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 900 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ won: true });
    expect(kept().owned).toContain('straw');
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getAllByText(/You got: The Sun Hat\.$/).length).toBeGreaterThan(0);
  }, 120_000);
});

describe('a phone held on its side', () => {
  const real = window.matchMedia;
  afterEach(() => { window.matchMedia = real; });
  const turn = (sideways: boolean) => {
    window.matchMedia = ((query: string) => ({ matches: sideways && /landscape/.test(query), media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  };

  test('the skills’ pill stands beside the room, once, while the trail is played', () => {
    turn(true);
    vi.useFakeTimers();
    const { container } = render(<SplashGame mode="adventure" levelId="u1-4" locale="en" onExit={() => {}} onFinish={() => {}} />);
    // (not over the start panel)
    expect(container.querySelector('[data-side-pills]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    wait(500);
    expect(container.querySelector('[data-side-pills]')).toHaveTextContent('Skills 0');
    expect(screen.getAllByText('Skills 0')).toHaveLength(1);
  });

  test('a trail of the first three, which has no skills yet, shows no pill', () => {
    turn(true);
    vi.useFakeTimers();
    const { container } = render(<SplashGame mode="adventure" levelId="u1-2" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    wait(500);
    expect(container.querySelector('[data-side-pills]')).toBeNull();
    expect(screen.queryByText('Skills 0')).not.toBeInTheDocument();
  });
});

describe('the camp', () => {
  test('its card says who walks and with what, and opens the screens in place', async () => {
    keep({ coins: 7 });
    render(<CampCard locale="en" />);
    expect(screen.getByRole('heading', { name: 'Camp' })).toBeInTheDocument();
    expect(screen.getByText('7 drops')).toBeInTheDocument();
    const open = screen.getByRole('button', { name: 'Open the camp' });
    expect(open).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(open);
    expect(await screen.findByRole('radio', { name: 'Hero' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Close the camp' })).toHaveAttribute('aria-expanded', 'true');
  });

  test('friends come along at their trails and are chosen', () => {
    keep({ cleared: 20 });
    render(<Camp locale="ro" />);
    expect(screen.getByText('Merge pe potecă')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Alege: Țup' }));
    expect(kept().hero).toBe('tup');
    expect(screen.getByText('Vine cu tine după poteca 8 din locul 4.')).toBeInTheDocument();
    expect(screen.getByText('Vine cu tine după poteca 8 din locul 6.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Alege: Mimi' })).not.toBeInTheDocument();
  });

  test('gear: a slot is raised a tier at its shown price, a piece owned is worn, and one not owned says where it comes from', () => {
    keep({ coins: 150, owned: ['straw'] });
    render(<Camp locale="en" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Gear' }));
    expect(screen.getAllByRole('img', { name: 'tier 0 of 5' })).toHaveLength(4);
    fireEvent.click(screen.getByRole('button', { name: 'Raise the Sprayer a tier, for 40 drops' }));
    expect(kept()).toMatchObject({ coins: 110, tiers: { sprayer: 1 } });
    expect(screen.getByText('Sprayer: tier 1.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Raise the Sprayer a tier, for 90 drops' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Wear: The Sun Hat' }));
    expect(kept().gear.hat).toBe('straw');
    expect(screen.getByText('You get it at the first finish of trail 4 of place 3.')).toBeInTheDocument();
    expect(screen.getAllByText(/^In the shop, for \d+ drops\.$/)).toHaveLength(3);
  });

  test('talents grow along four branches, each one after the one before it', () => {
    keep({ coins: 200 });
    render(<Camp locale="en" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Talents' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(16);
    expect(screen.getAllByRole('button', { name: /^Learn .+, for 50 drops$/ })).toHaveLength(4);
    expect(screen.getAllByText(/^After “/)).toHaveLength(12);
    fireEvent.click(screen.getByRole('button', { name: 'Learn Pressure, for 50 drops' }));
    expect(kept()).toMatchObject({ coins: 150, talents: ['wash1'] });
    expect(screen.getByText('You learnt: Pressure.')).toBeInTheDocument();
    expect(screen.getByText('Learnt')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Learn Oiled pump, for 140 drops' }));
    expect(kept()).toMatchObject({ coins: 10, talents: ['wash1', 'rate'] });
    expect(screen.getAllByRole('button', { name: /^Learn / }).every((b) => (b as HTMLButtonElement).disabled)).toBe(true);
  });

  test('the shop sells three pieces at their shown prices and lists which trails give the rest', () => {
    keep({ coins: 300 });
    render(<Camp locale="ro" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Prăvălie' }));
    expect(screen.getByRole('button', { name: 'Cumpără Butoiașul, pentru 340 de stropi' })).toBeDisabled();
    expect(screen.getByText('Mai trebuie 40 de stropi')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cumpără Cizmele de cauciuc, pentru 220 de stropi' }));
    expect(kept()).toMatchObject({ coins: 80, owned: ['wellies'] });
    expect(screen.getByText('Ai cumpărat: Cizmele de cauciuc.')).toBeInTheDocument();
    expect(screen.getByText('Îl ai deja')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'De pe potecă' }).querySelectorAll('li')).toHaveLength(10);
  });
});

describe('Splash Trail for the registry', () => {
  test('lists 80 trails in ten places, each with its goal in both languages, the long trail and the camp', () => {
    expect(SPLASH_LEVELS).toHaveLength(SPLASH_LEVEL_COUNT);
    expect(SPLASH_LAYOUT.map((u) => u.levels.length)).toEqual(Array.from({ length: 10 }, () => 8));
    expect(SPLASH_LEVELS[0]!.goal).toEqual({ ro: 'Spală Noroieții din 2 camere.', en: 'Wash the Mudlings of 2 rooms.' });
    expect(SPLASH_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(Array.from({ length: 10 }, (_, i) => `u${i + 1}-8`));
    expect(SPLASH_LEVELS[7]!.goal.en).toContain('waits in the last room.');
    expect(splashModule.units).toHaveLength(10);
    expect(splashModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
    expect(splashModule.Camp).toBe(CampCard);
    expect(new Set(SPLASH_LEVELS.map((l) => l.title.ro)).size).toBe(SPLASH_LEVEL_COUNT);
  });
});
