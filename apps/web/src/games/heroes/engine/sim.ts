import { HEROES, PER_LEVEL, PER_TIER, ROLES, TALENT_COUNT } from './data';
import { botMove } from './bot';
import { configFromLevel } from './config';
import { bestTeam, createGame, tick } from './game';
import { stageNumber } from './levels';
import { applyRewards, gentle, buyGear, buyLevel, choicesDue, gearPrice, nextLevelPrice, ownedIds, raiseStar, starPrice, talentOpen, teamOf, type Save } from './save';
import { buyTalent, chooseHero, offer } from './shop';
import { adventureStars } from './scoring';
import type { GameState, LevelDef } from './types';

/**
 * The simulated player (D-197): it plays a stage with the team a save gives and spends in the camp by a plain rule.
 * The balance tests walk the whole road with it; nothing here is part of the game itself.
 */

/** A stage played to its end (the clock ends it at the latest; the cap here is a net under the clock). */
export function playStage(def: LevelDef, save: Save, bot: (s: GameState) => void = botMove, rivals = 1): GameState {
  const s = createGame(configFromLevel(def, teamOf(save), undefined, rivals * gentle(save, stageNumber(def.id))));
  const cap = (def.clockSec + 5) * 60;
  while (s.status === 'playing' && s.step <= cap) { bot(s); tick(s); }
  return s;
}

/** The roles of the five heroes the „best team” key would send now. */
function rolesInUse(save: Save): number[] {
  const s = createGame(configFromLevel({ id: 'x', unit: 1, index: 1, title: { ro: '', en: '' }, rivals: [{ kind: 'mof', col: 0, lane: 1 }], rivalK: 1, sulkK: 1, bossId: -1, clockSec: 60, parSec: 30, badge: 'tup', coins: 0, power: 0 }, teamOf(save)));
  bestTeam(s);
  const n = ROLES.map(() => 0);
  for (const id of s.grid) if (id) n[ROLES.indexOf(HEROES[id].role)]!++;
  return n;
}

/**
 * The camp's rule: every star of friendship the badges allow, a hero when a choice is due (the first on offer), every
 * talent the sparkles allow; then coins, each time on whatever lifts the team most for its price (a team level, or the
 * gear of a role that plays).
 */
export function spend(save: Save): Save {
  for (const id of ownedIds(save)) for (;;) { const next = starPrice(save, id) === null ? null : raiseStar(save, id); if (!next) break; save = next; }
  while (choicesDue(save) > 0) { const next = chooseHero(save, offer(save)[0]!); if (!next) break; save = next; }
  for (let i = 0; i < TALENT_COUNT; i++) if (talentOpen(save, i)) { const next = buyTalent(save, i); if (next) save = next; }
  for (;;) {
    const roles = rolesInUse(save);
    let best = -1;
    let worth = 0;
    const lp = nextLevelPrice(save);
    if (lp !== null && lp <= save.coins) { worth = PER_LEVEL / (1 + PER_LEVEL * (save.level - 1)) / lp; best = 5; }
    for (let slot = 0; slot < 5; slot++) {
      const gp = gearPrice(save, slot);
      if (gp === null || gp > save.coins) continue;
      const w = ((roles[slot]! / 5) * PER_TIER) / (1 + PER_TIER * save.gear[slot]!) / gp;
      if (w > worth) { worth = w; best = slot; }
    }
    const next = best === 5 ? buyLevel(save) : best >= 0 ? buyGear(save, best) : null;
    if (!next) return save;
    save = next;
  }
}

/** The save after a stage played: what it gave is added and spent. */
export function after(save: Save, stage: number, s: GameState): Save {
  return spend(applyRewards(save, { stage, won: s.status === 'won', stars: adventureStars(s) }).save);
}

/* ---------------- ways of spending ---------------- */

const again = (step: (save: Save) => Save | null) => (save: Save): Save => { for (let next = step(save); next; next = step(save)) save = next; return save; };
const slots = [0, 1, 2, 3, 4];
/** The slot whose next tier costs the least (-1: the gear is all there). */
const cheapestSlot = (save: Save): number => slots.reduce((best, i) => ((gearPrice(save, i) ?? Infinity) < (best < 0 ? Infinity : gearPrice(save, best) ?? Infinity) ? i : best), -1);

/**
 * The plain habits a child may have in the camp, each kept from the first stage to the last. None of them is the best
 * way (that is `spend`), and none may be a dead end (engine/campaign.test.ts).
 */
export const HABITS = {
  /** Team levels and nothing else: no gear, no talents, no friendship, no hero chosen. */
  levels: again(buyLevel),
  /** Gear and nothing else, the cheapest tier each time. */
  gear: again((save) => buyGear(save, cheapestSlot(save))),
  /** Talents and nothing else. */
  talents: again((save) => { for (let i = 0; i < TALENT_COUNT; i++) { const next = buyTalent(save, i); if (next) return next; } return null; }),
  /** Whatever costs the least, always: first what the stars, the badges and the talent points pay for, then the cheaper of a team level and a tier of gear. */
  cheapest: again((save) => {
    if (choicesDue(save) > 0) return chooseHero(save, offer(save)[0]!);
    for (const id of ownedIds(save)) { const next = starPrice(save, id) === null ? null : raiseStar(save, id); if (next) return next; }
    for (let i = 0; i < TALENT_COUNT; i++) { const next = buyTalent(save, i); if (next) return next; }
    const i = cheapestSlot(save);
    return (gearPrice(save, i) ?? Infinity) < (nextLevelPrice(save) ?? Infinity) ? buyGear(save, i) : buyLevel(save);
  }),
  /** Never opens the camp. */
  nothing: (save: Save): Save => save,
} as const;

/** The whole road by one habit, a stage tried again until it is won (`most` tries at the most, 0 in `tries` where that was not enough). */
export function walk(levels: readonly LevelDef[], save: Save, camp: (save: Save) => Save, bot: (s: GameState) => void, rivals = 1, most = 8): { tries: number[]; stars: number[]; save: Save } {
  const tries: number[] = [];
  const stars: number[] = [];
  for (const [i, def] of levels.entries()) {
    let n = 1;
    let s = playStage(def, save = camp(save), bot, rivals);
    for (; s.status !== 'won' && n < most; n++) {
      // (what a try gives goes by the Grumps cheered up, as on the play screen)
      save = camp(applyRewards(save, { stage: i + 1, won: false, stars: 0, share: s.cheered / Math.max(1, s.total) }).save);
      s = playStage(def, save, bot, rivals);
    }
    tries.push(s.status === 'won' ? n : 0);
    stars.push(adventureStars(s));
    if (s.status !== 'won') break;
    save = applyRewards(save, { stage: i + 1, won: true, stars: adventureStars(s) }).save;
  }
  return { tries, stars, save };
}
