import type { Family, GrumpId, HeroId, Op, Role, SpecialKind, TeamConfig } from './types';

/**
 * The tables of Heroes of the Meadow (D-197): the roles, the twenty heroes with their specials, the Grumps, the twelve
 * bosses with the pattern each one repeats, the gear, the talents and the prices. Plain numbers; the rest of the engine
 * is built from them.
 */

export const ROLES: readonly Role[] = ['guard', 'cheer', 'toss', 'help', 'trick'];
export const FAMILY_COUNT = 4;
/** The most heroes on the grid. */
export const TEAM_SIZE = 5;
/** The family a family cheers a quarter better: the meadow the pond, the pond the forest, the forest the sky, the sky the meadow. */
export const cheersBest = (f: Family): Family => ((f + 1) % FAMILY_COUNT) as Family;

/** What a role starts from: pep, the strength of a move, the steps between two moves, the reach and the pace across the field (a second). */
export const ROLE_BASE: Record<Role, { pep: number; pow: number; pace: number; range: number; speed: number }> = {
  guard: { pep: 300, pow: 11, pace: 66, range: 1, speed: 1.7 },
  cheer: { pep: 190, pow: 23, pace: 60, range: 1, speed: 2.1 },
  toss: { pep: 135, pow: 13, pace: 78, range: 5.2, speed: 1.4 },
  help: { pep: 145, pow: 12, pace: 84, range: 5.6, speed: 1.4 },
  trick: { pep: 150, pow: 13, pace: 72, range: 4.6, speed: 1.5 },
};

export interface HeroDef {
  role: Role;
  fam: Family;
  /** Its own share of the role's pep and strength. */
  pep: number;
  pow: number;
  /** The team level that opens its trait. */
  traitAt: number;
  kind: SpecialKind;
  special: readonly Op[];
}

const h = (role: Role, fam: Family, pep: number, pow: number, traitAt: number, kind: SpecialKind, special: readonly Op[]): HeroDef => ({ role, fam, pep, pow, traitAt, kind, special });

/** The twenty heroes: one for each family and role. The first three start the journey; the others join along it. */
export const HEROES: Record<HeroId, HeroDef> = {
  tup: h('cheer', 0, 1, 1, 3, 'cheer', [['hit', 'tgt', 2.2], ['hit', 'area', 1.1]]),
  martinel: h('guard', 2, 1.05, 1, 3, 'shield', [['shield', 'team', 0.16, 6], ['hit', 'area', 1.4]]),
  ilinca: h('help', 0, 1, 1, 3, 'restore', [['heal', 'team', 3.2], ['clean', 'team', 0]]),
  zuzu: h('toss', 0, 1, 1, 4, 'cheer', [['hit', 'all', 1.25], ['slow', 'all', 0, 2.5]]),
  oac: h('cheer', 1, 1.05, 0.97, 4, 'cheer', [['hit', 'tgt', 2.4], ['hit', 'area', 0.9], ['push', 'area', 1.4], ['slow', 'area', 0, 2]]),
  ghimpi: h('guard', 0, 1, 1.05, 5, 'shield', [['shield', 'self', 0.4, 7], ['hit', 'area', 1.6]]),
  mimi: h('help', 3, 0.95, 1.05, 5, 'restore', [['heal', 'team', 2.4], ['boost', 'team', 0, 6]]),
  roni: h('toss', 2, 1, 1.05, 5, 'cheer', [['hit', 'far', 2.2], ['hit', 'all', 0.8]]),
  tibi: h('trick', 0, 1, 1, 6, 'trick', [['pull', 'far', 0], ['daze', 'far', 0, 3], ['hit', 'far', 1.8]]),
  lulu: h('toss', 1, 1, 1, 6, 'cheer', [['hit', 'r3', 1.1], ['hit', 'r3', 1.1]]),
  ula: h('trick', 2, 1, 1, 7, 'trick', [['daze', 'big', 0, 4.5], ['mark', 'big', 0, 6], ['hit', 'big', 1.2]]),
  nori: h('guard', 3, 1.1, 0.9, 7, 'shield', [['shield', 'team', 0.14, 7], ['clean', 'team', 0]]),
  sori: h('toss', 3, 0.95, 1.1, 8, 'cheer', [['hit', 'all', 1.7]]),
  libi: h('trick', 1, 0.95, 1, 4, 'trick', [['daze', 'all', 0, 2.4], ['hit', 'all', 0.5]]),
  testi: h('guard', 1, 1.15, 0.9, 4, 'shield', [['shield', 'low2', 0.3, 7], ['shield', 'self', 0.3, 7]]),
  cioc: h('cheer', 2, 0.95, 1.05, 4, 'cheer', [['hit', 'big', 4.2]]),
  bubu: h('help', 1, 1.05, 0.95, 5, 'restore', [['haste', 'team', 0, 6], ['heal', 'team', 2]]),
  rica: h('cheer', 3, 0.9, 1.1, 5, 'cheer', [['hit', 'lane', 2.3], ['hit', 'tgt', 1]]),
  pufi: h('help', 2, 1, 1, 6, 'restore', [['wake', 'down', 0.4], ['heal', 'low', 5], ['shield', 'low', 0.2, 6]]),
  lici: h('trick', 3, 0.95, 1, 6, 'trick', [['spark', 'team', 25], ['daze', 'near3', 0, 2.2]]),
};
export const HERO_IDS = Object.keys(HEROES) as HeroId[];
export const isHero = (id: unknown): id is HeroId => typeof id === 'string' && Object.hasOwn(HEROES, id);

