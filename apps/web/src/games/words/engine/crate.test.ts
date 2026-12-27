import { describe, expect, it } from 'vitest';
import { LEX, crate, rest, run, typed } from '../dev/testing';
import { botMove, newMind } from './bot';
import { ask, joins, reach, reshape, shuffle, submit, tap } from './game';
import { isRude, plain } from './lexicon';
import { near, neighbours } from './pile';
import { outcomeOf } from './scoring';
import { rudeIn, wordsIn } from './search';
import type { GameState } from './types';

/** How deep the worst two stones lie in each other, and how far one is out of the crate. */
function worst(s: GameState): number {
  let most = 0;
  s.stones.forEach((a, i) => {
    most = Math.max(most, a.r - a.x, a.x + a.r - s.w, a.y + a.r);
    for (const b of s.stones.slice(i + 1)) most = Math.max(most, a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y));
  });
  return most;
}
/** Stones with nothing under them. */
const hanging = (s: GameState) => s.stones.filter((a) => a.y < -a.r - 0.03 && !s.stones.some((b) => b !== a && b.y > a.y && Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + 0.03));
const net = (s: GameState) => ({ ch: s.stones.map((a) => a.ch), next: neighbours(s.stones) });
const say = (s: GameState, ids: readonly number[]) => { for (const id of ids) tap(s, id); submit(s); };

describe('the crate’s stones', () => {
  it.each([1, 2, 3])('fall, and lie still within three and a half seconds: nothing overlaps, nothing hangs (seed %i)', (seed) => {
    const s = crate('turbo', 'ro', seed);
    let steps = 0;
    while (!s.lying && steps < 1000) { run(s, 1); steps++; }
    expect(steps).toBeLessThan(60 * 3.5);
    expect(s.stones).toHaveLength(27);
    expect(worst(s)).toBeLessThan(0.02);
    expect(hanging(s)).toEqual([]);
    const was = s.stones.map((a) => [a.x, a.y]);
    run(s, 120);
    expect(s.stones.map((a) => [a.x, a.y])).toEqual(was);
  });

  it('a stone whose neighbours at the side stay falls when what bore it is gone', () => {
    let fell = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = crate('classic', 'ro', seed);
      rest(s);
      const mid = (a: { x: number; y: number }) => Math.abs(a.x - s.w / 2) - a.y * 0.01;
      const low = s.stones.slice().sort((a, b) => b.y - a.y).slice(0, 4).sort((a, b) => mid(a) - mid(b))[0]!;
      const over = s.stones.filter((b) => b !== low && b.y < low.y && Math.hypot(low.x - b.x, low.y - b.y) < low.r + b.r + 0.03);
      s.stones = s.stones.filter((a) => a !== low); s.rest = 0; s.lying = null;
      const y = over.map((b) => b.y);
      run(s, 90);
      if (over.some((b, i) => b.y > y[i]! + 0.1)) fell++;
      expect(hanging(s), `${seed}`).toEqual([]);
    }
    expect(fell).toBeGreaterThan(1);
  });

  it('the same seed gives the same crate', () => {
    const look = () => { const s = crate('calm', 'en', 9); rest(s); return s.stones.map((a) => `${a.ch}${a.x}${a.y}`).join(); };
    expect(look()).toBe(look());
  });

  it('after the crate changes shape the friend points at a word that lies there now, not at one of the old heap', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = crate('classic', 'ro', seed);
      rest(s);
      ask(s);
      reshape(s, 8.2);
      rest(s);
      ask(s);
      const way = s.hint?.ids.map((id) => s.stones.find((a) => a.id === id)!) ?? [];
      expect(way.length).toBeGreaterThan(2);
      expect(way.every((a, k) => !k || near(way[k - 1]!, a))).toBe(true);
    }
  });

  it('takes the screen’s shape when it is turned, letters and all', () => {
    const s = crate('classic', 'ro', 4);
    rest(s);
    const was = s.stones.map((a) => a.ch).join('');
    reshape(s, 9);
    run(s, 30);
    expect(s.stones.map((a) => a.ch).join('')).toBe(was);
    rest(s);
    expect(worst(s)).toBeLessThan(0.02);
    reshape(s, 4.2);
    rest(s);
    expect(worst(s)).toBeLessThan(0.02);
  });

  it('with reduced motion everything is where it comes to lie at once', () => {
    const s = crate('classic', 'ro', 4);
    s.swift = true;
    run(s, 3);
    expect(s.lying?.length).toBeGreaterThan(0);
    say(s, s.lying![0]!.ids);
    // (a fifth of a second: where the new stones say something rude one is changed, and the heap lies again)
    run(s, 12);
    expect(s.lying).not.toBeNull();
    expect(s.stones).toHaveLength(23);
  });
});

