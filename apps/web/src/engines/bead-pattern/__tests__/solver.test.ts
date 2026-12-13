import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import logic, { inferPeriod } from '../logic';
import { solve } from '../logic/solver';
import { configSchema, type ModConfig } from '../schema';

const dir = join(import.meta.dirname, '../../../../../../content/levels/margelele-lui-martinel');
const ids = Array.from({ length: 15 }, (_, i) => `mod-${String(i + 1).padStart(2, '0')}`);
const raw = (id: string) => JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8'));
const cfgOf = (id: string): ModConfig => configSchema.parse(raw(id).config);

describe('bead-pattern solver', () => {
  it.each(ids)('%s: the script solves the level and the facts are the stored ones', (id) => {
    const c = cfgOf(id);
    const r = solve(c);
    expect(r.solvable).toBe(true);
    let s = logic.init(c);
    for (const a of r.script) s = logic.reduce(s, a, c).state;
    expect(logic.evaluate(s, c).solved).toBe(true);
    expect(r.facts).toEqual(raw(id).verified);
    for (const a of r.facts.answers) expect(c.tray[a.tile]).toBe(c.sequence[a.at]);
  });
  it('periods: two colours, three beads, two rules at once, the long cord', () => {
    expect(['mod-01', 'mod-05', 'mod-09', 'mod-13', 'mod-15'].map((id) => inferPeriod(cfgOf(id)))).toEqual([2, 3, 6, 3, 6]);
    expect(solve(cfgOf('mod-07')).facts.period).toBeNull();
  });
  it('a decoy is tapped off before its place is filled; on-request levels end with „Leagă!”', () => {
    const s = logic.solve(cfgOf('mod-15')).script;
    expect(s[0]).toEqual({ type: 'clear', at: 7 });
    expect(s[1]).toMatchObject({ type: 'place', at: 7 });
    expect(s.at(-1)).toEqual({ type: 'tie' });
    expect(logic.solve(cfgOf('mod-01')).script).toEqual([{ type: 'place', tile: 0, at: 5 }]);
  });
  it('a tray without an answer is not solvable', () => {
    const c = { ...cfgOf('mod-01'), tray: ['circle-red', 'circle-yellow'] };
    expect(logic.solve(c).solvable).toBe(false);
  });
});
