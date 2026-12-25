import { describe, expect, it } from 'vitest';
import { ENDLESS } from '../engine/config';
import { LEVELS } from '../engine/levels';
import { layRush, rushAt } from './rush';

/** The strokes laid at a speed after `way` cells, on a road from 100 px across to 400, seen for 700 px of its length: where each begins and ends, and how far across. */
function strokes(speed: number, way: number): Array<{ x: number; to: number; y: number }> {
  const all: Array<{ x: number; to: number; y: number }> = [];
  let x = 0;
  const ctx = { moveTo: (px: number) => { x = px; }, lineTo: (px: number, y: number) => { all.push({ x, to: px, y }); } } as unknown as CanvasRenderingContext2D;
  layRush(ctx, rushAt(speed), way, 0, 700, 100, 300, 50);
  return all;
}

describe('the wind of a fast drive', () => {
  it('is still at the pace the first drives have, and blows harder all the way through an endless run', () => {
    expect(rushAt(LEVELS[0]!.speed.max)).toBe(0);
    expect(rushAt(ENDLESS.calm.speed.start)).toBe(0);
    for (const d of ['classic', 'turbo'] as const) {
      const { start, max } = ENDLESS[d].speed;
      expect(rushAt(max)).toBeGreaterThan(rushAt(start) + 0.4);
    }
    const sum = (speed: number) => { let n = 0; let long = 0; for (let way = 0; way < 200; way += 20) for (const s of strokes(speed, way)) { n++; long += s.to - s.x; } return [n, long / n] as const; };
    const [few, short] = sum(7.7);
    const [many, long] = sum(ENDLESS.turbo.speed.max);
    expect(many).toBeGreaterThan(few * 1.5);
    expect(long).toBeGreaterThan(short * 1.5);
  });

  it('keeps to the kerbs, off the lanes, and passes faster than the road does', () => {
    for (let way = 0; way < 300; way += 7) for (const s of strokes(12, way)) {
      // (within a third of a cell of a kerb, or beyond it)
      expect(Math.min(Math.abs(s.y - 100), Math.abs(s.y - 400))).toBeLessThan(30);
      expect(s.y < 100 + 17 || s.y > 400 - 17).toBe(true);
    }
    const [before, after] = [strokes(12, 40), strokes(12, 40.5)];
    const kept = before.find((s) => s.x > 300)!;
    // half a cell driven (25 px): the same stroke is further back than that
    const now = after.find((s) => s.y === kept.y)!;
    expect(kept.x - now.x).toBeCloseTo(0.5 * 50 * 1.9, 5);
  });
});
