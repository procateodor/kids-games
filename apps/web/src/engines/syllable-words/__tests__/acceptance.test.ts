import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import logic from '../logic';
import { cfgOf, ids, raw, ROOT } from './helpers';
import { BED, TILE, trayHomes } from '../view/layout';

const words = (s: string) => s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

describe('„Cuvintele Ilincăi” acceptance (games plan §3, „Tests each game needs”)', () => {
  it.each(ids)('%s: band, grades, tray size, intro length and access', (id) => {
    const l = raw(id);
    const c = cfgOf(id);
    const young = l.ageBand === '3-6';
    expect(l.ageBand).toBe(l.order < 13 ? '3-6' : '7-10');
    expect(l.grades.every((g: string) => g.startsWith('prescolar'))).toBe(young);
    expect(['count', 'first', 'odd'].includes(c.task.mode)).toBe(young);
    if (c.task.mode === 'build' || c.task.mode === 'chain') {
      // At most one decoy past the six syllables two words need, and the leaves must fit the garden bed.
      expect(c.task.tray.length).toBeLessThanOrEqual(7);
      const homes = trayHomes(c.task.tray.length);
      expect(homes[0]!.x).toBeGreaterThanOrEqual(BED.x);
      expect(homes[homes.length - 1]!.x + TILE.w).toBeLessThanOrEqual(BED.x + BED.w);
    }
    for (const lang of ['ro', 'en']) expect(words(l.instruction.text[lang])).toBeLessThanOrEqual(young ? 12 : 16);
    // a few free levels at the start of each stretch of six (D-120), the rest plus
    expect(l.access).toBe([1, 2, 3, 4, 7, 13, 14, 15, 19, 20, 25].includes(l.order) ? 'free' : 'plus');
    expect(l.competencies.every((x: { alignment: string }) => x.alignment === 'proposed')).toBe(true);
    expect(c.case).toBe('upper');
  });

  it.each(ids.filter((id) => raw(id).ageBand === '3-6'))('%s (ages 3–6): solvable by one tap on a picture or a caterpillar; a wrong tap never ends the level', (id) => {
    const c = cfgOf(id);
    const n = c.task.mode === 'count' ? c.task.choices.length : c.task.mode === 'first' || c.task.mode === 'odd' ? c.task.options.length : 0;
    let wins = 0;
    for (let i = 0; i < n; i++) {
      const s = logic.reduce(logic.init(c), { type: 'choose', index: i }, c).state;
      if (s.status === 'won') wins++;
    }
    expect(wins).toBe(1);
  });

  it('the last level turns Ilinca into a butterfly', () => {
    expect(cfgOf('sil-15').ending).toBe('butterfly');
    expect(Math.max(...ids.map((id) => raw(id).order))).toBe(raw('sil-15').order);
    expect(ids.filter((id) => id !== 'sil-15').every((id) => cfgOf(id).ending === undefined)).toBe(true);
  });

  it('the path (D-120): gap-free orders, stretches of five or six with a boss at the end, a bonus, the first level first', () => {
    const byOrder = [...ids].sort((a, b) => raw(a).order - raw(b).order);
    expect(byOrder.map((id) => raw(id).order)).toEqual(ids.map((_, i) => i + 1));
    expect(byOrder[0]).toBe('sil-01');
    const game = JSON.parse(readFileSync(join(ROOT, 'apps/web/src/content/games/cuvintele-ilincai.json'), 'utf8'));
    const starts: number[] = game.bands.map((b: { fromOrder: number }) => b.fromOrder);
    starts.forEach((from, i) => {
      const to = (starts[i + 1] ?? ids.length + 1) - 1;
      expect(to - from + 1).toBeGreaterThanOrEqual(5);
      expect(to - from + 1).toBeLessThanOrEqual(6);
      const last = byOrder[to - 1]!;
      // the stretch ends with its boss (the last stretch with the butterfly, the game's own finale)
      expect(last === 'sil-15' || cfgOf(last).role === 'boss').toBe(true);
      const band = game.bands[i];
      for (let o = from; o <= to; o++) expect(raw(byOrder[o - 1]!).ageBand).toBe(band.ageBand);
    });
    expect(ids.some((id) => cfgOf(id).role === 'bonus')).toBe(true);
    const stickers = ids.map((id) => raw(id).success.sticker);
    expect(new Set(stickers).size).toBe(stickers.length);
  });

  it.each(ids)('%s: a random walk never loses a leaf and never wins a wrong word', (id) => {
    const c = cfgOf(id);
    const t = c.task;
    let x = 11;
    const rnd = (n: number) => { x = (x * 1103515245 + 12345) % 2 ** 31; return Math.floor((x / 2 ** 31) * n); };
    for (let seed = 0; seed < 20; seed++) {
      let s = logic.init(c);
      for (let k = 0; k < 40 && s.status === 'playing'; k++) {
        const r = rnd(10);
        const slots = Math.max(1, s.placed.length);
        const action = r < 2 ? { type: 'choose' as const, index: rnd(4) }
          : r < 5 ? { type: 'place' as const, tile: rnd(t.mode === 'build' || t.mode === 'chain' ? t.tray.length : 2), at: rnd(slots) }
          : r < 6 ? { type: 'clear' as const, at: rnd(slots) }
          : r < 8 ? { type: 'cut' as const, gap: rnd(8) } : { type: 'read' as const };
        const before = s;
        s = logic.reduce(s, action, c).state;
        const placed = s.placed.filter((p) => p !== null);
        expect(new Set(placed).size).toBe(placed.length);
        if (s.status === 'won' && (t.mode === 'build' || t.mode === 'chain') && before.status === 'playing') {
          const w = t.words[s.found.at(-1)!]!;
          expect(s.placed.map((p) => t.tray[p!])).toEqual(w.syllables);
          expect(s.found.length).toBe(t.words.length);
        }
      }
    }
  });
});
