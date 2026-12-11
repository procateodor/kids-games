import { describe, expect, it } from 'vitest';
import { className, label } from '@poiana/shared';

/** The cases doc 21 §2.6 lists for the label policy (threat T14). */
describe('label(max) (doc 21 §2.6)', () => {
  const name = label(30);
  it.each(['Clasa pregătitoare B', 'Albinuța', 'Clasa I A – „Fluturașii”'])('accepts %s', (v) => {
    expect(name.safeParse(v).success).toBe(true);
  });
  it.each(['=1+1', '+40722', '<img src=x>', 'ana@example.test', '0722123456', 'Clasa‮evil', 'Clasa 🐝', 'x'.repeat(31), '-1', '@cmd'])('refuses %s', (v) => {
    expect(name.safeParse(v).success).toBe(false);
  });
  it('normalises spaces and trims before checking', () => {
    expect(className.parse('  Clasa   a II-a  ')).toBe('Clasa a II-a');
  });
});