describe('words in the crate', () => {
  it.each([['ro', 1], ['ro', 2], ['en', 1], ['en', 2]] as const)('there are always some, common ones first, and never a rude one (%s, seed %i)', (loc, seed) => {
    const s = crate('classic', loc, seed); const mind = newMind(3);
    let looked = 0;
    for (let i = 0; i < 60 * 20 && s.status === 'playing'; i++) {
      const fresh = !s.lying;
      botMove(s, mind); run(s, 1);
      if (fresh && s.lying) { looked++; expect(s.lying.length > 0 || s.sack === 0).toBe(true); expect(rudeIn(net(s), LEX[loc])).toBeNull(); expect(s.stones.every((a) => a.ch)).toBe(true); }
    }
    expect(looked).toBeGreaterThan(4);
  });

  it('a line joins only stones that touch, or nearly', () => {
    const s = crate();
    rest(s);
    const a = s.stones[0]!;
    reach(s, a.id);
    for (const b of s.stones) if (b !== a) expect(joins(s, b.id)).toBe(near(a, b));
    const far = s.stones.find((b) => b !== a && !near(a, b))!;
    expect(reach(s, far.id)).toBe(false);
    expect(s.path).toEqual([a.id]);
  });

  it('a word hops out, new stones tumble in, and the sack pays for them', () => {
    const s = crate();
    rest(s);
    const three = s.lying!.find((w) => w.word.length === 3)!;
    const sack = s.sack;
    say(s, three.ids);
    const seen = rest(s);
    expect(seen.filter((e) => e.type === 'pop')).toHaveLength(3);
    expect(s.stones).toHaveLength(23);
    expect(s.stones.some((a) => three.ids.includes(a.id))).toBe(false);
    expect(s.sack).toBe(sack - 3);
    expect(s.longest).toBe(three.word);
  });

  it('a word of five letters brings letters back and a golden stone', () => {
    let s = crate(); let long: { word: string; ids: number[] } | undefined;
    for (let seed = 1; seed < 20 && !long; seed++) { s = crate('classic', 'ro', seed); rest(s); long = s.lying!.find((w) => w.word.length === 5); }
    const sack = s.sack;
    say(s, long!.ids);
    const told = rest(s);
    expect(s.sack).toBe(sack - 5 + s.cfg.crate!.back[5]!);
    const gold = s.stones.filter((a) => a.gold);
    expect(gold).toHaveLength(1);
    // it is told which stone the letters became, once; and it is the last one to drop in, on top of the others
    expect(told.filter((e) => e.type === 'golden')).toEqual([{ type: 'golden', id: gold[0]!.id, n: 5 }]);
    expect(told.filter((e) => e.type === 'drop').at(-1)).toEqual({ type: 'drop', id: gold[0]!.id });
  });
  it('no golden stone is told of after a short word, nor when the sack has none to give', () => {
    let s = crate(); rest(s);
    say(s, s.lying!.find((w) => w.word.length < 5)!.ids);
    expect(rest(s).some((e) => e.type === 'golden')).toBe(false);
    let long: { word: string; ids: number[] } | undefined;
    for (let seed = 1; seed < 20 && !long; seed++) { s = crate('classic', 'ro', seed); rest(s); long = s.lying!.find((w) => w.word.length === 5); }
    s.sack = 0; s.crate = { ...s.crate!, back: [0] };
    say(s, long!.ids);
    expect(rest(s).some((e) => e.type === 'golden')).toBe(false);
  });

  it('a try that finds nothing costs nothing, but a letter of the sack in Turbo', () => {
    for (const [d, cost] of [['classic', 0], ['turbo', 1]] as const) {
      const s = crate(d, 'ro', 2);
      rest(s);
      // three stones in a row that are no word
      const n = net(s); const known = wordsIn(n, LEX.ro);
      let ids: number[] | null = null;
      for (let i = 0; i < n.ch.length && !ids; i++) for (const j of n.next[i]!) for (const k of n.next[j]!) if (k !== i && !ids && !known.has(n.ch[i]! + n.ch[j]! + n.ch[k]!)) ids = [i, j, k].map((q) => s.stones[q]!.id);
      const sack = s.sack;
      say(s, ids!);
      expect(s.sack).toBe(sack - cost);
      expect(s.status).toBe('playing');
      expect(run(s, 1).some((e) => e.type === 'no' && e.cost === (cost > 0))).toBe(true);
    }
  });

  it('a keyboard without marks writes words that have them', () => {
    let done = 0;
    for (let seed = 1; seed < 12 && done < 2; seed++) {
      const s = crate('classic', 'ro', seed);
      rest(s);
      const w = s.lying!.find((q) => /[ăâîșț]/.test(q.word) && !s.lying!.some((z) => z !== q && [...z.word].map(plain).join('') === [...q.word].map(plain).join('')));
      if (!w) continue;
      if (typed(s, [...w.word].map(plain).join(''))) done++;
    }
    expect(done).toBe(2);
  });

  it('a friend shows a word that lies there; a shake leaves the letters as they were', () => {
    const s = crate();
    rest(s);
    ask(s);
    expect(s.lying!.some((w) => w.ids.join() === s.hint!.ids.join())).toBe(true);
    const said = () => s.stones.map((a) => a.ch).join('');
    const was = said();
    shuffle(s); run(s, 30);
    expect(said()).toBe(was);
    rest(s);
    expect(s.lying!.length).toBeGreaterThan(0);
  });

  it('ends by itself when the sack is empty and no word is left', () => {
    const s = crate('turbo', 'en', 2); const mind = newMind(2);
    for (let i = 0; i < 60 * 120 && s.status === 'playing'; i++) { botMove(s, mind); run(s, 1); }
    expect(s.status).toBe('lost');
    expect(s.sack).toBe(0);
    expect(outcomeOf(s)?.score).toBe(s.score);
    expect(s.score).toBeGreaterThan(0);
  });
});

describe('what must not be read', () => {
  it('is kept as numbers, and a good word of the language stays good', () => {
    for (const loc of ['ro', 'en'] as const) for (const w of ['casa', 'pisica', 'apple', 'house']) expect(isRude(w, LEX[loc])).toBe(false);
  });
});
