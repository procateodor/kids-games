import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyAvatar, useAvatar } from '@/avatar/store';
import { openCloset, type Closet } from '@/avatar/useCloset';
import { dailyQuests, emptyData, useGamificationStore } from '@/platform/gamification';
import { Dressing } from './Dressing';
import { MyWish } from './ProfileCard';

let closet: Closet;
beforeAll(async () => { closet = await openCloset(); });
beforeEach(() => { localStorage.clear(); useAvatar.setState(emptyAvatar); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); act(() => useGamificationStore.getState().reset()); });

function Page() {
  const data = useGamificationStore((s) => s.data);
  return <Dressing closet={closet} data={data} locale="ro" still titleId="t" />;
}
const show = (record: Partial<ReturnType<typeof emptyData>> = {}) => {
  act(() => useGamificationStore.setState({ data: { ...emptyData(), ...record } }));
  return render(<MemoryRouter><Page /></MemoryRouter>);
};
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const open = (name: string | RegExp) => fireEvent.click(screen.getByRole('tab', { name }));
const choose = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));
const worn = (drawer: 'hat' | 'kind' | 'clothes') => useAvatar.getState().look?.pieces[drawer];
const gems = () => useGamificationStore.getState().data.gems;

describe('dressing up', () => {
  it('keeps each choice at once, steps back and forward, and leaves the device alone until something is chosen', () => {
    show();
    expect(useAvatar.getState().look).toBeNull();
    expect(screen.getByRole('button', { name: 'Cum era înainte' })).toHaveAttribute('aria-disabled', 'true');
    open('Pălării');
    choose('Șapcă');
    expect(worn('hat')).toBe('cap');
    expect(JSON.parse(localStorage.getItem('poiana.avatar.v1')!)).toMatchObject({ state: { look: { pieces: { hat: 'cap' } } } });
    tap('Cum era înainte');
    expect(worn('hat')).toBe('none');
    tap('Înapoi la ce ai schimbat');
    expect(worn('hat')).toBe('cap');
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(worn('hat')).toBe('none');
  });

  it('a change does the day’s quest that asks for one; the look worn already does not', () => {
    const day = Array.from({ length: 13 }, (_, i) => `2027-03-${String(i + 1).padStart(2, '0')}`).find((d) => dailyQuests(d).some((q) => q.kind === 'dress'))!;
    vi.useFakeTimers({ now: new Date(`${day}T12:00`), toFake: ['Date'] });
    const done = () => useGamificationStore.getState().data.quests.progress['dress-1'] ?? 0;
    show();
    open('Pălării');
    choose('Fără pălărie');
    expect(done()).toBe(0);
    choose('Șapcă');
    expect(done()).toBe(1);
  });

  it('a child has no key that takes the clothes off; an animal has', () => {
    show();
    open('Haine');
    expect(screen.getByRole('radio', { name: 'Fără haine' })).toBeInTheDocument();
    choose('Fără haine');
    open('Cine sunt');
    choose('Copil');
    expect(worn('clothes')).toBe('shirt');
    open('Haine');
    expect(screen.queryByRole('radio', { name: 'Fără haine' })).toBeNull();
  });

  it('„Surprinde-mă” only mixes what is the child’s', () => {
    show();
    const free = new Set(Object.entries(closet.WARDROBE.drawers).flatMap(([d, all]) => all.filter((p) => !p.need).map((p) => `${d}/${p.id}`)));
    for (let i = 0; i < 12; i++) {
      tap('Surprinde-mă');
      const pieces = Object.entries(useAvatar.getState().look!.pieces).map(([d, id]) => `${d}/${id}`);
      expect(pieces.filter((k) => !free.has(k) && !k.endsWith('/none'))).toEqual([]);
    }
  });

  it('turns the name, both words agreeing', () => {
    show();
    open('Nume');
    const [noun, word] = screen.getAllByRole('button', { name: /Alt nume/ });
    fireEvent.click(noun!); fireEvent.click(word!);
    const name = useAvatar.getState().name!;
    expect(name).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^\S+ .+$/);
  });
});

