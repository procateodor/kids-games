import { describe, expect, it } from 'vitest';
import { pictureFrom } from './deal';
import { LEVELS } from './levels';
import { PICTURES } from './pictures';
import { PERIOD, boxOf, inside, keyOf, outlineOf, pathOf, standsAs, turnsNeeded, type Point } from './shapes';
import { SHAPES, type Picture, type Slot } from './types';

const plain = (key: string, mirror = false): Picture => pictureFrom(key, PICTURES[key]!.rows, PICTURES[key]!.alive, ['red', 'blue', 'pink'], mirror);
/** An outline in the picture's own space, drawn a little in towards its middle (so two that only touch do not count as overlapping). */
const placed = (slot: Slot, shrink = 0.93): Point[] => outlineOf(slot.shape, slot.w, slot.h, slot.rot).map((p) => ({ x: slot.x + p.x * shrink, y: slot.y + p.y * shrink }));
/** How two outlines lie: apart, one wholly on the other, or across each other. */
function lie(a: Slot, b: Slot): 'apart' | 'on' | 'across' {
  const [pa, pb, fa, fb] = [placed(a), placed(b), placed(a, 1), placed(b, 1)];
  const aIn = pa.filter((p) => inside(p, fb)).length;
  const bIn = pb.filter((p) => inside(p, fa)).length;
  if (aIn === 0 && bIn === 0) return 'apart';
  if ((aIn === pa.length && bIn === 0) || (bIn === pb.length && aIn === 0)) return 'on';
  return 'across';
}

describe('the shapes', () => {
  it('fill their own box, turned or not', () => {
    for (const shape of SHAPES) {
      const [w, h] = shape === 'circle' || shape === 'square' || shape === 'right' ? [3, 3] : [4, 2];
      for (let rot = 0; rot < 4; rot++) {
        const pts = outlineOf(shape, w, h, rot);
        const b = boxOf({ w, h, rot });
        expect(Math.min(...pts.map((p) => p.x)), `${shape} ${rot}`).toBeCloseTo(-b.w / 2, 1);
        expect(Math.max(...pts.map((p) => p.x)), `${shape} ${rot}`).toBeCloseTo(b.w / 2, 1);
        expect(Math.min(...pts.map((p) => p.y)), `${shape} ${rot}`).toBeCloseTo(-b.h / 2, 1);
        expect(Math.max(...pts.map((p) => p.y)), `${shape} ${rot}`).toBeCloseTo(b.h / 2, 1);
      }
      expect(pathOf(shape, w, h)).toMatch(/^M[-\d. ]+[ACL].*Z$/);
      expect(pathOf(shape, w, h)).not.toMatch(/NaN|Infinity/);
    }
  });

  it('look the same after as many quarter turns as their symmetry says, and not sooner', () => {
    const same = (a: Point[], b: Point[]): boolean => a.every((p) => b.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 0.02));
    for (const shape of SHAPES) {
      const [w, h] = PERIOD[shape] === 1 || shape === 'right' || shape === 'star' || shape === 'heart' ? [3, 3] : [4, 2];
      const base = outlineOf(shape, w, h, 0);
      for (let rot = 1; rot < 4; rot++) {
        const alike = rot % PERIOD[shape] === 0;
        expect(same(outlineOf(shape, w, h, rot), base), `${shape} ${rot}`).toBe(alike);
        expect(standsAs(shape, rot, 0), `${shape} ${rot}`).toBe(alike);
      }
    }
  });

  it('count the taps a piece needs: none for a square or a circle, one for what looks the same upside down, up to three for the rest', () => {
    for (let rot = 0; rot < 8; rot++) for (let want = 0; want < 4; want++) {
      expect(turnsNeeded('square', rot, want)).toBe(0);
      expect(turnsNeeded('circle', rot, want)).toBe(0);
      expect(turnsNeeded('rect', rot, want)).toBe((rot + want) % 2);
      expect(turnsNeeded('triangle', rot, want)).toBe((want - rot + 8) % 4);
      expect(standsAs('triangle', rot + turnsNeeded('triangle', rot, want), want)).toBe(true);
      expect(standsAs('para', rot + turnsNeeded('para', rot, want), want)).toBe(true);
    }
  });

  it('know a point inside from one outside', () => {
    const square = outlineOf('square', 2, 2);
    expect(inside({ x: 0, y: 0 }, square)).toBe(true);
    expect(inside({ x: 1.5, y: 0 }, square)).toBe(false);
    const tri = outlineOf('right', 2, 2);
    expect(inside({ x: -0.6, y: 0.6 }, tri)).toBe(true);
    expect(inside({ x: 0.6, y: -0.6 }, tri)).toBe(false);
  });
});

