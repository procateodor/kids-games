import { act, fireEvent, render, screen } from '@testing-library/react';
import { AnimatePresence } from 'motion/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOOST_PRICES, useGamificationStore } from '@/platform/gamification';
import { BoostShop, ShopGame, SpareChip, boostOffers } from './BoostShop';
import { ComboChip, Hud, PowerChip } from './Hud';
import { MOVE_UP } from './pills';
import { Countdown, IntroButtons, IntroFrame, ResultLost } from './Overlays';
import { HeartsRow } from './HeartsRow';
import { HeartHint, HeartWon, HeartsLeft, NextHelp, RivalPassed } from './help';
import { StandardIntro } from './panels';
import { Endless } from './Results';
import { SHELL_STRINGS } from './strings';

const t = SHELL_STRINGS.ro;
const noop = () => {};
const lost = <ResultLost t={t} title="Primul zbor" heading="Buf!" icon={null} hint="Atinge rar și scurt." score={0} goal={null} still onRetry={noop} onExit={noop} />;
const start = (onExit: () => void = noop) => (
  <IntroFrame labelledBy="n" foot={<IntroButtons t={t} onStart={noop} onExit={onExit} />}><h2 id="n">Primul zbor</h2></IntroFrame>
);
const endless = (over: { newBest?: boolean; stars?: number; still?: boolean; score?: number } = {}) => (
  <Endless t={t} stars={1} score={640} xp={9} newBest={false} best={900} still onRetry={noop} onExit={noop} {...over} />
);

describe('the card of an endless run', () => {
  it('says a new record once: the score is the record, and its number stood there twice', () => {
    const { rerender } = render(endless());
    expect(screen.getByText(t.stats.best)).toBeInTheDocument();
    rerender(endless({ newBest: true }));
    expect(screen.getByRole('heading', { name: t.newBest })).toBeInTheDocument();
    expect(screen.queryByText(t.stats.best)).toBeNull();
    expect(screen.getByText(t.stats.score)).toBeInTheDocument();
  });

  it('keeps three grey places and lands in them only the stars that were won', () => {
    for (const stars of [0, 1, 3]) {
      const { unmount } = render(endless({ stars }));
      const row = screen.getByRole('img', { name: t.starsOf(stars) });
      expect([row.querySelectorAll('.fill-track').length, row.querySelectorAll('.fill-gold-500').length]).toEqual([3, stars]);
      unmount();
    }
  });

  describe('its score', () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); });
    const shown = () => screen.getByText(t.stats.score).nextElementSibling!;
    const eye = () => Number(shown().querySelector('[aria-hidden]')!.textContent);

    it('runs up to its value within a second, and is read out whole from the start', () => {
      render(endless({ still: false }));
      // (from the very first picture: the whole number was there for a frame before it fell to nothing)
      expect(eye()).toBe(0);
      act(() => { vi.advanceTimersByTime(100); });
      expect(eye()).toBe(0);
      expect(shown().querySelector('.sr-only')).toHaveTextContent('640');
      act(() => { vi.advanceTimersByTime(300); });
      expect(eye()).toBeGreaterThan(0);
      expect(eye()).toBeLessThan(640);
      act(() => { vi.advanceTimersByTime(600); });
      expect(eye()).toBe(640);
    });

    it('stands still where less motion is asked for', () => {
      render(endless());
      act(() => { vi.advanceTimersByTime(100); });
      expect(eye()).toBe(640);
    });
  });
});

