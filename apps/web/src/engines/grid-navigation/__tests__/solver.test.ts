import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import logic from '../logic';
import { configSchema, type NavConfig } from '../schema';
import type { Command } from '../logic/types';

const dir = join(import.meta.dirname, '../../../../../../content/levels/drumul-lui-tup');
const files = readdirSync(dir).filter((f) => /^nav-\d+\.json$/.test(f));

describe('grid-navigation solver and levels', () => {
  it('finds the thirty-one levels (fifteen, then sixteen more with D-120)', () => expect(files).toHaveLength(31));
  it.each(files)('13. %s is solvable and its verified block equals the solver facts; the script wins', (f) => {
    const level = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    const cfg = configSchema.parse(level.config) as NavConfig;
    expect(logic.lint(cfg, level)).toEqual([]);
    const r = logic.solve(cfg);
    expect(r.solvable).toBe(true);
    expect(r.facts).toEqual(level.verified);
    let s = logic.init(cfg);
    for (const a of r.script) s = logic.reduce(s, a, cfg).state;
    expect(logic.evaluate(s, cfg).solved).toBe(true);
  });

  it('14. property: on 40 random maps every solver script wins', () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    const palette: Command[] = ['up', 'down', 'left', 'right'].map((d) => ({ dir: d, times: 1 }) as Command).concat([{ dir: 'right', times: 2 }]);
    let solvable = 0;
    for (let n = 0; n < 40; n++) {
      const cols = 3 + Math.floor(rnd() * 5);
      const rows = 1 + Math.floor(rnd() * 5);
      const cells: string[][] = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rnd() < 0.2 ? '#' : rnd() < 0.1 ? 'C' : '.')));
      cells[0]![0] = 'S';
      cells[rows - 1]![cols - 1] = 'H';
      const map = cells.map((r) => r.join(''));
      const cfg: NavConfig = { theme: 'sunset', map, control: { mode: 'program', palette, slots: 8, speakDirections: false }, rules: { collectAllBeforeGoal: map.join('').includes('C') } };
      const r = logic.solve(cfg);
      if (!r.solvable || (r.facts as { minCommands: number }).minCommands > 8) continue;
      solvable++;
      let s = logic.init(cfg);
      for (const a of r.script) s = logic.reduce(s, a, cfg).state;
      expect(logic.evaluate(s, cfg).solved).toBe(true);
    }
    expect(solvable).toBeGreaterThan(5);
  });

  it('describe speaks both languages', () => {
    const level = JSON.parse(readFileSync(join(dir, 'nav-12.json'), 'utf8'));
    const cfg = configSchema.parse(level.config) as NavConfig;
    const s = logic.init(cfg);
    expect(logic.describe(s, cfg, 'ro')).toBe('Țup este pe rândul 1, coloana 1. Vizuina este pe rândul 2, coloana 4. Morcovi de adunat: 1. Planul este gol. Are 5 locuri.');
    expect(logic.describe(s, cfg, 'en')).toContain('Țup is in row 1, column 1.');
  });
});
