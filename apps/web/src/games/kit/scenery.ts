import { WHITE, mixRGB, readThemePalette, rgb, type RGB, type ThemePalette } from './palette';
import { NO_BLEED, type Bleed } from './run';

/**
 * A place behind a table of page elements (Canvas 2D), for the calm games: each chapter has a short list (`SceneSpec`)
 * that says its season, its hour and the few things that stand at its two sides, and `paintScenery` paints it. Flat
 * shapes in two tones, as the cast and the icons are, and softer than anything on the table: by day mixed with white,
 * by night sunk into the card's dark. Nothing here takes a touch or looks like something to count or to drag.
 *
 * It is painted once for a size, a theme and a chapter, to a canvas of its own off the screen, and copied from there:
 * never drawn afresh for a frame. Imported by the games alone, so it is no part of the app's first load.
 */

/** The colours a thing of the place is drawn with; the seasons change the leaves and the ground. */
type Ink = 'leaf' | 'leafDeep' | 'leafLight' | 'trunk' | 'wood' | 'woodDeep' | 'wall' | 'wallDeep' | 'roof' | 'roofDeep' | 'straw' | 'strawDeep'
  | 'stone' | 'stoneDeep' | 'water' | 'waterLight' | 'white' | 'pink' | 'gold' | 'blue' | 'purple' | 'orange' | 'red' | 'green' | 'dark';
type Season = 'spring' | 'summer' | 'autumn' | 'winter';
type Hour = 'day' | 'warm' | 'dusk';

/** One thing of the place: the side it is on, how far in from that edge and how tall (both in things' heights), and whether it stands on the hill behind. */
export interface Prop { what: PropName; side: -1 | 1; at: number; tall: number; back?: boolean; /** How far off the ground it hangs, in things' heights. */ up?: number; /** Only where the screen is wide. */ wide?: boolean }
/** `seed` lays the hills and the clouds: another number, another lie of the land. */
export interface SceneSpec { seed: number; season: Season; hour: Hour; /** Dark in the light theme too, with fireflies. */ night?: boolean; mountains?: boolean; lake?: boolean; props: readonly Prop[] }

export interface SceneryPalette {
  dark: boolean;
  inks: Record<Season, Record<Ink, string>>;
  sky: Record<Hour, string>;
  cloud: string;
  glow: Record<Hour, string>;
  land: Record<Season, readonly [far: string, mid: string, near: string, tuft: string]>;
  peak: readonly [rock: string, snow: string];
  /** The same by night, for a place that is dark in the light theme too (`SceneSpec.night`). */
  night?: SceneryPalette;
}

/** Reads the colours from `el`'s computed custom properties, so the place follows the brand theme and the night theme. */
export function readSceneryPalette(el: Element): SceneryPalette {
  const theme = readThemePalette(el);
  const { card, hue } = theme;
  const dusk = mixRGB(hue.night[900], hue.purple[700], 0.35);
  const night = theme.dark ? mixRGB(card, dusk, 0.55) : mixRGB(dusk, hue.blue[700], 0.3);
  return { ...mixed(theme), night: mixed({ ...theme, card: night, dark: true }) };
}

function mixed({ card, hue, brand, dark }: ThemePalette): SceneryPalette {
  const soft = (c: RGB, light = 0.4, deep = 0.34): string => rgb(dark ? mixRGB(card, c, deep) : mixRGB(c, WHITE, light));
  const wood: RGB = [176, 116, 62];
  const deepWood: RGB = [133, 84, 40];
  const cream: RGB = [250, 226, 178];
  const stone: RGB = [160, 172, 188];
  const inks = (leaf: RGB, deep: RGB, light: RGB): Record<Ink, string> => ({
    leaf: soft(leaf), leafDeep: soft(deep, 0.42, 0.3), leafLight: soft(light, 0.5, 0.46), trunk: soft(deepWood, 0.42, 0.34),
    wood: soft(wood, 0.42, 0.4), woodDeep: soft(deepWood, 0.42, 0.32), wall: soft(cream, 0.2, 0.34), wallDeep: soft(mixRGB(cream, wood, 0.25), 0.25, 0.26),
    roof: soft(hue.red[500], 0.45, 0.42), roofDeep: soft(hue.red[700], 0.5, 0.36), straw: soft(hue.gold[500], 0.42, 0.42), strawDeep: soft(hue.gold[600], 0.5, 0.36),
    stone: soft(stone, 0.4, 0.4), stoneDeep: soft(mixRGB(stone, hue.night[900], 0.3), 0.45, 0.34), water: soft(hue.blue[300], 0.35, 0.3), waterLight: soft(hue.blue[300], 0.68, 0.42),
    white: soft(WHITE, 0, 0.4), pink: soft(hue.pink[500], 0.4, 0.45), gold: soft(hue.gold[500], 0.28, 0.5), blue: soft(hue.blue[500], 0.42, 0.42),
    purple: soft(hue.purple[500], 0.4, 0.42), orange: soft(hue.orange[500], 0.4, 0.44), red: soft(hue.red[500], 0.4, 0.44), green: soft(hue.green[500], 0.4, 0.4), dark: soft(mixRGB(deepWood, hue.night[900], 0.45), 0.4, 0.14),
  });
  // (gold is a loud colour over half a screen: the autumn's ground is paler than the others')
  const land = (far: RGB, near: RGB, tuft: RGB, pale = 0.5): readonly [string, string, string, string] =>
    [soft(far, 0.66, 0.15), soft(mixRGB(far, near, 0.5), 0.56, 0.2), soft(near, pale, 0.25), soft(tuft, 0.3, 0.42)];
  const mint: RGB = mixRGB(hue.green[500], hue.blue[300], 0.45);
  const snow: RGB = mixRGB(hue.blue[300], WHITE, 0.4);
  return {
    dark,
    inks: {
      spring: inks(brand[300], brand[500], brand[100]),
      summer: inks(brand[500], brand[700], brand[300]),
      autumn: inks(hue.orange[500], hue.orange[700], hue.gold[500]),
      winter: inks(mint, mixRGB(mint, hue.blue[700], 0.45), snow),
    },
    sky: {
      day: soft(hue.blue[300], 0.74, 0.13), warm: dark ? rgb(mixRGB(card, mixRGB(hue.purple[700], hue.orange[700], 0.35), 0.26)) : soft(mixRGB(hue.gold[500], hue.orange[500], 0.25), 0.8, 0),
      dusk: soft(mixRGB(hue.purple[500], hue.blue[300], 0.35), 0.72, 0.16),
    },
    cloud: soft(WHITE, 0, 0.13),
    glow: { day: soft(hue.gold[500], 0.35, 0.3), warm: soft(hue.orange[500], 0.45, 0.32), dusk: soft(hue.gold[500], 0.6, 0.5) },
    land: {
      spring: land(brand[300], brand[300], brand[500]),
      summer: land(mixRGB(brand[500], hue.blue[300], 0.25), brand[500], brand[700]),
      autumn: dark ? land(hue.orange[700], mixRGB(hue.orange[700], hue.purple[700], 0.2), hue.orange[500]) : land(hue.orange[500], hue.gold[500], hue.orange[700], 0.66),
      winter: land(hue.blue[300], mixRGB(hue.blue[300], WHITE, 0.45), hue.blue[500]),
    },
    peak: [soft(mixRGB(hue.blue[500], hue.purple[500], 0.5), 0.66, 0.2), soft(WHITE, 0, 0.3)],
  };
}