describe('a panel', () => {
  it('that does not fit says that there is more under its edge, a result too', () => {
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(900);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(500);
    render(lost);
    expect(screen.getByRole('dialog')).toHaveAttribute('data-more');
    vi.restoreAllMocks();
  });

  it('is read out with what it asks or advises, not by its name alone: the focus goes past the words to its key', () => {
    const { unmount } = render(<StandardIntro t={t} locale="ro" title="Primul zbor" level={{ unit: 1, index: 1, title: { ro: 'x', en: 'x' } }} goals={[{ icon: null, text: 'Adună 12 mere.' }]} coarse={false} controls={{ touch: '', keys: '', caps: [] }} onStart={noop} onExit={noop} />);
    expect(screen.getByRole('dialog', { name: 'Primul zbor' })).toHaveAccessibleDescription('Adună 12 mere.');
    unmount();
    const card = render(<NextHelp.Provider value={1}><HeartsLeft.Provider value={<HeartsRow count={2} max={5} label={t.heartsLeft(2)} />}>{lost}</HeartsLeft.Provider></NextHelp.Provider>);
    expect(screen.getByRole('dialog', { name: 'Buf!' })).toHaveAccessibleDescription(`Primul zbor Atinge rar și scurt. ${t.easier.next}`);
    // (a browser reads the hearts' own name there too; the library that stands in for it here does not)
    expect(document.getElementById(screen.getByRole('dialog').getAttribute('aria-describedby')!.split(' ')[0]!)).toContainElement(screen.getByRole('img', { name: t.heartsLeft(2) }));
    card.unmount();
    render(endless({ newBest: true, still: false }));
    expect(screen.getByRole('dialog', { name: t.newBest })).toHaveAccessibleDescription(/^Scor 640 XP \+9$/);
  });

  it('says how a heart comes back in the place of a rival passed, and after a heart won only that one', () => {
    const say = (won: boolean) => <RivalPassed.Provider value="Ai trecut de Leul Leneș!"><HeartWon.Provider value={won}><HeartHint.Provider value="La 50 de puncte primești o inimă înapoi.">{endless()}</HeartHint.Provider></HeartWon.Provider></RivalPassed.Provider>;
    const { rerender } = render(say(false));
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(/^La 50 de puncte primești o inimă înapoi\. Scor/);
    expect(screen.queryByText(/Ai trecut/)).toBeNull();
    rerender(say(true));
    expect(document.querySelector('[data-heart-hint]')).toBeNull();
    expect(screen.getByText(t.heartWon)).toBeInTheDocument();
  });

  it('that comes in another’s place finds the screen dimmed: the light went up between a result and the next level’s start', () => {
    const scrim = () => Number(document.querySelector<HTMLElement>('[data-scrim]')!.style.opacity || 1);
    const { rerender, unmount } = render(<div key="won">{lost}</div>);
    expect(scrim()).toBeLessThan(0.01);
    rerender(<div key="next">{start()}</div>);
    expect(scrim()).toBe(1);
    unmount();
    // and by itself it dims it again
    render(start());
    expect(scrim()).toBeLessThan(0.01);
  });

  describe('left with Escape', () => {
    // (each press well after the one before: a burst of them is the tapping meant for the play, kit/strayPress.ts)
    let now = performance.now();
    beforeEach(() => { vi.spyOn(performance, 'now').mockImplementation(() => now); });
    afterEach(() => { vi.restoreAllMocks(); });
    const escape = (repeat = false) => { now += 5000; fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape', repeat }); };

    it('is the start panel, by its last key, as with a controller’s B; a held key leaves nothing', () => {
      const onExit = vi.fn();
      render(start(onExit));
      escape(true);
      expect(onExit).not.toHaveBeenCalled();
      escape();
      expect(onExit).toHaveBeenCalledTimes(1);
    });

    it('is not the start panel under a window of the app, whose own Escape it is', () => {
      const onExit = vi.fn();
      render(<>{start(onExit)}<div role="dialog">Tabăra</div></>);
      escape();
      expect(onExit).not.toHaveBeenCalled();
    });

    it('is not a result: that press was meant for the play', () => {
      const onExit = vi.fn();
      render(<ResultLost t={t} title="Primul zbor" heading="Buf!" icon={null} hint="Atinge rar." score={0} goal={null} still onRetry={noop} onExit={onExit} />);
      escape();
      expect(onExit).not.toHaveBeenCalled();
    });
  });

  it('that closes leaves the focus on the board, unless something else has taken it', async () => {
    const stage = (inside: React.ReactNode) => <div data-game="x"><div data-board-box="" /><button>Sunet</button>{inside}</div>;
    const { rerender } = render(stage(start()));
    expect(screen.getByRole('button', { name: t.start })).toHaveFocus();
    rerender(stage(null));
    await act(async () => {});
    expect(document.querySelector('[data-board-box]')).toHaveFocus();
    rerender(stage(start()));
    screen.getByText('Sunet').focus();
    rerender(stage(null));
    await act(async () => {});
    expect(screen.getByText('Sunet')).toHaveFocus();
  });
});

describe('what goes', () => {
  /** How each element was asked to move, as Motion hands it to the browser. */
  // (on HTML elements alone: Motion asks after `Element` and goes on by itself, as it does here)
  const proto = HTMLElement.prototype as unknown as { animate?: unknown; getAnimations?: unknown };
  const had = { animate: proto.animate, getAnimations: proto.getAnimations };
  afterEach(() => { for (const k of ['animate', 'getAnimations'] as const) if (had[k]) proto[k] = had[k]; else delete proto[k]; });

  it('the last word of the countdown melts away as it was seen, and nothing presses it', async () => {
    proto.animate = () => ({ finished: new Promise(() => {}), cancel() {} });
    // (what an animation has done so far is in no attribute of the element until it is written there)
    proto.getAnimations = function (this: HTMLElement) { return [{ commitStyles: () => { this.dataset.seen = 'whole'; } }, { commitStyles: () => { throw new Error('a part drawn by a stylesheet'); } }]; };
    const stage = (inside: React.ReactNode) => <div data-game="x">{inside}</div>;
    const { rerender } = render(stage(<Countdown n={0} t={t} still />));
    rerender(stage(null));
    await act(async () => {});
    const ghost = document.querySelector<HTMLElement>('[data-leaving]')!;
    expect(ghost).toHaveTextContent(t.go);
    expect(ghost.dataset.seen).toBe('whole');
    expect(ghost.inert).toBe(true);
  });

  it('what is painted on a canvas goes with the rest: the copy of a canvas is an empty one', async () => {
    proto.animate = () => ({ finished: new Promise(() => {}), cancel() {} });
    const drawImage = vi.fn();
    const got = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as never);
    const stage = (inside: React.ReactNode) => <div data-game="x">{inside}</div>;
    const { rerender } = render(stage(<IntroFrame labelledBy="n" foot={null}><canvas width={40} height={40} /><canvas width={0} height={0} /></IntroFrame>));
    const face = document.querySelector('canvas')!;
    rerender(stage(null));
    await act(async () => {});
    expect(drawImage.mock.calls).toEqual([[face, 0, 0]]);
    expect(got.mock.contexts[0]).toBe(document.querySelector('[data-leaving] canvas'));
    got.mockRestore();
  });

  it('a panel that gives its place to another leaves the dimming to it: twice over, the screen went dark and light again', async () => {
    proto.animate = () => ({ finished: new Promise(() => {}), cancel() {} });
    const stage = (inside: React.ReactNode) => <div data-game="x">{inside}</div>;
    const left = () => [...document.querySelectorAll<HTMLElement>('[data-leaving]')].map((g) => g.style.background);
    const { rerender } = render(stage(lost));
    rerender(stage(start()));
    await act(async () => {});
    expect(left()).toEqual(['none']);
    rerender(stage(null));
    await act(async () => {});
    expect(left()).toEqual(['none', '']);
  });

  it('a level’s result melts into the next level’s start panel, though its whole game goes with it; into no other screen', async () => {
    proto.animate = () => ({ finished: new Promise(() => {}), cancel() {} });
    const level = (id: string, inside: React.ReactNode) => <div key={id} data-game="x"><div data-board-box="">{inside}</div></div>;
    const { rerender } = render(level('u1-1', lost));
    rerender(level('u1-2', start()));
    await act(async () => {});
    expect(document.querySelector('[data-board-box] > [data-leaving]')).toHaveTextContent('Atinge rar și scurt.');
    rerender(<main>Jocuri</main>);
    await act(async () => {});
    expect(document.querySelector('[data-leaving]')).toBeNull();
  });

  it.each([
    ['combo', <ComboChip key="c" combo={2} label="Combo x2" still={false} />],
    ['power', <PowerChip key="p" icon={null} name="Magnet" left={1} still={false} look={{ text: '', ring: '', soft: '' }} />],
    ['spare', <SpareChip key="s" name="Încă o șansă" still={false} />],
  ])('a %s pill that goes is gone: on its way out it came back for a moment, faintly', async (_, pill) => {
    const band = (on: boolean) => <AnimatePresence mode="popLayout">{on && pill}</AnimatePresence>;
    const { container, rerender } = render(band(true));
    const el = container.querySelector<HTMLElement>('span')!;
    await vi.waitFor(() => expect(Number(el.style.opacity)).toBe(1));
    rerender(band(false));
    const seen: number[] = [];
    while (el.isConnected && seen.length < 300) {
      await act(() => new Promise<void>((r) => { requestAnimationFrame(() => r()); }));
      seen.push(Number(el.style.opacity));
    }
    expect(el.isConnected).toBe(false);
    const gone = seen.findIndex((o) => o < 0.01);
    expect(Math.max(0, ...(gone < 0 ? [] : seen.slice(gone)))).toBeLessThan(0.01);
  });

  it('the first combo shows only once the powers after it have moved up: it stood over their names', async () => {
    const { container } = render(<ComboChip combo={2} label="Combo x2" still={false} />);
    const el = container.querySelector<HTMLElement>('[data-combo]')!;
    const from = performance.now();
    while (Number(el.style.opacity) < 0.05) await act(() => new Promise<void>((r) => { requestAnimationFrame(() => r()); }));
    expect(performance.now() - from).toBeGreaterThan(MOVE_UP * 1000 * 0.8);
    await vi.waitFor(() => expect(Number(el.style.opacity)).toBe(1));
  });

  it('a pill of the band is there whole from its first frame when it takes another’s place, and fades in when it is the first', () => {
    const first = render(<ComboChip combo={2} label="Combo x2" still={false} />);
    const shown = (c: HTMLElement) => Number(c.querySelector<HTMLElement>('[data-combo]')!.style.opacity || 1);
    expect(shown(first.container)).toBeLessThan(0.01);
    first.unmount();
    for (const still of [false, true]) {
      const next = render(<ComboChip combo={3} label="Combo x3" still={still} />);
      expect(shown(next.container)).toBe(1);
      next.unmount();
    }
  });
});

