import { hashString } from '../../kit/rng';
import { COMBO_STEP, MAX_MULT, POINTS, layOf } from './game';
import { STAGE, type FriendPlan, type GameConfig, type LevelDef, type Tool } from './types';

/** How many things a friend asks of the child: a stage of every spot, and every treat. */
export function worksOf(f: FriendPlan, first: number, last: number): { stages: number; treats: number } {
  const { mud, leaves, under, crumbs } = layOf(f);
  // (what somebody has begun already is a stage or two less)
  const begun = (f.started?.[0] ?? 0) + (f.started?.[1] ?? 0) * 2;
  return { stages: (mud + under + crumbs) * (last - first) + leaves - begun, treats: Math.min(2, f.foods?.length ?? f.wants ?? 0) };
}
/** Of a friend's stages, those that come before its treats: none where it eats first, all but the jam otherwise. */
const before = (f: FriendPlan, stages: number, first: number, last: number): number => (f.early ? 0 : stages - layOf(f).crumbs * (last - first));

/**
 * What a level is worth with no wrong pick and no bubble: every stage and treat in a row, the multiplier growing as
 * it does in the game, and each friend's bonus. The order of the spots does not matter: each stage is worth the same.
 */
export function perfectScore(friends: readonly FriendPlan[], first: number, last: number): number {
  let combo = 0;
  let score = 0;
  for (const f of friends) {
    const { stages, treats } = worksOf(f, first, last);
    const twice = f.party ? 2 : 1;
    const washed = before(f, stages, first, last);
    for (let i = 0; i < stages + treats; i++) {
      combo++;
      score += (i < washed || i >= washed + treats ? POINTS.stage : POINTS.feed) * Math.min(MAX_MULT, 1 + Math.floor(combo / COMBO_STEP)) * twice;
    }
    score += POINTS.friend * twice;
  }
  return score;
}
/** The second star asks for most of it: a wrong pick or two still leaves room, and bubbles make up for more. */
export const parScore = (friends: readonly FriendPlan[], first: number, last: number): number =>
  Math.max(10, Math.round((perfectScore(friends, first, last) * 0.7) / 10) * 10);

/**
 * How long the sun stays up: three seconds for everything there is to do and a few for each friend to come and go,
 * to the next five. A grown-up needs a quarter of it; the sun is a star's measure, never a level's end.
 */
export function sunSeconds(friends: readonly FriendPlan[], first: number, last: number): number {
  let works = 0;
  for (const f of friends) { const w = worksOf(f, first, last); works += w.stages + w.treats; }
  return Math.ceil((12 + works * 3 + friends.length * 6) / 5) * 5;
}

/** The tools a level uses, in the tray's order. */
export function toolsOf(friends: readonly FriendPlan[], first: number, last: number): Tool[] {
  const tools: Tool[] = [];
  const mud = friends.some((f) => layOf(f).mud + layOf(f).under + layOf(f).crumbs > 0);
  if (mud && first <= STAGE.mud && last > STAGE.mud) tools.push('sponge');
  if (mud && first <= STAGE.foam && last > STAGE.foam) tools.push('shower');
  if (mud && first <= STAGE.wet && last > STAGE.wet) tools.push('towel');
  if (friends.some((f) => (f.leaves ?? 0) > 0)) tools.push('brush');
  return tools;
}

/**
 * A level's run. What the level fixes is here (how many friends, how many spots of which kind, the tray); who comes,
 * where the spots lie and what each friend asks for come from the seed, so a level played again is not the same.
 */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  const first = def.first ?? STAGE.mud;
  const last = def.last ?? STAGE.clean;
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    friends: def.friends,
    first,
    last,
    tray: def.tray,
    tools: toolsOf(def.friends, first, last),
    hintSec: def.hintSec,
    bubbles: !!def.bubbles,
    rain: def.bubbles === 'rain',
    sunSec: def.sun ? sunSeconds(def.friends, first, last) : 0,
    goal: def.friends.length > 1 ? 'friends' : 'spots',
    par: { score: parScore(def.friends, first, last), misses: def.misses },
  };
}