describe('what is won by playing', () => {
  it('a piece for the album’s full pages says so and leads to the album; the pages there, it is the child’s', () => {
    const { unmount } = show({ stickers: ['a/1', 'a/2', 'a/3'] });
    open('În mână');
    fireEvent.click(screen.getByRole('button', { name: /^Album cu abțibilduri\. 1 pagină plină în album\. Ai 0 din 1/ }));
    expect(within(screen.getByRole('dialog', { name: 'Album cu abțibilduri' })).getByRole('link', { name: 'Vezi albumul' })).toHaveAttribute('href', expect.stringContaining('#album'));
    unmount();
    useAvatar.setState({ look: closet.WARDROBE.first });
    show({ stickers: ['a/1', 'a/2', 'a/3', 'a/4'] });
    expect(screen.getByText('Bravo! Ai câștigat: Album cu abțibilduri')).toBeInTheDocument();
    tap('Album cu abțibilduri');
    expect(useAvatar.getState().look?.pieces.hand).toBe('album');
  });

  it('says its way and leads there; once won it is told once and is the child’s', () => {
    const { unmount } = show();
    open('Pălării');
    fireEvent.click(screen.getByRole('button', { name: /Cască de astronaut.*9 stele la Racheta/ }));
    const way = screen.getByRole('dialog', { name: 'Cască de astronaut' });
    expect(within(way).getByRole('link', { name: /Racheta/ })).toHaveAttribute('href', expect.stringContaining('/jocuri/racheta'));
    expect(worn('hat')).toBeUndefined();
    unmount();

    useAvatar.setState({ look: closet.WARDROBE.first });
    const levels = Object.fromEntries([1, 2, 3].map((i) => [`l${i}`, { stars: 3 as const, bestScore: 1, completed: true, plays: 1 }]));
    const second = show({ games: { racheta: { levels, endlessBest: {} } } });
    expect(screen.getByRole('tab', { name: /Nou/ })).toHaveAttribute('aria-selected', 'true');
    tap('Cască de astronaut');
    expect(worn('hat')).toBe(closet.WARDROBE.drawers.hat.find((p) => p.name.ro === 'Cască de astronaut')!.id);
    second.unmount();
    render(<MemoryRouter><Page /></MemoryRouter>);
    expect(screen.queryByRole('tab', { name: /Nou/ })).toBeNull();
  });
});

it('what was won is told once also when the page’s effects run twice', () => {
  useAvatar.setState({ look: closet.WARDROBE.first });
  const levels = Object.fromEntries([1, 2, 3].map((i) => [`l${i}`, { stars: 3 as const, bestScore: 1, completed: true, plays: 1 }]));
  act(() => useGamificationStore.setState({ data: { ...emptyData(), games: { racheta: { levels, endlessBest: {} } } } }));
  render(<StrictMode><MemoryRouter><Page /></MemoryRouter></StrictMode>);
  expect(screen.getAllByRole('button', { name: 'Cască de astronaut' })).toHaveLength(1);
});

describe('what is bought with gems', () => {
  const KEY = /^Pălărie de hrib\. 100 de pietre prețioase$/;

  it('is tried on for free, bought by a second, calm tap, and paid once', () => {
    vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] });
    show({ gems: 130 });
    open('Pălării');
    fireEvent.click(screen.getByRole('button', { name: KEY }));
    expect([gems(), useAvatar.getState().look]).toEqual([130, null]);
    tap('Cumpără cu 100 de pietre prețioase');
    tap('Atinge iar ca să cumperi'); // (a double tap)
    expect(gems()).toBe(130);
    act(() => vi.advanceTimersByTime(700));
    const key = screen.getByRole('button', { name: 'Atinge iar ca să cumperi' });
    fireEvent.click(key); fireEvent.click(key);
    expect([gems(), worn('hat')]).toEqual([30, 'mushroom']);
    expect(screen.getByRole('radio', { name: 'Pălărie de hrib' })).toBeChecked();
    expect(screen.getByText(/Ai cumpărat: Pălărie de hrib.*30 de pietre/)).toBeInTheDocument();
  });

  it('a finger that goes on tapping never buys', () => {
    vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] });
    show({ gems: 130 });
    open('Pălării');
    fireEvent.click(screen.getByRole('button', { name: KEY }));
    tap('Cumpără cu 100 de pietre prețioase');
    for (let i = 0; i < 60; i++) {
      act(() => vi.advanceTimersByTime(140));
      tap('Atinge iar ca să cumperi');
    }
    expect([gems(), useAvatar.getState().look]).toEqual([130, null]);
    act(() => vi.advanceTimersByTime(700));
    tap('Atinge iar ca să cumperi');
    expect([gems(), worn('hat')]).toEqual([30, 'mushroom']);
  });

  it('the question goes away by itself, and taking it off leaves everything as it was', () => {
    vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] });
    show({ gems: 130 });
    open('Pălării');
    fireEvent.click(screen.getByRole('button', { name: KEY }));
    tap('Cumpără cu 100 de pietre prețioase');
    act(() => vi.advanceTimersByTime(5100));
    expect(screen.queryByRole('button', { name: 'Atinge iar ca să cumperi' })).toBeNull();
    tap('Dă jos');
    expect(screen.queryByRole('button', { name: /Cumpără/ })).toBeNull();
    expect([gems(), useAvatar.getState().look]).toEqual([130, null]);
  });

  it('by keyboard the focus goes along: to the way back beside the price, then to the piece again', async () => {
    show({ gems: 130 });
    open('Pălării');
    fireEvent.click(screen.getByRole('button', { name: KEY }), { detail: 0 });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Dă jos' })).toHaveFocus());
    tap('Dă jos');
    await waitFor(() => expect(screen.getByRole('button', { name: KEY })).toHaveFocus());
  });

  it('short of gems, says kindly how many are missing', () => {
    show({ gems: 60 });
    open('Pălării');
    fireEvent.click(screen.getByRole('button', { name: KEY }));
    expect(screen.getByText('Îți mai trebuie 40 de pietre prețioase')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Îți mai trebuie 40/ }));
    expect([gems(), useAvatar.getState().look]).toEqual([60, null]);
  });

  it('that cannot be kept is said, and not paid', () => {
    vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] });
    show({ gems: 130 });
    open('Pălării');
    fireEvent.click(screen.getByRole('button', { name: KEY }));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    tap('Cumpără cu 100 de pietre prețioase');
    act(() => vi.advanceTimersByTime(700));
    tap('Atinge iar ca să cumperi');
    expect(screen.getByText('Nu s-a putut păstra. Nu ai plătit nimic.')).toBeInTheDocument();
    expect(gems()).toBe(130);
    // the next try asks again, in words
    act(() => vi.advanceTimersByTime(700));
    tap('Cumpără cu 100 de pietre prețioase');
    expect(screen.getByText('Atinge iar ca să cumperi')).toBeInTheDocument();
  });
});

