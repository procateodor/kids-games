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
    expect(wait(little, RULES.show)).toBe(1);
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
