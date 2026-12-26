import type { Text } from '@/games/kit/types';

/**
 * The child's own meadow: what stands in it comes from the stars they have, and nothing else (nothing is stored, bought
 * or drawn by lot, and nothing ever leaves it). The day, the season and the hour change the light and the weather over
 * it, so the first picture of the day is never quite yesterday's. Only facts here; the drawing is in Meadow.tsx.
 */
export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export type Phase = 'dawn' | 'day' | 'evening' | 'night';
/** `fair` twice in five days, else drifting clouds, or one of the season's two own days (snow, a rainbow, falling leaves…). */
export type Weather = 'fair' | 'clouds' | 'first' | 'second';
/** What the calendar brings to the meadow for some days: the winter holidays' fir tree, the spring's red and white cords, Children's Day, the pumpkins, the first of December. */
export type Feast = 'fir' | 'martisor' | 'balloons' | 'pumpkins' | 'flags';
export interface Sky { season: Season; phase: Phase; weather: Weather; feast: Feast | null }
/** Each from its first day to its last, as month and day in one number (1220: 20 December). */
const FEASTS: ReadonlyArray<readonly [Feast, number, number]> = [['fir', 1220, 1231], ['fir', 101, 107], ['martisor', 301, 309], ['balloons', 530, 602], ['pumpkins', 1020, 1102], ['flags', 1130, 1202]];

const SEASONS: readonly Season[] = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
/** When the sun comes up, is up, goes down and is down, as in Romania, in whole hours by the season. */
const HOURS: Record<Season, readonly [number, number, number, number]> = { winter: [7, 9, 16, 18], spring: [6, 8, 18, 20], summer: [5, 8, 19, 21], autumn: [7, 9, 17, 19] };

/** The same all day and for everyone; the day before never has the same one. */
const WEATHER: readonly Weather[] = ['fair', 'first', 'clouds', 'second', 'fair', 'clouds', 'first', 'fair', 'second'];

