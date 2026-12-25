import { describe, expect, it } from 'vitest';
import { readSceneryPalette } from '../../kit/scenery';
import { configFromLevel } from '../engine/config';
import { createGame } from '../engine/game';
import { LEVELS } from '../engine/levels';
import { PICTURES } from '../engine/pictures';
import { flagsOf } from '../places';
import { layout, opened } from '../ui/layout';
import { HOMES, drawLife, paintHome, waterline } from './home';

globalThis.Path2D ??= class { addPath() {} moveTo() {} lineTo() {} quadraticCurveTo() {} bezierCurveTo() {} arc() {} ellipse() {} rect() {} roundRect() {} closePath() {} } as unknown as typeof Path2D;

/** A 2D context that only counts what is drawn, and notes a number that is not one. */
function paper() {
  const bad: string[] = [];
  let calls = 0;
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: unknown[]) => { calls++; if (a.some((v) => typeof v === 'number' && !Number.isFinite(v))) bad.push(`${String(k)}(${a.join(', ')})`); }),
    set: (t, k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`${String(k)} = ${v}`); t[k] = v; return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, bad, calls: () => calls };
}
/** The board's room on a phone both ways, a tablet and a laptop (as in ui/layout.test.ts). */
const ROOMS = [{ w: 374, h: 728 }, { w: 812, h: 310 }, { w: 304, h: 452 }, { w: 752, h: 900 }, { w: 880, h: 700 }];

describe('the place of a finished picture', () => {
  it('every picture has one of its own, and no place belongs to nobody', () => {
    expect(Object.keys(HOMES).sort()).toEqual(Object.keys(PICTURES).sort());
    // what a boat or a duck needs is water, and what is under it or among the stars has no land
    for (const key of ['boat', 'ship', 'tboat', 'duck', 'whale']) expect(HOMES[key], key).toMatchObject({ how: 'swim', scene: { lake: true } });
    for (const key of ['fish', 'goldfish', 'tfish']) expect(HOMES[key], key).toMatchObject({ how: 'fly', without: 'deep' });
    expect(HOMES.snowman).toMatchObject({ life: 'snow', scene: { season: 'winter' } });
    expect(HOMES.rocket).toMatchObject({ how: 'fly', without: 'space' });
  });

  it('opens over the card and the empty tray, off the friend’s line, with the picture whole inside it and air on every side', () => {
    for (const level of LEVELS) for (const room of ROOMS) {
      const s = createGame(configFromLevel(level, 1));
      const l = layout(room, s.picture, [...s.pieces].sort((a, b) => a.cell - b.cell), s.turning);
      const home = HOMES[s.picture.key]!;
      const { scene, view } = opened(l, s.picture, home.how === 'fly');
      const at = `${level.id} in ${room.w}x${room.h}`;
      expect(scene.x + scene.w, at).toBeLessThanOrEqual(room.w + 0.5);
      expect(scene.y + scene.h, at).toBeLessThanOrEqual(room.h + 0.5);
      if (!l.wide) expect(scene.y, at).toBeGreaterThanOrEqual(l.line.y + l.line.h);
      // (sideways the line lies on the place, at the right of the picture)
      else expect(scene.x + view.x + view.w, at).toBeLessThanOrEqual(l.line.x + 0.5);
      expect(view.x, at).toBeGreaterThan(6);
      expect(view.x + view.w, at).toBeLessThan(scene.w - 6);
      expect(view.y, at).toBeGreaterThan(scene.h * 0.08);
      expect(view.y + view.h, at).toBeLessThan(scene.h * 0.95);
      // a boat floats: its foot is under the water and most of it is over it
      if (home.how === 'swim') {
        expect(waterline(home, view), at).toBeLessThan(view.y + view.h);
        expect(waterline(home, view), at).toBeGreaterThan(view.y + view.h * 0.4);
      }
    }
  });

  it('paints every place and a few seconds of its life with whole numbers only, by day and by night', () => {
    document.body.innerHTML = '';
    const pal = readSceneryPalette(document.body);
    for (const [key, home] of Object.entries(HOMES)) {
      const { ctx, bad, calls } = paper();
      const view = { x: 90, y: 200, w: 190, h: 260, k: 24 };
      paintHome(ctx, 374, 660, home, pal, view, flagsOf(3));
      const still = calls();
      expect(still, key).toBeGreaterThan(40);
      for (const t of [0, 0.4, 1.7, 5.2]) drawLife(ctx, 374, 660, home, pal, view, t, true);
      expect(calls(), key).toBeGreaterThan(still + 20);
      expect(bad, key).toEqual([]);
    }
  });
});