it('the sound’s key says what it does, and not also whether it is pressed', () => {
  const bar = (muted: boolean) => <Hud t={t} title="Primul zbor" progress={null} chips={[]} muted={muted} still canPause onPause={noop} onExit={noop} onToggleSound={noop} />;
  const { rerender } = render(bar(false));
  expect(screen.getByRole('button', { name: t.hud.soundOff })).not.toHaveAttribute('aria-pressed');
  rerender(bar(true));
  expect(screen.getByRole('button', { name: t.hud.soundOn })).not.toHaveAttribute('aria-pressed');
});

describe('a phone’s back key', () => {
  /** The browser's close watcher, as Chrome on Android has it: `back()` is the key, true when something took it (else the browser goes back). */
  const watching: Array<{ onclose: (() => void) | null; destroy(): void }> = [];
  class CloseWatcher {
    onclose: (() => void) | null = null;
    constructor() { watching.push(this); }
    destroy() { const i = watching.indexOf(this); if (i >= 0) watching.splice(i, 1); }
  }
  const back = () => { const w = watching.at(-1); const close = w?.onclose; w?.destroy(); act(() => close?.()); return !!w; };
  const real = window.matchMedia;
  const finger = (coarse: boolean) => { window.matchMedia = ((q: string) => ({ ...real(q), matches: coarse && q.includes('pointer: coarse') })) as typeof window.matchMedia; };
  beforeEach(() => { vi.stubGlobal('CloseWatcher', CloseWatcher); finger(true); });
  afterEach(() => { vi.unstubAllGlobals(); window.matchMedia = real; watching.length = 0; });
  const onPause = vi.fn();
  const bar = (canPause: boolean) => <Hud t={t} title="Primul zbor" progress={null} chips={[]} muted still canPause={canPause} onPause={onPause} onExit={noop} onToggleSound={noop} />;

  it('pauses a run under way, and leaves from anywhere else', () => {
    const { rerender, unmount } = render(bar(false));
    expect(back()).toBe(false);
    rerender(bar(true));
    expect(back()).toBe(true);
    expect(onPause).toHaveBeenCalledTimes(1);
    rerender(bar(false));
    expect(back()).toBe(false);
    rerender(bar(true));
    unmount();
    expect(back()).toBe(false);
    expect(onPause).toHaveBeenCalledTimes(1);
  });

  it('is left alone with a mouse, where the watcher would hear the Escape that the game hears itself', () => {
    finger(false);
    render(bar(true));
    expect(watching).toHaveLength(0);
  });
});

