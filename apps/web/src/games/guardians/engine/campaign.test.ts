import { describe, expect, it } from 'vitest';
import { rand } from '../../kit/rng';
import { makeBot } from './bot';
import { steerTo } from './game';
import { LEVELS } from './levels';
import { EMPTY_SAVE, loadoutOf, type Save } from './save';
import { adventureStars, enoughScore } from './scoring';
import { after, playStage, tiers } from './sim';
import type { GameState } from './types';

/**
 * The balance, played (D-200). Three players go through the whole journey, each from an empty save and with its own
 * raindrops: the sharp bot, which buys the best part it can after every stage; a careless one, which plays with the
 * rocket it had two stages ago; and a slow one, which decides once a second and misses its place by half a cloud.
 * The table is printed once: it is the economy's curve.
 */
describe('the journey, played from an empty save', () => {
  const sharp = makeBot();
  const middle = makeBot({ every: 20, wobble: 0.3 });
  const slow = makeBot({ every: 60, wobble: 0.6 });
  const replays: number[] = Array.from({ length: 12 }, () => 0);
  const before: Save[] = [];
  const sharpRuns: string[] = [];
  const carelessRuns: string[] = [];
  const slowRuns: string[] = [];
  const sharpStars: number[] = [];
  const carelessStars: number[] = [];
  const slowStars: number[] = [];

  // (each player's journey is a test of its own: together they took nearly all of two minutes on a slow machine)
  it('plays all 96 stages as the sharp bot', () => {
    let save: Save = EMPTY_SAVE;
    LEVELS.forEach((def, i) => {
      before.push(save);
      let s = playStage(def, loadoutOf(save), sharp);
      if (adventureStars(s) < 3 && i > 0) {
        // not three stars: an earlier stage once more for its raindrops, the hangar, and again
        replays[def.unit - 1]!++;
        save = after(save, i, playStage(LEVELS[i - 1]!, loadoutOf(save), sharp));
        s = playStage(def, loadoutOf(save), sharp);
      }
      sharpStars.push(adventureStars(s));
      sharpRuns.push(`${def.id.padEnd(6)}| ${String(tiers(save)).padStart(2)} bub ${loadoutOf(save).bubbles} pow ${loadoutOf(save).power} | hp ${def.hp.toFixed(2)} pace ${def.pace.toFixed(2)} | ${adventureStars(s)}* ${String(s.score).padStart(5)}/${String(def.par).padEnd(5)} bumps ${s.bumps} ${String(Math.round(s.timeMs / 1000)).padStart(3)}s +${String(s.drops).padStart(3)} | bank ${save.drops}`);
      save = after(save, i + 1, s);
    });
    expect(sharpStars).toHaveLength(96);
  }, 120_000);

  it('plays all 96 stages as the careless player, with the sharp one’s rocket of two stages ago', () => {
    LEVELS.forEach((def, i) => {
      const s = playStage(def, loadoutOf(before[Math.max(0, i - 2)]!), middle);
      carelessStars.push(adventureStars(s));
      carelessRuns.push(`careless ${adventureStars(s)}* b${s.bumps}`);
    });
    expect(carelessStars).toHaveLength(96);
  }, 120_000);

  it('plays all 96 stages as the slow player', () => {
    let save: Save = EMPTY_SAVE;
    LEVELS.forEach((def, i) => {
      const s = playStage(def, loadoutOf(save), slow);
      slowStars.push(adventureStars(s));
      slowRuns.push(`slow ${adventureStars(s)}* b${s.bumps} ${String(Math.round(s.timeMs / 1000)).padStart(3)}s tiers ${tiers(save)}`);
      save = after(save, i + 1, s);
    });
    console.log(`stage | parts' tiers, bubbles, power | the clouds | sharp bot: stars, score/par, bumps, time, raindrops | raindrops kept | careless | slow\n${sharpRuns.map((r, i) => `${r} | ${carelessRuns[i]} | ${slowRuns[i]}`).join('\n')}`);
    expect(slowStars).toHaveLength(96);
  }, 120_000);

  it('the sharp bot has three stars everywhere, with at most one replay a sky', () => {
    expect(sharpStars.filter((n) => n < 3)).toEqual([]);
    expect(Math.max(...replays)).toBeLessThanOrEqual(1);
  });

  it('a careless player still finishes every stage', () => {
    expect(carelessStars.filter((n) => n < 1)).toEqual([]);
  });

  it('a slow player finishes the first two skies, and nearly all the rest', () => {
    expect(slowStars.slice(0, 16).filter((n) => n < 1)).toEqual([]);
    expect(slowStars.filter((n) => n >= 1).length).toBeGreaterThanOrEqual(86);
  });

  describe('the score star is no gift', () => {
    const shares = { middling: [0, 0], blind: [0, 0] };
    const ROUNDS = [0, 2, 4];
    const played = new Set<number>();
    it.each(ROUNDS)('two careful middling players and two who steer without looking (from %i on)', (from) => {
      LEVELS.forEach((def, i) => {
        // two stages of each sky, others in the next one, with the rocket of two stages ago
        if (i % 4 !== def.unit % 4) return;
        const loadout = loadoutOf(before[Math.max(0, i - 2)]!);
        for (let k = from; k < from + 2; k++) {
          const rnd = { rng: k * 7919 + 3 };
          let step = 0, x = 5, y = 12;
          const blind = (s: GameState): void => { if (step++ % 50 === 0) { x = 1 + rand(rnd) * 8; y = 11 + rand(rnd) * 3; } steerTo(s, x, y); };
          for (const [who, bot] of [['middling', makeBot({ every: 16 + k, wobble: 0.2 + k * 0.03 })], ['blind', blind]] as const) {
            const s = playStage(def, loadout, bot);
            if (s.status === 'won') { shares[who][0]! += enoughScore(s) ? 1 : 0; shares[who][1]!++; }
          }
        }
      });
      played.add(from);
      expect(shares.middling[1]).toBeGreaterThan(0);
    }, 120_000);
    it('the careful ones have it on most wins, not all, and the others seldom', () => {
      expect(played.size).toBe(ROUNDS.length);
      const of = ([had, wins]: number[]): number => had! / wins!;
      expect(of(shares.middling), JSON.stringify(shares)).toBeGreaterThan(0.6);
      expect(of(shares.middling), JSON.stringify(shares)).toBeLessThan(0.88);
      expect(of(shares.blind), JSON.stringify(shares)).toBeLessThan(0.35);
    });
  });
});