/** The calendar's days, counted: what changes from one day to the next goes by it (so a change of clocks moves nothing). */
export function dayCount(now: number): number {
  const d = new Date(now);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

export function skyAt(now: number): Sky {
  const d = new Date(now);
  const [m, day, h] = [d.getMonth(), d.getDate(), d.getHours()];
  const season = SEASONS[m]!;
  const [dawn, up, down, dark] = HOURS[season];
  const phase = h < dawn || h >= dark ? 'night' : h < up ? 'dawn' : h < down ? 'day' : 'evening';
  const date = (m + 1) * 100 + day;
  return { season, phase, weather: WEATHER[dayCount(now) % WEATHER.length]!, feast: FEASTS.find(([, a, b]) => date >= a && date <= b)?.[0] ?? null };
}

/** The sky from its top to the land, by the hour and the season. */
export const SKY: Record<Phase, Record<Season, [string, string]>> = {
  dawn: { spring: ['#a9d8ff', '#ffe0d1'], summer: ['#9fd6ff', '#ffe6c4'], autumn: ['#b5cdf0', '#ffdcc0'], winter: ['#a8c4ee', '#ffd9dc'] },
  day: { spring: ['#8fd3ff', '#dff3ff'], summer: ['#6fc6ff', '#d3f0ff'], autumn: ['#9cd0f2', '#f3f1e2'], winter: ['#a6d4f7', '#eaf5fd'] },
  evening: { spring: ['#7f8fe0', '#ffc09f'], summer: ['#7c9bea', '#ffc48a'], autumn: ['#8577cf', '#ffae7a'], winter: ['#6f7fd0', '#ffb9b0'] },
  night: { spring: ['#17235a', '#3b4d92'], summer: ['#142560', '#3a5aa0'], autumn: ['#1d1f56', '#4a4488'], winter: ['#182a63', '#4a66a8'] },
};
/** The hour the picture shows: in the dark theme it is never brighter than the page, so it is evening there by day. */
export const phaseIn = (sky: Sky, dark: boolean): Phase => (!dark ? sky.phase : sky.phase === 'day' || sky.phase === 'dawn' ? 'evening' : 'night');

export type ThingId = 'flowers' | 'mushroom' | 'birdhouse' | 'pond' | 'kite' | 'bench' | 'hive' | 'well' | 'windmill' | 'house' | 'swing' | 'lights' | 'balloon' | 'apples' | 'tent' | 'bridge' | 'train' | 'treehouse' | 'carousel' | 'castle'
  // (who comes to live there, once everything stands)
  | 'squirrel' | 'hedgehog' | 'cat' | 'ducklings' | 'puppy' | 'birds' | 'owl' | 'turtle' | 'fox' | 'lamb' | 'snail' | 'rooster' | 'stork' | 'fish' | 'pony' | 'dragon';
export interface Thing { id: ThingId; stars: number; name: Text }

/**
 * What comes, in order, and at how many stars of all the games together: a new one after each of the first few runs,
 * then about one a day for a child who plays every day (measured with simulated children over two weeks: 9 to 11 after
 * the first week, 11 to 15 after the second). The castle stands after six to eight weeks of twenty minutes on five days
 * a week, and after two weeks of forty-five minutes a day; from then on somebody comes to live in the meadow every eighty
 * stars, about one a week (D-263).
 */
export const THINGS: readonly Thing[] = [
  { id: 'flowers', stars: 2, name: { ro: 'primele flori', en: 'the first flowers' } },
  { id: 'mushroom', stars: 6, name: { ro: 'o ciupercuță', en: 'a little mushroom' } },
  { id: 'birdhouse', stars: 12, name: { ro: 'o căsuță de păsări', en: 'a birdhouse' } },
  { id: 'pond', stars: 20, name: { ro: 'un iaz cu o rățușcă', en: 'a pond with a duckling' } },
  { id: 'kite', stars: 30, name: { ro: 'un zmeu', en: 'a kite' } },
  { id: 'bench', stars: 42, name: { ro: 'o băncuță', en: 'a bench' } },
  { id: 'hive', stars: 56, name: { ro: 'un stup cu albine', en: 'a beehive' } },
  { id: 'well', stars: 72, name: { ro: 'o fântână', en: 'a well' } },
  { id: 'windmill', stars: 90, name: { ro: 'o moară de vânt', en: 'a windmill' } },
  { id: 'house', stars: 110, name: { ro: 'o căsuță', en: 'a cottage' } },
  { id: 'swing', stars: 135, name: { ro: 'un leagăn', en: 'a swing' } },
  { id: 'lights', stars: 165, name: { ro: 'un șir de luminițe', en: 'a string of lights' } },
  { id: 'balloon', stars: 200, name: { ro: 'un balon mare, colorat', en: 'a hot-air balloon' } },
  { id: 'apples', stars: 240, name: { ro: 'un măr plin de mere', en: 'a tree full of apples' } },
  { id: 'tent', stars: 285, name: { ro: 'un cort', en: 'a tent' } },
  { id: 'bridge', stars: 335, name: { ro: 'un podeț', en: 'a little bridge' } },
  { id: 'train', stars: 390, name: { ro: 'un trenuleț', en: 'a little train' } },
  { id: 'treehouse', stars: 450, name: { ro: 'o casă în copac', en: 'a tree house' } },
  { id: 'carousel', stars: 520, name: { ro: 'un carusel', en: 'a carousel' } },
  { id: 'castle', stars: 600, name: { ro: 'un castel', en: 'a castle' } },
  { id: 'squirrel', stars: 680, name: { ro: 'o veveriță', en: 'a squirrel' } },
  { id: 'hedgehog', stars: 760, name: { ro: 'un arici', en: 'a hedgehog' } },
  { id: 'cat', stars: 840, name: { ro: 'o pisică pe acoperiș', en: 'a cat on the roof' } },
  { id: 'ducklings', stars: 920, name: { ro: 'trei boboci de rață', en: 'three little ducklings' } },
  { id: 'puppy', stars: 1000, name: { ro: 'un cățel', en: 'a puppy' } },
  { id: 'birds', stars: 1080, name: { ro: 'două păsărele', en: 'two little birds' } },
  { id: 'owl', stars: 1160, name: { ro: 'o bufniță', en: 'an owl' } },
  { id: 'turtle', stars: 1240, name: { ro: 'o broască țestoasă', en: 'a tortoise' } },
  { id: 'fox', stars: 1320, name: { ro: 'un pui de vulpe', en: 'a fox cub' } },
  { id: 'lamb', stars: 1400, name: { ro: 'un miel creț', en: 'a curly lamb' } },
  { id: 'snail', stars: 1480, name: { ro: 'un melc', en: 'a snail' } },
  { id: 'rooster', stars: 1560, name: { ro: 'un cocoș', en: 'a rooster' } },
  { id: 'stork', stars: 1640, name: { ro: 'o barză', en: 'a stork' } },
  { id: 'fish', stars: 1720, name: { ro: 'un pește săltăreț', en: 'a jumping fish' } },
  { id: 'pony', stars: 1800, name: { ro: 'un ponei', en: 'a pony' } },
  { id: 'dragon', stars: 1880, name: { ro: 'un pui de dragon', en: 'a baby dragon' } },
];

export interface Growth {
  have: readonly Thing[];
  /** What comes next, and how many stars more; none once everything stands. */
  next: { thing: Thing; left: number; /** The stars the one before asked for. */ from: number } | null;
  /** Flowers go on coming, quickly at first and then more slowly, as long as there is a place for one. */
  flowers: number;
}
export const MOST_FLOWERS = 34;

export function growthOf(stars: number): Growth {
  const n = THINGS.findIndex((t) => t.stars > stars);
  const have = n < 0 ? THINGS : THINGS.slice(0, n);
  const thing = THINGS[n];
  return {
    have, flowers: stars < THINGS[0]!.stars ? 0 : Math.min(MOST_FLOWERS, 3 + Math.floor(1.25 * Math.sqrt(stars))),
    next: thing ? { thing, left: thing.stars - stars, from: THINGS[n - 1]?.stars ?? 0 } : null,
  };
}