it('the first tap on a boost is answered aloud too: what a second tap does, or how many gems are missing', () => {
  useGamificationStore.setState((s) => ({ data: { ...s.data, gems: BOOST_PRICES.shield } }));
  render(<ShopGame.Provider value="cloud"><BoostShop t={t} offers={boostOffers(t, ['shield', 'chance'])} /></ShopGame.Provider>);
  const [shield, chance] = screen.getAllByRole('button');
  const said = () => document.querySelector('[aria-live]')!.textContent;
  fireEvent.click(shield!);
  expect(said()).toBe(`${t.boost.shield.name}. ${t.shop.confirm}.`);
  fireEvent.click(chance!);
  expect(said()).toBe(`${t.boost.chance.name}. ${t.shop.short(BOOST_PRICES.chance - BOOST_PRICES.shield)}.`);
  act(() => { useGamificationStore.getState().reset(); });
});

it('a double tap on a boost only asks: gems are never spent on a card not read yet (D-243)', () => {
  vi.useFakeTimers();
  useGamificationStore.setState((s) => ({ data: { ...s.data, gems: BOOST_PRICES.shield } }));
  render(<ShopGame.Provider value="cloud"><BoostShop t={t} offers={boostOffers(t, ['shield', 'chance'])} /></ShopGame.Provider>);
  const [shield] = screen.getAllByRole('button');
  const gems = () => useGamificationStore.getState().data.gems;
  fireEvent.click(shield!);
  vi.advanceTimersByTime(180);
  fireEvent.click(shield!);
  expect(gems()).toBe(BOOST_PRICES.shield);
  vi.advanceTimersByTime(400);
  fireEvent.click(shield!);
  expect(gems()).toBe(0);
  act(() => { useGamificationStore.getState().reset(); });
  vi.useRealTimers();
});

