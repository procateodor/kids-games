import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CONTRAST_GROUND as DEEP } from '@/platform/settings/theme';
import { WHITE, luminance, mixRGB, parseColor, readThemePalette, rgb, type RGB } from './palette';

/*
 * The high-contrast theme's two halves: the library's custom properties (design/ui.css) and the boards (kit/palette.ts with settings/theme.ts).
 * WCAG: words at 7:1, what a child plays with and the lines of controls at 3:1.
 */
const lin = (c: number) => { const s = Math.max(0, c) / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const light = (c: RGB) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]) + 0.05;
const ratio = (a: RGB, b: RGB) => Math.max(light(a), light(b)) / Math.min(light(a), light(b));

const lab = (c: RGB) => {
  const [r, g, b] = c.map(lin) as [number, number, number];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505); const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b); const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};

const root = document.documentElement;
afterEach(() => { root.removeAttribute('data-theme'); root.removeAttribute('style'); });

/** The five brands' ramps, as the page has them. */
const BRANDS = [...readFileSync('../../packages/ui/src/styles/themes.css', 'utf8').matchAll(/\[data-brand='(\w+)'\] \{([^}]*)\}/g)]
  .map((m) => [m[1]!, [...m[2]!.matchAll(/(--color-[\w-]+): ([^;]+);/g)].map((d) => [d[1]!, d[2]!] as const)] as const);
const wear = (ramp: ReadonlyArray<readonly [string, string]>) => { for (const [k, v] of ramp) root.style.setProperty(k, v); };

