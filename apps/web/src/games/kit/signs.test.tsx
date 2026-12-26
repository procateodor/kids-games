import { render } from '@testing-library/react';
import { Hand, Hourglass } from 'lucide-react';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { STRINGS as CARE } from '../care/strings';
import { GoalTile } from './Overlays';
import { POWER } from './powers';
import { Sign } from './signs';

const games = resolve(__dirname, '..');
const sources = readdirSync(games, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'kit').flatMap((d) => {
  let files: string[] = [];
  try { files = readdirSync(resolve(games, d.name, 'ui')); } catch { return []; }
  return files.filter((f) => f.endsWith('.tsx') && !f.includes('.test.')).map((f) => ({ at: `${d.name}/${f}`, text: readFileSync(resolve(games, d.name, 'ui', f), 'utf8') }));
});

test('a line sign is one sticker, disc and all, so a list may size it as it sizes the target', () => {
  const { container } = render(<GoalTile lines={[{ icon: <Sign icon={Hand} of="moves" />, text: 'x' }, { icon: <Sign icon={Hourglass} of="time" />, text: 'y' }]} />);
  const signs = [...container.querySelectorAll('svg')];
  expect(signs).toHaveLength(2);
  const shape = (el: Element) => el.getAttribute('class')!.split(' ').filter((c) => !/^lucide|^bg-\w+-500|^\[--lip/.test(c)).join(' ');
  expect(shape(signs[0]!)).toBe(shape(signs[1]!));
  expect(shape(signs[0]!)).toContain('rounded-full');
});

test('no game puts a bare line sign in the goals of its start card or among the readings of its bar', () => {
  expect(sources.length).toBeGreaterThan(25);
  const bare = sources.flatMap(({ at, text }) => text.split('\n').filter((l) => /icon: <(?!Sign\b|\w+Icon\b)[A-Z]\w*[^>]*>, (text|value|label: (t\.(bubbles|shine|leaves|sack|tries|carrots|balls|slipsLeft)|level))/.test(l) && !/tone: '/.test(l.split('icon:')[1] ?? '')).map((l) => `${at}: ${l.trim().slice(0, 90)}`));
  expect(bare).toEqual([]);
});

test('the shared powers have the kit’s sign and colours in every game', () => {
  const own = sources.flatMap(({ at, text }) => text.split('\n').filter((l) => /icon: ('[x×]2'|<(Clock|Snail|Magnet|Shield)\b)/.test(l)).map((l) => `${at}: ${l.trim().slice(0, 90)}`));
  expect(own).toEqual([]);
  expect(POWER.double.icon).toBe('×2');
});

test('a chain is told with the true sign of multiplying in every game', () => {
  const files = readdirSync(games, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => { try { return readFileSync(resolve(games, d.name, 'strings.ts'), 'utf8'); } catch { return ''; } });
  expect(files.filter((f) => /[ `]x\$\{/.test(f))).toEqual([]);
  expect(CARE.ro.combo(4)).toBe('Combo ×4');
});

test('no screen asks for a colour the theme does not have (`border-success` drew a black border)', () => {
  const all = readdirSync(games, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name.endsWith('.tsx') && !f.name.includes('.test.'));
  expect(all.filter((f) => /\b(border|bg)-(success|info|warning|danger)(?!-|\w)/.test(readFileSync(resolve(f.parentPath, f.name), 'utf8'))).map((f) => f.name)).toEqual([]);
});
