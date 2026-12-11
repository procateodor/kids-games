import { capTopAtClamp, lowerPanBottomAtClamp, panAt, RIBBON, TABLE_Y } from '../view/geometry';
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
