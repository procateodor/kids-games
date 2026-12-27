import { BACK_KINDS, GRUMP_IDS, JOINS, POOL, STARTERS } from './data';
import { BOSS_NAMES, BOSS_TIPS, FIRST_TIPS, FORM_TIPS, GREAT_TIP, GREAT_TOO, GRUMP_HABIT, MOMENT_TIP, STAGE_NAMES, UNIT_ABOUT, UNIT_NAMES } from './names';
import type { GrumpId, HeroId, LevelDef, RivalSpec, Text } from './types';

/**
 * The road (D-197): twelve lands of eight stages, the eighth of each its boss. A stage is built from its land's row
 * (which Grumps live there, which of them are new) and its number along the road (how many rivals, how strong, what a
 * first win gives). The first land is written by hand, one idea a stage; a land's first stage brings its first new
 * kind of Grump and its fourth the second, each with a tip. The stages that held only the Grumps of the two before them
 * (measured: 47 of 84) stand in a way of their own, by hand and named in the tip (`FORMS`).
 */
export const UNIT_COUNT = 12;
export const STAGES = 96;

/** Each land's Grumps; those it brings for the first time lead the list (`fresh` of them). */
const LANDS: ReadonlyArray<{ kinds: readonly GrumpId[]; fresh: number }> = [
  { kinds: ['mof', 'plici', 'puf'], fresh: 3 },
  { kinds: ['iute', 'ploaie', 'mof', 'plici'], fresh: 2 },
  { kinds: ['ghem', 'oglinda', 'mof', 'puf', 'iute'], fresh: 2 },
  { kinds: ['tuna', 'plici', 'ghem', 'ploaie'], fresh: 1 },
  { kinds: ['ceata', 'bocet', 'mof', 'iute', 'tuna'], fresh: 2 },
  { kinds: ['gheata', 'puf', 'oglinda', 'ceata', 'plici'], fresh: 1 },
  { kinds: ['vartej', 'ploaie', 'bocet', 'ghem', 'iute'], fresh: 1 },
  { kinds: ['umbra', 'tuna', 'gheata', 'mof', 'oglinda'], fresh: 1 },
  { kinds: ['geaman', 'vartej', 'ceata', 'puf', 'plici'], fresh: 1 },
  { kinds: ['ecou', 'umbra', 'ploaie', 'tuna', 'bocet'], fresh: 1 },
  { kinds: ['stea', 'geaman', 'gheata', 'ecou', 'oglinda'], fresh: 1 },
  { kinds: ['stea', 'ecou', 'umbra', 'vartej', 'ghem', 'tuna', 'bocet'], fresh: 0 },
];

/** The rivals' cells in the order they fill: the front first, then the back, then the middle. `B`: a place for one that reaches across. */
const CELLS: ReadonlyArray<readonly [col: number, lane: number, back: boolean]> = [
  [0, 1, false], [0, 0, false], [2, 2, true], [0, 2, false], [2, 0, true], [1, 1, false], [2, 1, true], [1, 0, true], [1, 2, true],
];

/** The first land, by hand: who stands where (`kind` then column and row). */
const FIRST: ReadonlyArray<readonly string[]> = [
  ['mof01', 'mof00'],
  ['mof01', 'mof00', 'mof02'],
  ['mof01', 'mof02', 'plici20'],
  ['mof01', 'mof00', 'plici22', 'plici20'],
  ['plici01', 'plici21', 'plici10', 'mof02'],
  ['mof01', 'puf11', 'mof02', 'plici20'],
  ['mof01', 'mof00', 'puf12', 'plici20', 'plici22'],
];
const spec = (sign: string): RivalSpec => ({ kind: sign.slice(0, -2) as GrumpId, col: Number(sign.at(-2)), lane: Number(sign.at(-1)) });

/**
 * The stages where the Grumps stand in a way of their own: its tip (names.ts, `FORM_TIPS`), then the three rows from the
 * top, three places each from the front; a letter is a kind (`GRUMP_IDS`: a for the first), a dot an empty place.
 */
