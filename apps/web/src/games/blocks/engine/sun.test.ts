import { describe, expect, it } from 'vitest';
import { botPlan } from './bot';
import { configForEndless, configFromLevel, readPlot } from './config';
import { SWEEP_POINTS, bloomed, createGame, pickPoints, place, plantable, reachOf } from './game';
import { hintNow } from './hint';
import { LEVELS, levelById } from './levels';
import { N, bits, fullBeds, put, sow, sunAt } from './plot';
import { CAN, shapeAt, shapeById } from './shapes';
import { FREE, SUN, type BlocksEvent, type GameState } from './types';

/** A run on a plot drawn as eight lines (`s` a sunflower), with the tray set by hand. */
function game(plot: string[], tray: string[], sun = true): GameState {
  const s = createGame({ ...configFromLevel(LEVELS[0]!, 7), plot: readPlot(plot), goal: null, mode: 'endless', sun });
  s.tray = [0, 1, 2].map((i) => (tray[i] ? { shape: tray[i] === 'can' ? CAN : shapeById(tray[i]).index, id: 100 + i } : null));
  return s;
}
const E = '........';
const pickOf = (ev: BlocksEvent[]) => ev.find((e) => e.type === 'pick') as Extract<BlocksEvent, { type: 'pick' }>;
const suns = (s: GameState) => s.cells.flatMap((c, i) => (c === SUN ? [[i % N, (i / N) | 0]] : []));
/** The bits and the cells say the same. */
const agrees = (s: GameState) => {
  for (let i = 0; i < N * N; i++) {
    const bit = 1 << (i % N);
    expect(!!(s.rows[(i / N) | 0]! & bit), `cell ${i}`).toBe(s.cells[i] !== FREE);
    expect(!!(s.suns[(i / N) | 0]! & bit), `cell ${i}`).toBe(s.cells[i] === SUN);
  }
};

describe('a sunflower grows', () => {
  it('where one patch completes two beds, on that patch, and stays there as planted ground', () => {
    const s = game([E, E, E, E, E, E, '11111.22', '33333.44'], ['line-2-v', 'dot', 'dot']);
    const ev = place(s, 0, 5, 6);
    expect(ev.find((e) => e.type === 'sun')).toEqual({ type: 'sun', x: 5, y: 6 });
    expect(suns(s)).toEqual([[5, 6]]);
    expect(s.grown).toBe(1);
    agrees(s);
  });

  it('on the crossing, where a row and a column cross on the patch', () => {
    const s = game(['.......1', '.......1', '.......1', '.......1', '.......1', '.......1', '.......1', '111111..'], ['line-2-h', 'dot', 'dot']);
    place(s, 0, 6, 7);
    expect(suns(s)).toEqual([[7, 7]]);
  });

  it('not from one bed, nor on the levels before the one that teaches it', () => {
    const one = game([E, E, E, E, E, E, E, '33333.44'], ['dot', 'dot', 'dot']);
    place(one, 0, 5, 7);
    expect(suns(one)).toEqual([]);
    const early = game([E, E, E, E, E, E, '11111.22', '33333.44'], ['line-2-v', 'dot', 'dot'], false);
    place(early, 0, 5, 6);
    expect(suns(early)).toEqual([]);
    expect(LEVELS.filter((l) => !l.sun).map((l) => l.id)).toEqual(['u1-1', 'u1-2', 'u1-3']);
    expect(levelById('u1-4')!.tip!.ro).toContain('floarea-soarelui');
  });

  it('not from the beds that another sunflower sowed: or it would never end', () => {
    const s = game([E, E, E, E, E, E, E, '333s3.44'], ['dot', 'dot', 'dot']);
    const p = pickOf(place(s, 0, 5, 7));
    expect(p.beds).toBe(2);
    expect(suns(s)).toEqual([]);
  });
});

describe('in calm endless a sunflower also grows by itself (D-283)', () => {
  const after = (bare: number, extra = E) => {
    const s = game([E, extra, E, E, E, E, E, '33333.44'], ['dot', 'dot', 'dot']);
    s.cfg = { ...s.cfg, sunAfter: 6 };
    s.bare = bare;
    return s;
  };

  it('from one bed, where none has stood for so many; and the picture before the patch is let go says so', () => {
    const early = after(5);
    expect(reachOf(early, shapeById('dot'), 5, 7).sun).toBe(-1);
    place(early, 0, 5, 7);
    expect(suns(early)).toEqual([]);
    expect(early.bare).toBe(6);
    const s = after(6);
    expect(reachOf(s, shapeById('dot'), 5, 7).sun).toBe(7 * N + 5);
    place(s, 0, 5, 7);
    expect(suns(s)).toEqual([[5, 7]]);
    expect(s.bare).toBe(0);
    agrees(s);
  });

  it('never beside one that stands, and the beds are counted anew from the last one', () => {
    const s = after(0, '......s.');
    place(s, 0, 5, 7);
    expect(suns(s)).toEqual([[6, 1]]);
    expect(s.bare).toBe(0);
  });

  it('so that a child who plays on and on sees one often; the levels, classic and turbo give only what is made', () => {
    expect(configForEndless('calm', 1).sunAfter).toBe(6);
    expect(configForEndless('classic', 1).sunAfter ?? configForEndless('turbo', 1).sunAfter).toBeUndefined();
    for (const l of LEVELS) expect(configFromLevel(l).sunAfter, l.id).toBeUndefined();
  });
});

