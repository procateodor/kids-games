import { bestSpot, clampBox, overlapArea, SCENE } from '../placement';
import { chromeMetrics } from '../../hud/chrome';

describe('placement of shared feedback', () => {
  it('measures overlaps and keeps boxes inside the scene', () => {
    expect(overlapArea({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(25);
    expect(overlapArea({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 0, w: 5, h: 5 })).toBe(0);
    expect(clampBox({ x: -50, y: 0, w: 100, h: 100 })).toMatchObject({ x: SCENE.x, y: SCENE.y });
  });

  it('takes the first candidate that covers nothing, else the one that covers the least weighted area', () => {
    const mascot = { box: { x: 100, y: 400, w: 200, h: 300 }, weight: 8 };
    const tray = { box: { x: 400, y: 700, w: 1000, h: 150 }, weight: 4 };
    const onMascot = { x: 120, y: 420, w: 100, h: 80 };
    const beside = { x: 320, y: 420, w: 100, h: 80 };
    expect(bestSpot([onMascot, beside], [mascot, tray])).toEqual(beside);
    const both = { x: 250, y: 650, w: 200, h: 100 };
    const lessBad = { x: 500, y: 690, w: 100, h: 30 };
    expect(bestSpot([both, lessBad], [mascot, tray])).toEqual(lessBad);
  });
});

describe('the in-game chrome in screen pixels', () => {
  it('never shrinks the HUD buttons under 56 px (72 in classroom mode)', () => {
    expect(chromeMetrics(844, 390, 390 / 900, false).B).toBe(56);
    expect(chromeMetrics(844, 390, 390 / 900, true).B).toBe(72);
    expect(chromeMetrics(1920, 1080, 1.2, true).B).toBe(86);
  });

  it('is compact on a phone in landscape, roomy on a tablet and a board', () => {
    expect(chromeMetrics(844, 390, 390 / 900, false).compact).toBe(true);
    expect(chromeMetrics(667, 375, 375 / 900, false).compact).toBe(true);
    expect(chromeMetrics(1280, 800, 0.8, false).compact).toBe(false);
    expect(chromeMetrics(1024, 768, 0.64, false).compact).toBe(false);
    expect(chromeMetrics(1920, 1080, 1.2, true).compact).toBe(false);
  });
});
