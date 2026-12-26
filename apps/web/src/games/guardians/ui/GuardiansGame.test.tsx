import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useGamificationStore } from '@/platform/gamification';
import { readGameSave } from '../../kit/save';
import { GameSound } from '../../kit/sound';
import { Camp } from '../camp/Camp';
import { CampCard } from '../camp/CampCard';
import { GUARDIANS_LEVEL_COUNT } from '../count';
import { EMPTY_SAVE, readSave, type Save } from '../engine/save';
import { GUARDIANS_LAYOUT, GUARDIANS_LEVELS, guardiansModule } from '../index';
import { FlashKey } from './FlashKey';
import { GuardiansGame } from './GuardiansGame';

// jsdom has no 2D canvas: the sky stays blank and the rest of the game still works
beforeAll(async () => {
  // (the camp's dialog is fetched when first opened: on a busy machine that alone can outlast a test's patience)
  await import('./HangarDialog');
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});
beforeEach(() => { act(() => { useGamificationStore.getState().reset(); }); });
afterEach(() => { vi.useRealTimers(); });
/** What a press has just asked for is here and drawn: no wait below is then a race of the machine against a second. */
const fetched = () => act(async () => { await import('./HangarDialog'); });

const keep = (save: Partial<Save>) => act(() => { useGamificationStore.getState().saveGame('paznicii', { ...EMPTY_SAVE, ...save }); });
const kept = () => readGameSave('paznicii', readSave);
const board = () => screen.getByRole('img', { name: /^(Pauză\. |Paused\. )?(Cerul jocului|The game’s sky)/ }).getAttribute('aria-label') ?? '';
/** The 3-2-1: each number is a timer of its own, set once the last has shown. */
const countDown = () => { for (let i = 0; i < 9; i++) act(() => { vi.advanceTimersByTime(400); }); };
const wait = (ms: number) => { for (let t = 0; t < ms; t += 250) act(() => { vi.advanceTimersByTime(250); }); };

/** Longer than a double tap: the next press is one of its own. */
const rest = () => new Promise((done) => { setTimeout(done, 600); });

