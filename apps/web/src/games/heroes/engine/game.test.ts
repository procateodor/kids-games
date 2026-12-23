import { describe, expect, it } from 'vitest';
import { botMove } from './bot';
import { BASE_TEAM, configForEndless, configFromLevel, equip } from './config';
import { HEROES } from './data';
import { HERO_X, REST_STEPS, RIVAL_X, bestTeam, canRelease, cellIndex, createGame, grumpsUp, heroesUp, place, placed, ready, release, setAuto, tick, unplace } from './game';
import { LEVELS } from './levels';
import type { GameConfig, GameEvent, GameState, HeroId, RivalSpec, TeamConfig, Unit } from './types';

const team = (ids: HeroId[], more: Partial<TeamConfig> = {}): TeamConfig => ({ ...BASE_TEAM, roster: ids.map((id) => ({ id, stars: 1 })), ...more });
const cfg = (rivals: RivalSpec[], t: TeamConfig = BASE_TEAM, more: Partial<GameConfig> = {}): GameConfig => ({
  mode: 'adventure', levelId: 'test', seed: 7, land: 0, team: t, rivals, rivalK: 1, sulkK: 1, boss: -1, clockSec: 120, parSec: 60, ...more,
});
const MOF: RivalSpec = { kind: 'mof', col: 0, lane: 1 };
const hero = (s: GameState, id: HeroId): Unit => s.units.find((u) => u.hero === id)!;
const grump = (s: GameState, n = 0): Unit => s.units.filter((u) => u.side === 1)[n]!;
/** Plays until something of a kind happens (or for a while), and gives everything that happened. */
function until(s: GameState, type: GameEvent['type'], steps = 6000): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < steps && s.status === 'playing'; i++) {
    const ev = tick(s);
    all.push(...ev);
    if (ev.some((e) => e.type === type)) break;
  }
  return all;
}
const signature = (s: GameState): string => `${s.status} ${s.step} ${s.score} ${s.rng} ${s.units.map((u) => `${Math.round(u.hp)}@${u.x.toFixed(3)}`).join(',')}`;

describe('the grid', () => {
  it('starts on the grid with the best team already placed, and time does not pass there', () => {
    const s = createGame(cfg([MOF]));
    expect(s.stage).toBe('place');
    expect(placed(s)).toBe(3);
    // the guard stands in the front column, the helper at the back
    expect(s.grid.indexOf('martinel') % 3).toBe(2);
    expect(s.grid.indexOf('ilinca') % 3).toBe(0);
    for (let i = 0; i < 30; i++) expect(tick(s)).toHaveLength(0);
    expect(s.timeMs).toBe(0);
    expect(s.step).toBe(0);
  });

  it('places, moves, swaps and takes off; a sixth hero and a stranger are refused', () => {
    const s = createGame(cfg([MOF], team(['tup', 'martinel', 'ilinca', 'zuzu', 'oac', 'ghimpi'])));
    s.grid.fill('');
    expect(place(s, 'tup', 0)).toBe(true);
    expect(place(s, 'martinel', 1)).toBe(true);
    expect(place(s, 'tup', 1)).toBe(true);
    expect(s.grid.slice(0, 2)).toEqual(['martinel', 'tup']);
    expect(place(s, 'tup', 8)).toBe(true);
    expect(s.grid[1]).toBe('');
    for (const [i, id] of (['ilinca', 'zuzu', 'oac'] as const).entries()) expect(place(s, id, 2 + i)).toBe(true);
    expect(placed(s)).toBe(5);
    expect(place(s, 'ghimpi', 6)).toBe(false);
    // on a taken cell the newcomer takes the place of whoever stood there
    expect(place(s, 'ghimpi', 8)).toBe(true);
    expect(s.grid).not.toContain('tup');
    expect(place(s, 'nori', 5)).toBe(false);
    expect(unplace(s, 8)).toBe(true);
    expect(unplace(s, 8)).toBe(false);
    expect(placed(s)).toBe(4);
  });

  it('keeps the lineup it is given, without strangers or doubles', () => {
    const lineup: (HeroId | '')[] = ['tup', 'tup', 'nori', '', 'martinel', '', '', '', ''];
    const s = createGame(cfg([MOF], { ...BASE_TEAM, lineup }));
    expect(s.grid).toEqual(['tup', '', '', '', 'martinel', '', '', '', '']);
  });

  it('the best team has one of each role when there is one, and those who cheer the rivals best', () => {
    const s = createGame(cfg([{ kind: 'plici', col: 0, lane: 1 }], team(['tup', 'martinel', 'ilinca', 'zuzu', 'oac', 'ghimpi', 'tibi', 'rica'])));
    bestTeam(s);
    const roles = s.grid.filter((id): id is HeroId => id !== '').map((id) => HEROES[id].role).sort();
    expect(roles).toEqual(['cheer', 'guard', 'help', 'toss', 'trick']);
    // the rival is of the pond: the meadow cheers it best, so the rabbit goes before the frog and the swallow
    expect(s.grid).toContain('tup');
  });

  it('goes only with somebody on the grid; then the heroes stand where they were put, the front column first among the portraits', () => {
    const s = createGame(cfg([MOF]));
    s.grid.fill('');
    expect(ready(s)).toBe(false);
    place(s, 'ilinca', cellIndex(0, 0));
    place(s, 'martinel', cellIndex(2, 1));
    expect(ready(s)).toBe(true);
    expect(s.stage).toBe('match');
    expect(s.team.map((id) => s.units.find((u) => u.id === id)!.hero)).toEqual(['martinel', 'ilinca']);
    expect(hero(s, 'martinel').x).toBe(HERO_X[2]);
    expect(hero(s, 'ilinca').y).toBe(0);
    expect(grump(s).x).toBe(RIVAL_X[0]);
    expect(place(s, 'tup', 4)).toBe(false);
    expect(tick(s)[0]).toEqual({ type: 'go' });
  });

  it('takes the camp\'s newest team while it waits behind the start panel', () => {
    const s = createGame(cfg([MOF]));
    equip(s, team(['tup', 'martinel', 'ilinca', 'zuzu'], { level: 5 }));
    expect(s.grid).toContain('zuzu');
    ready(s);
    expect(hero(s, 'tup').max).toBeGreaterThan(190);
  });
});

