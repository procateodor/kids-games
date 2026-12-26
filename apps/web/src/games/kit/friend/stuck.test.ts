import { describe, expect, it } from 'vitest';
import { RULES, Stuck } from './stuck';

const wait = (s: Stuck, seconds: number) => { for (let i = 0; i < seconds * 10; i++) s.wait(100); return s.step; };

describe('whether a child is stuck', () => {
  it('waits, then a sign, a tip and „Arată-mi”, and begins again with a step nearer', () => {
    const s = new Stuck();
    expect(wait(s, RULES.sign - 1)).toBe(0);
    expect(wait(s, 2)).toBe(1);
    expect(wait(s, RULES.tip - RULES.sign)).toBe(2);
    expect(wait(s, RULES.show - RULES.tip)).toBe(3);
    s.near();
    expect(s.step).toBe(0);
  });

  it('learns how long this child thinks, and waits longer for one who is slow and right', () => {
    const s = new Stuck();
    for (let i = 0; i < 12; i++) { expect(wait(s, 9)).toBe(0); s.near(); }
    expect(wait(s, 24)).toBe(0);
    expect(wait(s, 4)).toBe(1);
    s.near();
    // what was learnt goes on into the next run, and a quick child is not made to wait less than the rules say
    expect(wait(new Stuck({ own: s.own }), 24)).toBe(0);
    const quick = new Stuck();
    for (let i = 0; i < 12; i++) { wait(quick, 1); quick.near(); }
    expect(wait(quick, RULES.sign - 1)).toBe(0);
    expect(wait(quick, 2)).toBe(1);
  });

  it('learns it after losses too, when the light comes before the child has done thinking', () => {
    const s = new Stuck({ losses: 2 });
    for (let i = 0; i < 12; i++) { wait(s, 12); s.near(); }
    expect(wait(s, 12)).toBe(0);
  });

  it('has a ceiling: a slow child who stops altogether sees the light, and the line and the key soon after it', () => {
    const s = new Stuck();
    for (let i = 0; i < 30; i++) { wait(s, 14); s.near(); }
    expect(wait(s, RULES.latest - 1)).toBe(0);
    expect(wait(s, 2)).toBe(1);
    expect(wait(s, 9)).toBe(2);
    expect(wait(s, 13)).toBe(3);
  });

  it('counts the misses whatever the pace: a slow child who suddenly misses again and again is helped at once', () => {
    const s = new Stuck({ own: 20_000 });
    const steps = ['a', 'b', 'c', 'd', 'e'].map((what) => { s.wait(700); s.wrong(what); return s.step; });
    expect(steps).toEqual([0, 1, 2, 2, 3]);
  });

  it('is not misled by one long look away', () => {
    const s = new Stuck();
    wait(s, RULES.sign - 1); s.near();
    expect(s.own).toBeLessThan(RULES.sign * 1000 * 0.55);
  });

  it('counts the same wrong try again twice, another one once', () => {
    const same = new Stuck();
    same.wrong('p3>s1'); same.wrong('p3>s1');
    expect(same.step).toBe(2);
    const other = new Stuck();
    other.wrong('p3>s1'); other.wrong('p2>s1');
    expect(other.step).toBe(1);
  });

  it('comes sooner after losses, and later where little help is asked for, with no words before the last step', () => {
    expect(wait(new Stuck({ losses: 2 }), RULES.sign / 2 + 1)).toBe(1);
    const little = new Stuck({ amount: 'little' });
    expect(wait(little, RULES.show + 1)).toBe(1);
    expect(wait(little, RULES.show * 1.6)).toBe(3);
  });

  it('puts the light out when what was shown is done, without forgetting the wrong tries', () => {
    const s = new Stuck();
    s.wrong('a'); s.wrong('b'); s.wrong('c');
    expect(s.step).toBe(2);
    s.did();
    expect(s.step).toBe(0);
    s.wrong('d'); s.wrong('e');
    expect(s.step).toBe(3);
  });

  it('does not offer again what was refused, until the child comes nearer', () => {
    const s = new Stuck();
    s.passed(2);
    expect(wait(s, 99)).toBe(1);
    s.near();
    expect(wait(s, 99)).toBe(3);
  });
});