describe('GuardiansGame', () => {
  test.each([
    ['with a hangar as far as the path', 3, 'Ai 2 șanse în plus!'],
    // (half-empty: it is lent the hull the path counts on as well, and nothing is kept or spent)
    ['with nothing bought', 0, 'Ai 5 șanse în plus!'],
  ])('a stage lost before begins with a hand, and says so (%s)', (_, tier, given) => {
    vi.useFakeTimers();
    keep({ parts: { nose: tier, hull: tier, wings: tier, engine: tier, lamp: tier }, drops: 7 });
    render(<GuardiansGame mode="adventure" levelId="u6-1" locale="ro" help={2} onExit={() => {}} onFinish={() => {}} />);
    expect(board()).toContain(' 8 baloane-scut.');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    wait(1500);
    expect(screen.getAllByText(given).length).toBeGreaterThan(0);
    expect(kept()).toMatchObject({ drops: 7, parts: { hull: tier } });
    expect(guardiansModule.eases).toBe(true);
    vi.useRealTimers();
  });

  test('shows the stage, its goal, star rules, rocket and clouds before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<GuardiansGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Primul zbor' })).toBeInTheDocument();
    expect(screen.getByText('Înveselește norii din 5 valuri.')).toBeInTheDocument();
    expect(screen.getByText('Pierde cel mult un balon-scut')).toBeInTheDocument();
    expect(screen.getByText(/^Fă \d+ de puncte$/)).toBeInTheDocument();
    expect(screen.getByText('Scânteia')).toBeInTheDocument();
    expect(screen.getByText('Bosumflatul')).toBeInTheDocument();
    expect(board()).toBe('Cerul jocului. Valul 1 din 5, au rămas 0 nori. 3 baloane-scut. Raza: Raze de soare, puterea 1. 2 sclipiri. 0 puncte.');
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    countDown();
    // (a flash needs clouds to shine on)
    wait(3000);
    // Space is the sun flash here, so it does not pause; Escape does
    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    wait(250);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(board()).toMatch(/^Pauză\. Cerul jocului\. Valul 1 din 5/);
    expect(board()).toContain(' 1 sclipire.');
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('a sky’s last stage names its big cloud; endless shows the difficulty and the record', () => {
    const first = render(<GuardiansGame mode="adventure" levelId="u3-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/comes at the end: tickle while it laughs\.$/)).toBeInTheDocument();
    expect(screen.getByText('Lose at most one shield bubble')).toBeInTheDocument();
    first.unmount();
    render(<GuardiansGame mode="endless" difficulty="calm" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Calm' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Gentle clouds and two more shield bubbles. Wave after wave, as far as you can.')).toBeInTheDocument();
    // the calm sky gives two bubbles more than the rocket has
    expect(board()).toMatch(/^The game’s sky\. Wave 1, 0 clouds left\. 5 shield bubbles\./);
  });

  test('Space in the 3-2-1 wastes no sun flash on an empty sky', () => {
    vi.useFakeTimers();
    render(<GuardiansGame mode="adventure" levelId="u1-2" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(400); });
    fireEvent.keyDown(window, { key: ' ' });
    countDown();
    wait(500);
    expect(screen.getByText('×2')).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('the arrows fly the rocket and Space sets off the sun flash; the pills say the beam’s power and the flashes left', () => {
    vi.useFakeTimers();
    render(<GuardiansGame mode="adventure" levelId="u1-2" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    wait(500);
    expect(screen.getByText('Power 1')).toBeInTheDocument();
    expect(screen.getByText('×2')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    wait(1000);
    fireEvent.keyUp(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'd' });
    wait(250);
    fireEvent.keyUp(window, { key: 'd' });
    fireEvent.keyDown(window, { key: ' ' });
    wait(500);
    expect(screen.getByText('×1')).toBeInTheDocument();
    // held down it is still one press: the key's own repeats used to spend them all
    for (let i = 0; i < 12; i++) { fireEvent.keyDown(window, { key: ' ', repeat: true }); wait(250); }
    expect(screen.getByText('×1')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(board()).toContain('1 sun flash.');
    vi.useRealTimers();
  });

  test('a stage lost shows the hangar’s key when the raindrops would pay for a part, and it opens on the parts', async () => {
    vi.useFakeTimers();
    keep({ drops: 200 });
    const onFinish = vi.fn();
    render(<GuardiansGame mode="adventure" levelId="u12-8" locale="ro" onExit={() => {}} onFinish={onFinish} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 900 && !onFinish.mock.calls.length; i++) wait(250);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ won: false });
    wait(2500);
    expect(screen.getByRole('button', { name: 'Mai încearcă' })).toBeInTheDocument();
    // (the words say it too, before what to look out for)
    expect(screen.getByText(/^Ai 2\d\d de stropi: în hangar îți poți face racheta mai bună\. Privește ce cade/)).toBeInTheDocument();
    vi.useRealTimers();
    // (a result takes no press in its first moments, kit/strayPress.ts, and it came up on the clock of the test: the real
    // one may read just as much, by chance, so the press is made again until it is taken)
    await waitFor(() => {
      if (!screen.queryByRole('dialog', { name: 'Hangarul' })) fireEvent.click(screen.getByRole('button', { name: 'Hangarul' }));
      expect(screen.getByRole('dialog', { name: 'Hangarul' })).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(await screen.findByRole('button', { name: 'Cumpără Carcasa: 60 de stropi' }));
    expect(Object.values(kept().parts).reduce((a, b) => a + b, 0)).toBe(1);
  }, 60_000);

  test('the hangar opens from the start panel, and a part bought there counts for the run that waits', async () => {
    keep({ drops: 100 });
    render(<GuardiansGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText(/100 de stropi/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hangarul' }));
    await fetched();
    expect(await screen.findByRole('dialog', { name: 'Hangarul' })).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('radio', { name: 'Piese' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cumpără Carcasa: 60 de stropi' }));
    expect(kept()).toMatchObject({ drops: 40, parts: { hull: 1 } });
    // forty raindrops do not buy the next one: its price is still shown, and what is missing
    expect(screen.getByRole('button', { name: 'Cumpără Carcasa: 150 de stropi' })).toBeDisabled();
    expect(screen.getByText('Îți mai trebuie 110 stropi')).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    // back at the start panel, the board behind it is described as the rocket stands now
    await screen.findByRole('button', { name: 'Start' });
    expect(board()).toContain('4 baloane-scut.');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    // (the board is described again at a pause)
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(board()).toContain('4 baloane-scut.');
  });

  test('with the bot at the stick the first stage is won, and its raindrops go home to the hangar', async () => {
    // (the simulated player is a file apart, fetched when it is asked for: here it is at hand before the clock is taken over)
    await import('../engine/bot');
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<GuardiansGame mode="adventure" levelId="u1-1" locale="ro" autopilot onExit={() => {}} onFinish={onFinish} onNext={() => {}} />);
    for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); });
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 400 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true, stars: 3 });
    const save = kept();
    expect(save.cleared).toBe(1);
    expect(save.stars[0]).toBe('3');
    // a first finish gives its bonus on top of what was gathered
    expect(save.drops).toBeGreaterThanOrEqual(16 + 9);
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByText('Nivel terminat!')).toBeInTheDocument();
    expect(screen.getByText('Stropi')).toBeInTheDocument();
    vi.useRealTimers();
  }, 60_000);
});