const FORMS: Readonly<Record<string, readonly [tip: keyof typeof FORM_TIPS, grid: string]>> = {
  '2-3': ['same', 'b.b.b.b.b'], '2-5': ['sides', 'ade...ade'], '2-6': ['near', 'ab.ad.ab.'], '2-7': ['wall', 'a.bacea.b'],
  '3-2': ['few', 'f..f..f..'], '3-5': ['pairs', 'f.fd.da.a'], '3-7': ['middle', 'a.gcfca.g'],
  '4-4': ['arrow', '.hbf...hb'], '4-5': ['far', '.be.be.be'], '4-7': ['wall', 'f.ehbef.b'],
  '5-2': ['corners', 'd.i...d.i'], '5-5': ['near', 'ah.dh.ah.'], '5-7': ['arrow', '.ajdhi.aj'],
  '6-7': ['far', '.gi.cb.gi'],
  '7-3': ['pond', 'l.el.jl.b'], '7-4': ['pairs', 'd.df.fl.l'], '7-5': ['sides', 'flj...flj'], '7-6': ['arrow', '.lefdj.le'], '7-7': ['full', 'ldefdjlde'],
  '8-4': ['corners', 'k.a...a.k'], '8-5': ['forest', 'm.gdmim.g'], '8-6': ['near', 'hm.ka.hm.'], '8-7': ['wall', 'k.gahgk.g'],
  '9-3': ['same', 'l.l.l.l.l'], '9-4': ['arrow', '.lin.c.li'], '9-5': ['meadow', 'a.cnfca.c'], '9-6': ['row', '...nlb...'], '9-7': ['far', '.lb.cb.li'],
  '10-3': ['pairs', 'o.oh.hm.m'], '10-4': ['sides', 'ome...ome'], '10-5': ['sky', 'o.hkoho.k'], '10-6': ['corners', 'o.j...h.e'], '10-7': ['full', 'omehojome'],
  '11-3': ['far', '.op.ng.op'], '11-4': ['row', '...kog...'], '11-5': ['wall', 'k.pnogk.p'], '11-6': ['near', 'no.fk.no.'], '11-7': ['sky', 'k.pohpk.p'],
  '12-4': ['pairs', 'l.lf.fo.o'], '12-5': ['arrow', '.opfhj.op'], '12-6': ['few', 'f..l..f..'], '12-7': ['full', 'lojfhelop'],
};
const inForm = (grid: string): RivalSpec[] => [...grid].flatMap((c, i) => (c === '.' ? [] : [{ kind: GRUMP_IDS[c.charCodeAt(0) - 97]!, col: i % 3, lane: Math.floor(i / 3) }]));

/** How many rivals a stage has (the boss's stage: the boss and its company). */
const count = (unit: number, index: number): number => Math.min(7, 4 + Math.floor((index - 1) / 2) + (unit >= 6 ? 1 : 0));

function rivalsOf(unit: number, index: number): RivalSpec[] {
  if (unit === 1 && index < 8) return FIRST[index - 1]!.map(spec);
  const form = FORMS[`${unit}-${index}`];
  if (form) return inForm(form[1]);
  const land = LANDS[unit - 1]!;
  const out: RivalSpec[] = [];
  const boss = index === 8;
  const n = boss ? (unit <= 3 ? 2 : unit <= 8 ? 3 : 4) : count(unit, index);
  // a new kind first shows alone among old friends: the land's first new kind from its first stage, the second from its fourth
  const known = land.kinds.filter((_, i) => i >= land.fresh || i === 0 || index >= 4);
  const front = known.filter((k) => !BACK_KINDS.includes(k));
  const back = known.filter((k) => BACK_KINDS.includes(k));
  if (boss) out.push({ kind: 'boss', col: 1, lane: 1 });
  let f = index + unit;
  let b = index;
  for (const [col, lane, far] of CELLS) {
    if (out.length >= n + (boss ? 1 : 0)) break;
    if (boss && col === 1 && lane === 1) continue;
    const from = far && back.length ? back : front.length ? front : back;
    const kind = from[(far && back.length ? b++ : f++) % from.length]!;
    out.push({ kind, col, lane });
  }
  // the kind a stage is there to show stands in front of everything
  const show = index === 1 ? land.kinds[0] : index === 4 && land.fresh > 1 ? land.kinds[1] : undefined;
  if (show && land.fresh > 0 && !out.some((r) => r.kind === show)) out[BACK_KINDS.includes(show) ? Math.min(2, out.length - 1) : 0] = { ...out[BACK_KINDS.includes(show) ? Math.min(2, out.length - 1) : 0]!, kind: show };
  return out;
}

