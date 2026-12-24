import { LEAGUE_PROMOTE, LEAGUE_PROMOTION_GEMS, LEAGUE_SIZE, MATCHED_FROM, RIVAL_WEEK, RIVAL_WEEK_XP_BEFORE } from './constants';
import { intBetween, rng, shuffled } from './random';
import { addDays, dayKey, daysBetween, hourOfDay, startOfDayMs, weekStartKey, type Clock } from './time';
import type { GamificationData, LeagueResult } from './types';

export const LEAGUE_TIERS = ['bronze', 'silver', 'gold', 'sapphire', 'ruby', 'emerald', 'amethyst', 'pearl', 'obsidian', 'diamond'] as const;
export type LeagueTier = (typeof LEAGUE_TIERS)[number];
export const TOP_TIER = LEAGUE_TIERS.length - 1;

/** The invented rivals (names in strings.ts). Clearly fictional animals, never children. */
export const RIVALS = [
  { id: 'vulpita-fulger', animal: 'fox' },
  { id: 'melcul-turbo', animal: 'snail' },
  { id: 'ariciul-racheta', animal: 'hedgehog' },
  { id: 'bufnita-ninja', animal: 'owl' },
  { id: 'broscuta-saltareata', animal: 'frog' },
  { id: 'ursul-somnoros', animal: 'bear' },
  { id: 'veverita-zvapaiata', animal: 'squirrel' },
  { id: 'iepurasul-tornada', animal: 'rabbit' },
  { id: 'pinguinul-patinator', animal: 'penguin' },
  { id: 'testoasa-supersonica', animal: 'turtle' },
  { id: 'caprita-cascadoare', animal: 'goat' },
  { id: 'lupul-zambaret', animal: 'wolf' },
  { id: 'ratusca-pirat', animal: 'duck' },
  { id: 'cameleonul-curcubeu', animal: 'chameleon' },
  { id: 'soricelul-astronaut', animal: 'mouse' },
  { id: 'delfinul-dansator', animal: 'dolphin' },
  { id: 'buburuza-glont', animal: 'ladybug' },
  { id: 'leul-lenes', animal: 'lion' },
  { id: 'pisica-pixel', animal: 'cat' },
  { id: 'bursucul-busola', animal: 'badger' },
  { id: 'papagalul-poet', animal: 'parrot' },
  { id: 'crocodilul-cuminte', animal: 'crocodile' },
  { id: 'albina-zumzet', animal: 'bee' },
  { id: 'vidra-vijelie', animal: 'otter' },
] as const;
export type RivalId = (typeof RIVALS)[number]['id'];
export type RivalAnimal = (typeof RIVALS)[number]['animal'];

interface RivalPlan {
  id: RivalId;
  animal: RivalAnimal;
  /** XP at the end of the week. */
  total: number;
  /** Relative XP of each day, Monday first (0 = a rest day). */
  weights: number[];
  /** Each active day's play window, in local hours. */
  start: number;
  length: number;
}

/**
 * The child's usual week as the week `weekStart` begins, in XP; null when the four weeks before it (all that is kept
 * through the whole week) hold nothing. Only weeks that have ended count, so playing now never makes the rivals
 * stronger. Of the weeks played it is the middle one (the lower of two): one great week or one tiny week does not set it.
 */
export function usualWeek(d: GamificationData, weekStart: string): number | null {
  const weeks = [1, 2, 3, 4].map((n) => weekXp(d, addDays(weekStart, -7 * n)));
  const away = weeks.findIndex((xp) => xp > 0);
  if (away < 0) return null;
  const played = weeks.filter((xp) => xp > 0).sort((a, b) => a - b);
  return Math.max(RIVAL_WEEK.smallest, played[(played.length - 1) >> 1]! * RIVAL_WEEK.rest ** away);
}

/**
 * How the best rival of the week compares with the child's usual week. The golden ratio's steps set easier and harder
 * weeks evenly apart, so neither comes many times in a row. The calendar alone decides, never how the child is doing.
 */
function bestOfWeek(weekStart: string): number {
  const step = (((daysBetween('2026-01-05', weekStart) / 7) * 0.6180339887) % 1 + 1) % 1;
  return RIVAL_WEEK.best[0] + (RIVAL_WEEK.best[1] - RIVAL_WEEK.best[0]) * step;
}

/**
 * The week's rivals: 14, set for the whole week by its date, the tier and the child's usual week. The tier picks who
 * comes, not how strong they are.
 */
