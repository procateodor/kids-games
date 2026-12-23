import { describe, expect, it } from 'vitest';
import { configFromLevel } from '../engine/config';
import { createGame, pointed, targetOf } from '../engine/game';
import { LEVELS } from '../engine/levels';
import { boxOf } from '../engine/shapes';
import type { GameState } from '../engine/types';
import { GAP, TOUCH, layout, mid, slotBox, toBoard, toPicture, type Box, type Layout } from './layout';

/** The board's room at the sizes the game is checked at (the page less the bar and the board's own padding). */
const ROOMS: Record<string, { w: number; h: number }> = {
  '390x844': { w: 374, h: 728 }, '844x390': { w: 812, h: 310 }, '667x375': { w: 651, h: 295 }, '320x568': { w: 304, h: 452 }, '1280x800': { w: 880, h: 700 }, '768x1024': { w: 752, h: 900 },
};
const laid = (s: GameState, room: { w: number; h: number }): Layout =>
  layout(room, s.picture, [...s.pieces].sort((a, b) => a.cell - b.cell), s.turning);
const apart = (a: Box, b: Box): number => Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h));
const within = (inner: Box, outer: Box, slack = 0.5): boolean =>
  inner.x >= outer.x - slack && inner.y >= outer.y - slack && inner.x + inner.w <= outer.x + outer.w + slack && inner.y + inner.h <= outer.y + outer.h + slack;

