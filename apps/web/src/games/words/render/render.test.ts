import { describe, expect, it } from 'vitest';
import { BOOK, crate, level, rest, run, table, typed } from '../dev/testing';
import { ask, reach, submit, tap } from '../engine/game';
import { layBoard } from '../engine/board';
import { readRounds } from '../engine/rounds';
import type { GameState } from '../engine/types';
import { beside } from './beside';
import { fetchPictures, pictureOf } from './pictures';
import { cellIn, heldPointsAt, jarPointsAt, layoutCrate, layoutLevel, listPointsAt, outOfCard, pointsAt, pointsRoom, pointsSize, seatAt, tagIn } from './layout';
import { readPalette } from './palette';
import { WordsRenderer } from './renderer';

/** A canvas whose 2D context does nothing but note its calls (jsdom has no 2D canvas). */
function fake() {
  const calls: string[] = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 20 }) : (...a: unknown[]) => { calls.push(k === 'fillText' ? `text:${String(a[0])}` : String(k)); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { canvas: { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement, calls };
}
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  (globalThis as unknown as { Path2D: unknown }).Path2D ??= class {};
});
function make(s: GameState, w = 390, h = 734) {
  const f = fake();
  const r = new WordsRenderer(f.canvas, readPalette(document.body));
  r.setPalette(readPalette(document.body), 'sans-serif'); r.resize(w, h, 1); r.reset(s);
  return { r, ...f };
}
const BOXES = [[320, 458], [390, 734], [844, 320], [768, 900], [1280, 730], [568, 230]] as const;