const TAU = Math.PI * 2;
/** A whole number scrambled into [0, 1): what stands at a place comes from the place itself. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** What a thing is drawn with, in a box a hundred units tall whose foot is at (0, 0): ovals (four numbers each), a round box, a shape and a line written as SVG paths. */
interface Brush {
  o(ink: Ink, ...ovals: number[]): void;
  b(ink: Ink, x: number, y: number, w: number, h: number, r?: number): void;
  p(ink: Ink, d: string): void;
  l(ink: Ink, width: number, d: string): void;
}

function brushOf(ctx: CanvasRenderingContext2D, inks: Record<Ink, string>): Brush {
  return {
    o(ink, ...n) {
      ctx.fillStyle = inks[ink];
      ctx.beginPath();
      for (let i = 0; i + 3 < n.length; i += 4) { ctx.moveTo(n[i]! + n[i + 2]!, n[i + 1]!); ctx.ellipse(n[i]!, n[i + 1]!, n[i + 2]!, n[i + 3]!, 0, 0, TAU); }
      ctx.fill();
    },
    b(ink, x, y, w, h, r = 0) { ctx.fillStyle = inks[ink]; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); },
    p(ink, d) { ctx.fillStyle = inks[ink]; ctx.fill(new Path2D(d)); },
    l(ink, width, d) { ctx.strokeStyle = inks[ink]; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(new Path2D(d)); },
  };
}

function tree(b: Brush) {
  b.b('trunk', -6, -40, 12, 40, 3); b.l('trunk', 6, 'M0-30L16-48');
  b.o('leafDeep', -20, -56, 22, 20, 20, -54, 24, 22, 0, -76, 26, 24);
  b.o('leaf', -22, -60, 20, 18, 16, -58, 22, 20, -3, -80, 23, 20);
  b.o('leafLight', -12, -84, 8, 6, -28, -64, 6, 5);
}