describe('a long wish', () => {
  const KEY = /^Balaur cu trei capete\. 1\.350 de pietre prețioase\. Ai /;
  const shown = vi.fn();
  const showWish = (n: number) => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), gems: n } }));
    const Whole = () => { const data = useGamificationStore((s) => s.data); return <><Page /><MyWish closet={closet} data={data} locale="ro" onShow={shown} /></>; };
    render(<MemoryRouter><Whole /></MemoryRouter>);
    open('Prieteni');
  };

  it('stands last in its drawer, says its price and how much of it is there, and no other piece does', () => {
    showWish(340);
    expect(screen.getByRole('button', { name: KEY })).toHaveAccessibleName(/Ai 340 din 1\.350$/);
    expect([...document.querySelectorAll('#drawer button')].at(-1)).toHaveAttribute('data-gems', 'balaur');
    expect(document.querySelectorAll('#drawer [role="progressbar"]')).toHaveLength(1);
  });

  it('is tried on, marked as the one saved for, seen on the page and put aside again; nothing is paid', () => {
    showWish(340);
    fireEvent.click(screen.getByRole('button', { name: KEY }));
    tap('Strâng pentru asta');
    expect(useAvatar.getState().wish).toBe('pal/balaur');
    expect(screen.getByRole('button', { name: 'Strâng pentru asta' })).toHaveAttribute('aria-pressed', 'true');
    const card = within(screen.getByRole('region', { name: 'Dorința mea' }));
    fireEvent.click(card.getByRole('button', { name: /Balaur/ }));
    expect(shown).toHaveBeenCalledWith('pal/balaur');
    fireEvent.click(card.getByRole('button', { name: 'Nu mai strâng pentru asta' }));
    expect([useAvatar.getState().wish, gems(), useAvatar.getState().look]).toEqual([null, 340, null]);
    expect(screen.queryByRole('region', { name: 'Dorința mea' })).toBeNull();
  });

  it('comes true by two calm taps, is paid once, told once, and leaves the page’s card', () => {
    vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] });
    act(() => useAvatar.setState({ wish: 'pal/balaur' }));
    showWish(1400);
    fireEvent.click(screen.getByRole('button', { name: KEY }));
    tap('Cumpără cu 1.350 de pietre prețioase');
    act(() => vi.advanceTimersByTime(700));
    const key = screen.getByRole('button', { name: 'Atinge iar ca să cumperi' });
    fireEvent.click(key); fireEvent.click(key);
    expect([gems(), useAvatar.getState().look?.pieces.pal, useAvatar.getState().won]).toEqual([50, 'balaur', ['pal/balaur']]);
    expect(screen.getByText('Dorință împlinită!')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Dorința mea' })).toBeNull();
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByText('Dorință împlinită!')).toBeNull();
  });
});

it('a wish asked for from its card is tried on, in its own drawer', () => {
  act(() => useGamificationStore.setState({ data: { ...emptyData(), gems: 10 } }));
  render(<MemoryRouter><Dressing closet={closet} data={{ ...emptyData(), gems: 10 }} locale="en" still titleId="t" show={{ key: 'hat/carousel' }} /></MemoryRouter>);
  expect(screen.getByRole('tab', { name: 'Hats' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByText(/Trying on: Merry-go-round hat/)).toBeInTheDocument();
  expect(useAvatar.getState().look).toBeNull();
});
