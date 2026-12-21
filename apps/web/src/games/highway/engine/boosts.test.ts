import { describe, expect, it } from 'vitest';
import { configForEndless } from './config';
import { BOOSTS, POWER_MS, STEP_MS, applyBoosts, createGame, powerOn, tick } from './game';
import type { GameState, HighwayEvent } from './types';

/* The boosts of an endless run (D-174), each at the run's start. */

const fresh = (): GameState => {
  const s = createGame(configForEndless('classic', 11));
  s.spawnDone = true;
  s.vehicles = [];
  s.items = [];
  return s;
};
/** A car right on the player's car, so the next step meets it. */
const bump = (s: GameState) => s.vehicles.push({ id: s.nextId++, kind: 'car', x: s.dist + 0.2, y: s.y, len: 1.5, paint: 0, to: -1, vy: 0, passed: false });
const steps = (s: GameState, n: number): HighwayEvent[] => {
  const all: HighwayEvent[] = [];
  for (let i = 0; i < n && s.status === 'playing'; i++) all.push(...tick(s));
  return all;
};

describe('the Highway\'s boosts', () => {
  it('offers its own power-ups and one more chance', () => {
    expect(BOOSTS).toEqual(['shield', 'slow', 'double', 'chance']);
  });

  it('a power-up runs from the first step for its usual time, not counted as picked up', () => {
    const s = fresh();
    applyBoosts(s, ['shield', 'slow', 'double']);
    steps(s, 1);
    for (const p of ['shield', 'slow', 'double'] as const) expect(powerOn(s, p)).toBe(true);
    expect(powerOn(s, 'magnet')).toBe(false);
    expect(s.powerUpsUsed).toBe(0);
    steps(s, Math.ceil(POWER_MS.shield / STEP_MS) + 1);
    expect(powerOn(s, 'shield')).toBe(false);
  });

  it('the shield boost takes the first bump', () => {
    const s = fresh();
    applyBoosts(s, ['shield']);
    bump(s);
    const ev = steps(s, 1);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'shieldBreak' }));
    expect(s.status).toBe('playing');
  });

  it('one more chance forgives the first crash, and only the first', () => {
    const s = fresh();
    applyBoosts(s, ['chance']);
    expect(s.spare).toBe(1);
    bump(s);
    expect(steps(s, 1)).toContainEqual(expect.objectContaining({ type: 'shieldBreak', spare: true }));
    expect(s.status).toBe('playing');
    expect(s.spare).toBe(0);
    // after the moment nothing can hit, the next crash ends the run
    steps(s, 120);
    bump(s);
    steps(s, 1);
    expect(s.status).toBe('lost');
  });

  it('without boosts the first crash ends the run, and an unknown or empty list changes nothing', () => {
    const s = fresh();
    applyBoosts(s, []);
    bump(s);
    steps(s, 1);
    expect(s.status).toBe('lost');
    const a = createGame(configForEndless('classic', 5));
    const b = createGame(configForEndless('classic', 5));
    applyBoosts(b, ['seedling', 'peek']);
    expect(b).toEqual(a);
  });

  it('the road is the same for the same seed, boosted or not', () => {
    const a = createGame(configForEndless('turbo', 3));
    const b = createGame(configForEndless('turbo', 3));
    applyBoosts(b, ['chance', 'double']);
    tick(a);
    tick(b);
    expect(b.vehicles).toEqual(a.vehicles);
    expect(b.items).toEqual(a.items);
  });
});