describe('a phone held on its side', () => {
  const real = window.matchMedia;
  afterEach(() => { window.matchMedia = real; });
  const turn = (sideways: boolean) => {
    window.matchMedia = ((query: string) => ({ matches: sideways && /landscape/.test(query), media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  };

  test('the start panel no longer asks for the phone to be held upright: the sky lies on its side there', () => {
    turn(true);
    render(<GuardiansGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.queryByText(/telefonul ținut drept/)).not.toBeInTheDocument();
  });

  test('the beam’s power and the flashes stand beside the field, once each, while the stage is played', () => {
    turn(true);
    vi.useFakeTimers();
    const { container } = render(<GuardiansGame mode="adventure" levelId="u1-2" locale="en" onExit={() => {}} onFinish={() => {}} />);
    // (not over the start panel)
    expect(container.querySelector('[data-side-pills]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    wait(500);
    const side = container.querySelector('[data-side-pills]')!;
    expect(side).toHaveTextContent('Power 1');
    expect(side).toHaveTextContent('×2');
    expect(screen.getAllByText('Power 1')).toHaveLength(1);
    expect(screen.getAllByText('×2')).toHaveLength(1);
    wait(2500);
    fireEvent.keyDown(window, { key: ' ' });
    wait(500);
    expect(side).toHaveTextContent('×1');
  });
});

describe('the sun flash’s key on a touch screen', () => {
  test('acts at the press, and at a click that no pointer made; with no flash left it is off', () => {
    const onFlash = vi.fn();
    const { rerender } = render(<FlashKey label="Sclipirea soarelui" count={2} onFlash={onFlash} />);
    const key = screen.getByRole('button', { name: 'Sclipirea soarelui: 2' });
    fireEvent.pointerDown(key);
    expect(onFlash).toHaveBeenCalledTimes(1);
    // the click that follows a press does nothing more; one from the keyboard or a switch acts
    fireEvent.click(key, { detail: 1 });
    expect(onFlash).toHaveBeenCalledTimes(1);
    fireEvent.click(key, { detail: 0 });
    expect(onFlash).toHaveBeenCalledTimes(2);
    rerender(<FlashKey label="Sclipirea soarelui" count={0} onFlash={onFlash} />);
    expect(screen.getByRole('button', { name: 'Sclipirea soarelui: 0' })).toBeDisabled();
  });
});

describe('the camp', () => {
  test('its card says what the child flies with and opens the screens in place', async () => {
    keep({ drops: 7 });
    render(<CampCard locale="en" />);
    expect(screen.getByRole('heading', { name: 'The Hangar' })).toBeInTheDocument();
    expect(screen.getByText('7 raindrops')).toBeInTheDocument();
    const open = screen.getByRole('button', { name: 'Open the hangar' });
    expect(open).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(open);
    await fetched();
    expect(await screen.findByRole('radio', { name: 'Rocket' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Close the hangar' })).toHaveAttribute('aria-expanded', 'true');
  });

  test('its card shows quietly that something can be had, until the camp is looked into or the next stage is won', () => {
    keep({ drops: 60, cleared: 3 });
    const { container } = render(<CampCard locale="ro" />);
    const sign = () => container.querySelector('[data-waits]');
    expect(sign()).not.toBeNull();
    expect(screen.getByText('Ai destui stropi pentru o piesă nouă!')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Deschide / }));
    expect(sign()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Închide / }));
    expect(sign()).toBeNull();
    keep({ drops: 60, cleared: 4 });
    expect(sign()).not.toBeNull();
    keep({ drops: 59, cleared: 5 });
    expect(sign()).toBeNull();
  });

  test('one press buys one tier: a double tap or a key held down does not buy the next as well', async () => {
    const rung = vi.spyOn(GameSound.prototype, 'unlock');
    keep({ drops: 1000 });
    render(<Camp locale="ro" />);
    const hull = () => screen.getByRole('button', { name: /^Cumpără Carcasa: / });
    fireEvent.click(hull());
    fireEvent.click(hull());
    expect(kept()).toMatchObject({ drops: 940, parts: { hull: 1 } });
    // (what is paid for rings, once each time)
    expect(rung).toHaveBeenCalledTimes(1);
    await rest();
    fireEvent.click(hull());
    expect(kept()).toMatchObject({ drops: 790, parts: { hull: 2 } });
    expect(rung).toHaveBeenCalledTimes(2);
    rung.mockRestore();
  });

  test('rockets and pilots open at their stages and are chosen; the paints open with stars', () => {
    keep({ cleared: 20, drops: 0 });
    render(<Camp locale="ro" />);
    // the second rocket is open by now, the later ones say where they open
    expect(screen.getByText('În folosință')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Alege Bondarul' }));
    expect(kept().rocket).toBe('bondar');
    expect(screen.getAllByText(/^Se deschide după cerul \d+, etapa \d$/).length).toBeGreaterThan(0);
    expect(screen.getByRole('radiogroup', { name: 'Vopseaua rachetei' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Soare' })).toBeChecked();
    expect(screen.getByRole('radio', { name: /^Curcubeu\. Se deschide la 264 de stele/ })).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(screen.getByRole('radio', { name: 'Pilot' }));
    fireEvent.click(screen.getByRole('button', { name: 'Alege Nori' }));
    expect(kept().pilot).toBe('nori');
    expect(screen.queryByRole('button', { name: 'Alege Oac' })).not.toBeInTheDocument();
  });

  test('every part shows what it gives now, what the next tier gives and its price; the highest tier has no price', () => {
    keep({ drops: 5000, parts: { nose: 4, hull: 5, wings: 0, engine: 2, lamp: 0 } });
    render(<Camp locale="en" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Parts' }));
    expect(screen.getByText('The highest tier')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Tier 4 of 5' })).toBeInTheDocument();
    expect(screen.getAllByText(/^Now: /)).toHaveLength(5);
    expect(screen.getAllByText(/^Next tier: /)).toHaveLength(4);
    fireEvent.click(screen.getByRole('button', { name: 'Buy The Nose: 1,300 raindrops' }));
    expect(kept()).toMatchObject({ drops: 3700, parts: { nose: 5 } });
    expect(screen.getByText('The Nose: tier 5.')).toBeInTheDocument();
    expect(screen.getAllByText('The highest tier')).toHaveLength(2);
  });

  test('the map lists the twelve skies: the ones reached with their stars and what they gave, the others shut', () => {
    keep({ cleared: 9, stars: '332333312' });
    render(<Camp locale="en" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Map' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(12);
    expect(screen.getByText('21 of 24 stars')).toBeInTheDocument();
    expect(screen.getByText('8 of 8 stages')).toBeInTheDocument();
    expect(screen.getByText('1 of 8 stages')).toBeInTheDocument();
    expect(screen.getAllByText('You have not been here yet')).toHaveLength(10);
  });
});

describe('Sky Guardians for the registry', () => {
  test('lists 96 stages in twelve skies, each with its goal in both languages, an endless sky and the camp', async () => {
    expect(GUARDIANS_LEVELS).toHaveLength(GUARDIANS_LEVEL_COUNT);
    expect(GUARDIANS_LAYOUT.map((u) => u.levels.length)).toEqual(Array.from({ length: 12 }, () => 8));
    expect(GUARDIANS_LEVELS[0]!.goal).toEqual({ ro: 'Înveselește norii din 5 valuri.', en: 'Cheer up the clouds of 5 waves.' });
    expect(GUARDIANS_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(Array.from({ length: 12 }, (_, i) => `u${i + 1}-8`));
    expect(GUARDIANS_LEVELS[7]!.goal.en).toContain('tickle while it laughs');
    expect(guardiansModule.units).toHaveLength(12);
    for (const u of guardiansModule.units) {
      expect(['brand', 'green', 'blue', 'gold', 'purple', 'streak']).toContain(u.tone);
      expect(u.friends).toHaveLength(2);
      expect(u.title.ro).not.toBe('');
      expect(u.about.en).not.toBe('');
    }
    expect(guardiansModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
    expect(await guardiansModule.camp!()).toBeDefined();
  });
});