describe('the pictures', () => {
  const keys = Object.keys(PICTURES);

  it('are 64, one for each level, each with its name and what the friend says in both languages', () => {
    expect(keys).toHaveLength(64);
    expect(new Set(LEVELS.map((l) => l.picture)).size).toBe(64);
    for (const l of LEVELS) expect(PICTURES[l.picture], l.id).toBeDefined();
    expect(new Set(keys.map((k) => PICTURES[k]!.name.ro)).size).toBe(64);
    expect(new Set(keys.map((k) => PICTURES[k]!.name.en)).size).toBe(64);
    for (const k of keys) {
      const p = PICTURES[k]!;
      expect(p.name.ro && p.name.en && p.said.ro && p.said.en, k).toBeTruthy();
      expect(p.said.ro, k).toMatch(/!$/);
      expect(p.said.en, k).toMatch(/^(It’s|They’re) .*!$/);
      expect(p.name.en + p.said.en, k).not.toMatch(/[„”']/);
    }
  });

  it('are made of two to eight large pieces in a box of at most ten by nine and a half: none narrower than two', () => {
    for (const k of keys) {
      const p = plain(k);
      expect(p.slots.length, k).toBeGreaterThanOrEqual(2);
      expect(p.slots.length, k).toBeLessThanOrEqual(8);
      expect(p.w, k).toBeLessThanOrEqual(10.001);
      expect(p.h, k).toBeLessThanOrEqual(9.501);
      for (const s of p.slots) {
        const b = boxOf(s);
        expect(Math.min(b.w, b.h), `${k} ${s.shape}`).toBeGreaterThanOrEqual(2);
        // inside the picture's box
        expect(s.x - b.w / 2, k).toBeGreaterThanOrEqual(-0.001);
        expect(s.y - b.h / 2, k).toBeGreaterThanOrEqual(-0.001);
        expect(s.x + b.w / 2, k).toBeLessThanOrEqual(p.w + 0.001);
        expect(s.y + b.h / 2, k).toBeLessThanOrEqual(p.h + 0.001);
      }
    }
  });

  it('keep each shape to its own proportions, so that a key names one shape only', () => {
    for (const k of keys) {
      for (const s of plain(k).slots) {
        if (s.shape === 'circle' || s.shape === 'square' || s.shape === 'right') expect(s.w, `${k} ${s.shape}`).toBe(s.h);
        // (a rectangle or an oval nearly as tall as wide would pass for a square or a circle)
        if (s.shape === 'rect' || s.shape === 'oval') expect(s.w / s.h, `${k} ${s.shape}`).toBeGreaterThanOrEqual(1.1);
        if (s.shape === 'para') expect(s.w, k).toBeGreaterThan(s.h);
        if (PERIOD[s.shape] === 1) expect(s.rot, k).toBe(0);
        expect(s.rot, k).toBeLessThan(4);
      }
    }
  });

  it('have no two outlines across each other: they lie apart (or touch), or one lies wholly on the other, which was drawn first', () => {
    for (const k of keys) {
      const p = plain(k);
      for (let i = 0; i < p.slots.length; i++) for (let j = i + 1; j < p.slots.length; j++) {
        const how = lie(p.slots[i]!, p.slots[j]!);
        expect(how, `${k}: ${i} ${p.slots[i]!.shape} and ${j} ${p.slots[j]!.shape}`).not.toBe('across');
        if (how === 'on') {
          // the later one is the one on top, and the smaller
          const [a, b] = [boxOf(p.slots[i]!), boxOf(p.slots[j]!)];
          expect(b.w * b.h, `${k}: ${j} on ${i}`).toBeLessThan(a.w * a.h);
        }
      }
    }
  });

  it('look the same in a mirror: the same pieces, the same box, nothing across', () => {
    for (const k of keys) {
      if (PICTURES[k]!.rows.some((r) => r[0] === 'pa')) continue;
      const [p, m] = [plain(k), plain(k, true)];
      expect(m.w).toBe(p.w);
      expect(m.slots.map(keyOf).sort()).toEqual(p.slots.map(keyOf).sort());
      m.slots.forEach((s, i) => {
        expect(s.x, k).toBeCloseTo(p.w - p.slots[i]!.x, 6);
        // each outline is its twin's mirror image, point for point
        const twin = placed(p.slots[i]!, 1).map((q) => ({ x: p.w - q.x, y: q.y }));
        const mine = placed(s, 1);
        expect(mine.every((q) => twin.some((t) => Math.hypot(q.x - t.x, q.y - t.y) < 0.02)), `${k} ${i} ${s.shape}`).toBe(true);
      });
    }
  });

  it('where nothing turns, equal pieces stand the same way, so either fits either place; in colour, equal pieces share a colour', () => {
    for (const l of LEVELS) {
      const p = plain(l.picture);
      for (const a of p.slots) for (const b of p.slots) {
        if (a === b || keyOf(a) !== keyOf(b)) continue;
        if (!l.turned) expect(standsAs(a.shape, a.rot, b.rot), `${l.id} ${a.shape}`).toBe(true);
        if (l.outline === 'colour') expect(a.hue, `${l.id} ${a.shape}`).toBe(b.hue);
      }
    }
  });

  it('two pieces of one shape are the same or plainly not: a side at least a sixth longer, or no eye tells which goes where', () => {
    for (const l of LEVELS) {
      const p = plain(l.picture);
      for (const a of p.slots) for (const b of p.slots) {
        if (a === b || a.shape !== b.shape || keyOf(a) === keyOf(b)) continue;
        // (where nothing turns, one that stands and one that lies are told apart by that too)
        const [m, n] = l.turned ? [a, b] : [boxOf(a), boxOf(b)];
        expect(Math.max(m.w / n.w, n.w / m.w, m.h / n.h, n.h / m.h), `${l.id} ${keyOf(a)} ${keyOf(b)}`).toBeGreaterThan(1.16);
      }
    }
  });

  it('a shadow has no piece lying on another: every piece shows in the edge', () => {
    for (const l of LEVELS.filter((x) => x.outline === 'shadow')) {
      const p = plain(l.picture);
      for (let i = 0; i < p.slots.length; i++) for (let j = i + 1; j < p.slots.length; j++) expect(lie(p.slots[i]!, p.slots[j]!), `${l.id} ${i} ${j}`).toBe('apart');
    }
  });
});
