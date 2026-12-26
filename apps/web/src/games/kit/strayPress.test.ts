import { describe, expect, it } from 'vitest';
import { isStray, newPresses, press } from './strayPress';

describe('a press meant for the game does not press the panel that came up under it', () => {
  it('drops the taps of a burst that began before the panel, however quick or slow it comes', () => {
    const p = newPresses();
    for (const at of [0, 300, 600, 900]) press(p, at);
    // the panel comes at 1000; the child is still tapping
    press(p, 1200);
    expect(isStray(p, 1000, 1250)).toBe(true);
    press(p, 1500);
    expect(isStray(p, 1000, 1550)).toBe(true);
    // a breath, then a tap made for the panel
    press(p, 2100);
    expect(isStray(p, 1000, 2150)).toBe(false);
  });

  it('drops the second half of a double tap, and a tap already on its way', () => {
    const p = newPresses();
    press(p, 100);
    press(p, 320);
    expect(isStray(p, 180, 340)).toBe(true);
    const q = newPresses();
    press(q, 0);
    press(q, 800);
    expect(isStray(q, 700, 850)).toBe(true);
  });

  it('takes no press in its first half second, whenever the last one was: a child who steers by a tap in a while had none just before (D-246)', () => {
    const p = newPresses();
    press(p, 0);
    // the finger on its way to the next lane lands on the card that came at 4000, and lifts later
    press(p, 4430);
    expect(isStray(p, 4000, 4450)).toBe(true);
    expect(isStray(p, 4000, 4560)).toBe(true);
    // (a click with no press before it: a controller's, a screen reader's)
    expect(isStray(newPresses(), 1000, 1010)).toBe(true);
    expect(isStray(newPresses(), 1000, 1500)).toBe(false);
  });

  it('drops the next hold of a finger that was steering as the panel came, not one that lifted and took a look', () => {
    const p = newPresses();
    press(p, 0); // held from 0 to 1700, over the panel's coming at 1000
    p.up = 1700;
    press(p, 1850);
    expect(isStray(p, 1000, 1950)).toBe(true);
    const q = newPresses();
    press(q, 0);
    q.up = 1300;
    press(q, 1700);
    expect(isStray(q, 1000, 1800)).toBe(false);
  });

  it('drops the click of a key held since before the card, also as it comes up; then a click without a press of its own is heard (a screen reader’s, a switch’s)', () => {
    const p = newPresses();
    press(p, 0);
    for (let at = 500; at <= 2000; at += 30) press(p, at, true);
    expect(isStray(p, 1000, 2010)).toBe(true);
    p.up = 2020;
    expect(isStray(p, 1000, 2021)).toBe(true);
    expect(isStray(p, 1000, 9000)).toBe(false);
    // let go in another window: nobody heard it come up, but it has long been silent
    p.up = -Infinity;
    expect(isStray(p, 1000, 9000)).toBe(false);
  });

  it('takes a press made for the panel, and never keeps a child who goes on tapping waiting for long', () => {
    const p = newPresses();
    press(p, 0);
    press(p, 1500);
    expect(isStray(p, 1000, 1550)).toBe(false);
    const q = newPresses();
    for (let at = 0; at <= 3000; at += 300) press(q, at);
    expect(isStray(q, 1000, 3010)).toBe(false);
  });

  it('drops a key held since before the panel, and takes one held on the panel', () => {
    const p = newPresses();
    press(p, 0);
    for (let at = 500; at <= 3000; at += 33) press(p, at, true);
    expect(isStray(p, 1000, 3000)).toBe(true);
    const q = newPresses();
    press(q, 2000);
    for (let at = 2500; at <= 3000; at += 33) press(q, at, true);
    expect(isStray(q, 1000, 3000)).toBe(false);
  });
});