describe('the match', () => {
  it('is the same match for the same seed and the same moves', () => {
    const run = () => { const s = createGame(configFromLevel(LEVELS[6]!)); for (let i = 0; i < 4000 && s.status === 'playing'; i++) { botMove(s); tick(s); } return signature(s); };
    expect(run()).toBe(run());
  });

  it('heroes walk into reach, cheer, and the Grump dances off: the stage is won', () => {
    const s = createGame(cfg([MOF]));
    ready(s);
    const all = until(s, 'won');
    expect(s.status).toBe('won');
    expect(all.some((e) => e.type === 'cheer')).toBe(true);
    expect(all.some((e) => e.type === 'sulk')).toBe(true);
    expect(all.find((e) => e.type === 'gone')).toMatchObject({ grump: 'mof', points: 10 });
    expect(s.cheered).toBe(1);
    expect(s.score).toBeGreaterThan(60);
    expect(tick(s)).toHaveLength(0);
  });

  it('a move fills the spark; a full one waits for the player, then its special goes and is told', () => {
    const s = createGame(cfg([{ ...MOF }, { kind: 'ghem', col: 0, lane: 0 }]));
    ready(s);
    expect(canRelease(s, 0)).toBe(false);
    expect(release(s, 0)).toBe(false);
    const all = until(s, 'ready');
    const e = all.find((x) => x.type === 'ready')!;
    const slot = (e as Extract<GameEvent, { type: 'ready' }>).slot;
    expect(canRelease(s, slot)).toBe(true);
    for (let i = 0; i < 60; i++) tick(s);
    expect(s.specials).toBe(0);
    expect(release(s, slot)).toBe(true);
    expect(s.specials).toBe(1);
    expect(canRelease(s, slot)).toBe(false);
    const next = tick(s);
    expect(next.some((x) => x.type === 'special' && x.slot === slot)).toBe(true);
  });

  it('on auto the specials go by themselves', () => {
    const s = createGame(cfg([{ kind: 'ghem', col: 0, lane: 1 }, { kind: 'ghem', col: 0, lane: 0 }]));
    setAuto(s, true);
    ready(s);
    until(s, 'special');
    expect(s.specials).toBe(1);
  });

  it('a family cheers the next one on the wheel a quarter better', () => {
    const amount = (kind: 'mof' | 'plici'): number => {
      const s = createGame(cfg([{ kind, col: 0, lane: 1 }], team(['tup'])));
      ready(s);
      const e = until(s, 'cheer').find((x) => x.type === 'cheer') as Extract<GameEvent, { type: 'cheer' }>;
      expect(e.edge).toBe(kind === 'plici');
      return e.amount;
    };
    expect(amount('plici') / amount('mof')).toBeCloseTo(1.25, 1);
  });

  it('a helper gives pep back to the friend who has the least', () => {
    const s = createGame(cfg([{ kind: 'ghem', col: 0, lane: 1 }]));
    ready(s);
    hero(s, 'tup').hp = 40;
    const e = until(s, 'restore').find((x) => x.type === 'restore') as Extract<GameEvent, { type: 'restore' }>;
    expect(e.to).toBe(hero(s, 'tup').id);
  });

  it('a Grump goes for the guard in the next row before whoever stands behind in its own', () => {
    const s = createGame(cfg([MOF], { ...BASE_TEAM, lineup: ['', '', '', '', 'ilinca', '', '', '', 'martinel'] }));
    ready(s);
    const e = until(s, 'sulk').find((x) => x.type === 'sulk') as Extract<GameEvent, { type: 'sulk' }>;
    expect(e.to).toBe(hero(s, 'martinel').id);
  });

  it('a hero out of pep sits down, and gets up again after a breather', () => {
    const s = createGame(cfg([{ kind: 'ghem', col: 0, lane: 1 }, { kind: 'ghem', col: 0, lane: 0 }], team(['martinel', 'tup'])));
    ready(s);
    const m = hero(s, 'martinel');
    m.hp = 1;
    const all = until(s, 'rest');
    expect(all.find((e) => e.type === 'rest')).toMatchObject({ hero: 'martinel' });
    expect(m.alive).toBe(false);
    expect(s.rested).toBe(1);
    const at = s.step;
    const woke = until(s, 'wake');
    expect(woke.find((e) => e.type === 'wake')).toMatchObject({ hero: 'martinel' });
    expect(Math.abs(s.step - at - REST_STEPS)).toBeLessThanOrEqual(1);
    expect(m.alive).toBe(true);
    expect(m.hp).toBeGreaterThan(0);
  });

  it('is lost when the whole team rests at once, and when the clock runs out', () => {
    const a = createGame(cfg([MOF], team(['ilinca']), { rivalK: 5, sulkK: 5 }));
    ready(a);
    const lost = until(a, 'lost');
    expect(lost.at(-1)).toEqual({ type: 'lost', cause: 'rest' });
    expect(a.status).toBe('lost');

    const b = createGame(cfg([{ kind: 'ghem', col: 0, lane: 1 }], team(['ilinca']), { rivalK: 40, sulkK: 0.001, clockSec: 20 }));
    ready(b);
    until(b, 'lost', 5000);
    expect(b.cause).toBe('clock');
    expect(b.step).toBe(20 * 60);
  });

  it('a team of three of one family, and one of each, has its bonus', () => {
    const trio = createGame(cfg([MOF], team(['tup', 'ilinca', 'zuzu', 'martinel'])));
    ready(trio);
    expect(trio.bonus).toEqual({ trio: true, full: false, rainbow: false });
    expect(hero(trio, 'tup').max).toBe(Math.round(190 * 1.12));
    const rainbow = createGame(cfg([MOF], team(['tup', 'oac', 'martinel', 'mimi'])));
    ready(rainbow);
    expect(rainbow.bonus.rainbow).toBe(true);
    const full = createGame(cfg([MOF], team(['tup', 'ilinca', 'zuzu', 'ghimpi', 'tibi'])));
    ready(full);
    expect(full.bonus.full).toBe(true);
  });
});

