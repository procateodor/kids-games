import { describe, expect, it } from 'vitest';
import { isStray, newPresses, press } from './strayPress';

describe('a press meant for the game does not press the panel that came up under it', () => {
  it('drops the taps of a burst that began before the panel, however quick or slow it comes', () => {
    const p = newPresses();
    for (const at of [0, 300, 600, 900]) press(p, at);
    // the panel comes at 1000; the child is still tapping
    press(p, 1200);
    expect(isStray(p, 1000, 900, 1250)).toBe(true);
    press(p, 1500);
    expect(isStray(p, 1000, 900, 1550)).toBe(true);
    // a breath, then a tap made for the panel
    press(p, 2100);
    expect(isStray(p, 1000, 900, 2150)).toBe(false);
  });

  it('drops the second half of a double tap, and a tap already on its way', () => {
    const p = newPresses();
    press(p, 100);
    press(p, 320);
    expect(isStray(p, 180, 100, 340)).toBe(true);
    const q = newPresses();
    press(q, 0);
    press(q, 800);
    expect(isStray(q, 700, 0, 850)).toBe(true);
  });

  it('takes a press made for the panel at once, and never keeps a child who goes on tapping waiting for long', () => {
    const p = newPresses();
    expect(isStray(p, 1000, -Infinity, 1010)).toBe(false);
    press(p, 0);
    press(p, 1500);
    expect(isStray(p, 1000, 0, 1550)).toBe(false);
    const q = newPresses();
    for (let at = 0; at <= 3000; at += 300) press(q, at);
    expect(isStray(q, 1000, 900, 3010)).toBe(false);
  });

  it('drops a key held since before the panel, and takes one held on the panel', () => {
    const p = newPresses();
    press(p, 0);
    for (let at = 500; at <= 3000; at += 33) press(p, at, true);
    expect(isStray(p, 1000, 990, 3000)).toBe(true);
    const q = newPresses();
    press(q, 2000);
    for (let at = 2500; at <= 3000; at += 33) press(q, at, true);
    expect(isStray(q, 1000, -Infinity, 3000)).toBe(false);
  });
});