describe('where everything stands', () => {
  it.each(BOXES)('at %i by %i every letter is a finger wide, apart from the others and on the screen, in every round', (w, h) => {
    const bad: string[] = [];
    for (const loc of ['ro', 'en'] as const) for (const [id, rounds] of BOOK[loc].rounds) for (const [k, q] of rounds.entries()) {
      if (q.kind === 'crate') continue;
      const { cells, slots } = layBoard(q); const n = q.letters.length;
      const says = q.kind === 'say' ? q.text!.length : q.family || q.kind === 'ladder' || q.kind === 'free' || q.kind === 'mirror' ? 45 : 0;
      const lay = layoutLevel(w, h, cells, slots, n, { note: says ? { chars: says, scale: 1 } : null, tags: q.kind === 'free' ? q.need : 0 });
      const r = lay.field!.r;
      const want = (ok: boolean, what: string) => { if (!ok) bad.push(`${loc} ${id}.${k}: ${what}`); };
      // (a tap is taken a sixth beyond the stone's edge)
      want(r * 2 * 1.16 >= 44, `stones of ${r * 2}`);
      const at = Array.from({ length: n }, (_, i) => seatAt(lay, i, n));
      at.forEach((p, i) => {
        want(p.x - r >= 0 && p.x + r <= w && p.y + r <= h, 'a stone off the screen');
        for (const o of at.slice(i + 1)) want(Math.hypot(p.x - o.x, p.y - o.y) > r * 2, 'stones that touch');
        // a straight line between two letters leaves every third one alone (a line takes a letter within 0.76 of its radius)
        for (const o of at) for (const m of at) {
          if (o === p || m === p || m === o) continue;
          const dx = o.x - p.x; const dy = o.y - p.y; const c = Math.max(0, Math.min(1, ((m.x - p.x) * dx + (m.y - p.y) * dy) / (dx * dx + dy * dy)));
          want(Math.hypot(p.x + dx * c - m.x, p.y + dy * c - m.y) > r * 0.76, `a letter in the way of two others, ${n} of them`);
        }
      });
      // and the board is all on the screen
      const t = lay.tray;
      if (!t) continue;
      // a picture is as large as a cell: who begins to read can tell it on the smallest phone too
      if (+id[1]! < 6) want(t.cell >= 32, `pictures of ${t.cell}`);
      for (const c of [...cells, ...slots.filter((s) => s.card !== 'none').map((s) => ({ x: s.px, y: s.py }))]) {
        const x = t.x + (t.flip ? c.y : c.x) * t.cell; const y = t.y + (t.flip ? c.x : c.y) * t.cell;
        want(x - t.cell / 2 >= 0 && x + t.cell / 2 <= w && y - t.cell / 2 >= 0 && y + t.cell / 2 <= h, 'a cell off the screen');
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });
  it.each(BOXES)('at %i by %i the crate’s stones are a finger wide and the crate is on the screen', (w, h) => {
    for (const n of [18, 23, 27]) {
      const { crate: c } = layoutCrate(w, h, n);
      if (h > 300) expect(c!.unit * 0.93, `${n}`).toBeGreaterThanOrEqual(44);
      expect(c!.x).toBeGreaterThan(0); expect(c!.x + c!.w * c!.unit).toBeLessThan(w); expect(c!.floor).toBeLessThan(h);
      expect(c!.floor - c!.rim * c!.unit).toBeGreaterThan(0);
    }
  });
});

describe('the points of a word found', () => {
  it.each(BOXES)('at %i by %i rise where the picture of no word still to be found is, in every crossing', (w, h) => {
    const bad: string[] = [];
    for (const [id, rounds] of BOOK.ro.rounds) for (const [k, q] of rounds.entries()) {
      if (q.kind !== 'cross' && q.kind !== 'gap') continue;
      const { cells, slots } = layBoard(q); const lay = layoutLevel(w, h, cells, slots, q.letters.length);
      if (!lay.tray) continue;
      const room = pointsRoom(pointsSize(lay)); const u = lay.tray.cell;
      slots.forEach((own, n) => {
        const p = pointsAt(lay, cells, slots.map((o) => ({ ...o, got: o === own })), n);
        for (const o of slots) {
          if (o === own || o.card === 'none') continue;
          const c = cellIn(lay.tray!, o.px, o.py); const dx = Math.min(p.x + room.side, c.x + u * 0.44) - Math.max(p.x - room.side, c.x - u * 0.44); const dy = Math.min(p.y + room.down, c.y + u * 0.44) - Math.max(p.y - room.up, c.y - u * 0.44);
          if (dx > 0 && dy > 0) bad.push(`${id}.${k} ${own.word} over ${o.word}: ${Math.round((dx * dy) / (u * u) * 100)}%`);
        }
      });
    }
    expect(bad).toEqual([]);
  });
  it.each(BOXES)('at %i by %i never rise behind the line over a crate, nor off the top of a crossing', (w, h) => {
    const lay = layoutCrate(w, h, 23, { chars: 38, scale: 1 }); const { up } = pointsRoom(pointsSize(lay));
    for (const r of [0.5, 0.7, 0.85]) expect(heldPointsAt(lay, lay.word.size * r).y - up).toBeGreaterThanOrEqual(lay.note ? lay.note.y + lay.note.h : 0);
    for (const [, rounds] of BOOK.ro.rounds) for (const q of rounds) {
      if (q.kind !== 'cross' && q.kind !== 'gap') continue;
      const { cells, slots } = layBoard(q); const l = layoutLevel(w, h, cells, slots, q.letters.length);
      if (l.tray) for (const n of slots.keys()) if (pointsAt(l, cells, slots, n).y < pointsRoom(pointsSize(l)).up - 0.01) throw new Error(`${q.kind}: over the top`);
    }
  });
});

describe('what comes out of a word found', () => {
  it.each(BOXES)('at %i by %i its picture leaves the first letter in sight and stays on the screen, in every crossing', (w, h) => {
    const bad: string[] = [];
    for (const loc of ['ro', 'en'] as const) for (const [id, rounds] of BOOK[loc].rounds) for (const [k, q] of rounds.entries()) {
      if (q.kind !== 'cross' && q.kind !== 'gap') continue;
      const { cells, slots } = layBoard(q); const lay = layoutLevel(w, h, cells, slots, q.letters.length);
      if (!lay.tray) continue;
      const u = lay.tray.cell;
      for (const o of slots) {
        if (o.card === 'none') continue;
        const c = cells[o.cells[0]!]!; const first = cellIn(lay.tray, c.x, c.y);
        const p = outOfCard(lay, cellIn(lay.tray, o.px, o.py), first, Math.max(0.65, Math.min(1.3, 64 / u)), 1); const half = u * 0.4 * p.size;
        const over = Math.min(first.x + u * 0.44, p.x + half) - Math.max(first.x - u * 0.44, p.x - half); const under = Math.min(first.y + u * 0.44, p.y + half) - Math.max(first.y - u * 0.44, p.y - half);
        if (over > 0 && under > 0) bad.push(`${id}.${k} ${o.word}: on its first letter`);
        if (p.x - half < 0 || p.y - half < 0 || p.x + half > w) bad.push(`${id}.${k} ${o.word}: off the screen`);
        if (p.size < 1.2) bad.push(`${id}.${k} ${o.word}: hardly larger, ${p.size.toFixed(2)}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it.each(BOXES)('at %i by %i the points of a word on the list rise beside the words, not through them', (w, h) => {
    for (const [id, rounds] of BOOK.ro.rounds) for (const q of rounds) {
      if (q.kind !== 'free') continue;
      const { cells, slots } = layBoard(q); const l = layoutLevel(w, h, cells, slots, q.letters.length, { note: { chars: 45, scale: 1 }, tags: q.need });
      const size = pointsSize(l); const { up } = pointsRoom(size);
      for (let i = 0; i < l.tags!.n; i++) {
        const p = listPointsAt(l, i); const t = tagIn(l, i);
        expect(p.y - up, id).toBeGreaterThanOrEqual(-0.01); expect(p.x + size, id).toBeLessThanOrEqual(w);
        // („+30” is about as wide as one and a half of its height; six letters are as wide as the tag's middle)
        expect(p.x - size * 0.75, id).toBeGreaterThan(t.x + t.w * 0.72);
      }
    }
  });
  it.each(BOXES)('at %i by %i the points of a word for the jar are gone before the row it was made in', (w, h) => {
    for (const [, rounds] of BOOK.ro.rounds) for (const q of rounds) {
      if (q.kind !== 'cross') continue;
      const { cells, slots } = layBoard(q); const l = layoutLevel(w, h, cells, slots, q.letters.length);
      const p = jarPointsAt(l); expect(p.y - pointsRoom(pointsSize(l)).up).toBeGreaterThanOrEqual(l.word.y + l.word.size * 0.5 - 0.01); expect(p.y).toBeLessThan(h);
    }
  });
});

describe('the picture', () => {
  it('with the text set twice as large the friend’s line leaves the board and the crate their room', () => {
    for (const [w, h] of [[320, 240], [320, 330], [390, 600], [844, 280]] as const) {
      const say = { chars: 45, scale: 2 };
      const box = layoutCrate(w, h, 20, say);
      expect(box.crate!.unit).toBeGreaterThan(18);
      expect(box.crate!.floor - box.crate!.rim * box.crate!.unit).toBeGreaterThan(box.note!.y + box.note!.h - 1);
      for (const q of ['u3-8', 'u7-3', 'u8-8'].flatMap((id) => BOOK.ro.rounds.get(id)!)) {
        const { cells, slots } = layBoard(q); const l = layoutLevel(w, h, cells, slots, q.letters.length, { note: say });
        expect(l.tray!.cell).toBeGreaterThan(8);
        expect(l.tray!.y - l.tray!.cell).toBeGreaterThan(l.note!.y + l.note!.h - l.tray!.cell);
        // (the two buttons lie on no letter)
        const keys = l.upright ? [] : [l.keyLeft, w - l.keyRight - l.key];
        for (let i = 0; i < q.letters.length; i++) { const at = seatAt(l, i, q.letters.length); for (const x of keys) if (at.y + l.field!.r > h - l.key - 8) expect(Math.max(x - at.x, at.x - x - l.key)).toBeGreaterThan(l.field!.r - 2); }
        expect(l.field!.y - l.field!.ry - l.field!.r).toBeGreaterThan(l.upright ? l.tray!.y : 0);
      }
    }
  });

  it('a found word shows what it is, in any common form, and never the other language’s namesake', async () => {
    await Promise.all([fetchPictures('ro', 8), fetchPictures('en', 8)]);
    expect(['capră', 'calul', 'casa', 'mere', 'copac', 'car', 'pin', 'poveste'].map((w) => pictureOf(w, 'ro'))).toEqual(['capră', 'cal', 'casă', 'măr', 'copac', null, null, null]);
    expect(['goat', 'apples', 'bus', 'ant', 'cub', 'pod', 'pat', 'arc'].map((w) => pictureOf(w, 'en'))).toEqual(['goat', 'apple', 'bus', 'ant', null, null, null, null]);
  });

  it('the arrows lead from any letter to any other, in a heap too, and stay where they are at the edge', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = crate('turbo', 'ro', seed); rest(s);
      for (const a of s.stones) {
        const been = new Set([a.id]);
        for (const id of been) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) been.add(beside(s.stones, id, dx, dy));
        expect(been.size).toBe(s.stones.length);
      }
    }
    const row = [{ id: 1, x: 0, y: 0 }, { id: 2, x: 40, y: 2 }, { id: 3, x: 12, y: 60 }];
    expect([beside(row, 1, 1, 0), beside(row, 1, 0, 1), beside(row, 1, -1, 0), beside(row, 2, 1, 0)]).toEqual([2, 3, 1, 2]);
  });

  it('a stage folded away has no size for a moment: nothing is drawn smaller than nothing', () => {
    for (const s of [level('u3-8'), level('u7-1'), level('u4-1'), crate()]) {
      const { r } = make(s, 0, 0);
      r.draw(s, 1, 0);
      const { field, tray, crate: box } = r.layout;
      expect(Math.min(field?.r ?? 9, field?.rx ?? 9, field?.ry ?? 9, tray?.cell ?? 9, box?.unit ?? 9)).toBeGreaterThan(0);
    }
  });

  it('draws a whole level: the line, the flight, the pictures, a try that finds nothing, help and the win', () => {
    for (const still of [false, true]) {
      const s = table(readRounds('u1-1\n+ ceas ceas10 sac40d').get('u1-1')!); const { r, calls } = make(s);
      r.reducedMotion = still;
      let now = 0;
      const go = (steps: number) => { for (let i = 0; i < steps; i++) { now += 1000 / 60; r.onEvents(run(s, 1), s, now); r.draw(s, 1, now); } };
      go(40);
      typed(s, 'aes'); r.finger = { x: 100, y: 500 }; go(6); r.finger = null; submit(s); go(60);
      ask(s, 1); go(40);
      typed(s, 'case'); submit(s); go(80);
      for (const w of ['ceas', 'sac']) { typed(s, w); go(4); submit(s); go(70); }
      go(90);
      expect(s.status).toBe('won');
      expect(calls).toContain('text:C'); expect(calls).toContain('text:+40');
    }
  });

  it('finds the letter and the picture a finger means', () => {
    const s = level('u1-1'); const { r } = make(s);
    r.draw(s, 1, 16);
    const id = s.stones[1]!.id; const p = r.place(s, id); const rad = r.layout.field!.r;
    expect(r.stoneAt(s, p.x + rad * 0.5, p.y, 0.76)).toBe(id);
    expect(r.stoneAt(s, p.x, p.y + rad * 1.1, 1.16)).toBe(id);
    expect(r.stoneAt(s, 5, 5, 1.16)).toBeNull();
    const t = r.layout.tray!; const q = s.slots[0]!;
    expect(r.pictureAt(s, t.x + q.px * t.cell, t.y + q.py * t.cell)).toBe(0);
    expect(r.pictureAt(s, 2, 700)).toBeNull();
  });

  it('draws the crate: a word held up and gone again, whatever the frames’ pace', () => {
    for (const every of [1, 4]) {
      const s = crate(); const { r, calls } = make(s);
      let now = 0;
      const go = (steps: number) => { for (let i = 0; i < steps; i += every) { now += (1000 / 60) * every; r.onEvents(run(s, every), s, now); r.draw(s, 1, now); } };
      go(300); rest(s);
      const w = s.lying![0]!;
      reach(s, w.ids[0]!); go(4); for (const id of w.ids.slice(1)) tap(s, id); submit(s);
      calls.length = 0;
      go(300);
      expect(calls.some((c) => c.startsWith('text:+'))).toBe(true);
      expect((r as unknown as { shows: unknown[] }).shows).toEqual([]);
    }
  });

  it('a word said while the stones of the last one still pop: both are held up whole, paid and gone', () => {
    for (const seed of [3, 4, 5]) {
      const s = crate('classic', 'ro', seed); const { r, calls } = make(s);
      let now = 0;
      const go = (steps: number) => { for (let i = 0; i < steps; i++) { now += 1000 / 60; r.onEvents(run(s, 1), s, now); r.draw(s, 1, now); } };
      go(300); rest(s);
      const pair = s.lying!.flatMap((a) => s.lying!.filter((b) => !b.ids.some((id) => a.ids.includes(id))).map((b) => [a, b] as const))[0]!;
      const say = (ids: readonly number[]) => { for (const id of ids) tap(s, id); submit(s); };
      const before = s.words;
      say(pair[0].ids); go(3); say(pair[1].ids);
      expect(s.words).toBe(before + 2);
      calls.length = 0;
      go(400);
      expect((r as unknown as { shows: unknown[] }).shows).toEqual([]);
      expect(new Set(calls.filter((c) => c.startsWith('text:+'))).size).toBeGreaterThan(0);
    }
  });

  describe('the letters of a long word become the golden stone', () => {
    /** A word of five letters, said; each frame tells the stones it painted. `quick`: a letter of the next word is taken while this one is read. */
    const film = (calm: boolean, quick = false) => {
      let s = crate(); let long: number[] | undefined;
      for (let seed = 1; seed < 20 && !long; seed++) { s = crate('classic', 'ro', seed); rest(s); long = s.lying!.find((w) => w.word.length === 5)?.ids; }
      const { r } = make(s); r.reducedMotion = calm; s.swift = calm;
      let painted: { id: number; gold: boolean }[] = [];
      const sprites = (r as unknown as { sprites: { stone: (...a: unknown[]) => void } }).sprites;
      vi.spyOn(sprites, 'stone').mockImplementation((_g, _r, _ch, id, gold) => { painted.push({ id: id as number, gold: gold as boolean }); });
      r.draw(s, 1, 0);
      for (const id of long!) tap(s, id);
      submit(s);
      const frames: { gold: number; word: number; lies: boolean }[] = [];
      let id = -1;
      for (let i = 1; i <= 200; i++) {
        const now = (i * 1000) / 60; const told = run(s, 1);
        for (const e of told) if (e.type === 'golden') id = e.id;
        r.onEvents(told, s, now); painted = [];
        if (quick && i === 40) tap(s, s.stones.find((b) => b.id !== id)!.id);
        r.draw(s, 1, now);
        frames.push({ gold: painted.filter((q) => q.id === id).length, word: painted.filter((q) => long!.includes(q.id) && !s.stones.some((b) => b.id === q.id)).length, lies: s.stones.some((b) => b.id === id) });
      }
      return { frames, r };
    };
    it('it is not seen in the crate before they are one, is seen once at a time after, and stays', () => {
      const { frames, r } = film(false);
      const born = frames.findIndex((f) => f.gold > 0);
      // it had dropped in long before; the five were still to be read then
      expect(frames.findIndex((f) => f.lies)).toBeLessThan(born - 10);
      expect(frames[born]!.word).toBe(5);
      expect(Math.max(...frames.map((f) => f.gold))).toBe(1);
      expect(frames.slice(born).every((f) => f.gold === 1)).toBe(true);
      expect(frames.at(-1)!.word).toBe(0);
      expect((r as unknown as { shows: unknown[] }).shows).toEqual([]);
    });
    it('a child who is quick has it sooner', () => {
      const lands = (quick: boolean) => { const { frames } = film(false, quick); return frames.findIndex((f) => f.gold > 0 && !f.word); };
      expect(lands(true)).toBeLessThan(lands(false) - 10);
    });
    it('with motion off it lies there at once, and is shown for a moment in the word’s place', () => {
      const { frames } = film(true);
      expect(frames.every((f) => !f.lies || f.gold > 0)).toBe(true);
      expect(frames.some((f) => f.gold === 2 && !f.word)).toBe(true);
      expect(frames.at(-1)!.gold).toBe(1);
    });
  });

  it('a stone lifts the same way at 30, 60 and 120 frames a second', () => {
    const lift = (fps: number) => {
      const s = level('u1-1'); const { r } = make(s);
      for (let i = 0; i <= fps; i++) r.draw(s, 1, (i * 1000) / fps);
      const id = s.stones[0]!.id; reach(s, id);
      for (let i = 1; i <= fps / 10; i++) r.draw(s, 1, 1000 + (i * 1000) / fps);
      return (r as unknown as { poses: Map<number, { lift: number }> }).poses.get(id)!.lift;
    };
    const at = lift(60);
    expect(at).toBeGreaterThan(0.5);
    expect(lift(30)).toBeCloseTo(at, 1);
    expect(lift(120)).toBeCloseTo(at, 1);
  });
});
