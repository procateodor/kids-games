import { describe, expect, it } from 'vitest';
import { configForEndless, configFromLevel } from './config';
import { FEAST, FIELD, MAGNET, TIMING, createGame, drawn, drop, tick } from './game';
import { LEVELS } from './levels';
import { outcomeOf } from './scoring';
import type { GameEvent, GameState } from './types';

/** Lets the plank go with its middle at `x`, and waits until the next one slides. */
function place(s: GameState, x: number): GameEvent[] {
  s.mover.x = s.mover.px = x;
  s.mover.t = Math.max(s.mover.t, TIMING.grace);
  drop(s);
  const all: GameEvent[] = [...tick(s)];
  for (let i = 0; i < 400 && s.status === 'playing'; i++) { all.push(...tick(s)); if (s.phase === 'moving') break; }
  return all;
}
const landed = (ev: GameEvent[]) => ev.find((e): e is Extract<GameEvent, { type: 'land' }> => e.type === 'land');
const tower = (kinds: string): GameState => createGame({ ...configFromLevel(LEVELS[0]!, 5), goal: { kind: 'floors', n: 99 }, plan: { kinds, motions: 's' } });

describe('the magic horseshoe (D-254)', () => {
  it('comes on a whole plank and is won near the middle; dropped far from it the plank is a plain one', () => {
    const s = tower('mp');
    expect(s.mover).toMatchObject({ kind: 'magnet', w: s.width });
    const far = tower('mp');
    expect(landed(place(far, FIELD.mid + far.cfg.near + 0.3))!.magnet).toBe(false);
    expect(far.pull).toBe(0);
    expect(landed(place(s, FIELD.mid + s.cfg.near - 0.05))!.magnet).toBe(true);
    expect(s.pull).toBe(MAGNET.planks);
    expect(outcomeOf(s).powerUpsUsed).toBe(1);
  });

  it('draws the next planks to the middle from anywhere in its lane, and from no farther', () => {
    const s = tower('mpppppppp');
    place(s, FIELD.mid);
    const mid = s.floors[1]!.x;
    for (let k = 1; k <= MAGNET.planks; k++) {
      const land = landed(place(s, mid + (k % 2 ? 1 : -1) * (MAGNET.reach - 0.05)))!;
      expect(land.perfect, `plank ${k}`).toBe(true);
      expect(land.x).toBeCloseTo(mid);
      expect(land.cut).toBe(0);
    }
    expect(s.pull).toBe(0);
    expect(landed(place(s, mid + MAGNET.reach - 0.05))!.perfect).toBe(false);
    const out = tower('mp');
    place(out, FIELD.mid);
    expect(landed(place(out, FIELD.mid + MAGNET.reach + 0.1))!.cut).toBeGreaterThan(1);
  });

  it('carries the plank over as it falls, step by step', () => {
    const s = tower('mp');
    place(s, FIELD.mid);
    s.mover.x = FIELD.mid + 1; s.mover.t = TIMING.grace;
    drop(s); tick(s);
    let last = s.mover.x;
    while (s.phase === 'falling') { tick(s); expect(s.mover.x).toBeLessThanOrEqual(last); last = s.mover.x; }
    expect(last).toBeCloseTo(s.floors.at(-1)!.x);
  });

  it('leaves a log where it is let go: it is too heavy, and it is there to balance the tower', () => {
    const s = tower('mlp');
    place(s, FIELD.mid);
    s.mover.x = FIELD.mid + 0.8;
    expect(drawn(s)).toBe(false);
    expect(landed(place(s, FIELD.mid + 0.8))!.x).toBeCloseTo(FIELD.mid + 0.8);
    expect(s.pull).toBe(MAGNET.planks);
  });
});

describe('the shower of stars (D-254)', () => {
  it('comes with every second landing of endless: whole planks at a steady pace, each with a star on it', () => {
    const s = createGame(configForEndless('classic', 3));
    const seen: number[] = [];
    let guard = 0;
    while (s.floors.length <= FEAST.every * 2 + FEAST.planks + 1 && guard++ < 400) {
      const feast = s.feast;
      const { kind, w, motion } = s.mover;
      const whole = s.width;
      const at = s.floors.length;
      const ev = place(s, s.floors.at(-1)!.x);
      if (ev.some((e) => e.type === 'feast')) seen.push(at);
      if (feast > 0) {
        expect({ kind, motion }).toEqual({ kind: 'bonus', motion: 'steady' });
        expect(w).toBeCloseTo(whole);
        expect(landed(ev)!.star).toBe(true);
        expect(s.feast).toBe(feast - 1);
      }
    }
    expect(seen).toEqual([FEAST.every, FEAST.every * 2]);
    expect(s.feast).toBe(0);
  });
});