/** How strong the rivals of the stage `n` (1 to 96) are, and what its first win gives. */
export const rivalK = (n: number): number => (0.75 + 0.25 * Math.pow(n, 2 / 3)) * (1 + (0.95 * (n - 1)) / 95);
/** The lands whose habits weigh more than their numbers say (the Umbra hides, the Star drains the sparks): there the numbers are lower, so the road has no wall. */
const EASED: Readonly<Record<number, number>> = { 8: 0.9, 11: 0.91, 12: 0.93 };
/** How much stronger than that the rivals' sulks are: gentle in the first stages, level from the second land on. */
export const sulkK = (n: number): number => 1.8 + (1 - Math.exp(-n / 6));
export const stageCoins = (n: number): number => 40 + 12 * n;

/** The stage's number along the road, from 1. */
export const stageNumber = (id: string): number => { const m = /^u(\d+)-(\d)$/.exec(id); return m ? (Number(m[1]) - 1) * 8 + Number(m[2]) : 0; };

/** Whose badge each stage gives: of those who have joined by then, the one with the fewest so far. */
function badges(): HeroId[] {
  const got = new Map<HeroId, number>();
  const out: HeroId[] = [];
  for (let n = 1; n <= STAGES; n++) {
    const unit = Math.ceil(n / 8);
    const known = [...STARTERS, ...JOINS.slice(0, unit - 1), ...(unit >= 3 ? POOL : [])];
    let pick = known[0]!;
    for (const id of known) if ((got.get(id) ?? 0) < (got.get(pick) ?? 0)) pick = id;
    got.set(pick, (got.get(pick) ?? 0) + 2);
    out.push(pick);
  }
  return out;
}

/**
 * The team's power a stage is made for: the power of the team a player who spends what the road gives has by then
 * (the simulated road, engine/campaign.test.ts), less a sixth.
 */
const power = (n: number, boss: boolean): number => Math.round(((125 + 31.5 * n) * (boss ? 1.05 : 1)) / 5) * 5;

/**
 * The time the third star asks, stage by stage, in seconds. It is measured, not reckoned: the time the simulated
 * careful player needs with the team the road gives by then (engine/campaign.test.ts, which checks this table), and
 * half as much again; on a boss's stage and on those with a great move only a fifth more, so that there the star asks
 * for the moments to be caught, or for a clearly stronger team.
 */
const PAR_SEC: readonly number[] = [
  50, 65, 55, 60, 45, 60, 75, 70,
  55, 45, 40, 55, 65, 65, 65, 50,
  70, 95, 60, 80, 80, 75, 100, 70,
  75, 55, 55, 60, 45, 60, 70, 65,
  50, 45, 40, 60, 50, 50, 70, 55,
  55, 50, 40, 60, 60, 40, 50, 60,
  65, 45, 45, 50, 80, 45, 50, 45,
  45, 40, 50, 35, 45, 40, 55, 45,
  55, 40, 40, 50, 55, 50, 45, 55,
  50, 35, 40, 35, 45, 40, 55, 50,
  45, 35, 45, 30, 50, 40, 40, 45,
  50, 30, 60, 45, 50, 65, 55, 45,
];