describe('the Grumps\' habits and the bosses', () => {
  it('a Twin leaves two Little Grumps behind', () => {
    const s = createGame(cfg([{ kind: 'geaman', col: 0, lane: 1 }]));
    ready(s);
    grump(s).hp = 1;
    until(s, 'gone');
    expect(s.units.filter((u) => u.grump === 'mini' && u.alive)).toHaveLength(2);
    expect(s.status).toBe('playing');
    until(s, 'won');
    expect(s.status).toBe('won');
  });

  it('a Mirror copies a special a moment later', () => {
    const s = createGame(cfg([{ kind: 'oglinda', col: 2, lane: 1 }, { kind: 'ghem', col: 0, lane: 1 }]));
    ready(s);
    const tup = hero(s, 'tup');
    until(s, 'cheer');
    tup.spark = 100;
    expect(release(s, tup.slot)).toBe(true);
    const all = until(s, 'mirror', 200);
    expect(all.at(-1)).toMatchObject({ type: 'sulk' });
    expect(all.find((e) => e.type === 'mirror')).toMatchObject({ kind: 'cheer' });
  });

  it('a Shade hides: nobody can cheer it meanwhile', () => {
    const s = createGame(cfg([{ kind: 'umbra', col: 0, lane: 1 }]));
    ready(s);
    for (let i = 0; i < 2000 && grump(s).hideT === 0; i++) tick(s);
    expect(grump(s).hideT).toBeGreaterThan(0);
    const hp = grump(s).hp;
    for (let i = 0; i < 100; i++) tick(s);
    expect(grump(s).hp).toBe(hp);
  });

  it('a boss puffs up before its move; dazzled in time, the move never comes', () => {
    const boss: RivalSpec = { kind: 'boss', col: 1, lane: 1 };
    const a = createGame(cfg([boss], BASE_TEAM, { boss: 0 }));
    ready(a);
    const told = until(a, 'tell');
    expect(told.at(-1)).toMatchObject({ type: 'tell', boss: 0 });
    const all = until(a, 'pattern');
    expect(all.filter((e) => e.type === 'sulk').length).toBeGreaterThanOrEqual(3);

    const b = createGame(cfg([boss], BASE_TEAM, { boss: 0 }));
    ready(b);
    until(b, 'tell');
    grump(b).dazeT = 30;
    const hushed = until(b, 'hush', 10);
    expect(hushed.at(-1)).toMatchObject({ type: 'hush' });
    expect(grump(b).tell).toBe(0);
  });

  it('every boss and every kind of Grump plays to an end without a hitch', () => {
    for (let boss = 0; boss < 12; boss++) {
      const s = createGame(cfg([{ kind: 'boss', col: 1, lane: 1 }, MOF], team(['tup', 'martinel', 'ilinca', 'ula', 'sori'], { level: 6 }), { boss, clockSec: 150 }));
      for (let i = 0; i < 12000 && s.status === 'playing'; i++) { botMove(s); tick(s); }
      expect(s.status, `boss ${boss}`).not.toBe('playing');
      expect(s.step).toBeLessThanOrEqual(150 * 60);
      for (const u of s.units) { expect(Number.isFinite(u.hp)).toBe(true); expect(Number.isFinite(u.x)).toBe(true); }
    }
  });

  it('every hero\'s special does something', () => {
    for (const id of Object.keys(HEROES) as HeroId[]) {
      const s = createGame(cfg([{ kind: 'ghem', col: 0, lane: 1 }, { kind: 'ghem', col: 0, lane: 0 }, { kind: 'plici', col: 2, lane: 2 }], team([id, 'martinel', 'tup'].filter((x, i, a) => a.indexOf(x) === i) as HeroId[], { level: 10 })));
      ready(s);
      for (let i = 0; i < 240; i++) tick(s);
      for (const u of s.units) if (u.side === 0) u.hp = u.max * 0.5;
      const u = hero(s, id);
      u.spark = 100;
      expect(release(s, u.slot), id).toBe(true);
      const ev = tick(s);
      expect(ev[0], id).toMatchObject({ type: 'special', hero: id });
      expect(ev.filter((e) => e.type === 'cheer' || e.type === 'restore' || e.type === 'cloud').length, id).toBeGreaterThan(0);
    }
  });
});