/** The things a place can have, each a few flat shapes, a hundred units tall at `tall` 1. */
const PROPS = {
  tree,
  apple(b: Brush) { tree(b); b.o('red', -24, -52, 4.5, 4.5, 10, -48, 4.5, 4.5, 24, -64, 4.5, 4.5, -6, -70, 4.5, 4.5, 6, -88, 4.5, 4.5); },
  pine(b: Brush) {
    b.b('trunk', -5, -16, 10, 16, 2);
    b.p('leafDeep', 'M0-100L18-68H-18ZM0-82L26-40H-26ZM0-60L34-12H-34Z');
    b.p('leaf', 'M0-100L-18-68H2ZM0-82L-26-40H4ZM0-60L-34-12H6Z');
  },
  birch(b: Brush) {
    b.p('white', 'M-5 0L-3-70H4L6 0Z');
    b.b('stoneDeep', -4, -20, 6, 2.5); b.b('stoneDeep', 0, -34, 5, 2.5); b.b('stoneDeep', -3, -48, 5, 2.5);
    b.o('leafDeep', 4, -72, 22, 26); b.o('leaf', -2, -76, 20, 24); b.o('leafLight', -9, -86, 6, 7);
  },
  bush(b: Brush) {
    b.o('leafDeep', -26, -24, 24, 22, 24, -22, 28, 20, 0, -38, 26, 26); b.p('leafDeep', 'M-50-20H52V0H-46Z');
    b.o('leaf', -24, -28, 20, 18, 18, -28, 22, 17, -2, -44, 20, 19); b.o('pink', -28, -30, 5, 5, 20, -34, 5, 5, 0, -50, 5, 5);
  },
  fence(b: Brush) {
    for (let i = -2; i <= 2; i++) b.p(i % 2 ? 'wood' : 'woodDeep', `M${i * 34 - 8} 0V-74L${i * 34}-88L${i * 34 + 8}-74V0Z`);
    b.b('wood', -84, -62, 168, 9, 3); b.b('wood', -84, -30, 168, 9, 3);
  },
  house(b: Brush) {
    b.b('stoneDeep', 14, -96, 11, 26, 2); b.b('wall', -36, -52, 72, 52, 3); b.p('wallDeep', 'M14-52H36V0H14Z');
    b.p('roof', 'M-46-50L-10-90H22L46-50Z'); b.p('roofDeep', 'M22-90L46-50H8Z');
    b.b('woodDeep', -10, -34, 18, 34, 8); b.o('gold', 4, -16, 1.8, 1.8); b.b('blue', -30, -40, 14, 14, 2); b.b('white', -24, -40, 2, 14); b.b('white', -30, -34, 14, 2);
  },
  barn(b: Brush) {
    b.p('roofDeep', 'M-50 0V-48L-30-76L0-90L30-76L50-48V0Z'); b.p('red', 'M-46 0V-46L-28-70L0-84L28-70L46-46V0Z');
    b.l('white', 5, 'M-50-46L-30-72L0-88L30-72L50-46');
    b.b('white', -18, -40, 36, 40, 2); b.b('roofDeep', -14, -36, 28, 36, 1); b.l('white', 3.5, 'M-14 0L14-36M14 0L-14-36'); b.o('straw', 0, -60, 8, 8); b.l('white', 2.5, 'M-8-60H8M0-68V-52');
  },
  hay(b: Brush) {
    b.b('wood', -2, -96, 4, 24, 2); b.p('strawDeep', 'M-48 0C-48-50-20-74 0-78C20-74 48-50 48 0Z'); b.p('straw', 'M-46 0C-46-48-20-70-4-74C8-50 6-20 8 0Z');
    b.l('strawDeep', 3, 'M-30-10L-24-34M-14-6L-10-44M-24-46L-14-58');
  },
  windmill(b: Brush) {
    b.p('wall', 'M-24 0L-15-66H15L24 0Z'); b.p('wallDeep', 'M4 0V-66H15L24 0Z'); b.p('roof', 'M-19-64C-14-86 14-86 19-64Z');
    b.b('woodDeep', -7, -22, 14, 22, 7); b.b('blue', -5, -46, 10, 11, 5); b.l('woodDeep', 3, 'M-30-98L30-38M-30-38L30-98');
    b.p('white', 'M4-72L32-100L38-92L10-66ZM-4-64L-32-36L-38-44L-10-70ZM4-64L10-70L38-44L32-36ZM-4-72L-10-66L-38-92L-32-100Z'); b.o('woodDeep', 0, -68, 5, 5);
  },
  hive(b: Brush) {
    b.b('wood', -26, -14, 7, 14, 2); b.b('wood', 19, -14, 7, 14, 2); b.b('woodDeep', -34, -20, 68, 8, 3);
    b.o('strawDeep', 0, -28, 34, 11, 0, -44, 30, 11, 0, -59, 23, 10, 0, -72, 14, 9); b.o('straw', -3, -30, 30, 9, -3, -46, 26, 9, -3, -61, 19, 8, -3, -74, 10, 7); b.o('dark', 0, -30, 8, 8);
  },
  sunflowers(b: Brush) {
    for (const [x, y] of [[-26, -66], [24, -58], [0, -88]] as const) {
      b.l('leafDeep', 5, `M${x} ${y}L${x * 0.7} 0`); b.o('leaf', x * 0.8 - 9, y * 0.42, 10, 5, x * 0.75 + 9, y * 0.28, 10, 5);
      const petals: number[] = [];
      for (let i = 0; i < 9; i++) petals.push(x + Math.cos((i / 9) * TAU) * 12, y + Math.sin((i / 9) * TAU) * 12, 6, 6);
      b.o('gold', ...petals); b.o('woodDeep', x, y, 9, 9);
    }
  },
  stall(b: Brush) {
    b.b('woodDeep', -44, -76, 6, 76, 2); b.b('woodDeep', 38, -76, 6, 76, 2); b.b('wood', -48, -36, 96, 36, 4); b.b('woodDeep', -48, -36, 96, 6, 3);
    b.p('wood', 'M-44-36L-38-50H38L44-36Z');
    for (let i = 0; i < 6; i++) b.p(i % 2 ? 'white' : 'orange', `M${-52 + i * 17.4}-74L${-44 + i * 14.6}-98H${-44 + (i + 1) * 14.6}L${-52 + (i + 1) * 17.4}-74a8.700 8 0 0 1-17.400 0Z`);
  },
  blocks(b: Brush) {
    b.b('blue', -46, -36, 34, 36, 4); b.b('orange', -8, -36, 34, 36, 4); b.b('green', 30, -24, 24, 24, 4); b.b('pink', -28, -66, 32, 30, 4);
    b.p('purple', 'M-34-66L-12-98L10-66Z'); b.p('gold', 'M8-36C8-58 36-58 36-36Z'); b.b('waterLight', -38, -26, 18, 18, 9);
  },
  kite(b: Brush) {
    b.l('woodDeep', 1.6, 'M0-62C-10-44 14-30 0 0'); b.p('purple', 'M0-100L18-82L0-60L-18-82Z'); b.p('pink', 'M0-100L0-60L-18-82Z');
    b.p('gold', 'M-3-48l-8-4v8ZM-3-48l8-4v8ZM5-30l-8-4v8ZM5-30l8-4v8Z');
  },
  mushroom(b: Brush) {
    b.p('wall', 'M-22 0C-16-20-16-36-14-50H14C16-36 16-20 22 0Z'); b.p('wallDeep', 'M6 0V-50H14C16-36 16-20 22 0Z');
    b.p('roofDeep', 'M-46-44C-44-84-20-98 0-98S44-84 46-44C24-36-24-36-46-44Z'); b.p('roof', 'M-46-46C-44-84-20-98-2-98C20-96 34-84 38-44C20-38-24-38-46-46Z');
    b.o('white', -22, -66, 8, 7, 4, -82, 7, 6, 18, -58, 6, 5); b.b('woodDeep', -8, -24, 15, 24, 7); b.o('gold', 3, -11, 1.6, 1.6);
  },
  tent(b: Brush) {
    b.b('woodDeep', -1.5, -94, 3, 16, 1); b.p('orange', 'M0-84L48 0H-48Z'); b.p('red', 'M0-84L48 0H22Z'); b.p('dark', 'M0-56L15 0H-15Z'); b.p('gold', 'M0-56L-22 0H-13Z');
  },
  treehouse(b: Brush) {
    b.p('trunk', 'M-14 0C-8-20-10-40-10-60H12C12-40 12-20 18 0Z'); b.o('leafDeep', -34, -74, 24, 20, 34, -74, 26, 20, 0, -90, 30, 18);
    b.b('woodDeep', -36, -44, 72, 6, 2); b.b('wood', -26, -70, 52, 27, 2); b.p('roof', 'M-34-68L0-92L34-68Z'); b.b('dark', -18, -60, 13, 16, 6); b.b('white', 6, -61, 12, 11, 2);
    b.l('woodDeep', 2.5, 'M20-42V0M30-42V0M20-34H30M20-24H30M20-14H30M20-5H30');
  },
  mailbox(b: Brush) {
    b.b('woodDeep', -4, -52, 8, 52, 2); b.b('red', 14, -98, 4, 20, 1); b.b('red', 14, -98, 12, 8, 1);
    b.p('blue', 'M-26-50V-72a13 13 0 0 1 13-13H13a13 13 0 0 1 13 13V-50Z'); b.p('waterLight', 'M-26-50V-72a10.500 13 0 0 1 21 0V-50Z'); b.b('white', -20, -70, 9, 3, 1);
  },
  boat(b: Brush) {
    b.b('woodDeep', -2, -96, 4, 72, 2); b.p('white', 'M4-92C30-74 34-48 34-34H4Z'); b.p('red', 'M-4-84C-22-66-28-48-28-34H-4Z');
    b.p('woodDeep', 'M-46-26H48C44-8 34 0 24 0H-22C-34 0-42-10-46-26Z'); b.p('wood', 'M-46-28H48L46-19H-43Z');
  },
  tower(b: Brush) {
    b.b('wall', -18, -72, 36, 72, 2); b.p('wallDeep', 'M6-72H18V0H6Z'); b.p('roof', 'M-24-70L0-100L24-70Z'); b.p('roofDeep', 'M0-100L24-70H6Z');
    b.o('woodDeep', 0, -54, 12, 12); b.o('white', 0, -54, 9.5, 9.5); b.l('dark', 2, 'M0-54V-61M0-54L5-51'); b.b('woodDeep', -6, -20, 12, 20, 6); b.b('blue', -4, -36, 8, 9, 4);
  },
  telescope(b: Brush) {
    b.l('woodDeep', 5, 'M0-44L-20 0M0-44L20 0M0-44V-4'); b.p('blue', 'M-34-46L30-78L36-64L-28-34Z'); b.p('purple', 'M22-82L40-91L49-71L31-62Z'); b.p('gold', 'M-40-44L-31-48L-25-34L-34-30Z'); b.o('gold', 0, -46, 5, 5);
  },
  balloon(b: Brush) {
    b.l('woodDeep', 1.5, 'M-7-32L-6-18M7-32L6-18'); b.p('orange', 'M0-100C26-100 32-76 28-64C24-48 10-40 7-32H-7C-10-40-24-48-28-64C-32-76-26-100 0-100Z');
    b.p('gold', 'M0-100C10-90 14-70 4-32H-4C-14-70-10-90 0-100Z'); b.b('wood', -9, -19, 18, 15, 3); b.b('woodDeep', -10, -20, 20, 4, 2);
  },
  bigtop(b: Brush) {
    b.l('woodDeep', 3, 'M0-100V-80'); b.p('gold', 'M1-100L18-94L1-88Z'); b.p('red', 'M0-86C-10-64-30-50-56-44V-36L-48 0H48L56-36V-44C30-50 10-64 0-86Z');
    b.p('white', 'M0-86C-4-64-14-50-30-46L-26 0H-12L-8-46C-4-60-2-70 0-86ZM0-86C4-64 14-50 30-46L26 0H12L8-46C4-60 2-70 0-86Z'); b.p('dark', 'M0-36C5-20 10-8 12 0H-12C-10-8-5-20 0-36Z');
    b.l('gold', 5, 'M-56-42C-40-34-34-36-28-44C-22-34-6-34 0-44C6-34 22-34 28-44C34-36 40-34 56-42');
  },
  lantern(b: Brush) {
    b.b('woodDeep', -3, -84, 6, 84, 2); b.l('woodDeep', 4, 'M0-84C10-92 20-90 22-82'); b.o('gold', 22, -68, 13, 14); b.b('woodDeep', 13, -83, 18, 5, 2); b.b('woodDeep', 15, -56, 14, 4, 2);
  },
  reeds(b: Brush) {
    b.l('leafDeep', 4, 'M-20 0C-22-30-26-50-24-70M0 0C0-40 2-60 4-88M18 0C22-26 26-40 30-58'); b.l('leaf', 4, 'M-10 0C-14-24-10-44-14-52M10 0C10-30 14-44 14-64');
    b.b('woodDeep', -28, -84, 8, 22, 4); b.b('woodDeep', 0, -100, 8, 22, 4);
  },
  well(b: Brush) {
    b.b('woodDeep', -24, -74, 5, 50, 2); b.b('woodDeep', 19, -74, 5, 50, 2); b.p('roof', 'M-38-68L0-98L38-68Z'); b.p('roofDeep', 'M0-98L38-68H8Z'); b.b('wood', -20, -58, 40, 5, 2); b.l('dark', 1.5, 'M0-54V-42');
    b.b('stoneDeep', -30, -36, 60, 36, 5); b.b('stone', -32, -40, 64, 12, 5); b.b('stone', -26, -24, 18, 9, 3); b.b('stone', -2, -24, 14, 9, 3); b.b('stone', -14, -12, 18, 9, 3); b.b('stone', 10, -12, 14, 9, 3);
  },
} satisfies Record<string, (b: Brush) => void>;
export type PropName = keyof typeof PROPS;

