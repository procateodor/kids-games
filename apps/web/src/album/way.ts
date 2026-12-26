import { playEndlessPath, playLevelPath } from '@/games/paths';
import type { GameMeta } from '@/games/registry';
import type { Difficulty } from '@/games/kit/types';
import type { GameRecord } from '@/platform/gamification';
import { PACES, UNIT, type StickerDef } from './stickers';

/** Where a sticker's key leads: straight to the run that can win it, on what the child has already opened. */
export function goTo({ rule }: StickerDef, game: GameMeta, r: GameRecord, pace: Difficulty): string {
  const at = (n: number) => r.levels[`u${Math.floor(n / UNIT) + 1}-${(n % UNIT) + 1}`];
  const open = (n: number) => n === 0 || !!at(n)?.completed || !!at(n - 1)?.completed || !!at(n - 1)?.skipped;
  const level = (n: number) => playLevelPath(game.slug, `u${Math.floor(n / UNIT) + 1}-${(n % UNIT) + 1}`);
  const all = Array.from({ length: game.levelCount }, (_, n) => n);
  const next = all.find((n) => !at(n)?.completed && !at(n)?.skipped) ?? all.find((n) => !at(n)?.completed) ?? game.levelCount - 1;
  const run = (p: Difficulty) => playEndlessPath(game.slug, p);
  switch (rule.kind) {
    case 'boss': { const n = rule.unit * UNIT - 1; return level(open(n) ? n : next); }
    case 'full': { const n = all.slice((rule.unit - 1) * UNIT, rule.unit * UNIT).find((i) => (at(i)?.stars ?? 0) < 3) ?? 0; return level(open(n) ? n : next); }
    // (a level that still has a star to give, before one that has them all)
    case 'again': return level(all.find((n) => at(n)?.completed && at(n)!.stars < 3) ?? all.find((n) => at(n)?.completed) ?? next);
    case 'paces': return run(PACES.find((p) => !(r.endlessBest[p]! > 0)) ?? pace);
    case 'points': return run(rule.pace);
    default: return game.facets.modes.includes('endless') ? run(pace) : level(next);
  }
}