/** The columns a role likes to stand in, the best first (0 the back, 2 the front), and the first free cell for a hero there (-1: none). */
const COLUMNS: Record<Role, readonly number[]> = { guard: [2, 1, 0], cheer: [2, 1, 0], trick: [1, 0, 2], toss: [0, 1, 2], help: [0, 1, 2] };
export function freeCell(grid: readonly string[], id: HeroId): number {
  for (const col of COLUMNS[HEROES[id].role]) for (const lane of [1, 0, 2]) if (!grid[lane * 3 + col]) return lane * 3 + col;
  return -1;
}

/** Who starts, who joins after each land's boss (the first ten lands), and the seven the camp offers three at a time. */
export const STARTERS: readonly HeroId[] = ['tup', 'martinel', 'ilinca'];
export const JOINS: readonly HeroId[] = ['zuzu', 'oac', 'ghimpi', 'mimi', 'roni', 'tibi', 'lulu', 'ula', 'nori', 'sori'];
export const POOL: readonly HeroId[] = ['libi', 'testi', 'cioc', 'bubu', 'rica', 'pufi', 'lici'];
/** The stars between two choices of a hero. */
export const STARS_PER_CHOICE = 12;

export interface GrumpDef { fam: Family; hp: number; pow: number; pace: number; range: number; speed: number }
const g = (fam: Family, hp: number, pow: number, pace: number, range: number, speed: number): GrumpDef => ({ fam, hp, pow, pace, range, speed });

/**
 * The Grumps, each with one habit (engine/game.ts): the Puffer shields its neighbours, the Sprinter runs to the back
 * row, the Rain Cloud slows, the Mirror copies the last special, and so on. `mini` is half of a Twin; `boss` takes its
 * numbers from `BOSSES`.
 */
export const GRUMPS: Record<GrumpId, GrumpDef> = {
  mof: g(0, 520, 5.9, 72, 1, 1.5),
  plici: g(1, 350, 4.6, 80, 4.6, 1.2),
  puf: g(0, 460, 3.8, 84, 1, 1.2),
  iute: g(2, 370, 5.5, 62, 1, 3.2),
  ploaie: g(1, 370, 3.8, 84, 4.6, 1.1),
  oglinda: g(2, 420, 4.6, 80, 4.2, 1.2),
  ghem: g(0, 910, 5, 90, 1, 1),
  tuna: g(3, 490, 5.5, 78, 1, 1.4),
  ceata: g(2, 380, 3.8, 84, 4.6, 1.1),
  bocet: g(1, 380, 4.2, 90, 5, 1.1),
  gheata: g(3, 460, 5, 76, 1, 1.5),
  vartej: g(1, 470, 5, 76, 1, 1.7),
  umbra: g(2, 420, 6.3, 70, 1, 1.8),
  geaman: g(0, 520, 5, 74, 1, 1.5),
  ecou: g(3, 440, 5, 78, 1, 1.5),
  stea: g(3, 380, 4.2, 80, 4.6, 1.2),
  mini: g(0, 190, 2.9, 66, 1, 1.9),
  boss: g(0, 2620, 8, 84, 1.3, 0.9),
};
/** The sixteen kinds a stage may hold, in the order the lands bring them. */
export const GRUMP_IDS: readonly GrumpId[] = ['mof', 'plici', 'puf', 'iute', 'ploaie', 'ghem', 'oglinda', 'tuna', 'ceata', 'bocet', 'gheata', 'vartej', 'umbra', 'geaman', 'ecou', 'stea'];
/** The kinds that stand at the back (they reach across the field). */
export const BACK_KINDS: readonly GrumpId[] = ['plici', 'ploaie', 'oglinda', 'ceata', 'bocet', 'stea', 'puf'];