export interface SceneryOptions {
  /** Where the land begins, in CSS pixels from the top: for a game whose things stand on the ground all over the screen. Left out, the land is a strip at the foot. */
  horizon?: number;
  /** What the game keeps for itself: no tuft and no thing of the near ground is put where this says so. */
  taken?: (left: number, top: number, right: number, bottom: number) => boolean;
  /** The sky is the caller's own and stays: only the land and what stands on it is painted. */
  landOnly?: boolean;
  /** No sun and no moon. */
  sunless?: boolean;
}

/** The sky, the sun (or the moon and a few stars) and the clouds. `u` is the height of a thing at `tall` 1. */
function paintSky(ctx: CanvasRenderingContext2D, W: number, H: number, spec: SceneSpec, pal: SceneryPalette, u: number, taken?: SceneryOptions['taken'], sunless = false): void {
  const sd = spec.seed * 97;
  ctx.fillStyle = pal.sky[spec.hour];
  ctx.fillRect(0, 0, W, H);
  const sunLeft = noise(sd + 1) < 0.5;
  // the sun (a crescent moon at dusk and in the night theme, with a few stars) and a few clouds, high up
  const side = W * (sunLeft ? 0.16 : 0.84);
  const sy = Math.max(110, H * 0.17);
  // (over what is played it would be a halo or one more thing there: it moves along the sky, or stays away)
  const free = (x: number) => !taken?.(x - u * 0.3, sy - u * 0.3, x + u * 0.3, sy + u * 0.3);
  const sx = sunless ? undefined : [side, W - side, W / 2].find(free);
  const night = pal.dark || spec.hour === 'dusk';
  if (sx !== undefined) {
    ctx.fillStyle = pal.glow[spec.hour];
    ctx.beginPath(); ctx.arc(sx, sy, u * 0.3, 0, TAU); ctx.fill();
    if (night) { ctx.fillStyle = pal.sky[spec.hour]; ctx.beginPath(); ctx.arc(sx - u * 0.13, sy - u * 0.05, u * 0.25, 0, TAU); ctx.fill(); }
  }
  if (night) {
    ctx.fillStyle = pal.glow.dusk;
    ctx.beginPath();
    for (let i = 0; i < W / 60; i++) { const x = noise(sd + i + 200) * W; const y = noise(sd + i + 230) * H * 0.6; const r = 1 + noise(i + 260) * 1.2; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    ctx.fill();
  }
  ctx.fillStyle = pal.cloud;
  const n = Math.max(3, Math.round(W / 260));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.15 + noise(sd + i * 3 + 7) * 0.7) / n) * W;
    const y = H * (0.2 + noise(sd + i * 3 + 8) * 0.34);
    const r = u * (0.12 + noise(sd + i * 3 + 9) * 0.12);
    // (the sun is never behind one)
    if (sx !== undefined && Math.abs(x - sx) < r * 2.2 + u * 0.36 && Math.abs(y - sy) < r + u * 0.4) continue;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 2.2, r * 0.62, 0, 0, TAU);
    ctx.moveTo(x + r * 0.2, y - r * 0.45); ctx.arc(x - r * 0.6, y - r * 0.45, r * 0.8, 0, TAU);
    ctx.moveTo(x + r * 1.6, y - r * 0.6); ctx.arc(x + r * 0.6, y - r * 0.6, r, 0, TAU);
    ctx.fill();
  }
}