describe('a sunflower sows', () => {
  it('the bed that crosses its own when that one is picked, over free ground, weeds and seedlings, and both are picked', () => {
    const s = game([E, '...#....', E, E, '...1....', E, E, '333s3.44'], ['dot', 'dot', 'dot']);
    const p = pickOf(place(s, 0, 5, 7));
    expect(p).toMatchObject({ rows: 1 << 7, cols: 1 << 3, beds: 2, weeds: 1, points: pickPoints(2, 1), waves: [1 << 7, (1 << 7) | (1 << (N + 3))] });
    // free ground sown on the way is told as such
    expect(p.cells.filter((c) => c.x === 3 && c.cell === FREE)).toHaveLength(5);
    expect(s.beds).toBe(2);
    expect(s.turned).toBe(1);
    expect(s.weedsLeft).toBe(0);
    expect(s.rows.every((r) => r === 0)).toBe(true);
    agrees(s);
  });

  it('and with its seeds completes every bed that lacked just the place they fell on', () => {
    const s = game([E, E, '111.1111', E, E, E, E, '333s3.44'], ['dot', 'dot', 'dot']);
    const p = pickOf(place(s, 0, 5, 7));
    expect(p.rows).toBe((1 << 7) | (1 << 2));
    expect(p.cols).toBe(1 << 3);
    expect(p.points).toBe(pickPoints(3, 1));
  });

  it('sets off the next sunflower it reaches, turn after turn, and leaves alone the one it does not', () => {
    const s = game([E, E, '...s...s', E, 's.......', E, E, '333s3.44'], ['dot', 'dot', 'dot']);
    const p = pickOf(place(s, 0, 5, 7));
    // row 7, then column 3, then row 2, then column 7
    expect(p.waves.map(bits)).toEqual([1, 2, 3, 4]);
    expect(p.cols).toBe((1 << 3) | (1 << 7));
    expect(s.turned).toBe(3);
    expect(suns(s)).toEqual([[0, 4]]);
    agrees(s);
  });

  it('leaves a plot bare when only sunflowers are left on it', () => {
    const s = game([E, 's.......', E, E, E, E, '333333.4', E], ['dot', 'dot', 'dot']);
    const before = s.score;
    const ev = place(s, 0, 6, 6);
    expect(ev.some((e) => e.type === 'sweep')).toBe(true);
    expect(s.score - before).toBe(1 + pickPoints(1, 1) + SWEEP_POINTS);
  });

  it('nothing before a bed of its own is full', () => {
    const rows = readPlot([E, E, E, E, E, E, '333s3333', E]).reduce<number[]>((r, c, i) => { if (c) r[(i / N) | 0]! |= 1 << (i % N); return r; }, new Array<number>(N).fill(0));
    const stand = new Array<number>(N).fill(0);
    stand[2] = 1;
    expect(sow(rows, stand, fullBeds(rows))).toBe(1 << 6);
    expect(sow(rows, stand, 0)).toBe(0);
  });
});

describe('the can and the sunflower', () => {
  it('a sunflower that is watered sows both its beds', () => {
    const s = game([E, E, E, '..1.....', '...s....', E, E, E], ['can', 'dot', 'dot']);
    const ev = place(s, 0, 2, 3);
    expect(ev.map((e) => e.type).slice(0, 2)).toEqual(['water', 'pick']);
    expect(pickOf(ev)).toMatchObject({ rows: 1 << 4, cols: 1 << 3, beds: 2, waves: [0, (1 << 4) | (1 << (N + 3))] });
    // what stood beside it was watered away as ever, and nothing is counted twice
    expect((ev[0] as Extract<BlocksEvent, { type: 'water' }>).cells).toEqual([{ x: 2, y: 3, cell: 1 }]);
    expect(s.rows.every((r) => r === 0)).toBe(true);
    agrees(s);
  });
});

