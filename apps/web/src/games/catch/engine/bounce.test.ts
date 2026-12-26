import { describe, expect, it } from 'vitest';
import { botMove } from './bot';
import { configForEndless, configFromLevel } from './config';
import { FIELD, GROUND_Y, POINTS, POWER_STEPS, RIM_Y, STORK, aimAt, createGame, landingX, stepsToRim, tick } from './game';
import { LEVELS } from './levels';
import type { GameEvent, GameState, Item } from './types';

/** A harvest with nothing planned, one fruit in the air at `x` and the basket at the far side. */
function field(x: number, over: Partial<Item> = {}, bounce = 1e9): { s: GameState; it: Item } {
  const s = createGame(configForEndless('classic', 5));
  s.plan.nextT = Infinity;
  s.power.bounce = bounce;
  aimAt(s, x > 5 ? 0 : FIELD.w);
  const it: Item = { id: 900, kind: 'apple', variant: 'plain', power: null, must: true, x, y: 8, px: x, py: 8, speed: 3.3, hang: 0, at: 0, ...over };
  s.items.push(it);
  return { s, it };
}
const run = (s: GameState, n: number, each?: (e: GameEvent) => void) => { for (let i = 0; i < n; i++) for (const e of tick(s)) each?.({ ...e }); };

describe('the trampoline (D-253)', () => {
  it('throws a missed fruit back up: no mistake, the row goes on, and caught then it is worth twice', () => {
    const { s, it } = field(2);
    s.combo = 1;
    const seen: GameEvent[] = [];
    run(s, 70, (e) => seen.push(e));
    expect(seen.filter((e) => e.type === 'bounce')).toHaveLength(1);
    expect([s.missed, s.slips, s.combo]).toEqual([0, 0, 1]);
    expect(it.vy).toBeLessThan(0);
    // its shadow and its time are told as truly as any other's
    const at = landingX(s, it);
    const steps = stepsToRim(it);
    aimAt(s, at);
    let took = 0;
    run(s, Math.ceil(steps) - 4, () => { took++; });
    expect(took).toBe(0);
    run(s, 8, (e) => seen.push(e));
    expect(seen.at(-1)).toMatchObject({ type: 'catch', points: POINTS.fruit * 2 * 2, combo: 2 });
    expect(Math.abs(it.x - at)).toBeLessThan(0.05);
  });

  it('throws up golden fruit and gifts too, never a rotten one, and nothing goes into the basket on its way up', () => {
    for (const [over, back] of [[{ variant: 'golden', must: false }, true], [{ power: 'wide', must: false }, true], [{ variant: 'rotten', must: false }, false], [{ must: false }, false]] as const) {
      const { s } = field(2, over);
      let n = 0;
      run(s, 70, (e) => { if (e.type === 'bounce') n++; });
      expect(n > 0, JSON.stringify(over)).toBe(back);
      expect(s.items).toHaveLength(back ? 1 : 0);
    }
    const { s, it } = field(2, { y: GROUND_Y - 0.21 });
    run(s, 2);
    expect(it.vy).toBeLessThan(0);
    aimAt(s, 2);
    run(s, 20);
    expect(it.y).toBeLessThan(RIM_Y - 1);
    expect(s.caught).toBe(0);
  });

  it('what it threw up and could not throw again is no loss once it is folded away', () => {
    const { s } = field(2, {}, 60);
    run(s, 300);
    expect(s.items).toHaveLength(0);
    expect([s.missed, s.slips]).toEqual([0, 0]);
    const off = field(2, {}, 0);
    run(off.s, 300);
    expect([off.s.missed, off.s.slips]).toEqual([1, 1]);
  });

  it('is the first gift of the harvest where a missed fruit is a mistake', () => {
    const first = LEVELS.find((l) => l.rules.gifts.includes('bounce'))!;
    expect([first.rules.firstGift, first.rules.strict]).toEqual(['bounce', true]);
    expect(first.tip!.ro).toContain('Trambulina');
    const s = createGame(configFromLevel(first));
    while (s.powerUpsUsed === 0 && s.status === 'playing') { botMove(s); tick(s); }
    expect(s.power.bounce).toBe(POWER_STEPS.bounce);
  });
});

describe('the stork (D-253)', () => {
  it('comes in the quiet before each third wave and lets one melon go, which lands where its shadow lies', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      const s = createGame(configForEndless(d, 11));
      let storks = 0; let melons = 0; let quiet = true; let told = -1; let right = true;
      while (s.timeMs < 150_000 && s.status === 'playing') {
        botMove(s);
        const melon = s.items.find((it) => it.melonX !== undefined);
        if (melon) { told = landingX(s, melon); if (s.items.some((it) => it.must && it.hang <= 0 && stepsToRim(it) < stepsToRim(melon))) quiet = false; }
        for (const e of tick(s)) {
          if (e.type === 'stork') { storks++; expect(s.wave % STORK.every).toBe(STORK.every - 1); }
          if (e.type === 'melon') { melons++; expect(e.points).toBe(POINTS.melon); if (Math.abs(e.x - told) > 0.35) right = false; }
        }
      }
      expect(storks, d).toBeGreaterThan(1);
      expect(melons, d).toBeGreaterThan(0);
      expect([quiet, right], d).toEqual([true, true]);
    }
  });

  it('a melon caught is its own hundred points and nothing else: no fruit counted, no combo', () => {
    const { s } = field(2, { melonX: 2, y: 5, must: false }, 0);
    s.basket.x = s.input.target = 2;
    s.basket.w = 9;
    const seen: string[] = [];
    run(s, 200, (e) => seen.push(e.type));
    expect(seen).toEqual(['melon']);
    expect([s.score, s.caught, s.combo]).toEqual([POINTS.melon, 0, 0]);
  });

  it('a melon that lands on the grass costs nothing, even on the trampoline, and no level has one', () => {
    const { s } = field(2, { melonX: 2, y: 9, must: false }, 0);
    s.combo = 3;
    const seen: string[] = [];
    run(s, 200, (e) => seen.push(e.type));
    expect(seen).toEqual(['gone']);
    expect([s.missed, s.slips, s.combo, s.score]).toEqual([0, 0, 3, 0]);
    for (const l of LEVELS) expect(configFromLevel(l).grow).toBeUndefined();
  });
});