/** Paints a chapter's place over `W` × `H` CSS pixels of a context already scaled to them. */
export function paintScenery(ctx: CanvasRenderingContext2D, W: number, H: number, spec: SceneSpec, palette: SceneryPalette, { horizon, taken, landOnly, sunless }: SceneryOptions = {}): void {
  const pal = (spec.night && palette.night) || palette;
  const inks = pal.inks[spec.season];
  const [far, mid, near, tuft] = pal.land[spec.season];
  // the height of a thing at `tall` 1: what the strip under the table has room for, more where the sides are free
  const sd = spec.seed * 97;
  const turn = noise(sd) * 6;
  const u = Math.max(64, Math.min(W * 0.2, H * 0.17, 190));
  const foot = H - Math.max(26, u * 0.42);
  const line = horizon ?? foot - u * 0.34;
  /** A hill's long soft crest from side to side, and all below it. */
  const hill = (color: string, y: number, high: number, wave: number, phase: number) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, y - Math.sin((x / wave) * 3.1 + phase) * high);
    ctx.lineTo(W + 12, H); ctx.fill();
  };
  const b = brushOf(ctx, inks);
  // where things already stand, four numbers each
  const stood: number[] = [];
  const moved: Array<[number, () => void]> = [];
  const open = (left: number, top: number, right: number, bottom: number) => {
    if (left < 4 || right > W - 4 || taken?.(left, top, right, bottom)) return false;
    for (let i = 0; i < stood.length; i += 4) if (right > stood[i]! && left < stood[i + 1]! && bottom > stood[i + 2]! && top < stood[i + 3]!) return false;
    return true;
  };
  const stand = (p: Prop, ground: number) => {
    // (what only a wide screen has room for stays off a phone)
    if (p.wide && W < u * 6) return;
    const k = (u * p.tall) / 100;
    const up = (p.up ?? 0) * u;
    const half = k * 46;
    let x = p.side < 0 ? p.at * u : W - p.at * u;
    let y = ground;
    // in front, not on what is played; behind it, only what rises well over it: a roof's edge between two things is clutter
    if (taken?.(x - half, y - up - k * 100, x + half, p.back ? y - up - k * 88 : y)) {
      // then the nearest free piece of ground from there, its own side first; with none, it stays away
      let best = Infinity;
      const [hx, hy] = [x, y];
      for (let gy = ground; gy <= (up || spec.lake ? ground : H - 6); gy += u * 0.2) for (let gx = half + 6; gx < W - half; gx += u * 0.2) {
        const far = Math.abs(gx - hx) + Math.abs(gy - hy) * 1.5 + ((gx > W / 2) === p.side > 0 ? 0 : W * 0.3);
        if (far < best && open(gx - half, gy - up - k * 100, gx + half, gy)) { best = far; x = gx; y = gy; }
      }
      if (best === Infinity) return;
    }
    stood.push(x - half, x + half, y - up - k * 100, y);
    const draw = () => {
      ctx.save();
      ctx.translate(x, y - up);
      ctx.scale(k * -p.side, k);
      PROPS[p.what](b);
      ctx.restore();
    };
    // (moved down onto the near ground, it is drawn after that ground)
    if (p.back && y > ground) moved.push([y, draw]);
    else draw();
  };

  if (!landOnly) paintSky(ctx, W, H, spec, pal, u, taken, sunless);
  if (spec.mountains) {
    const p = u * 1.5;
    for (let x = -p * 0.4, i = 0; x < W + p; x += p * 0.95, i++) {
      const top = line - p * (0.72 + noise(sd + i + 20) * 0.4);
      const d = (line - top) * 0.24;
      ctx.fillStyle = pal.peak[0];
      ctx.beginPath(); ctx.moveTo(x - p * 0.85, line); ctx.lineTo(x, top); ctx.lineTo(x + p * 0.85, line); ctx.fill();
      ctx.fillStyle = pal.peak[1];
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + p * 0.204, top + d); ctx.lineTo(x + p * 0.08, top + d * 0.75); ctx.lineTo(x, top + d * 1.15); ctx.lineTo(x - p * 0.09, top + d * 0.72); ctx.lineTo(x - p * 0.204, top + d); ctx.fill();
    }
  }
  hill(far, line - u * 0.36, u * 0.26, W / 1.7, turn);
  // small far trees in twos and threes along the far hill
  ctx.fillStyle = inks.leaf;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  for (let i = 0; i < W / 34; i++) {
    if (noise(sd + i + 61) < 0.5) continue;
    const x = (i + noise(sd + i + 71)) * 34;
    const r = u * (0.06 + noise(i + 81) * 0.045);
    const top = line - u * 0.36 - Math.sin((x / (W / 1.7)) * 3.1 + turn) * u * 0.26 - r * 0.7;
    ctx.moveTo(x + r, top); ctx.ellipse(x, top, r, r * 1.25, 0, 0, TAU);
  }
  ctx.fill();
  ctx.globalAlpha = 1;
  hill(mid, line - u * 0.06, u * 0.16, W / 1.2, turn + 1.8);
  for (const p of spec.props) if (p.back) stand(p, line + u * 0.08);
  if (spec.lake) {
    ctx.fillStyle = inks.water;
    ctx.fillRect(0, line + u * 0.06, W, H);
    ctx.fillStyle = inks.waterLight;
    ctx.beginPath();
    for (let i = 0; i < W / 60; i++) ctx.roundRect(noise(i * 5 + 1) * W, line + u * 0.16 + noise(i * 5 + 2) * (H - line), u * (0.16 + noise(i * 5 + 3) * 0.3), 3, 1.5);
    ctx.fill();
    // a few lily pads, flat on the water
    ctx.fillStyle = inks.leaf;
    ctx.beginPath();
    for (let i = 0; i < Math.min(9, W / 110); i++) {
      const x = noise(sd + i * 5 + 301) * W;
      const y = line + u * 0.3 + noise(sd + i * 5 + 302) * Math.max(0, H - line - u * 0.6);
      const r = u * (0.08 + noise(sd + i * 5 + 303) * 0.05);
      if (taken?.(x - r * 2, y - r, x + r * 2, y + r)) continue;
      ctx.moveTo(x, y); ctx.ellipse(x, y, r * 2, r * 0.7, 0, 0.5, TAU + 0.1); ctx.closePath();
    }
    ctx.fill();
    // the shore on this side, for whoever stands under the table
    hill(near, H - u * 0.24, u * 0.05, W, 4.2);
  } else {
    hill(near, line + u * 0.12, u * 0.07, W, 4.2);
    // short grass at fixed places of the near ground
    ctx.fillStyle = tuft;
    ctx.beginPath();
    const many = (W / 46) * Math.max(1, (H - line) / (u * 2.4));
    for (let i = 0; i < many; i++) {
      const x = noise(i * 7 + 3) * W;
      const y = line + u * 0.34 + noise(i * 7 + 4) * (H - line - u * 0.34);
      const k = 0.6 + noise(i * 7 + 5) * 0.4;
      if (taken?.(x - 10, y - 16, x + 10, y)) continue;
      for (const [lean, tall] of [[-7, 11], [0, 16], [7, 12]] as const) {
        ctx.moveTo(x + (lean * 0.5 - 3) * k, y);
        ctx.quadraticCurveTo(x + (lean * 0.7 - 2) * k, y - tall * 0.6 * k, x + lean * k, y - tall * k);
        ctx.quadraticCurveTo(x + (lean * 0.7 + 2.4) * k, y - tall * 0.5 * k, x + (lean * 0.5 + 3) * k, y);
      }
    }
    ctx.fill();
  }
  for (const [, draw] of moved.sort((a, z) => a[0] - z[0])) draw();
  for (const p of spec.props) if (!p.back) stand(p, spec.lake && p.what === 'reeds' ? H + 4 : foot);
  if (spec.night) {
    // fireflies over the grass: a glow and its heart
    for (const [r, alpha] of [[5.5, 0.35], [2, 1]] as const) {
      ctx.fillStyle = pal.glow.dusk;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < W / 90; i++) {
        const x = noise(sd + i + 401) * W;
        const y = line - u * 0.3 + noise(sd + i + 431) * Math.max(0, H - line);
        if (!taken?.(x - 6, y - 6, x + 6, y + 6)) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/**
 * For a table whose cards fill a phone held upright: the land begins just under the bar there, so the place looks out
 * over the cards (`below` the bar by so many pixels); on every other screen it is the strip at the foot.
 */
export const overTheCards = (width: number, height: number, bleed: Bleed, below = 22): number | undefined => (width < 600 && height > width ? bleed.top + below : undefined);

/** The place as a board's renderer (kit/session.ts): it paints once, off the screen, and copies that until the size, the theme or the chapter changes. */
export class SceneryRenderer {
  /** True where the table covers the sky: a sun there would show as a slice at its edge. Set before the first `resize`. */
  sunlessAt: ((width: number, height: number) => boolean) | null = null;
  /** Under reduced motion nothing changes: the place never moves anyway. */
  reducedMotion = false;
  /** How many times the place was painted (the tests hold it to once per change). */
  paints = 0;
  /** Where the land begins, for a table that covers the foot of the screen (`SceneryOptions.horizon`). Set before the first `resize`. */
  horizonAt: ((width: number, height: number, bleed: Bleed) => number | undefined) | null = null;
  /** What the table covers (`SceneryOptions.taken`), asked anew at each painting: a house stands whole beside it, or not at all. */
  takenAt: ((width: number, height: number, bleed: Bleed) => SceneryOptions['taken']) | null = null;
  private bleed: Bleed = NO_BLEED;
  private horizon: number | undefined;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly picture = document.createElement('canvas');
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  /** The painting is out of date; the screen's copy of it is (a canvas given a size is blank again). */
  private stale = true;
  private blank = true;

  constructor(private readonly canvas: HTMLCanvasElement, private pal: SceneryPalette, private spec: SceneSpec) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('the scenery: no 2D canvas');
    this.ctx = ctx;
  }

  setPalette(pal: SceneryPalette): void { this.pal = pal; this.stale = true; }
  setScene(spec: SceneSpec): void { if (spec !== this.spec) { this.spec = spec; this.stale = true; } }

  resize(width: number, height: number, dpr: number, bleed: Bleed = NO_BLEED): void {
    // the canvas is the whole screen when it bleeds: its store covers it all
    const fullW = Math.max(1, width + bleed.left + bleed.right);
    const fullH = Math.max(1, height + bleed.top + bleed.bottom);
    // flat shapes gain nothing past two device pixels per CSS pixel, and a large screen is capped at about four million pixels (D-133)
    this.dpr = Math.max(0.5, Math.min(2, dpr, Math.sqrt(4_200_000 / (fullW * fullH))));
    const w = Math.max(1, Math.round(fullW * this.dpr));
    const h = Math.max(1, Math.round(fullH * this.dpr));
    this.bleed = bleed;
    const horizon = this.horizonAt?.(fullW, fullH, bleed);
    if (horizon !== this.horizon) { this.horizon = horizon; this.stale = true; }
    if (this.canvas.width === w && this.canvas.height === h && this.cssW === fullW && this.cssH === fullH) return;
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.cssW = fullW;
    this.cssH = fullH;
    this.stale = this.blank = true;
  }

  /** Called every frame by the loop; does nothing until something has changed. */
  draw(): void {
    if (!this.stale && !this.blank) return;
    const { picture, canvas } = this;
    if (this.stale) {
      picture.width = canvas.width;
      picture.height = canvas.height;
      const off = picture.getContext('2d');
      if (!off) return;
      off.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      paintScenery(off, this.cssW, this.cssH, this.spec, this.pal, { horizon: this.horizon, sunless: this.sunlessAt?.(this.cssW, this.cssH), taken: this.takenAt?.(this.cssW, this.cssH, this.bleed) });
      this.paints++;
    }
    this.stale = this.blank = false;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.drawImage(picture, 0, 0);
  }
}

/* ---------------- rooms: what a game indoors changes from chapter to chapter ---------------- */

/** The small sign a chapter's room wears, on its wall and its string of paper cut-outs. None is a shape the games sort or count. */
export type Sign = 'sprig' | 'leaf' | 'flake' | 'drop' | 'daisy' | 'moon' | 'cloud' | 'clover' | 'shell' | 'tulip' | 'mushroom';
/** A chapter's room: what is seen from its window, the sign it wears and the colour that washes its walls. */
export interface RoomSpec { view: SceneSpec; sign: Sign; wash: 'leaf' | 'orange' | 'blue' | 'water' | 'pink' | 'purple' | 'green' | 'gold' }

/** Adds a sign about (x, y), `r` to its edge, to the path being made. */
export function signPath(ctx: CanvasRenderingContext2D, sign: Sign, x: number, y: number, r: number): void {
  const oval = (dx: number, dy: number, rx: number, ry: number, turn = 0) => {
    ctx.moveTo(x + dx * r + Math.cos(turn) * rx * r, y + dy * r + Math.sin(turn) * rx * r);
    ctx.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, turn, 0, TAU);
  };
  if (sign === 'sprig') { oval(0, -0.55, 0.22, 0.45); oval(-0.38, 0.05, 0.2, 0.42, -0.8); oval(0.38, 0.05, 0.2, 0.42, 0.8); oval(0, 0.5, 0.08, 0.5); }
  else if (sign === 'leaf') { ctx.moveTo(x, y - r); ctx.bezierCurveTo(x + r, y - r * 0.4, x + r * 0.7, y + r * 0.6, x, y + r * 0.7); ctx.bezierCurveTo(x - r * 0.7, y + r * 0.6, x - r, y - r * 0.4, x, y - r); oval(0, 0.8, 0.07, 0.3); }
  else if (sign === 'flake') for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; oval(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.5, 0.1, a); oval(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.22, 0.1, a + Math.PI / 2); }
  else if (sign === 'drop') { ctx.moveTo(x, y - r); ctx.bezierCurveTo(x + r * 0.3, y - r * 0.4, x + r * 0.65, y, x + r * 0.65, y + r * 0.35); ctx.arc(x, y + r * 0.35, r * 0.65, 0, Math.PI); ctx.bezierCurveTo(x - r * 0.65, y, x - r * 0.3, y - r * 0.4, x, y - r); }
  else if (sign === 'daisy') for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; oval(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.38, 0.22, a); }
  else if (sign === 'moon') { ctx.moveTo(x + r * 0.35, y - r * 0.94); ctx.arc(x, y, r, -1.21, 1.21, true); ctx.quadraticCurveTo(x - r * 0.75, y, x + r * 0.35, y - r * 0.94); }
  else if (sign === 'cloud') { oval(-0.5, 0.15, 0.42, 0.34); oval(0.5, 0.15, 0.42, 0.34); oval(-0.05, -0.15, 0.46, 0.46); oval(0, 0.25, 0.7, 0.26); }
  else if (sign === 'shell') {
    // a scallop: a fan with five bumps along its rim, on a little foot
    ctx.moveTo(x, y + r * 0.7);
    for (let i = 0; i <= 5; i++) {
      const a = Math.PI + (i / 5) * Math.PI, px = x + Math.cos(a) * r * 0.9, py = y + 0.1 * r + Math.sin(a) * r * 0.75;
      if (i === 0) ctx.lineTo(px, py);
      else { const m = a - Math.PI / 10; ctx.quadraticCurveTo(x + Math.cos(m) * r * 1.2, y + 0.1 * r + Math.sin(m) * r * 1.05, px, py); }
    }
    ctx.lineTo(x, y + r * 0.7);
    oval(0, 0.72, 0.3, 0.14);
  }
  else if (sign === 'tulip') { ctx.moveTo(x - r * 0.5, y - r * 0.85); ctx.lineTo(x - r * 0.18, y - r * 0.5); ctx.lineTo(x, y - r * 0.95); ctx.lineTo(x + r * 0.18, y - r * 0.5); ctx.lineTo(x + r * 0.5, y - r * 0.85); ctx.bezierCurveTo(x + r * 0.7, y + r * 0.15, x + r * 0.3, y + r * 0.2, x, y + r * 0.2); ctx.bezierCurveTo(x - r * 0.3, y + r * 0.2, x - r * 0.7, y + r * 0.15, x - r * 0.5, y - r * 0.85); oval(0, 0.6, 0.07, 0.42); oval(0.24, 0.7, 0.28, 0.1, -0.7); }
  else if (sign === 'mushroom') { ctx.moveTo(x + r * 0.9, y); ctx.ellipse(x, y, r * 0.9, r * 0.8, 0, 0, Math.PI, true); ctx.lineTo(x - r * 0.9, y); oval(0, 0.45, 0.24, 0.42); }
  else { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU - Math.PI / 2; oval(Math.cos(a) * 0.5, Math.sin(a) * 0.5 - 0.1, 0.37, 0.37); } oval(0.1, 0.7, 0.07, 0.4, -0.2); }
}

