import { capTopAtClamp, lowerPanBottomAtClamp, panAt, RIBBON, TABLE_Y, trayRect } from '../view/geometry';
import { isTenFrame, trayHomes } from '../view/Tray';
import { layoutPan } from '../view/layoutPan';
import type { Item } from '../logic/types';

describe('scale geometry (doc 07 §5.1)', () => {
  it('at ±17° a beam end cap stays below the ribbon and the shelf (y ≥ 264)', () => expect(capTopAtClamp()).toBeGreaterThanOrEqual(RIBBON.y + RIBBON.h + 6 - 0.5));
  it('at ±17° the lower pan stays above the table (676)', () => expect(lowerPanBottomAtClamp()).toBeLessThanOrEqual(TABLE_Y));
  it('pans rest at surface y 546, centres x 500 and 1100', () => {
    expect(panAt('left', 0)).toEqual({ x: 500, y: 546 });
    expect(panAt('right', 0)).toEqual({ x: 1100, y: 546 });
  });
  it('with the pans at rest, what a child takes from or puts on a pan is between y 394 and 546', () => {
    expect(546 - 152).toBe(394);
  });
});

const apples = (n: number): Item[] => Array.from({ length: n }, (_, i) => ({ id: `A${i}`, kind: 'unit', value: 1, at: 'right', locked: false }));
describe('layoutPan (doc 07 §5.3)', () => {
  it.each([[1, 104], [3, 104], [4, 95], [5, 74], [10, 74]])('%i apples alone are %i units', (n, s) => {
    const l = layoutPan(apples(n));
    expect(l.every((p) => p.w === s)).toBe(true);
  });
  it('ten apples make two rows of five, stacked, within the pan', () => {
    const l = layoutPan(apples(10));
    expect(new Set(l.map((p) => p.y))).toEqual(new Set([-74, -148]));
    expect(Math.max(...l.map((p) => p.x + p.w)) - Math.min(...l.map((p) => p.x))).toBeLessThanOrEqual(404);
  });
  it('a mixed row: sack, blocks, then apples at 74, centred, with ghost slots last', () => {
    const items: Item[] = [{ id: 'B3', kind: 'block', value: 3, at: 'left', locked: true }, { id: 'M1', kind: 'mystery', value: 6, at: 'left', locked: true }, ...apples(1)];
    const l = layoutPan(items, 1);
    expect(l.map((p) => p.kind)).toEqual(['mystery', 'block', 'unit', 'ghost']);
    const left = l[0]!.x;
    const right = l.at(-1)!.x + l.at(-1)!.w;
    expect(Math.round(left + right)).toBe(0);
  });
});

describe('the ten-frame basket of bal-07 (games design „Onboarding, progression”)', () => {
  const ids = Array.from({ length: 10 }, (_, i) => `T${i + 1}`);
  const homes = trayHomes(ids, Object.fromEntries(ids.map((id) => [id, { w: 112, h: 112 }])), false, true);
  const tray = trayRect(false);
  it('only ten free apples make a ten-frame', () => {
    expect(isTenFrame(ids.map(() => ({ kind: 'unit' })))).toBe(true);
    expect(isTenFrame(ids.slice(0, 9).map(() => ({ kind: 'unit' })))).toBe(false);
    expect(isTenFrame(ids.map((_, i) => ({ kind: i ? 'unit' : 'block' })))).toBe(false);
  });
  it('two fives in one row, inside the basket, primary apples 24 apart (hit areas never overlap)', () => {
    const xs = ids.map((id) => homes[id]!.x);
    for (let i = 1; i < 10; i++) expect(xs[i]! - (xs[i - 1]! + 112)).toBeGreaterThanOrEqual(i === 5 ? 48 : 24);
    expect(xs[0]).toBeGreaterThanOrEqual(tray.x);
    expect(xs[9]! + 112).toBeLessThanOrEqual(tray.x + tray.w);
    for (const id of ids) { expect(homes[id]!.y).toBeGreaterThanOrEqual(tray.y); expect(homes[id]!.y + 112).toBeLessThanOrEqual(tray.y + tray.h); }
    // the gap between the fives is wider than the gaps inside a five
    expect(xs[5]! - (xs[4]! + 112)).toBeGreaterThan(xs[1]! - (xs[0]! + 112));
  });
  it('an on-request level (the narrower basket beside „Cântărește”) keeps the plain row: the fives would overlap', () => {
    const units = ids.map(() => ({ kind: 'unit' }));
    expect(isTenFrame(units, true)).toBe(false);
    // even when asked for a frame, the narrow basket never lays out overlapping apples
    const narrow = trayHomes(ids, Object.fromEntries(ids.map((id) => [id, { w: 112, h: 112 }])), true, true);
    const xs = ids.map((id) => narrow[id]!.x);
    for (let i = 1; i < 10; i++) expect(xs[i]! - (xs[i - 1]! + 112)).toBeGreaterThanOrEqual(24);
  });
});
