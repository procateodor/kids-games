import logic from '../logic';
import { solve } from '../logic/solver';
import { cfg, cfgOf, ids, raw, word } from './helpers';

describe('syllable-words solver', () => {
  it.each(ids)('%s: the script solves the level and the facts are the stored ones', (id) => {
    const c = cfgOf(id);
    const r = solve(c);
    expect(r.solvable).toBe(true);
    let s = logic.init(c);
    for (const a of r.script) s = logic.reduce(s, a, c).state;
    expect(logic.evaluate(s, c).solved).toBe(true);
    expect(r.facts).toEqual(raw(id).verified);
  });
  it('facts: the words and their syllable counts', () => {
    expect(solve(cfgOf('sil-01')).facts).toEqual({ words: ['MERE'], syllables: [2] });
    expect(solve(cfgOf('sil-12')).facts).toEqual({ words: ['MERE', 'PERE'], syllables: [2, 2] });
    expect(solve(cfgOf('sil-14')).script).toEqual([{ type: 'cut', gap: 2 }, { type: 'cut', gap: 4 }, { type: 'read' }]);
  });
  it('two words share a leaf: it comes back to the tray after the first word', () => {
    const s = solve(cfgOf('sil-12')).script;
    expect(s).toEqual([
      { type: 'place', tile: 0, at: 0 }, { type: 'place', tile: 1, at: 1 }, { type: 'read' },
      { type: 'place', tile: 2, at: 0 }, { type: 'place', tile: 1, at: 1 }, { type: 'read' },
    ]);
  });
  it('a tray without a syllable, or choices without the count, are not solvable', () => {
    expect(solve(cfg({ mode: 'build', words: [word('mere', ['ME', 'RE'])], tray: ['ME', 'PE'], checking: 'live' })).solvable).toBe(false);
    expect(solve(cfg({ mode: 'count', word: word('mere', ['ME', 'RE']), choices: [1, 3] })).solvable).toBe(false);
  });
});