/** A wall's wash and its paper: the chapter's colour laid thinly over the wall already painted, and its sign in quiet rows. */
export function paintWallpaper(ctx: CanvasRenderingContext2D, room: RoomSpec, palette: SceneryPalette, left: number, top: number, right: number, bottom: number, step: number, strong = 1): void {
  const inks = palette.inks.summer;
  ctx.save();
  ctx.beginPath(); ctx.rect(left, top, right - left, bottom - top); ctx.clip();
  ctx.fillStyle = inks[room.wash];
  ctx.globalAlpha = 0.16 * strong;
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.globalAlpha = 0.3 * strong;
  ctx.beginPath();
  for (let row = 0, y = bottom - step * 0.6; y > top - step; y -= step, row++) for (let x = left + (row % 2 ? step * 0.5 : step); x < right + step; x += step) signPath(ctx, room.sign, x, y, step * 0.13);
  ctx.fill();
  ctx.restore();
}

/** A string of paper cut-outs across a wall, in the chapter's colour and two that go with it. */
export function paintGarland(ctx: CanvasRenderingContext2D, room: RoomSpec, palette: SceneryPalette, left: number, right: number, y: number, r: number): void {
  const inks = palette.inks.summer;
  const colors = [inks[room.wash], inks.white, inks.gold] as const;
  // swags between nails, each with the same number of cut-outs
  const swags = Math.max(1, Math.round((right - left) / (r * 13)));
  const w = (right - left) / swags;
  const sag = r * 1.6;
  ctx.strokeStyle = inks.woodDeep;
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.beginPath();
  for (let i = 0; i < swags; i++) { ctx.moveTo(left + i * w, y); ctx.quadraticCurveTo(left + (i + 0.5) * w, y + sag * 2, left + (i + 1) * w, y); }
  ctx.stroke();
  colors.forEach((color, c) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < swags; i++) for (let k = 0; k < 5; k++) {
      if ((i * 5 + k) % 3 !== c) continue;
      const t = (k + 0.5) / 5;
      signPath(ctx, room.sign, left + (i + t) * w, y + sag * 4 * t * (1 - t) + r * 0.85, r * 0.8);
    }
    ctx.fill();
  });
}