export function rivalsFor(weekStart: string, tier: number, usual: number | null): RivalPlan[] {
  const picked = shuffled(RIVALS, rng(`league:${weekStart}:${tier}`)).slice(0, LEAGUE_SIZE - 1);
  const best = (usual ?? RIVAL_WEEK.newcomer) * bestOfWeek(weekStart);
  const before = RIVAL_WEEK_XP_BEFORE;
  return picked.map(({ id, animal }, i) => {
    const r = rng(`rival:${weekStart}:${tier}:${id}`);
    const total = Math.round(weekStart < MATCHED_FROM
      ? (before.min + (before.max - before.min) * r() ** 1.2) * before.tierFactor ** tier
      : best * (RIVAL_WEEK.least + ((1 - RIVAL_WEEK.least) * (i + r())) / picked.length));
    const weights = Array.from({ length: 7 }, () => (r() < 0.72 ? 0.3 + r() : 0));
    if (!weights.some((w) => w > 0)) weights[intBetween(r, 0, 6)] = 1;
    return { id, animal, total, weights, start: intBetween(r, 7, 16), length: intBetween(r, 1, 5) };
  });
}

/** A rival's XP so far: it grows within each active day's window, so ranks shift during the week. */
export function rivalXpAt(p: RivalPlan, weekStart: string, now: Clock): number {
  const day = daysBetween(weekStart, dayKey(now));
  if (day < 0) return 0;
  if (day >= 7) return p.total;
  const sum = p.weights.reduce((a, b) => a + b, 0);
  const before = p.weights.slice(0, day).reduce((a, b) => a + b, 0);
  const frac = Math.max(0, Math.min(1, (hourOfDay(now) - p.start) / p.length));
  return Math.floor((p.total * (before + p.weights[day]! * frac)) / sum);
}

/** The player's XP in the week starting `weekStart`. */
export function weekXp(d: GamificationData, weekStart: string): number {
  let xp = 0;
  for (let i = 0; i < 7; i++) xp += d.xp.byDay[addDays(weekStart, i)] ?? 0;
  return xp;
}

/** The first places move up a tier; nobody moves down. */
export type LeagueZone = 'promote' | 'safe';

export interface LeagueRow {
  id: 'player' | RivalId;
  animal: RivalAnimal | null;
  xp: number;
  rank: number;
  zone: LeagueZone;
  isPlayer: boolean;
}

export const zoneOf = (rank: number, tier: number): LeagueZone =>
  rank <= LEAGUE_PROMOTE && tier < TOP_TIER ? 'promote' : 'safe';

/** The table of a week, best first; the player wins ties. */
export function standings(d: GamificationData, weekStart: string, now: Clock): LeagueRow[] {
  const { tier } = d.league;
  const rows = [
    { id: 'player' as const, animal: null, xp: weekXp(d, weekStart), isPlayer: true },
    ...rivalsFor(weekStart, tier, usualWeek(d, weekStart)).map((p) => ({ id: p.id, animal: p.animal, xp: rivalXpAt(p, weekStart, now), isPlayer: false })),
  ];
  rows.sort((a, b) => b.xp - a.xp || Number(b.isPlayer) - Number(a.isPlayer) || a.id.localeCompare(b.id));
  return rows.map((r, i) => ({ ...r, rank: i + 1, zone: zoneOf(i + 1, tier) }));
}

export const playerRank = (rows: LeagueRow[]): number => rows.find((r) => r.isPlayer)!.rank;

type League = GamificationData['league'];

/**
 * Closes the stored week when a new one has started: the top 5 go up a tier, the others stay (all of them in Diamond,
 * the last). Nobody goes down. A week in which the player earned no XP is not ranked (they had not joined it). Weeks skipped entirely
 * are not ranked either. Returns the result to show once.
 */
export function rolloverLeague(d: GamificationData, now: Clock): { league: League; result: LeagueResult | null } {
  const current = weekStartKey(now);
  const l = d.league;
  if (l.weekStart === current) return { league: l, result: null };
  if (l.weekStart === null || daysBetween(l.weekStart, current) < 0) return { league: { ...l, weekStart: current }, result: null };
  const xp = weekXp(d, l.weekStart);
  if (xp <= 0) return { league: { ...l, weekStart: current }, result: null };
  const rank = playerRank(standings(d, l.weekStart, startOfDayMs(addDays(l.weekStart, 7))));
  return close(l, current, rank, xp);
}

function close(l: League, current: string, rank: number, xp: number): { league: League; result: LeagueResult } {
  const up = zoneOf(rank, l.tier) === 'promote';
  const toTier = up ? l.tier + 1 : l.tier;
  const result: LeagueResult = {
    weekStart: l.weekStart!, rank, xp, fromTier: l.tier, toTier,
    outcome: up ? 'promoted' : 'stayed',
    gems: up ? LEAGUE_PROMOTION_GEMS : 0,
  };
  return { league: { weekStart: current, tier: toTier, pending: result }, result };
}
