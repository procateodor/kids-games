import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAMES } from '@/games/registry';
import { emptyData, useGamification, type GamificationData } from '@/platform/gamification';
import { useGamificationStore } from '@/platform/gamification/store';
import { useAvatar } from '@/avatar/store';
import { useHub } from '@/platform/hub/hubStore';
import Album from './Album';
import StickerCard from './StickerCard';
import { pageOf } from './stickers';

const set = (over: Partial<GamificationData>) => act(() => useGamificationStore.setState({ data: { ...emptyData(), ...over } }));
function Book({ locale = 'ro' as const }: { locale?: 'ro' | 'en' }) { const data = useGamification((d) => d); return <Album data={data} played={{ racheta: 5, zidul: 9 }} locale={locale} still />; }
const show = (locale?: 'ro' | 'en') => render(<MemoryRouter><Book locale={locale} /></MemoryRouter>);
const page = () => screen.getByRole('radio', { checked: true }).getAttribute('data-page');
afterEach(() => act(() => useGamificationStore.getState().reset()));

describe('the album', () => {
  it('opens at the game of the sticker that came last, else at the game last played', () => {
    set({ stickers: ['sarpele/mere', 'livada/lada'] });
    const { unmount } = show();
    expect(page()).toBe('livada');
    expect(screen.getByText('2 abțibilduri din 108')).toBeInTheDocument();
    unmount();
    set({});
    show();
    expect(page()).toBe('zidul');
  });

  it('turns its page under a finger drawn sideways, once for a stroke, and not for one drawn down the page or a mouse (D-273)', () => {
    set({ stickers: ['livada/lada'] });
    show();
    const book = document.querySelector('[data-book]')!;
    const at = GAMES.findIndex((g) => g.id === 'livada');
    const draw = (dx: number, dy: number, pointerType = 'touch') => {
      const p = (x: number, y: number) => ({ pointerId: 1, pointerType, isPrimary: true, clientX: x, clientY: y });
      fireEvent.pointerDown(book, p(200, 200));
      for (const k of [0.3, 0.6, 1]) fireEvent.pointerMove(book, p(200 + dx * k, 200 + dy * k));
      fireEvent.pointerUp(book, p(200 + dx, 200 + dy));
    };
    draw(-20, 0); draw(-40, 60); draw(-90, 0, 'mouse');
    expect(page()).toBe('livada');
    draw(-90, 10);
    expect(page()).toBe(GAMES[at + 1]!.id);
    draw(90, 10);
    expect(page()).toBe('livada');
  });

  it('says on each empty place what it asks, and leads to it; a won one is there and leads nowhere', () => {
    set({ stickers: ['sarpele/mere'] });
    show();
    expect(screen.getByRole('button', { name: 'Pofticiosul. E în album!' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Loc gol: Prin portal\. Câștigă ultimul nivel din unitatea 2/ }));
    expect(screen.getByText('Câștigă ultimul nivel din unitatea 2, cel cu cupa.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Hai să-l iei' })).toHaveAttribute('href', expect.stringContaining('/joaca/sarpele/nivel/u1-1'));
    fireEvent.click(screen.getByRole('button', { name: 'Pofticiosul. E în album!' }));
    expect(screen.queryByRole('link', { name: 'Hai să-l iei' })).toBeNull();
  });

  it('keeps the place under the stickers as high as the highest of the four needs, so a press moves nothing below (D-276)', () => {
    const all = pageOf('sarpele');
    set({ stickers: [all[0]!.id] });
    show();
    const room = () => document.querySelector('[data-asks]')!.previousElementSibling!;
    const at = room().innerHTML;
    expect(room()).toHaveAttribute('aria-hidden', 'true');
    expect(room()).toHaveClass('invisible');
    for (const s of all) {
      expect(room().querySelector(`[data-ask="${s.ask.ro}"]`)).not.toBeNull();
      fireEvent.click(document.querySelector(`[data-sticker="${s.id}"]`)!);
      expect(room().innerHTML).toBe(at);
    }
  });

  it('says what its full pages bring the character, and nothing more once all of it came', () => {
    const page = (game: string) => pageOf(game).map((s) => s.id);
    set({ stickers: GAMES.slice(0, 4).flatMap((g) => page(g.id)) });
    // (what has just come is told first, until it was seen on the child's page)
    const { unmount } = show();
    expect(screen.getByRole('link', { name: 'Nou pentru personajul tău: Abțibilduri pe obraz' })).toHaveAttribute('href', expect.stringContaining('/jocuri/profil'));
    act(() => useAvatar.getState().tellWon(['hand/album', 'marks/stickers']));
    expect(screen.getByRole('link', { name: 'Încă 2 pagini pline și personajul tău primește: Geacă plină de abțibilduri' })).toHaveAttribute('href', expect.stringContaining('/jocuri/profil'));
    unmount();
    set({ stickers: GAMES.slice(0, 10).flatMap((g) => page(g.id)) });
    show();
    act(() => useAvatar.getState().tellWon(['clothes/stickers', 'back/stickers']));
    expect(document.querySelector('[data-brings]')).toBeNull();
  });

  it('a full page has its game’s face; it comes in the first time it is seen, and is simply there after that', () => {
    const page = (game: string) => pageOf(game).map((s) => s.id);
    let look: IntersectionObserverCallback = () => {};
    vi.stubGlobal('IntersectionObserver', class { constructor(cb: IntersectionObserverCallback) { look = cb; } observe() {} disconnect() {} });
    set({ stickers: [...page('livada').slice(0, 3), ...page('racheta')] });
    const face = () => document.querySelector('[data-reward] img');
    const { unmount } = show();
    expect(face()!.parentElement!.className).toContain('opacity-0');
    act(() => look([{ isIntersecting: true }] as IntersectionObserverEntry[], {} as IntersectionObserver));
    expect(face()!.parentElement!.className).not.toContain('opacity-0');
    expect(useHub.getState().faces).toEqual(['racheta']);
    unmount();
    show();
    expect(face()!.parentElement!.className).not.toContain('opacity-0');
    fireEvent.click(document.querySelector('[data-page="livada"]')!);
    expect(document.querySelector('[data-page="livada"]')).toHaveAttribute('aria-checked', 'true');
    vi.unstubAllGlobals();
    act(() => useHub.setState({ faces: [] }));
  });

  it('turns its pages by the keys and by the arrows, round and round', () => {
    set({ stickers: ['sarpele/mere'] });
    show('en');
    fireEvent.click(screen.getByRole('button', { name: 'The page before' }));
    expect(page()).toBe(GAMES.at(-1)!.id);
    fireEvent.click(screen.getByRole('button', { name: 'The next page' }));
    expect(page()).toBe('sarpele');
    fireEvent.keyDown(screen.getByRole('radio', { checked: true }), { key: 'ArrowRight' });
    expect(page()).toBe(GAMES[1]!.id);
    expect(screen.getByRole('radio', { checked: true })).toHaveFocus();
  });

  it('puts in what the record had already earned, by itself', () => {
    set({ games: { sarpele: { levels: {}, endlessBest: { calm: 5, classic: 5, turbo: 5 } } } });
    show();
    expect(useGamificationStore.getState().data.stickers).toEqual(['sarpele/trei']);
    expect(screen.getByText('Un abțibild din 108')).toBeInTheDocument();
  });

  it('a game’s own page shows its four and what is left of them', () => {
    set({ stickers: ['racheta/luna', 'sarpele/mere'] });
    const Card = () => <StickerCard game={GAMES.find((g) => g.id === 'racheta')!} data={useGamification((d) => d)} locale="ro" />;
    render(<MemoryRouter><Card /></MemoryRouter>);
    const card = screen.getByRole('region', { name: /Abțibilduri 1\/4/ });
    expect(within(card).getAllByRole('button', { name: /^Loc gol/ })).toHaveLength(3);
    expect(within(card).getByRole('link', { name: 'Vezi albumul' })).toHaveAttribute('href', expect.stringContaining('#album'));
  });
});