export interface BossDef {
  fam: Family;
  hp: number;
  pow: number;
  /** What it does, one after another, each after a tell of `tell` steps; `every` steps from one to the next. */
  patterns: ReadonlyArray<readonly Op[]>;
  tell: number;
  every: number;
  /** It copies every special, as the Mirror does. */
  mirror?: boolean;
  /** Its shield bursts into a big sulk if it is still whole when its time is up. */
  curl?: boolean;
}

/** The twelve bosses. A boss that is dazzled while it tells loses the move: that is the pattern to learn with tricksters. */
export const BOSSES: readonly BossDef[] = [
  { fam: 0, hp: 1, pow: 1, tell: 90, every: 540, patterns: [[['hit', 'all', 1.3]]] },
  { fam: 1, hp: 1.05, pow: 1, tell: 84, every: 540, patterns: [[['push', 'all', 1.6], ['slow', 'all', 0, 3], ['hit', 'all', 0.6]]] },
  { fam: 2, hp: 1, pow: 1, tell: 70, every: 600, patterns: [[['call', 'self', 2]]] },
  { fam: 0, hp: 1.1, pow: 1, tell: 84, every: 480, patterns: [[['daze', 'full', 0, 3.5], ['drain', 'all', 20]]] },
  { fam: 2, hp: 1.1, pow: 1.05, tell: 60, every: 600, curl: true, patterns: [[['shield', 'self', 0.2, 5]]] },
  { fam: 0, hp: 1.15, pow: 1, tell: 84, every: 540, patterns: [[['gloom', 'all', 0, 5], ['hit', 'all', 0.6]]] },
  { fam: 1, hp: 1.15, pow: 1.05, tell: 84, every: 480, patterns: [[['pull', 'far', 0], ['hit', 'far', 1.7]]] },
  { fam: 2, hp: 1.2, pow: 1.05, tell: 72, every: 480, patterns: [[['hit', 'r3', 0.8], ['hit', 'r3', 0.8]]] },
  { fam: 0, hp: 1.2, pow: 1.05, tell: 90, every: 600, mirror: true, patterns: [[['hit', 'all', 1]]] },
  { fam: 3, hp: 1.25, pow: 1.05, tell: 210, every: 660, patterns: [[['hit', 'all', 2.2]]] },
  { fam: 3, hp: 1.25, pow: 1.1, tell: 84, every: 480, patterns: [[['daze', 'big', 0, 4], ['heal', 'self', 6]]] },
  { fam: 3, hp: 1.4, pow: 1.1, tell: 110, every: 480, patterns: [[['push', 'all', 1.6], ['slow', 'all', 0, 3]], [['call', 'self', 2]], [['hit', 'all', 1.8]]] },
];

/**
 * The good moments (D-197): when to release a special is the player's skill.
 *
 * A boss tells its move for at least `TELL_MIN` steps. From the second land on, one of a stage's ordinary Grumps (the
 * one with the most sulk left) puffs up too, `BIG_TELL` steps before its big move (a second time, later, from the
 * seventh land). A special released while a Grump tells is well caught: a shield halves the move, a dazzle stops it
 * and leaves the Grump open for a while; a restore within `AFTER_STEPS` of a move that landed gives half as much
 * again. Whatever is caught thrills the team (`THRILL` spark for everyone else). The portrait's hint shows once a
 * moment is `HINT_AFTER` steps old: whoever watches the field is there before it. A special released into nothing
 * does half (`WASTED_K`). The auto switch never catches a moment.
 *
 * A told move carries a huff, counted in plain sulks of a middling Grump of the stage (a nimble hero of a team as
 * strong as the stage asks has the pep for about ten). A plain big move is `HUFF_BIG` of them at everyone. A great
 * one (a third of the stages from the third land on, levels.ts) is `HUFF_GREAT`: most of it at the one hero with the
 * least pep, who sits down unless the move was caught or the team is clearly stronger than the stage asks, the rest
 * at everyone; and if no shield went up the Grumps take heart (`HEART` more sulk each). A boss's told move carries
 * `HUFF_BOSS` and `HEART_BOSS` the same way, on top of what the boss does by its habit.
 */