it('Enter held on a boost only asks: the key’s own repeats buy nothing (D-243)', () => {
  vi.useFakeTimers();
  useGamificationStore.setState((s) => ({ data: { ...s.data, gems: BOOST_PRICES.shield } }));
  render(<ShopGame.Provider value="cloud"><BoostShop t={t} offers={boostOffers(t, ['shield', 'chance'])} /></ShopGame.Provider>);
  const [shield] = screen.getAllByRole('button');
  const gems = () => useGamificationStore.getState().data.gems;
  // as a browser does: every press of Enter, a repeated one too, is a click unless the page says no
  const enter = (repeat: boolean) => { if (fireEvent.keyDown(shield!, { key: 'Enter', repeat })) fireEvent.click(shield!); };
  enter(false);
  for (let i = 0; i < 40; i++) { vi.advanceTimersByTime(i ? 33 : 500); enter(true); }
  expect(gems()).toBe(BOOST_PRICES.shield);
  enter(false);
  expect(gems()).toBe(0);
  act(() => { useGamificationStore.getState().reset(); });
  vi.useRealTimers();
});

describe('where things stand', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('on the smallest phone three readings and the two keys take the second line, and the level’s name comes up beside the leave key', () => {
    // (a bar whose readings leave the name no room)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 120, 44));
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(296);
    const lines = (readings: number) => {
      const { container, unmount } = render(<Hud t={t} title="Primul zbor" progress={{ value: 1, max: 5, label: 'Mere' }} muted still canPause onPause={noop} onExit={noop} onToggleSound={noop}
        chips={Array.from({ length: readings }, (_, i) => ({ id: `c${i}`, value: 1 }))} />);
      const name = container.querySelector('[data-hud-progress]')!;
      expect(name).toHaveClass('order-last', 'basis-full');
      const two = [name.classList.contains('max-[359px]:order-none'), name.nextElementSibling!.classList.contains('max-[359px]:basis-full')];
      unmount();
      return two;
    };
    expect(lines(3)).toEqual([true, true]);
    expect(lines(2)).toEqual([false, false]);
  });

  it('a choice of the game’s own stands with what to do where there is a shop, which is as wide as the panel, and after it on a level', () => {
    const intro = (level: boolean) => (
      <ShopGame.Provider value={level ? null : 'cloud'}>
        <StandardIntro t={t} locale="ro" title="Primul zbor" coarse controls={{ touch: '', keys: '', caps: [] }} onStart={noop} onExit={noop} extra={<i data-testid="looks" />}
          {...(level ? { level: { unit: 1, index: 1, title: { ro: 'x', en: 'x' } }, goals: [{ icon: null, text: 'Adună 12 mere.' }], stars: ['a', 'b', 'c'] } : { about: 'Tot mai repede.', best: 5, boosts: boostOffers(t, ['shield', 'chance']) })} />
      </ShopGame.Provider>
    );
    const { unmount } = render(intro(false));
    expect(screen.getByTestId('looks').parentElement).toContainElement(screen.getByText('Tot mai repede.'));
    unmount();
    render(intro(true));
    expect(screen.getByTestId('looks').parentElement).not.toContainElement(screen.getByText('Adună 12 mere.'));
  });
});