/**
 * The stages whose ordinary Grumps tell a great move, about a third of those without a boss (26 of 84): the third and
 * the sixth of the lands three to six, the second, fourth and sixth of the lands after. The second land, where a
 * Grump first puffs up, has only plain big moves.
 */
export const great = (unit: number, index: number): boolean => unit >= 3 && index < 8 && (unit <= 6 ? index % 3 === 0 : index % 2 === 0);

/** A boss's name as the title of its stage: „the Grumpy Moon” within a sentence, „The Grumpy Moon” over the start card. */
const titled = (name: Text): Text => ({ ro: name.ro, en: name.en[0]!.toUpperCase() + name.en.slice(1) });

function build(): LevelDef[] {
  const badge = badges();
  const out: LevelDef[] = [];
  for (let unit = 1; unit <= UNIT_COUNT; unit++) {
    const land = LANDS[unit - 1]!;
    for (let index = 1; index <= 8; index++) {
      const n = (unit - 1) * 8 + index;
      const boss = index === 8;
      const rivals = rivalsOf(unit, index);
      // few rivals are each a little stronger, so a land's first stages are not a walk (a stage with a way of its own counts
      // as many as its number has: there each is so much heavier when they are fewer, and lighter when they are more: `heft`)
      const usual = FORMS[`${unit}-${index}`] ? count(unit, index) : rivals.length;
      const few = Math.pow(7 / Math.max(4, usual + (boss ? 3 : 0)), 0.5);
      const k = rivalK(n) * (EASED[unit] ?? 1) * (boss ? 0.92 : unit === 1 ? 1 : few);
      let tip: Text | undefined;
      if (boss) tip = BOSS_TIPS[unit - 1];
      else if (unit === 1) tip = FIRST_TIPS[index - 1];
      else if (index === 1 && land.fresh > 0) tip = GRUMP_HABIT[land.kinds[0] as keyof typeof GRUMP_HABIT];
      else if (index === 4 && land.fresh > 1) tip = GRUMP_HABIT[land.kinds[1] as keyof typeof GRUMP_HABIT];
      else if (unit === 2 && index === 2) tip = MOMENT_TIP;
      else if (FORMS[`${unit}-${index}`]) tip = FORM_TIPS[FORMS[`${unit}-${index}`]![0]];
      // a great move is said before the stage begins
      if (great(unit, index)) tip = tip ? { ro: `${tip.ro} ${GREAT_TOO.ro}`, en: `${tip.en} ${GREAT_TOO.en}` } : GREAT_TIP;
      out.push({
        id: `u${unit}-${index}`, unit, index, ...(boss ? { boss: true } : {}),
        title: boss ? titled(BOSS_NAMES[unit - 1]!) : STAGE_NAMES[unit - 1]![index - 1]!,
        ...(tip ? { tip } : {}),
        rivals, rivalK: k, sulkK: sulkK(n), ...(usual !== rivals.length && { heft: usual / rivals.length }), bossId: boss ? unit - 1 : -1,
        clockSec: boss ? 180 : 150, parSec: PAR_SEC[n - 1]!, ...(great(unit, index) ? { great: true } : {}), ...(n < 5 && { lead: 80 - n * 10 }),
        badge: badge[n - 1]!, ...(boss && JOINS[unit - 1] ? { joins: JOINS[unit - 1] } : {}),
        coins: stageCoins(n) * (boss ? 2 : 1),
        power: power(n, boss),
      });
    }
  }
  return out;
}

export const LEVELS: readonly LevelDef[] = build();
export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> = UNIT_NAMES.map((title, i) => ({ unit: i + 1, title, about: UNIT_ABOUT[i]! }));
export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
/** The kinds a land brings for the first time. */
export const freshKinds = (unit: number): readonly GrumpId[] => { const l = LANDS[unit - 1]; return l ? l.kinds.slice(0, l.fresh) : []; };
