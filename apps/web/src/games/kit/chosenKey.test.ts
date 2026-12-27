import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path: string) => readFileSync(resolve(__dirname, '../..', path), 'utf8');

test('in high contrast a chosen key has a thicker line than the ones beside it, all black', () => {
  const css = readFileSync(resolve(__dirname, '../../../../../packages/ui/src/styles/poiana.css'), 'utf8');
  const rule = /@utility chosen-key \{\s*\[data-theme='contrast'\] &:is\(\[aria-checked='true'\], \[aria-pressed='true'\]\) \{ border: (\d)px solid var\(--line-strong\); \}/.exec(css);
  expect(Number(rule?.[1])).toBeGreaterThan(2);
});

test.each([
  ['games/kit/LookPicker.tsx', 1], ['games/runner/ui/Overlays.tsx', 1], ['games/arena/camp/Maker.tsx', 1], ['games/arena/camp/Camp.tsx', 4],
  ['screens/Duo/Choice.tsx', 1], ['screens/Duo/both/Pick.tsx', 1],
])('the keys of %s that choose one of a few have it', (path, keys) => {
  expect(read(path).match(/\bchosen-key\b/g)).toHaveLength(keys);
});