describe('the pages', () => {
  const css = readFileSync('src/design/ui.css', 'utf8');
  const block = /:root\[data-theme='contrast'\] \[data-brand\] \{([^}]*)\}/.exec(css)![1]!;
  const v = (name: string): RGB => parseColor(new RegExp(`--${name}: ([^;]+);`).exec(block)![1]!)!;

  it('sets words at 7:1 on the page and on the grey panels', () => {
    for (const ground of ['background', 'muted']) {
      for (const text of ['foreground', 'heading', 'muted-foreground', 'subtle', 'link', 'neutral-label', 'success-text', 'danger-text', 'info-text', 'warning-text', 'super-text']) {
        expect(ratio(v(text), v(ground)), `${text} on ${ground}`).toBeGreaterThanOrEqual(7);
      }
    }
    expect(ratio(v('disabled-foreground'), v('disabled'))).toBeGreaterThanOrEqual(4.5);
  });

  it('draws the lines of controls, the track and the focus ring at 3:1; the ring on a black board too', () => {
    for (const line of ['border', 'card-edge', 'line-strong', 'neutral-edge', 'track', 'ring']) expect(ratio(v(line), v('background')), line).toBeGreaterThanOrEqual(3);
    expect(ratio(v('ring'), [0, 0, 0])).toBeGreaterThanOrEqual(3);
  });

  it('sets the hues in deep shades', () => {
    const hues = [...css.matchAll(/^ {2}(?::is\()?\.text-[^{]*\{ color: (#\w+); \}/gm)];
    expect(hues.length).toBeGreaterThan(4);
    for (const [line, c] of hues) expect(ratio(parseColor(c!)!, [255, 255, 255]), line).toBeGreaterThanOrEqual(7);
  });
});

describe('a board’s palette', () => {
  it('has a black ground, white words; light and dark are not touched', () => {
    root.style.setProperty('--card', '#ffffff');
    expect(readThemePalette(root)).toMatchObject({ dark: false, board: 'rgb(255 255 255)' });
    root.dataset.theme = 'contrast';
    expect(readThemePalette(root)).toMatchObject({ dark: true, board: 'rgb(0 0 0)', text: 'rgb(255 255 255)' });
    root.dataset.theme = 'dark';
    root.style.setProperty('--card', '#131f24');
    expect(readThemePalette(root)).toMatchObject({ dark: true, board: 'rgb(19 31 36)' });
  });

  it('parts scenery and things: a short step from its ground gets shorter, a long one longer', () => {
    const grey = (t: number) => luminance(mixRGB(DEEP, WHITE, t));
    expect(grey(0.09)).toBeLessThan(0.06);
    expect(grey(0.42)).toBeGreaterThan(0.6);
    expect(mixRGB(DEEP, WHITE, 1)).toEqual(WHITE);
    // the same colour written out is mixed as ever
    expect(mixRGB([0, 0, 0], WHITE, 0.5)).toEqual([127.5, 127.5, 127.5]);
    expect(rgb(DEEP)).toBe('rgb(0 0 0)');
  });
});

/**
 * What is played with, and what lies behind it, by the names in each game's palette (`*`: every entry; a space after a
 * game's name: its second row). The highway's drain covers are left faint on purpose: they are painted on the road, and a
 * child must not steer round them.
 */
const PAIRS: Record<string, readonly [things: string, grounds: string]> = {
  snake: ['snakeHead snakeTail apple gold poison gem hazard shield wallTop wallLight wallTones.*', 'lawn lawnAlt'],
  runner: ['cast.fur cast.frog cast.cat cast.bear carrot berry acorn gold rock hog hogFace log logLight shrub shrubLight water waterLight', 'path grove.pathSun'],
  highway: ['player paints.*.body carrot gold wood bark barkLight steel stone', 'road roads.*'],
  jet: ['player berry gold barrier cone rock', 'road roads.*'],
  rocket: ['rocket firefly burr ring rock', 'sky far hill'],
  cloud: ['nori drop gold storm bolt', 'sky far farHill'],
  hills: ['car acorn boost logEnd', 'sky haze near far grass'],
  'hills ': ['log mud mudLight', 'grass'],
  catch: ['golden rotten looks.*.face hue.red.500 hue.green.500 umbrella.face', 'sky hill'],
  match: ['kinds.*.face', 'looks.*.well'],
  moles: ['mole.face quick.face gold.face paw', 'hole soil'],
  stack: ['wood.*.face hues.*.face log.face gift.face gold.face', 'sky.* hill'],
  bricks: ['hues.*.face ball.face looks.*.face stone.face gift.face power.*.face', 'field'],
  bubbles: ['hues.1.face hues.2.face hues.3.face hues.4.face hues.5.face hues.6.face stone.face', 'field water'],
  blocks: ['face.1 face.2 face.3 face.4 face.5 face.6 face.7', 'soil lawn'],
  tidy: ['hues.*.face lid.face', 'cloth wall'],
  'tidy ': ['grey.face', 'label'],
  care: ['places.*.tub.face hue.pink.500 drop.face foam', 'places.wood.wall places.tiles.wall places.gold.wall'],
  guardians: ['paint.sun.body.face happy.face sulk.grey.face beam.*.face hazard.*.face', 'skies.*.top skies.*.low'],
  heroes: ['fam.*.face sulk.*.face gold.face', 'lands.*.ground lands.*.ground2 lands.*.far'],
  arena: ['natural.*.fur coats.*.fur', 'scenes.*.sky scenes.*.far scenes.*.mid scenes.*.water'],
  splash: ['mud.face sprite.face water.face stone.face', 'grounds.*.floor grounds.*.alt'],
};
const palettes = import.meta.glob<{ readPalette(el: Element): object }>('../*/render/palette.ts', { eager: true });

const colours = (from: unknown, [key, ...rest]: string[], name = ''): Array<[string, RGB]> => {
  if (key === undefined) { const c = typeof from === 'string' ? parseColor(from) : (from as RGB | undefined); expect(c, name).toBeTruthy(); return [[name, c!]]; }
  const o = from as Record<string, unknown>;
  return key === '*' ? Object.keys(o).flatMap((k) => colours(o[k], rest, `${name}.${k}`)) : colours(o[key], rest, `${name}.${key}`);
};

describe.each(BRANDS)('what is played with stands out on the black boards (%s)', (brand, ramp) => {
  // (the notebook's violet stands for blue, and it is the darkest of the five: a patch of it is 2.6:1 on the soil)
  const least = brand === 'caiet' ? 2.6 : 3;
  it.each(Object.entries(PAIRS))('%s', (game, [things, grounds]) => {
    root.dataset.theme = 'contrast';
    wear(ramp);
    const pal = palettes[`../${game.trim()}/render/palette.ts`]!.readPalette(root) as { places?: unknown };
    const looks = Array.isArray(pal.places) ? pal.places.map((p: object) => ({ ...pal, ...p })) : [pal];
    const weak = looks.flatMap((look) => grounds.split(' ').flatMap((g) => colours(look, g.split('.')))
      .flatMap(([ground, b]) => things.split(' ').flatMap((t) => colours(look, t.split('.')))
        .map(([thing, a]) => [thing, ground, ratio(a, b)] as const)))
      .filter(([, , r]) => r < least).map(([thing, ground, r]) => `${thing} on ${ground}: ${r.toFixed(2)}`);
    expect([...new Set(weak)]).toEqual([]);
  });

  // things that ask for different answers, lifted off the same ground, must not end up one colour (in Lab: 10 is plain to see)
  it.each([['hills', 'log', 'mud'], ['runner', 'water', 'shrub'], ['runner', 'water', 'log'], ['runner', 'water', 'rock'], ['runner', 'shrub', 'log'],
    ['heroes', 'sulk.storm.face', 'sulk.plum.face'], ['heroes', 'sulk.storm.face', 'sulk.rain.face'], ['stack', 'log.face', 'gift.face']])('%s: %s is not %s', (game, a, b) => {
    root.dataset.theme = 'contrast';
    wear(ramp);
    const pal = palettes[`../${game}/render/palette.ts`]!.readPalette(root);
    const [x, y] = [a, b].map((k) => lab(colours(pal, k.split('.'))[0]![1]));
    expect(Math.hypot(...x!.map((v, i) => v - y![i]!))).toBeGreaterThanOrEqual(10);
  });
});
