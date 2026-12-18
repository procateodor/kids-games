import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import logic, { editableAt, shownAt } from '../logic';
import { solve } from '../logic/solver';
import { configSchema, type ModConfig } from '../schema';
import type { ModState } from '../logic/types';

const dir = join(import.meta.dirname, '../../../../../../content/levels/margelele-lui-martinel');
const ids = Array.from({ length: 30 }, (_, i) => `mod-${String(i + 1).padStart(2, '0')}`);
const raw = (id: string) => JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8'));
const cfgOf = (id: string): ModConfig => configSchema.parse(raw(id).config);
const words = (s: string) => s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const firstEmpty = (s: ModState, c: ModConfig) => c.sequence.findIndex((_, i) => editableAt(c, i) && shownAt(s, c, i) === null);

describe('„Mărgelele lui Martinel” acceptance (games plan §3, „Tests each game needs”)', () => {
  it.each(ids)('%s: ranges, tray size and intro length suit the band', (id) => {
    const l = raw(id);
    const c = cfgOf(id);
    const young = l.ageBand === '3-6';
    expect(l.ageBand).toBe(l.order <= 15 ? '3-6' : '7-10');
    expect(l.grades.every((g: string) => g.startsWith('prescolar'))).toBe(young);
    expect(c.tray.length).toBeLessThanOrEqual(young ? 5 : 7);
    for (const lang of ['ro', 'en']) expect(words(l.instruction.text[lang])).toBeLessThanOrEqual(young ? 12 : 16);
    // D-120: a few free levels open each stretch of five (games/margelele-lui-martinel.json `bands`)
    expect(l.access).toBe([1, 2, 3, 4, 6, 11, 16, 17, 21, 22, 26].includes(l.order) ? 'free' : 'plus');
  });

  it.each(ids.filter((id) => raw(id).ageBand === '3-6'))('%s (ages 3–6): solvable by taps alone, each tap going to the active (first empty) place', (id) => {
    const c = cfgOf(id);
    let s = logic.init(c);
    for (const a of solve(c).facts.answers) {
      expect(firstEmpty(s, c)).toBe(a.at);
      s = logic.reduce(s, { type: 'place', tile: a.tile, at: firstEmpty(s, c) }, c).state;
    }
    expect(s.status).toBe('won');
  });

  it('the orders run 1…30 with no gap, the first level first, and every stretch starts where a band does', () => {
    const orders = ids.map((id) => raw(id).order).sort((a, b) => a - b);
    expect(orders).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(raw('mod-01').order).toBe(1);
    const game = JSON.parse(readFileSync(join(dir, '../../../apps/web/src/content/games/margelele-lui-martinel.json'), 'utf8'));
    expect(game.bands.map((b: { fromOrder: number }) => b.fromOrder)).toEqual([1, 6, 11, 16, 21, 26]);
  });

  it.each(ids)('%s: a random walk never loses a tile and never wins a wrong cord', (id) => {
    const c = cfgOf(id);
    let x = 7;
    const rnd = (n: number) => { x = (x * 1103515245 + 12345) % 2 ** 31; return Math.floor((x / 2 ** 31) * n); };
    for (let seed = 0; seed < 20; seed++) {
      let s = logic.init(c);
      for (let k = 0; k < 40 && s.status === 'playing'; k++) {
        const r = rnd(10);
        const action = r < 6 ? { type: 'place' as const, tile: rnd(c.tray.length), at: rnd(c.sequence.length) }
          : r < 9 ? { type: 'clear' as const, at: rnd(c.sequence.length) } : { type: 'tie' as const };
        s = logic.reduce(s, action, c).state;
        const placed = s.placed.filter((t) => t !== null);
        expect(new Set(placed).size).toBe(placed.length);
        if (s.status === 'won') expect(c.sequence.every((t, i) => shownAt(s, c, i) === t)).toBe(true);
      }
    }
  });
});
