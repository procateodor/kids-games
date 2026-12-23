import { HEROES, PER_LEVEL, PER_TIER, ROLES, TALENT_COUNT } from './data';
import { botMove } from './bot';
import { configFromLevel } from './config';
import { bestTeam, createGame, tick } from './game';
import { stageNumber } from './levels';
import { applyRewards, gentle, buyGear, buyLevel, buyTalent, chooseHero, choicesDue, gearPrice, nextLevelPrice, offer, ownedIds, raiseStar, starPrice, talentOpen, teamOf, type Save } from './save';
import { adventureStars } from './scoring';
import type { GameState, LevelDef } from './types';

/**
 * The simulated player (D-197): it plays a stage with the team a save gives and spends in the camp by a plain rule.
 * The balance tests walk the whole road with it; nothing here is part of the game itself.
 */

/** A stage played to its end (the clock ends it at the latest; the cap here is a net under the clock). */
export function playStage(def: LevelDef, save: Save, bot: (s: GameState) => void = botMove, sulk = 1): GameState {
  const s = createGame({ ...configFromLevel(def, teamOf(save)), sulkK: def.sulkK * sulk * gentle(save, stageNumber(def.id)) });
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