it.each(['ro', 'en'] as const)('the record has one name wherever the kit speaks of it (%s)', (l) => {
  expect(SHELL_STRINGS[l].best(5)).toBe(`${SHELL_STRINGS[l].stats.best}: 5`);
});

describe('a touch on the board (D-272)', () => {
  const stage = (canPause: boolean) => (
    <div data-game="">
      <Hud t={t} title="Primul zbor" progress={null} chips={[]} muted still canPause={canPause} onPause={noop} onExit={noop} onToggleSound={noop} />
      <div data-board-box="" data-testid="box"><canvas data-testid="canvas" /><button type="button">Cheie</button><section><canvas data-testid="panel" /></section></div>
    </div>
  );
  /** Whether a touch that begins there is taken from the browser. */
  const taken = (el: Element) => { const e = new Event('touchstart', { bubbles: true, cancelable: true }); act(() => { el.dispatchEvent(e); }); return e.defaultPrevented; };

  it('is the game’s from its first pixel while a run goes on, on the board alone: keys and panels keep theirs', () => {
    const { rerender } = render(stage(false));
    const [box, canvas] = [screen.getByTestId('box'), screen.getByTestId('canvas')];
    expect([box, canvas].map(taken)).toEqual([false, false]);
    rerender(stage(true));
    expect([box, canvas].map(taken)).toEqual([true, true]);
    expect([screen.getByRole('button', { name: 'Cheie' }), screen.getByTestId('panel'), document.body].map(taken)).toEqual([false, false, false]);
    rerender(stage(false));
    expect([box, canvas].map(taken)).toEqual([false, false]);
  });
});