/** What is seen from a window, in the box (x, y, w, h) of a context: the place, small, as a picture 300 wide. By night it is the night's. */
export function paintView(ctx: CanvasRenderingContext2D, room: RoomSpec, palette: SceneryPalette, x: number, y: number, w: number, h: number, night: boolean): void {
  const k = w / 300;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.translate(x, y);
  ctx.scale(k, k);
  paintScenery(ctx, 300, h / k, room.view, (night && palette.night) || palette);
  ctx.restore();
}

/**
 * A picture that seldom changes, painted off the screen and copied into each frame of a board drawn on a canvas: the
 * room behind the play. It covers the whole screen, and is painted again only when its `key` does not match (the size, the look, the chapter).
 */
export class StillPicture {
  /** How many times it was painted (the tests hold it to once per change). */
  paints = 0;
  private readonly canvas = document.createElement('canvas');
  private key = '';

  /** The next `draw` paints anew (the theme changed). */
  forget(): void { this.key = ''; }

  /** Copies the picture onto the whole of `ctx`'s canvas, painting it first when `key` is new; where there is no second canvas it is painted in place. */
  draw(ctx: CanvasRenderingContext2D, key: string, width: number, height: number, dpr: number, left: number, top: number, paint: (ctx: CanvasRenderingContext2D) => void): void {
    const w = Math.max(1, Math.round(width * dpr));
    const h = Math.max(1, Math.round(height * dpr));
    // (opaque: the copy then costs no more than one fill of the screen)
    const off = this.canvas.getContext('2d', { alpha: false });
    if (!off) { paint(ctx); return; }
    if (key !== this.key || this.canvas.width !== w || this.canvas.height !== h) {
      this.key = key;
      this.paints++;
      // (setting the size clears it)
      this.canvas.width = w;
      this.canvas.height = h;
      off.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr);
      paint(off);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.canvas, 0, 0);
    ctx.restore();
  }
}
