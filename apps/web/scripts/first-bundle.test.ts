import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GAME_KIT, PLAY_KIT } from '../build/kitChunk';
import { appStrings, pageStrings } from '../build/pageStrings';

const ROOT = join(import.meta.dirname, '..', '..', '..');
const read = (...path: string[]) => readFileSync(join(ROOT, ...path), 'utf8');
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));

/** What keeps weight out of the first bundle without a line of the app saying so (D-225). */
/** The source files `file` loads with it (not what it asks for later, nor types). */
const reach = (file: string, seen = new Set<string>()): Set<string> => {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, from] of readFileSync(file, 'utf8').matchAll(/^(?:import (?!type )|export (?!type )[^;]*? from )[^;]*?'((?:\.|@\/)[^']*)';/gms)) {
    const at = from!.startsWith('@/') ? join(ROOT, 'apps', 'web', 'src', from!.slice(2)) : resolve(dirname(file), from!);
    const next = ['.ts', '.tsx', '/index.ts'].map((end) => at + end).find((f) => existsSync(f));
    if (next) reach(next, seen);
  }
  return seen;
};

describe('the first bundle', () => {
  it.each(['ro', 'en'])('carries the %s shell strings without the descriptions only the static pages use', (locale) => {
    const json = read('packages', 'i18n', 'src', 'locales', locale, 'shell.json');
    const { seo: before, ...rest } = JSON.parse(json) as { seo: Record<string, string> };
    const { seo, ...kept } = JSON.parse(appStrings(json)) as { seo: Record<string, string> };
    expect(kept).toEqual(rest);
    expect(Object.keys(before).filter((k) => !(k in seo)).every((k) => k.endsWith('Description'))).toBe(true);
    expect(seo.games).toBe(before.games);
    expect(JSON.stringify(seo)).not.toContain('Description');
    // (the plugin knows the file by its place)
    const transform = pageStrings().transform as (code: string, id: string) => { code: string } | null;
    expect(transform(json, `/a/packages/i18n/src/locales/${locale}/shell.json`)?.code).toBe(appStrings(json));
    expect(transform(json, `/a/packages/i18n/src/locales/${locale}/common.json`)).toBeNull();
  });

  it('is right to leave them out: no screen reads one', () => {
    const reading = files(join(ROOT, 'apps', 'web', 'src')).filter((f) => !/\.test\.|games[\\/]registry\.ts$/.test(f) && /seo\.\w*Description|seoDescription/.test(readFileSync(f, 'utf8')));
    expect(reading).toEqual([]);
  });

  // The package promises the bundler that a file nothing is taken from may be dropped: every schema of the server's
  // interface, and zod with them, had come with the one function the first page uses. The promise holds while its files
  // only declare.
  it('takes from @poiana/shared only what it uses', () => {
    expect((JSON.parse(read('packages', 'shared', 'package.json')) as { sideEffects?: unknown }).sideEffects).toBe(false);
    const doing = files(join(ROOT, 'packages', 'shared', 'src')).filter((f) => !/\.test\./.test(f)).flatMap((f) => readFileSync(f, 'utf8').split('\n')
      .filter((line) => /^import ['"]/.test(line) || /^(?!import|export|const|function|type|interface|enum|async|class|declare)[a-z$_][\w$.]*\s*[.([=]/i.test(line)).map((line) => `${f.slice(ROOT.length)}: ${line}`));
    expect(doing).toEqual([]);
  });

  // One pin behind the others' (react-dialog 1.3.4 beside radix-ui's 1.3.6) had npm install ten pieces twice, some of
  // them thirty-six times over: bytes, and a sheet and a question that knew nothing of each other (ui/oneStack.test.tsx).
  it('has one copy of each piece of Radix', () => {
    const { packages } = JSON.parse(read('package-lock.json')) as { packages: Record<string, unknown> };
    const nested = Object.keys(packages).filter((path) => /.node_modules\/@radix-ui\//.test(path));
    expect(nested).toEqual([]);
  });

  it('has neither the player of recorded sounds, nor the record of the play, nor the large build of zod', () => {
    const SRC = join(ROOT, 'apps', 'web', 'src');
    const first = [...reach(join(SRC, 'main.tsx'))].map((f) => f.slice(SRC.length + 1).replaceAll('\\', '/'));
    expect(first).toEqual(expect.arrayContaining(['app/providers.tsx']));
    // the player comes with the settings, whose samples are all it plays (platform/audio/recorded.ts)
    expect(first.filter((f) => f.startsWith('platform/audio/AudioManager') || f === 'platform/audio/recorded.ts')).toEqual([]);
    // the record, its engine and its schema come with the first page that shows them: the start of the app only looks for a run put aside
    expect(first.filter((f) => f.startsWith('platform/gamification/'))).toEqual(['platform/gamification/constants.ts']);
    // (zodConfig.ts takes one function of it, that both builds share)
    expect(first.filter((f) => /from 'zod'/.test(readFileSync(join(SRC, f), 'utf8')))).toEqual(['platform/zodConfig.ts']);
    // the child's record, read on the hub, every game's page and in every game, is written with the small one
    const record = [...reach(join(SRC, 'platform', 'gamification', 'schema.ts'))];
    expect(record.filter((f) => /from 'zod'/.test(readFileSync(f, 'utf8')))).toEqual([]);
  });

  // (a module only some games take belongs to those games: the others' children would wait for it)
  it('puts in the kit\'s two chunks just what every game takes', () => {
    const GAMES = join(ROOT, 'apps', 'web', 'src', 'games');
    const kits = readdirSync(GAMES, { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== 'kit' && existsSync(join(GAMES, e.name, 'index.ts')))
      .map((e) => [...reach(join(GAMES, e.name, 'index.ts'))].filter((f) => dirname(f) === join(GAMES, 'kit')).map((f) => f.slice(GAMES.length + 5).replace(/\.tsx?$/, '')));
    expect(kits.length).toBeGreaterThan(20);
    const all = kits.reduce((a, b) => a.filter((f) => b.includes(f)));
    expect([...PLAY_KIT, ...GAME_KIT].filter((f) => !all.includes(f))).toEqual([]);
  });
});