describe('the layout', () => {
  it('fits every level into every room: the line, the picture and the tray inside the box and apart', () => {
    for (const [name, room] of Object.entries(ROOMS)) for (const level of LEVELS) for (const seed of [1, 2]) {
      const s = createGame(configFromLevel(level, seed));
      const l = laid(s, room);
      const all = { x: 0, y: 0, ...room };
      const at = `${level.id} at ${name}`;
      expect(l.fits, at).toBe(true);
      for (const part of [l.line, l.card, l.tray, l.picture]) expect(within(part, all), at).toBe(true);
      expect(within(l.picture, l.card), at).toBe(true);
      expect(apart(l.card, l.tray), at).toBeGreaterThanOrEqual(7.5);
      expect(apart(l.line, l.card), at).toBeGreaterThanOrEqual(l.wide ? 7.5 : 7.5);
      if (l.wide) expect(apart(l.line, l.tray), at).toBeGreaterThanOrEqual(7.5);
      expect(l.wide, at).toBe(room.w > room.h * 1.15);
      // the picture has the scale it was laid out at
      expect(l.picture.w / s.picture.w, at).toBeCloseTo(l.k, 6);
      expect(l.kt, at).toBeLessThanOrEqual(l.k + 1e-9);
    }
  });

  it('gives every piece a cell of its own in the tray: inside it, never touching another, never smaller than a finger needs', () => {
    for (const [name, room] of Object.entries(ROOMS)) for (const level of LEVELS) for (const seed of [1, 2, 3]) {
      const s = createGame(configFromLevel(level, seed));
      const l = laid(s, room);
      const at = `${level.id} seed ${seed} at ${name}`;
      expect(l.cells, at).toHaveLength(s.pieces.length);
      expect(l.touch, at).toBe(TOUCH);
      for (const p of s.pieces) {
        const c = l.cells[p.cell]!;
        expect(within(c, l.tray), at).toBe(true);
        expect(Math.min(c.w, c.h), at).toBeGreaterThanOrEqual(TOUCH);
        // the piece as it lies (and as it turns, where pieces turn) fits its cell
        const b = boxOf(p);
        const side = Math.max(p.w, p.h);
        expect(c.w, at).toBeGreaterThanOrEqual((s.turning ? side : b.w) * l.kt);
        expect(c.h, at).toBeGreaterThanOrEqual((s.turning ? side : b.h) * l.kt);
      }
      for (let i = 0; i < l.cells.length; i++) for (let j = i + 1; j < l.cells.length; j++) {
        expect(apart(l.cells[i]!, l.cells[j]!), `${at}: ${i} and ${j}`).toBeGreaterThanOrEqual(GAP - 0.01);
      }
    }
  });

  it('holds all the pieces of every level in the tray of a phone 320 px wide, upright and sideways', () => {
    for (const room of [{ w: 304, h: 452 }, { w: 304, h: 400 }, { w: 552, h: 240 }]) for (const level of LEVELS) {
      const s = createGame(configFromLevel(level, 5));
      const l = laid(s, room);
      const at = `${level.id} in ${room.w}x${room.h}`;
      expect(l.fits, at).toBe(true);
      for (const c of l.cells) expect(within(c, l.tray), at).toBe(true);
      for (let i = 0; i < l.cells.length; i++) for (let j = i + 1; j < l.cells.length; j++) expect(apart(l.cells[i]!, l.cells[j]!), at).toBeGreaterThanOrEqual(GAP - 0.01);
      // (in the smallest box held sideways a cell may fall to 56 or 48: never below)
      expect(l.touch, at).toBeGreaterThanOrEqual(room.h < 260 ? 48 : TOUCH);
    }
  });

  it('draws the pieces large: 64 px or more on an upright phone, 60 on its side (the room there is 310 px high for a picture up to 9.5 units tall)', () => {
    // (what is touched is 64 px everywhere, whatever is drawn: the tray's cells and `slotBox` have tests of their own)
    for (const [name, least] of [['390x844', TOUCH], ['844x390', 60]] as const) for (const level of LEVELS) {
      const s = createGame(configFromLevel(level, 1));
      const l = laid(s, ROOMS[name]!);
      const small = Math.min(...s.picture.slots.map((slot) => Math.min(slot.w, slot.h)));
      expect(small * l.k, `${level.id} at ${name}`).toBeGreaterThanOrEqual(least);
      if (!s.turning) expect(l.kt / l.k, `${level.id} at ${name}`).toBeGreaterThanOrEqual(0.5);
    }
  });

  it('measures the picture from the level at hand: a small picture is drawn larger than a big one in the same room', () => {
    const room = ROOMS['390x844']!;
    const small = laid(createGame(configFromLevel(LEVELS[1]!, 1)), room);
    const big = laid(createGame(configFromLevel(LEVELS[7]!, 1)), room);
    expect(small.k).toBeGreaterThan(big.k);
  });

  it('never moves a cell when a piece is placed or turned, and is the same for the same box', () => {
    const s = createGame(configFromLevel(LEVELS.find((l) => l.id === 'u5-8')!, 3));
    const a = laid(s, ROOMS['390x844']!);
    for (const p of s.pieces) p.rot++;
    s.pieces[0]!.at = 0;
    expect(laid(s, ROOMS['390x844']!)).toEqual(a);
  });

  it('turns a point of the board into the picture and back, and gives every outline a place to touch of 64 px or more', () => {
    const s = createGame(configFromLevel(LEVELS[20]!, 1));
    const l = laid(s, ROOMS['320x568']!);
    const p = toBoard(l, 3, 4);
    expect(toPicture(l, p.x, p.y).x).toBeCloseTo(3, 6);
    expect(toPicture(l, p.x, p.y).y).toBeCloseTo(4, 6);
    for (const slot of s.picture.slots) {
      const b = slotBox(l, slot);
      expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(TOUCH);
      expect(mid(b).x).toBeCloseTo(toBoard(l, slot.x, slot.y).x, 6);
    }
  });

  it('takes a tap in the middle of an outline for that outline on every screen, though the places to touch overlap on a small one', () => {
    for (const [name, room] of Object.entries(ROOMS)) for (const level of LEVELS) {
      const s = createGame(configFromLevel(level, 1));
      const l = laid(s, room);
      for (const p of s.pieces) {
        const to = targetOf(s, p);
        p.rot = s.picture.slots[to]!.rot;
        s.held = p.id;
        const c = mid(slotBox(l, s.picture.slots[to]!));
        const at = toPicture(l, c.x, c.y);
        expect(pointed(s, at.x, at.y), `${level.id} at ${name}, outline ${to}`).toBe(to);
      }
      // nothing taken: still one of the empty outlines, wherever the finger is; none once the picture is whole
      s.held = -1;
      expect(pointed(s, -50, -50)).toBeGreaterThanOrEqual(0);
      s.filled.fill(0);
      expect(pointed(s, 1, 1)).toBe(-1);
    }
  });

  it('copes with a box that is no box (a page not laid out)', () => {
    const s = createGame(configFromLevel(LEVELS[63]!, 1));
    const l = laid(s, { w: 0, h: 0 });
    expect(l.cells).toHaveLength(8);
    expect(Number.isFinite(l.k) && l.k > 0).toBe(true);
    for (const c of l.cells) expect(Number.isFinite(c.x + c.y + c.w + c.h)).toBe(true);
  });
});