describe('a sunflower helps by itself', () => {
  // a dot fills the one gap where nothing more is picked, and the block fits nowhere
  const STUCK = ['1.1.1.1.', '.1.1.1.1', '1.1.1.1.', '.1.s.1.1', '1.1.1.1.', '.1.1.1.1', '1.1.1.1.', '.1.1.1.1'];
  const stuck = (plot = STUCK) => { const s = game(plot, ['dot', 'block-9']); s.tray[2] = null; return s; };

  it('when nothing offered fits: it sows both its beds, for a pick like any other, and the run goes on where there is room', () => {
    const s = stuck();
    const ev = place(s, 0, 1, 0);
    expect(ev.map((e) => e.type).slice(0, 3)).toEqual(['plant', 'rescue', 'pick']);
    expect(ev[1]).toEqual({ type: 'rescue', kind: 'sun', x: 3, y: 3 });
    expect(pickOf(ev)).toMatchObject({ rows: 1 << 3, cols: 1 << 3, beds: 2, points: pickPoints(2, 1) });
    expect(pickOf(ev).waves[0]).toBe(0);
    expect(suns(s)).toEqual([]);
    // (a cross is no room for the block of nine: with nothing else to help, that is the end)
    expect(s.status).toBe('lost');
    agrees(s);
  });

  it('before the boosts that were bought, and one after another while they are needed', () => {
    const s = stuck(['1.1.1.1.', '.1.1.1.1', '1.1.s.1.', '.1.s.1.1', '1.1.1s1.', '.1.1.1.1', '1.1.1.1.', '.1.1.1.1']);
    s.rescues.clearing = 1;
    const ev = place(s, 0, 1, 0);
    expect(ev.filter((e) => e.type === 'rescue').map((e) => (e as { kind: string }).kind)[0]).toBe('sun');
    expect(s.status).toBe('playing');
    expect(s.rescues.clearing).toBe(1);
  });

  it('and not while anything fits', () => {
    const s = game([E, E, E, '...s....', E, E, E, E], ['dot', 'dot', 'dot']);
    expect(place(s, 0, 0, 0).some((e) => e.type === 'rescue')).toBe(false);
    expect(suns(s)).toEqual([[3, 3]]);
  });
});

describe('all who look ahead see the same sunflower', () => {
  it('the picture before the patch is let go says what comes of it', () => {
    let seen = 0;
    for (let seed = 1; seed < 10; seed++) {
      const s = createGame({ ...configFromLevel(levelById('u1-5')!, seed) });
      while (s.status === 'playing' && s.placed < 60) {
        const m = botPlan(s)[0];
        if (!m) break;
        const reach = reachOf(s, shapeAt(s.tray[m.slot]!.shape), m.x, m.y);
        const ev = place(s, m.slot, m.x, m.y);
        const p = pickOf(ev);
        expect(reach.all).toBe(p ? p.rows | (p.cols << N) : 0);
        const grew = ev.find((e) => e.type === 'sun') as { x: number; y: number } | undefined;
        expect(reach.sun).toBe(grew ? grew.y * N + grew.x : -1);
        if (p && p.waves.length > 1) seen++;
        agrees(s);
      }
    }
    expect(seen).toBeGreaterThan(2);
  });

  it('the dealer counts on what it sows', () => {
    // a plot with room for the large block only once the row is full and its sunflower has sown
    const s = game(['11.1.111', '11.1.111', '11.1.111', '.1.11111', '1.1.1.11', '1.1.1.11', '.1.11111', '.11s1111'], ['dot', 'dot', 'dot']);
    const hand = [shapeById('dot').index, shapeById('block-9').index];
    expect(plantable(s.rows, hand, 0, s.suns, 2)).toBe(true);
    expect(plantable(s.rows, hand)).toBe(false);
  });

  it('a new one takes its place on the ground at once', () => {
    const s = game([E, E, E, E, E, E, '11111.22', '33333.44'], ['line-2-v', 'dot', 'dot']);
    const rows = s.rows.slice();
    const shape = shapeById('line-2-v');
    put(rows, shape, 5, 6);
    const b = bloomed(rows, s.suns, shape, 5, 6, 2);
    expect(b.grown).toBe(6 * N + 5);
    expect(rows[6]).toBe(1 << 5);
    expect(b.suns[6]).toBe(1 << 5);
    expect(sunAt(shape, 5, 6, 1 << 6)).toBe(-1);
  });

  it('„Arată-mi” still shows a way that plants the whole tray', () => {
    const s = game([E, E, '1.1.1.1.', E, '..s.....', E, '11111.22', '33333.4s'], ['line-2-v', 'square-2', 'line-3-h']);
    expect(hintNow(s)).not.toBeNull();
  });
});
