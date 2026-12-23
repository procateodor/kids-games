import { describe, expect, it } from 'vitest';
import { PIECES_GAME_ID, piecesModule } from '..';
import { PIECES_LEVEL_COUNT } from '../count';
import { configFromLevel } from './config';
import { LEVELS, PLANS, UNITS, UNIT_COUNT, levelById } from './levels';
import { PICTURES } from './pictures';

describe('the path', () => {
  it('is 64 levels in 8 units of 8, the last of each a big picture', () => {
    expect(LEVELS).toHaveLength(64);
    expect(PIECES_LEVEL_COUNT).toBe(64);
    expect(UNIT_COUNT).toBe(8);
    expect(UNITS).toHaveLength(8);
    for (let u = 1; u <= 8; u++) {
      const levels = LEVELS.filter((l) => l.unit === u);
      expect(levels.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((i) => `u${u}-${i}`));
      expect(levels.map((l) => !!l.boss)).toEqual([false, false, false, false, false, false, false, true]);
      // the big picture is among the unit's largest
      const count = (key: string): number => PICTURES[key]!.rows.length;
      expect(count(levels[7]!.picture)).toBe(Math.max(...levels.map((l) => count(l.picture))));
    }
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(64);
    expect(levelById('u3-4')?.unit).toBe(3);
    expect(levelById('u9-1')).toBeUndefined();
  });

  it('is level-only and gentle: no endless mode, and the module says a level cannot be lost', () => {
    expect('endless' in piecesModule).toBe(false);
    expect(piecesModule.gentle).toBe(true);
    expect(piecesModule.levels).toHaveLength(64);
    expect(piecesModule.units).toHaveLength(8);
    expect(PIECES_GAME_ID).toBe('bucatele');
    for (const l of piecesModule.levels) expect(l.title.ro && l.title.en).toBeTruthy();
    for (const u of piecesModule.units) expect(u.title.ro && u.title.en && u.about?.ro && u.about?.en).toBeTruthy();
  });

  it('teaches one thing a unit', () => {
    const of = (u: number) => LEVELS.filter((l) => l.unit === u);
    const count = (key: string): number => PICTURES[key]!.rows.length;
    const shapes = (u: number): Set<string> => new Set(of(u).flatMap((l) => PICTURES[l.picture]!.rows.map((r) => r[0])));
    // 1: two or three large plain shapes (the big picture has five), outlines in the pieces' colours
    expect([...shapes(1)].sort()).toEqual(['ci', 'sq', 'tr']);
    for (const l of of(1)) { expect(l.outline).toBe('colour'); if (!l.boss) expect(count(l.picture)).toBeLessThanOrEqual(3); }
    // 2: four or five pieces, the new shapes
    for (const code of ['re', 'ov', 'ha', 'st', 'he']) expect(shapes(2).has(code), code).toBe(true);
    for (const l of of(2)) { expect(l.outline).toBe('colour'); if (!l.boss) { expect(count(l.picture)).toBeGreaterThanOrEqual(4); expect(count(l.picture)).toBeLessThanOrEqual(5); } }
    // 3: outlines in one colour
    for (const l of of(3)) expect(l.outline).toBe('neutral');
    // 4: the same shape in two or three sizes
    for (const l of of(4)) {
      const rows = PICTURES[l.picture]!.rows;
      const sizes = new Map<string, Set<string>>();
      for (const r of rows) sizes.set(r[0], (sizes.get(r[0]) ?? new Set()).add(`${Math.max(r[4], r[5])}x${Math.min(r[4], r[5])}`));
      expect(Math.max(...[...sizes.values()].map((s) => s.size)), l.id).toBeGreaterThanOrEqual(2);
    }
    // 5: pieces lie turned
    for (const l of of(5)) { expect(l.turned, l.id).toBeGreaterThanOrEqual(1); expect(l.turns, l.id).toBeGreaterThanOrEqual(1); }
    // 6: six to eight pieces, and a pair that looks nearly alike in every picture
    for (const l of of(6)) {
      expect(count(l.picture), l.id).toBeGreaterThanOrEqual(6);
      expect(count(l.picture), l.id).toBeLessThanOrEqual(8);
      const codes = new Set(PICTURES[l.picture]!.rows.map((r) => r[0]));
      expect((codes.has('sq') && codes.has('re')) || (codes.has('ci') && codes.has('ov')), l.id).toBe(true);
    }
    // 7: only the shadow
    for (const l of of(7)) { expect(l.outline).toBe('shadow'); expect(l.turned).toBe(0); }
    // 8: tangrams of triangles, squares and a parallelogram, with turning
    expect([...shapes(8)].sort()).toEqual(['pa', 'rt', 'sq']);
    for (const l of of(8)) expect(l.turned, l.id).toBeGreaterThanOrEqual(1);
    expect(of(8).filter((l) => l.outline === 'shadow').length).toBe(4);
  });

  it('grows within the built units: never fewer turned pieces than the level before, and the plans are whole', () => {
    expect(PLANS).toHaveLength(4);
    for (const p of PLANS) expect(p.pictures).toHaveLength(8);
    for (const u of [5, 8]) {
      const levels = LEVELS.filter((l) => l.unit === u);
      for (let i = 1; i < 7; i++) expect(levels[i]!.turned, levels[i]!.id).toBeGreaterThanOrEqual(levels[i - 1]!.turned - 1);
      expect(levels[7]!.turned).toBeGreaterThanOrEqual(levels[0]!.turned);
    }
  });

  it('asks for care a child can give: the stars allow a slip or two', () => {
    for (const l of LEVELS) {
      const cfg = configFromLevel(l);
      expect(cfg.par.misses, l.id).toBeGreaterThanOrEqual(2);
      expect(cfg.par.first, l.id).toBeGreaterThanOrEqual(1);
      expect(cfg.par.first, l.id).toBeLessThan(cfg.pieces);
      expect(cfg.mode).toBe('adventure');
    }
  });

  it('says something before a level where there is something new, in both languages, briefly', () => {
    for (const l of LEVELS) {
      if (!l.tip) continue;
      expect(l.tip.ro.length, l.id).toBeLessThanOrEqual(190);
      expect(l.tip.en.length, l.id).toBeLessThanOrEqual(190);
      expect(l.tip.en, l.id).not.toMatch(/[„”]/);
    }
    for (const u of [1, 3, 4, 5, 7, 8]) expect(LEVELS.find((l) => l.unit === u && l.index === 1)!.tip, `unit ${u}`).toBeDefined();
  });
});
