import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PILL } from './pills';

const css = ['poiana.css', 'themes.css'].map((f) => readFileSync(resolve(__dirname, '../../../../../packages/ui/src/styles', f), 'utf8')).join('\n');
const light = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string): number => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

test('every pill’s label is readable on its ground in every brand theme (WCAG AA, 4.5 to 1)', () => {
  for (const [name, look] of Object.entries(PILL)) {
    const ground = /bg-(\S+)/.exec(look)![1]!;
    const label = /text-\[(#\w+)\]/.exec(look)?.[1] ?? '#ffffff';
    const values = [...css.matchAll(new RegExp(`--color-${ground}: ?(#[0-9a-fA-F]{6})`, 'g'))].map((m) => m[1]!);
    expect(values.length, ground).toBeGreaterThan(0);
    for (const v of values) expect(contrast(v, label), `${name}: ${label} on ${v}`).toBeGreaterThanOrEqual(4.5);
  }
});