export const TELL_MIN = 120;
export const BIG_TELL = 150;
export const AFTER_STEPS = 240;
export const HINT_AFTER = 60;
export const OPEN_STEPS = 300;
export const OPEN_K = 1.2;
export const AFTER_K = 1.5;
export const WASTED_K = 0.5;
export const THRILL = 12;
export const HUFF_BIG = 2.5;
export const HUFF_GREAT = 18;
export const HUFF_BOSS = 10;
export const HEART = 0.37;
export const HEART_BOSS = 0.08;
/** The plain sulk of a middling Grump, which a huff is counted in. */
export const MIDDLING = 5;
/** What a kind's big move does besides its huff: a rain that slows, a mist, a frost about to land. */
const BIG_MOVES: Partial<Record<GrumpId, readonly Op[]>> = {
  ploaie: [['slow', 'all', 0, 3.5]],
  ceata: [['gloom', 'all', 0, 6]],
  stea: [['drain', 'all', 35]],
  gheata: [['daze', 'near3', 0, 2.5]],
  vartej: [['push', 'all', 1.8]],
};
const NO_OPS: readonly Op[] = [];
export const bigMove = (kind: GrumpId): readonly Op[] => BIG_MOVES[kind] ?? NO_OPS;
export const HUFF: readonly Op[] = [['huff', 'all', 1]];
/** (the one with the least pep first: the huff at everyone then finds it sitting, and nobody else gets its share) */
export const GREAT_HUFF: readonly Op[] = [['huff', 'weak', 0.8], ['huff', 'all', 0.25]];
export const TAKE_HEART: readonly Op[] = [['regain', 'team', 1]];

/* ---------------- growth ---------------- */

export const MAX_LEVEL = 60;
export const MAX_STARS = 5;
export const MAX_TIER = 5;
/** What one more team level, star of friendship or tier of gear adds to a hero's pep and strength. */
export const PER_LEVEL = 0.1;
export const PER_STAR = 0.1;
export const PER_TIER = 0.08;
/** The coins the next team level costs (from level `level`). */
export const levelPrice = (level: number): number => Math.round((30 + 14 * level + 1.1 * level * level) / 5) * 5;
/** The coins each tier of a role's gear costs. */
export const GEAR_PRICES: readonly number[] = [120, 320, 700, 1400, 2600];
/** The badges each further star of friendship asks. */
export const STAR_BADGES: readonly number[] = [1, 2, 3, 3];

/** The twelve talents: three branches of four, each one after the one before it; paid with sparkles (one for each new star). */
export const TALENT_COUNT = 12;
export const TALENT_PRICES: readonly number[] = [4, 12, 24, 40];
export const talentTier = (i: number): number => i % 4;
export const T = { pep: 0, restore: 1, shield: 2, wind: 3, pow: 4, edge: 5, pace: 6, pow2: 7, start: 8, fill: 9, special: 10, keep: 11 } as const;

/** A hero's numbers for a run, from the team's level, the hero's stars, the gear of its role and the talents. */
export function heroStats(id: HeroId, stars: number, team: Pick<TeamConfig, 'level' | 'gear' | 'talents'>): { max: number; pow: number; pace: number; range: number; speed: number } {
  const d = HEROES[id];
  const base = ROLE_BASE[d.role];
  const grow = (1 + PER_LEVEL * (team.level - 1)) * (1 + PER_STAR * (stars - 1)) * (1 + PER_TIER * (team.gear[ROLES.indexOf(d.role)] ?? 0));
  const t = team.talents;
  return {
    max: Math.round(base.pep * d.pep * grow * (t[T.pep] ? 1.08 : 1)),
    pow: base.pow * d.pow * grow * (t[T.pow] ? 1.06 : 1) * (t[T.pow2] ? 1.1 : 1),
    pace: Math.round(base.pace * (t[T.pace] ? 0.92 : 1)),
    range: base.range,
    speed: base.speed,
  };
}

/** Someone's power in one number: how much pep or sulk it has and how fast it wears the other side's down. */
export const powerOf = (max: number, pow: number, pace: number): number => Math.sqrt((max * pow * 60) / pace);
export function heroPower(id: HeroId, stars: number, team: Pick<TeamConfig, 'level' | 'gear' | 'talents'>): number {
  const s = heroStats(id, stars, team);
  return powerOf(s.max, s.pow, s.pace);
}
/** The power of the five strongest heroes of a roster (or of those named): the number the start panel shows. */
export function teamPower(team: TeamConfig, ids?: readonly (HeroId | '')[]): number {
  const all = team.roster.filter((r) => !ids || ids.includes(r.id)).map((r) => heroPower(r.id, r.stars, team)).sort((a, b) => b - a);
  return Math.round(all.slice(0, 5).reduce((a, b) => a + b, 0));
}
