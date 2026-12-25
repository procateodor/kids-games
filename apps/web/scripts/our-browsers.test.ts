import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { forOurBrowsers } from '../build/ourBrowsers';
import { uiSources } from '../build/uiSources';

it('takes away the two questions that all our browsers answer alike, and nothing else', () => {
  expect(forOurBrowsers('.a{color:red}@supports (color:color-mix(in lab, red, red)){.a{color:color-mix(in oklab, red 50%, transparent)}@media (hover:hover){.b{top:0}}}.c{top:1px}'))
    .toBe('.a{color:red}.a{color:color-mix(in oklab, red 50%, transparent)}@media (hover:hover){.b{top:0}}.c{top:1px}');
  const hyphens = '@supports (((-webkit-hyphens:none)) and (not (margin-trim:block))) or ((-moz-orient:inline) and (not (color:rgb(from red r g b))))';
  expect(forOurBrowsers(`@layer properties{${hyphens}{*,:before{--tw-x:0}}}@layer theme{.d{top:0}}@supports (overflow:clip){.b{top:0}}`))
    .toBe('@layer properties{}@layer theme{.d{top:0}}@supports (overflow:clip){.b{top:0}}');
});

it('is right for the browsers the build is made for: color-mix since Chrome 111, @property since Safari 16.4 and Firefox 128', () => {
  const [, list] = /const BROWSERS = \[([^\]]*)\]/.exec(readFileSync('vite.config.ts', 'utf8'))!;
  const least = Object.fromEntries([...list!.matchAll(/'(\w+) >= ([\d.]+)'/g)].map((m) => [m[1], Number(m[2])]));
  for (const [name, needs] of Object.entries({ chrome: 111, edge: 111, firefox: 128, safari: 16.4, ios_saf: 16.4 })) expect([name, least[name]! >= needs]).toEqual([name, true]);
});

it('the list of the library’s files loses what only the build without the platform draws, and only in the other build', () => {
  const css = readFileSync('src/design/ui.css', 'utf8');
  expect(uiSources(css, false)).toBe(css);
  const files = (s: string) => [...s.matchAll(/^@source '([^']+)'/gm)].map((m) => m[1]!.split('/').at(-1));
  const less = files(uiSources(css, true));
  expect(files(css).filter((f) => !less.includes(f))).toEqual(['input.tsx', 'action-input.tsx', 'alert.tsx']);
});