describe('the Cloud Tower', () => {
  it('goes from floor to floor with the pep the team has left, rests on every fifth, and ends', () => {
    const s = createGame(configForEndless('calm', 3, team(['tup', 'martinel', 'ilinca', 'zuzu', 'oac'], { level: 8 })));
    expect(s.cfg.mode).toBe('endless');
    const floors: number[] = [];
    let rests = 0;
    let longest = 0;
    let began = 0;
    for (let i = 0; i < 400_000 && s.status === 'playing'; i++) {
      botMove(s);
      for (const e of tick(s)) if (e.type === 'floor') { floors.push(e.floor); if (e.rest) rests++; longest = Math.max(longest, s.step - began); began = s.step; }
    }
    expect(s.status).toBe('lost');
    expect(floors.length).toBeGreaterThanOrEqual(4);
    expect(floors).toEqual(floors.map((_, i) => i + 1));
    expect(rests).toBe(Math.floor(floors.length / 5));
    // no floor is longer than its clock (and the walk to it)
    expect(longest).toBeLessThanOrEqual(120 * 60 + 200);
    expect(s.score).toBeGreaterThan(floors.length * 100);
    expect(heroesUp(s) === 0 || s.clock <= 0).toBe(true);
    expect(grumpsUp(s)).toBeGreaterThan(0);
  }, 60_000);

  it('deals the same floors from the same seed, and other floors from another', () => {
    const rivals = (seed: number) => createGame(configForEndless('classic', seed)).units.filter((u) => u.side === 1).map((u) => `${u.grump}${u.x},${u.y}`).join(' ');
    expect(rivals(5)).toBe(rivals(5));
    expect(new Set([1, 2, 3, 4, 5, 6].map(rivals)).size).toBeGreaterThan(1);
  });
});
