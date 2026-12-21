import { describe, expect, it } from 'vitest';
import { NO_FILTERS, filtersOn, matches, readFilters, readSort, writeFilters, writeSort } from './Filters';
import { orderGames, statusOf, type GameProgress, type HubEntry } from './progress';

// The hub's order, favourites and filters (D-168).
const progress = (done: number, total = 10, best = 0): GameProgress => ({ done, total, stars: done * 2, maxStars: total * 3, best });
const entry = (index: number, title: string, p: GameProgress, lastPlayed = 0): HubEntry => ({ index, title, progress: p, lastPlayed });

describe('the hub order', () => {
  const list = [
    entry(0, 'Șarpele', progress(10)), // finished
    entry(1, 'Autostrada', progress(0)), // new
    entry(2, 'Racheta', progress(3), 100), // started, played a while ago
    entry(3, 'Dealuri', progress(0, 10, 40)), // started (an endless run only), never seen played
    entry(4, 'Bolidul', progress(1), 500), // started, played last
    entry(5, 'Norișor', progress(0)), // new
  ];
  const titles = (l: HubEntry[]) => l.map((e) => e.title);

  it('the status: new, in progress (a level or an endless run), finished', () => {
    expect(statusOf(progress(0))).toBe('new');
    expect(statusOf(progress(0, 10, 5))).toBe('progress');
    expect(statusOf(progress(4))).toBe('progress');
    expect(statusOf(progress(10))).toBe('done');
  });

  it('by progress: the started games, latest played first, then furthest; the new ones in the registry order; the finished last', () => {
    expect(titles(orderGames(list, 'progress', 'ro'))).toEqual(['Bolidul', 'Racheta', 'Dealuri', 'Autostrada', 'Norișor', 'Șarpele']);
  });

  it('among started games never seen played, the one the child is furthest in comes first', () => {
    const l = [entry(0, 'A', progress(2)), entry(1, 'B', progress(7)), entry(2, 'C', progress(7))];
    expect(titles(orderGames(l, 'progress', 'ro'))).toEqual(['B', 'C', 'A']);
  });

  it('A–Z reads the names in the page language (Ș after S in Romanian)', () => {
    const l = [entry(0, 'Șarpele', progress(0)), entry(1, 'Sortare', progress(0)), entry(2, 'Autostrada', progress(0)), entry(3, 'Tobe', progress(0))];
    expect(titles(orderGames(l, 'az', 'ro'))).toEqual(['Autostrada', 'Sortare', 'Șarpele', 'Tobe']);
  });

  it('newest: the latest registry entries first', () => {
    expect(titles(orderGames(list, 'newest', 'ro'))).toEqual(['Norișor', 'Bolidul', 'Dealuri', 'Racheta', 'Autostrada', 'Șarpele']);
  });

  it('never changes the list it was given', () => {
    const copy = [...list];
    orderGames(list, 'az', 'en');
    expect(list).toEqual(copy);
  });
});

describe('the hub filters', () => {
  const game = { ages: ['3-6', '7-10'] as const, domains: ['logic'] as const, modes: ['levels', 'endless'] as const, status: 'new' as const, favourite: false };

  it('the favourites key keeps only the hearted games', () => {
    expect(matches(game, { ...NO_FILTERS, favourites: true })).toBe(false);
    expect(matches({ ...game, favourite: true }, { ...NO_FILTERS, favourites: true })).toBe(true);
    expect(matches(game, NO_FILTERS)).toBe(true);
  });

  it('the badge counts the drawer only (the favourites key shows itself)', () => {
    expect(filtersOn({ ...NO_FILTERS, favourites: true })).toBe(0);
    expect(filtersOn({ ...NO_FILTERS, age: ['3-6', '7-10'], domain: ['logic', 'math'] })).toBe(4);
  });

  it('several ages at once: a game for any of them passes; none ticked means all ages', () => {
    const older = { ...game, ages: ['7-10'] as const };
    expect(matches(older, { ...NO_FILTERS, age: ['3-6'] })).toBe(false);
    expect(matches(older, { ...NO_FILTERS, age: ['3-6', '7-10'] })).toBe(true);
    expect(matches(older, NO_FILTERS)).toBe(true);
  });

  it('a link from before D-168, with one age, still reads; several ages are joined by commas', () => {
    expect(readFilters(new URLSearchParams('varsta=3-6')).age).toEqual(['3-6']);
    expect(readFilters(new URLSearchParams('varsta=7-10,3-6,99')).age).toEqual(['3-6', '7-10']);
    expect(writeFilters(new URLSearchParams(), { ...NO_FILTERS, age: ['3-6', '7-10'] }).get('varsta')).toBe('3-6,7-10');
  });

  it('the address carries the filters and the order, each leaving the other alone', () => {
    const f = { ...NO_FILTERS, age: ['7-10' as const], status: ['progress' as const], favourites: true };
    let p = writeFilters(new URLSearchParams(), f);
    p = writeSort(p, 'az');
    expect(p.toString()).toBe('varsta=7-10&stare=in-curs&favorite=1&ordine=alfabetic');
    expect(readFilters(p)).toEqual(f);
    expect(readSort(p)).toBe('az');
    // clearing the filters keeps the order; the default order is left out of the address
    expect(writeFilters(p, NO_FILTERS).toString()).toBe('ordine=alfabetic');
    expect(writeSort(p, 'progress').has('ordine')).toBe(false);
    expect(readSort(new URLSearchParams('ordine=nope'))).toBeNull();
    // the order dropped in D-168 („favourites first”) falls back to the remembered one
    expect(readSort(new URLSearchParams('ordine=favorite'))).toBeNull();
  });
});
