import { PICTURES } from '../engine/pictures';
import type { Picture } from '../engine/types';

/**
 * The finishing touches (original art): what is drawn on a picture once its last piece is in, so that the shapes a
 * child has put together turn into the thing itself: a face, a door, a wheel's hub, the smoke of a train. They are
 * written in the picture's own units, as its pieces are (engine/pictures.ts), and are only looked at: nothing here is
 * a piece, and nothing shows while the puzzle is being played.
 */

/** A mark: a filled path, a line along a path, or an ellipse. */
type Mark =
  | readonly [kind: 'f', d: string, color: string, opacity?: number]
  | readonly [kind: 'l', d: string, color?: string, width?: number]
  | readonly [kind: 'o', x: number, y: number, rx: number, ry: number, color: string];

const INK = '#2B2B33';
const WHITE = '#FFFFFF';
const CREAM = '#FFF3D6';
const SUN = '#FFC800';
const RED = '#FF4B4B';
const ROSE = '#FF8FA3';
const WOOD = '#8A5A2B';
const DARK = '#6B4420';
const LEAF = '#3C8500';
const SKY = '#BFE9FF';

const dot = (x: number, y: number, r: number, color: string): Mark => ['o', x, y, r, r, color];
const oval = (x: number, y: number, rx: number, ry: number, color: string): Mark => ['o', x, y, rx, ry, color];
const line = (d: string, color = INK, width = 0.16): Mark => ['l', d, color, width];
const fill = (d: string, color: string, opacity?: number): Mark => ['f', d, color, opacity];

/** A dark eye with its light; one with a white of its own, for a dark face; a smile `w` wide. */
const eye = (x: number, y: number, r = 0.32): Mark[] => [dot(x, y, r, INK), dot(x + r * 0.3, y - r * 0.35, r * 0.34, WHITE)];
const bright = (x: number, y: number, r = 0.4): Mark[] => [dot(x, y, r, WHITE), dot(x, y, r * 0.55, INK)];
const smile = (x: number, y: number, w = 1): Mark => line(`M${x - w / 2} ${y}Q${x} ${y + w * 0.6} ${x + w / 2} ${y}`);
/** A whole face about (x, y): `g` from the middle to an eye. */
const face = (x: number, y: number, g = 0.7, r = g * 0.4, cheeks = true): Mark[] => [
  ...(cheeks ? [dot(x - g * 1.5, y + g * 0.7, r * 0.85, ROSE), dot(x + g * 1.5, y + g * 0.7, r * 0.85, ROSE)] : []),
  ...eye(x - g, y, r), ...eye(x + g, y, r), smile(x, y + g * 0.65, g * 1.1),
];
const door = (x: number, y: number, w: number, h: number): Mark[] => [
  fill(`M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}Z`, WOOD), dot(x + w * 0.76, y + h * 0.6, w * 0.1, SUN),
];
const glass = (x: number, y: number, w: number, h = w): Mark[] => [
  fill(`M${x} ${y}h${w}v${h}h${-w}Z`, SKY), line(`M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}M${x} ${y}h${w}v${h}h${-w}Z`, WHITE, 0.15),
];
const slit = (x: number, y: number, h = 1.1): Mark => line(`M${x} ${y}v${h}`, INK, 0.42);
const hub = (x: number, y: number, r: number): Mark[] => [
  line(`M${x - r * 0.72} ${y}h${r * 1.44}M${x} ${y - r * 0.72}v${r * 1.44}`, WHITE, r * 0.16), dot(x, y, r * 0.32, '#5C6675'),
];
const flag = (x: number, y: number, color = SUN): Mark[] => [line(`M${x} ${y + 0.2}v-1`, DARK, 0.14), fill(`M${x} ${y - 0.8}l.95.3-.95.32Z`, color)];
const feelers = (x: number, y: number, g: number, up = 1): Mark[] => [
  line(`M${x - g} ${y}q0 ${-up * 0.7} ${-g * 0.7} ${-up}M${x + g} ${y}q0 ${-up * 0.7} ${g * 0.7} ${-up}`), dot(x - g * 1.7, y - up, 0.2, INK), dot(x + g * 1.7, y - up, 0.2, INK),
];
const cat = (x: number, y: number, g: number): Mark[] => [
  ...eye(x - g, y, g * 0.3), ...eye(x + g, y, g * 0.3), fill(`M${x - 0.3} ${y + g * 0.6}h.6l-.3.36Z`, '#E0527A'),
  line(`M${x} ${y + g * 0.6 + 0.3}q-.1.5-.6.4M${x} ${y + g * 0.6 + 0.3}q.1.5.6.4`), line(`M${x - g * 1.2} ${y + g * 0.7}l-.9-.15M${x - g * 1.2} ${y + g}l-.9.2M${x + g * 1.2} ${y + g * 0.7}l.9-.15M${x + g * 1.2} ${y + g}l.9.2`, INK, 0.1),
];
const waves = (x: number, y: number, n: number, color = WHITE): Mark => line(`M${x} ${y}${'q.45-.5.9 0t.9 0'.repeat(n)}`, color, 0.18);
const spots = (color: string, r: number, ...at: ReadonlyArray<readonly [number, number]>): Mark[] => at.map(([x, y]) => dot(x, y, r, color));
const bloom = (x: number, y: number, color: string): Mark[] => [line(`M${x} 9.45V${y}`, LEAF, 0.14), ...spots(color, 0.24, [x - 0.24, y], [x + 0.24, y], [x, y - 0.24], [x, y + 0.24]), dot(x, y, 0.17, SUN)];
const snowman = (x: number, head: number, mid: number, belly: number, g: number): Mark[] => [
  ...eye(x - g, head - 0.2, 0.17), ...eye(x + g, head - 0.2, 0.17), fill(`M${x - 0.1} ${head}l1 .22-1 .2Z`, '#FF9600'),
  line(`M${x - 0.75} ${mid - 1.5}q.75.4 1.5 0M${x + 0.5} ${mid - 1.4}l.3 1`, RED, 0.4), ...spots(INK, 0.17, [x, mid - 0.2], [x, mid + 0.6], [x, belly - 0.7], [x, belly + 0.2]),
  line(`M${x - 1.3} ${mid - 0.4}l-1-.8M${x + 1.3} ${mid - 0.4}l1-.8`, DARK, 0.2),
];

export const TOUCHES: Record<string, readonly Mark[]> = {
  house: [...door(3.1, 6.3, 1.8, 3.2), ...glass(1.5, 4.4, 1.3), ...glass(5.2, 4.4, 1.3), dot(4, 2.2, 0.55, SKY)],
  tree: [...spots(RED, 0.42, [1.6, 2.2], [4.1, 1.5], [4.3, 4], [2.3, 4.5]), ...spots('#B8F06A', 0.2, [2.9, 1.2], [1, 3.6], [3.3, 3.1], [5.2, 2.9], [3.5, 5.3]), line('M2.6 6.6v1.3M3.4 6.9v1.2', DARK, 0.12)],
  icecream: [line('M2.17 5 3.83 8M3.83 5 4.67 6.5M3.83 5 2.17 8M2.17 5 1.33 6.5', '#C26400', 0.14), line('M1.6 1.6l.4.4M3.9 3.5l.5-.2', SUN, 0.24), line('M2.9.9h.5M1.8 3.4l.4-.3', WHITE, 0.24), line('M4.2 1.7l.2.5M2.9 2.6l.4.2', '#1CB0F6', 0.24)],
  fish: [...bright(1.7, 2.4, 0.62), smile(1.3, 3.9, 1.1), line('M3.4 1.7q1 1.3 0 2.7M4.6 2q.8 1 0 2.1', WHITE, 0.18), line('M7.4 3h1.5M8 2.3l1-.4M8 3.7l1 .4', '#CD7900', 0.14)],
  caterpillar: [...feelers(2, 0.15, 0.7, 0.8), ...face(2, 1.8, 0.62), ...spots('#B8F06A', 0.42, [5.5, 2.1], [8.5, 2.1]), oval(4.9, 4, 0.3, 0.18, LEAF), oval(6.1, 4, 0.3, 0.18, LEAF), oval(7.9, 4, 0.3, 0.18, LEAF), oval(9.1, 4, 0.3, 0.18, LEAF)],
  cart: [line('M1.7 2h5.6M1.7 4h5.6', WHITE, 0.14), ...spots(WHITE, 0.14, [2.1, 1], [6.9, 1], [2.1, 3], [6.9, 3], [2.1, 5], [6.9, 5]), ...hub(2.5, 7.5, 1.5), ...hub(6.5, 7.5, 1.5), line('M2-.1l-.3-.4M3.2-.1V-.6M4.4-.1l.2-.5M5.6-.1V-.5M6.8-.1l.4-.4', '#E0A800', 0.24)],
  cat: [...cat(4.25, 5.4, 1.35), fill('M1.75 2.6 2.4 1.1l.65 1.5ZM5.45 2.6 6.1 1.1l.65 1.5Z', '#FFC2D4'), line('M3.6 2.9v.8M4.25 2.9v1.1M4.9 2.9v.8', '#C26400', 0.24)],
  meadow: [...door(2.1, 7.2, 1.3, 2.3), ...glass(3.7, 5.7, 1), ...glass(0.8, 5.7, 1), ...face(8.5, 1.3, 0.5), ...spots(RED, 0.28, [7.2, 5], [8.7, 4.8], [8.3, 6.4])],

  train: [...glass(1, 1.3, 2.4, 1.9), line('M6 2.7v2.1M9 2.7v2.1', WHITE, 0.16), dot(9.75, 3.75, 0.34, SUN), ...hub(2.25, 6.5, 1.5), ...hub(7.25, 6.5, 1.5), oval(8, -0.1, 0.62, 0.5, '#DCE2EA'), oval(8.9, -0.75, 0.42, 0.34, '#DCE2EA')],
  butterfly: [...feelers(5, 1.1, 0.4), ...bright(4.62, 2.3, 0.3), ...bright(5.38, 2.3, 0.3), line('M4.4 4h1.2M4.2 5.2h1.6M4.5 6.4h1', CREAM, 0.2), ...spots(WHITE, 0.8, [2, 2], [8, 2]), ...spots(WHITE, 0.6, [2.2, 6], [7.8, 6])],
  mushroom: [...face(4.5, 6, 0.62), line('M.5 4.5h8', '#C11F1F', 0.12)],
  firstar: [line('M2.95 4.5q1.55.9 3.1 0', SUN, 0.2), ...eye(4.2, 1.35, 0.17), ...eye(4.8, 1.35, 0.17), smile(4.5, 1.6, 0.4), ...spots(WHITE, 0.22, [3, 6], [5.4, 6]), ...spots('#63C9F9', 0.3, [4.5, 3.8], [6.9, 6.8], [2.0, 6.8])],
  flower: [...face(5, 1.8, 0.8), line('M1.1 7h2.6M8.9 7H6.3', '#1B8C76', 0.16), line('M5 5.2v3.6', LEAF)],
  snail: [line('M3.75 3.75a.45.45 0 0 1 .9 0 .8.8 0 0 1-1.6 0', WHITE, 0.2), ...feelers(8, 3.7, 0.5, 0.9), ...face(8, 4.8, 0.48), ...spots(WHITE, 0.24, [1.2, 7.7], [3, 8.1], [4.8, 7.6], [6.6, 8.1])],
  boat: [...spots(SKY, 0.5, [3, 7], [5, 7], [7, 7]), ...flag(5, 0.5), line('M6.5 3h1.6M3.4 3.5h-.9', WHITE, 0.2), waves(0.4, 9.4, 5, '#1CB0F6')],
  garden: [...face(2, 2.3, 0.65), ...face(7.5, 8.2, 0.42), ...spots(WHITE, 0.34, [6.4, 6.8], [7.7, 5.9], [8.8, 6.8]), ...face(8.75, 1.1, 0.42), ...eye(5.35, 2.9, 0.17), ...eye(6.05, 2.9, 0.17), ...feelers(5.7, 2, 0.35, 0.5), line('M2 5v4', LEAF)],

  bird: [...eye(6.7, 2.6, 0.34), dot(6.1, 3.5, 0.28, ROSE), line('M2.3 9.1v.9l-.4.2M2.3 10l.4.2M3.8 9.1v.9l-.4.2M3.8 10l.4.2', '#C26400', 0.2), line('M2.2 6.2q.4.5.8 0M3 6.7q.4.5.8 0', '#CD7900'), line('M.3 5-.6 4.4M.1 6l-1-.2', INK, 0.2)],
  frog: [dot(3.1, 1.6, 1.02, WHITE), dot(6.9, 1.6, 1.02, WHITE), ...eye(3.25, 1.7, 0.56), ...eye(6.75, 1.7, 0.56), smile(5, 3.9, 2.4), dot(1.9, 4.9, 0.44, ROSE), dot(8.1, 4.9, 0.44, ROSE), oval(2.8, 8.5, 1, 0.3, LEAF), oval(7.2, 8.5, 1, 0.3, LEAF)],
  home: [dot(5.85, 6, 0.86, SKY), line('M5.85 5.1v1.8M4.95 6h1.8', WHITE, 0.16), dot(3.8, 8.1, 0.18, SUN), line('M3 3h1M5 3h1M4 2h1M2 3.8h1M4 3.8h1M6 3.8h1', '#C11F1F'), ...bloom(5.2, 8.6, '#FF6FB5'), ...bloom(6.4, 8.4, WHITE)],
  scarecrow: [...face(5, 3.9, 0.55), line('M3.4 2.2h3.2', SUN, 0.3), ...spots(SUN, 0.24, [5, 6.6], [5, 7.6], [5, 8.6]), fill('M3.5 7.9h1v1h-1Z', RED), line('M0 6-.5 5.7M0 6.5h-.6M0 7l-.5.3M10 6l.5-.3M10 6.5h.6M10 7l.5.3M4 5.3l-.3.4M6 5.3l.3.4', '#E0A800', 0.18)],
  bee: [line('M3.9 4.3q-.35 1.95 0 3.9M5.5 4.1q-.35 2.15 0 4.3', INK, 0.62), ...bright(9.2, 6, 0.36), line('M8.6 6.7q.4.4.9.1', CREAM), line('M8.9 5.3q0-.7.4-1M9.4 5.4q.2-.6.7-.7'), line('M3.5 1.7v1.6M6.5 1.7v1.6', '#D4B878', 0.14)],
  tulip: [...face(5, 3.1, 0.75), line('M6.5 7.6h2.6', '#1B8C76'), line('M5 5.8v3', LEAF)],
  sandcastle: [...door(4.1, 6.9, 1.8, 2.6), slit(2.6, 3.4, 0.7), slit(7.4, 3.4, 0.7), ...flag(2.6, 0.7), ...flag(7.4, 0.7), ...spots('#CD7900', 0.12, [2.2, 6], [3, 7.4], [2.2, 8.6], [7.2, 6.2], [7.8, 7.6], [6.8, 8.7], [5, 5.8])],
  yard: [dot(3, 8.4, 0.17, SUN), ...glass(0.8, 5.8, 0.8), ...glass(3.4, 5.8, 0.8), ...face(1.8, 1.2, 0.45), ...face(6.25, 0.95, 0.5), ...spots(RED, 0.26, [7.3, 5.2], [8.4, 6.2], [6.8, 6.6], [7.8, 4])],

  snowman: snowman(2.25, 1, 3.5, 7.1, 0.36),
  tower: [...door(1.4, 7.1, 1.4, 2.4), ...glass(1.6, 3.2, 1), ...glass(1.7, 0.7, 0.8), line('M.3 6.6h.9M3 6.6h.9M.3 8h.9M3 8h.9', WHITE, 0.12)],
  fir: [...face(3.2, 5.9, 0.6), ...spots(CREAM, 0.17, [2.6, 1.7], [3.7, 1.6], [2, 4.1], [4.4, 4.1], [3.3, 3.5]), line('M2.8 7.6v1.2M3.6 7.6v1.2', DARK, 0.12)],
  bear: [dot(2, 2, 0.8, '#E8B98A'), dot(8, 2, 0.8, '#E8B98A'), ...eye(3.5, 4.9, 0.44), ...eye(6.5, 4.9, 0.44), oval(5, 6.75, 0.6, 0.42, INK), line('M5 7.1v.4M4.2 7.5q.4.5.8 0q.4.5.8 0'), dot(2.5, 6.3, 0.42, ROSE), dot(7.5, 6.3, 0.42, ROSE)],
  mushrooms: [...spots(CREAM, 0.42, [1.5, 3.4], [3.2, 2.4], [4.6, 3.6]), ...spots(CREAM, 0.27, [7, 6], [8.2, 5.3], [9.1, 6]), ...face(3, 6.4, 0.48), ...face(8, 7.7, 0.42)],
  nightsky: [...face(2.7, 6.7, 0.6), line('M1.7 1.6q.35.35.7 0M3 1.6q.35.35.7 0M2.4 2.3q.35.3.7 0'), dot(3.3, 0.8, 0.24, '#D4B878'), dot(1.7, 0.75, 0.17, '#D4B878'), ...face(7.3, 7.6, 0.4), ...spots(SUN, 0.13, [5.4, 0.8], [5.3, 3.6], [9, 0.5])],
  fox: [...eye(3.5, 4.6, 0.4), ...eye(6.5, 4.6, 0.4), oval(5, 8.95, 0.5, 0.4, INK), fill('M1.8 2.9 2.4 1.3l.6 1.6ZM7 2.9l.6-1.6.6 1.6Z', CREAM), line('M3.1 6.4 1.9 6.2M3.3 6.9l-1 .3M6.9 6.4l1.2-.2M6.7 6.9l1 .3', INK, 0.1)],
  winter: [...snowman(2.5, 1.5, 4, 7.4, 0.34), line('M6.5 3.1q.8.5 1.6 0M5.9 6.4q1.4.7 2.8 0', WHITE, 0.26), ...spots(SKY, 0.16, [5.3, 2.7], [0.3, 1], [4.7, 3.4], [9.6, 0.8], [9.7, 3], [0, 4])],

  umbrella: [line('M4.5.5V-.2', WOOD, 0.3), line('M4.5.6Q2.9 1.9 2.9 4.4M4.5.6Q6.1 1.9 6.1 4.4', WHITE, 0.16), ...face(1.75, 6.5, 0.36, 0.16, false), ...face(7.25, 6.5, 0.36, 0.16, false), line('M4.2 5v3.4', DARK, 0.12)],
  goldfish: [...bright(1.7, 3.8, 0.55), smile(1.1, 5.1, 0.9), line('M3.4 3.4q.7.6 0 1.3M4.5 3.4q.7.6 0 1.3M3.9 4.7q.7.6 0 1.3M5 4.7q.5.6 0 1.1', '#C26400'), line('M7.5 4.5H9M8 3.8l1-.5M8 5.2l1 .5', '#CD7900', 0.14)],
  sun: face(4.4, 4.2, 0.8),
  moth: [...feelers(5, 1.35, 0.4), ...bright(4.62, 2.4, 0.3), ...bright(5.38, 2.4, 0.3), line('M4.4 4h1.2M4.2 5.2h1.6M4.5 6.4h1', CREAM, 0.2), ...spots(WHITE, 0.7, [2.3, 2.6], [7.7, 2.6]), ...spots(WHITE, 0.5, [2.6, 6.6], [7.4, 6.6]), ...spots(WHITE, 0.3, [3.2, 1.5], [6.8, 1.5])],
  clover: [line('M5 2.8V1.4M5 4.2v1.4M5.6 3.5h1.5M4.4 3.5H2.9', '#B8F06A', 0.18), dot(6.7, 5.7, 0.42, RED), dot(6.7, 5.3, 0.2, INK), line('M6.7 5.4v.7', INK, 0.1), ...spots(INK, 0.08, [6.5, 5.6], [6.9, 5.6], [6.5, 5.85], [6.9, 5.85]), line('M5 7.2v1.9', '#1B8C76')],
  pinwheel: [dot(5, 3, 0.55, WHITE), dot(5, 3, 0.26, RED), line('M4.7 6v2.9M5.3 6.4v2.6', DARK, 0.12)],
  rocket: [dot(5, 5, 0.86, SKY), ...face(5, 4.9, 0.36, 0.16), line('M4.1 2.2h1.8', WHITE, 0.24), fill('M4.45 7.7h1.1L5 8.9Z', SUN), ...spots(WHITE, 0.12, [3.4, 3.4], [6.6, 3.4], [3.4, 7.1], [6.6, 7.1])],
  lake: [...face(8.75, 1.1, 0.42), ...bright(4.5, 8, 0.3), smile(4.4, 8.7, 0.6), line('M5.9 7.8q.5.5 0 1.1', '#CD7900'), dot(1.2, 7.95, 0.25, WHITE), line('M1.4 5.2h3.2', WHITE, 0.2), waves(6.2, 5.6, 2, '#1CB0F6'), ...spots(SKY, 0.24, [3, 7.5], [2.9, 8.5])],

  longtrain: [...glass(2, 3.4, 1.2), dot(0.35, 4.7, 0.32, SUN), ...glass(4.4, 3.5, 1.8, 1.4), ...glass(7.6, 3.5, 1.8, 1.4), ...hub(1.8, 6.9, 1), ...hub(5.3, 6.9, 1), ...hub(8.5, 6.9, 1), ...face(1.9, 1.6, 0.42)],
  nest: [line('M1.4 5.8l2.4 1.4M4.2 5.6l2.4 1.6M7 5.6l1.6 1M8.4 5.8 6 7.4M5.6 5.6 3.4 7.8M2.8 5.8 1.9 7M4.2 8.4l2.2-.5', DARK, 0.16), ...eye(4.8, 3.4, 0.24), ...eye(5.6, 3.4, 0.24), fill('M4.9 3.8h.6l-.3.5Z', '#FF9600'), ...spots('#D4B878', 0.17, [2.2, 3], [3, 3.4], [2.4, 4.1], [7.5, 2.9], [8.2, 3.5], [7.5, 4]), line('M.7 1h2.2M7.1 1h2.2', '#1B8C76')],
  truck: [...hub(2.1, 7.3, 1.3), ...hub(7.9, 7.3, 1.3), ...eye(7.9, 4, 0.22), ...eye(8.6, 4, 0.22), smile(8.25, 4.3, 0.5), dot(9.35, 5.3, 0.3, SUN), line('M1.6 2.9v2.2M3.1 4h2.6', WHITE)],
  ladybird: [...feelers(1.5, 3.4, 0.4, 0.8), ...bright(1.1, 4.4, 0.36), ...bright(1.95, 4.4, 0.36), line('M1.1 5.1q.4.4.8 0', CREAM), line('M2.9 4.8H9.9', INK, 0.18), line('M4.7 1.4l-.5-.8M6.4 1V.1M8.2 1.5l.6-.8M4.7 7.8l-.5.8M6.4 8.2v.9M8.2 7.7l.6.8', INK, 0.24)],
  bighouse: [...glass(1.75, 4.35, 1.9), ...glass(6.25, 4.35, 2.4, 1.9), dot(5, 2.4, 0.84, SKY), line('M5 1.5v1.8M4.1 2.4h1.8', WHITE, 0.16), dot(5.7, 8, 0.17, SUN), ...bloom(2, 8.4, '#FF6FB5'), ...bloom(3, 8.7, SUN), ...bloom(7.2, 8.5, WHITE), ...bloom(8.2, 8.3, '#FF6FB5')],
  tup: [oval(3.5, 2.1, 0.55, 1.25, '#FFB3C7'), oval(6.5, 2.1, 0.55, 1.25, '#FFB3C7'), dot(3.9, 5.6, 0.72, INK), dot(6.1, 5.6, 0.72, INK), dot(4.15, 5.3, 0.26, WHITE), dot(6.35, 5.3, 0.26, WHITE), oval(4.6, 7.6, 0.4, 0.24, WHITE), line('M3.1 7.7l-1.1-.2M3.1 8.2l-1 .3M6.9 7.7l1.1-.2M6.9 8.2l1 .3', INK, 0.1)],
  basket: [line('M1.1 6.6h7.8M2 7.8h6M2.4 5.7l.9 3M4.1 5.7l.3 3.4M5.9 5.7l-.3 3.4M7.6 5.7l-.9 3', DARK, 0.16), line('M2.1 3v-.5M7.5 3v-.4M4.75 2.6l.2-.5M3.3.7V.2', DARK, 0.18), fill('M7.5 2.7q.6-.7 1.2-.4-.4.7-1.2.4ZM3.3.5q.6-.7 1.2-.4-.4.7-1.2.4Z', '#58CC02'), oval(1.6, 3.6, 0.2, 0.32, WHITE), oval(4.2, 3.4, 0.2, 0.36, WHITE), oval(7, 3.6, 0.2, 0.32, WHITE), oval(5.8, 1.4, 0.36, 0.17, WHITE)],
  town: [...door(1, 7.6, 1, 1.9), ...door(4.6, 7.6, 1, 1.9), ...glass(3.6, 7, 0.75), ...glass(5.85, 7, 0.75), ...face(1.7, 1.6, 0.42), ...face(5.7, 1.7, 0.46), ...spots(RED, 0.2, [8, 5.2], [9, 5.1], [8.7, 6.2]), dot(1.5, 5.6, 0.32, SKY), dot(5.1, 5.6, 0.32, SKY)],

  duck: [...eye(7.2, 2.9, 0.34), dot(6.5, 3.9, 0.32, ROSE), line('M2.3 6q1.9 1.9 3.5.1', '#CD7900', 0.22), waves(0.4, 9, 4, '#1CB0F6')],
  whale: [...eye(1.8, 5.1, 0.4), smile(1.5, 6, 1.1), line('M3.6 6.6q1.2.4 2.5 0', SKY), waves(0.5, 8, 2), waves(5.4, 8.6, 2), dot(2.7, 5.9, 0.3, ROSE)],
  ship: [...spots(SKY, 0.48, [3, 7.4], [5, 7.4], [7, 7.4]), ...flag(5.5, 0.5, RED), line('M1.5 6.5h7', SUN, 0.18), line('M7 5.2h1.6M4 5.2H3', WHITE, 0.18), waves(0.4, 9.5, 5, '#1CB0F6')],
  lighthouse: [fill('M3.7 2.5 0 1.6v3.2l3.7-1ZM6.3 2.5 10 1.6v3.2l-3.7-1Z', SUN, 0.4), fill('M3.56 5.4h2.88v1H3.56ZM3.56 7.4h2.88v1H3.56Z', RED), line('M5 2.2v2.1M3.9 3.2h2.2', WHITE, 0.16), ...eye(4.6, 4.95, 0.16), ...eye(5.4, 4.95, 0.16), line('M1 8.8q.6-.7 1.4-.4M7.6 8.8q.6-.7 1.4-.4', WHITE)],
  puppy: [fill('M6.6 1.1h1.1v1.4a.55.55 0 0 1-1.1 0Z', DARK), ...eye(8.3, 2, 0.3), oval(9.35, 2.5, 0.36, 0.28, INK), line('M8.2 3.1q.4.4 1 .1'), fill('M8.5 3.3h.5v.35a.25.25 0 0 1-.5 0Z', RED), line('M6.6 4.2h1', RED, 0.34), oval(3.2, 5.2, 0.9, 0.6, DARK), line('M2.2 9.4v-.5M2.8 9.4v-.5M6.2 9.4v-.5M6.8 9.4v-.5', WOOD, 0.12)],
  robot: [line('M5 0v-.4', '#5C6675', 0.2), dot(5, -0.45, 0.26, RED), ...bright(4.3, 1.2, 0.46), ...bright(5.7, 1.2, 0.46), line('M4.2 2q.8.7 1.6 0', WHITE, 0.2), dot(5, 4.5, 0.75, CREAM), line('M5 4.5l.4-.4', INK, 0.16), ...spots(SUN, 0.22, [3.6, 5.8], [5, 5.8], [6.4, 5.8]), ...spots('#CD7900', 0.24, [1.5, 5.4], [8.5, 5.4]), line('M3 8.2h1.5M5.5 8.2H7', WHITE, 0.14)],
  crown: [fill('M2.5 6.6 3.2 7.5 2.5 8.4 1.8 7.5ZM7.5 6.6l.7.9-.7.9-.7-.9Z', '#1CB0F6'), dot(5, 7.5, 0.72, RED), dot(4.8, 7.25, 0.2, WHITE), ...spots(WHITE, 0.24, [2, 2], [4.7, 2], [7.4, 2]), line('M1.3 6.3h7.4M1.3 8.7h7.4', '#CD7900', 0.14)],
  castle: [...door(4, 6.9, 2, 2.6), slit(1.25, 4.4), slit(8.75, 4.4), slit(1.25, 7), slit(8.75, 7), dot(5, 4.2, 0.5, SKY), ...flag(1.25, 0.6), ...flag(5, 0.6), ...flag(8.75, 0.6), line('M2.9 6.3h.8M6.4 6.3h.7M2.8 7.6h.7M6.6 7.6h.7', '#CD7900')],

  thouse: [...door(3.4, 5.8, 1.2, 2.2), ...glass(2.25, 4.5, 0.95), ...glass(4.8, 4.5, 0.95), dot(4, 2.9, 0.42, SKY)],
  tboat: [line('M4 6V1.5', WOOD, 0.24), fill('M4 1.5l-1.1.35L4 2.25Z', RED), line('M4.2 4h1.6M4.2 5h2.6', WHITE, 0.18), ...spots(SKY, 0.4, [5, 7], [3.4, 6.7], [6.6, 6.7]), waves(1.5, 8, 4, '#1CB0F6')],
  tfish: [...bright(2.7, 3.7, 0.5), line('M.9 4.9q.6.5 1.2.1'), line('M4 3.3q.7.6 0 1.2M5.1 3.3q.6.6 0 1.2M4.4 4.6q.7.6 0 1.2M3.2 5q.6.4 0 .9', '#CD7900'), line('M6.8 4.5h1M7 3.9l.8-.6M7 5.1l.8.6', WHITE, 0.12)],
  tcat: [...cat(7, 3.5, 0.95), line('M3.2 6.7l1.6.9M2.1 7.9l1.7.8M4.1 5.6l.7.4', '#C26400', 0.24), line('M6.7 2.2v.6M7.3 2.2v.6', '#C26400', 0.2)],
  tpeaks: [fill('M3 3.5 4.1 4.6l-.5.35L3 4.5l-.6.45-.5-.35ZM8 4.5l.8.8-.4.25L8 5.2l-.4.35-.4-.25Z', WHITE), ...face(7.6, 1.95, 0.42), line('M1.6 6.1l.4-.5.4.5M3.6 6.1l.4-.5.4.5', LEAF)],
  tbutterfly: [...feelers(5, 3.05, 0.4), ...bright(4.55, 3.9, 0.32), ...bright(5.45, 3.9, 0.32), line('M4.6 4.5q.4.3.8 0', CREAM), line('M4.4 5.6h1.2M4.4 6.3h1.2', CREAM, 0.2), ...spots(WHITE, 0.55, [1.2, 3.7], [8.8, 3.7]), ...spots(WHITE, 0.38, [1.9, 5.9], [8.1, 5.9])],
  tfir: [...spots(RED, 0.26, [4.3, 3.8], [3.1, 6.9]), ...spots(SUN, 0.26, [5.8, 3.6], [6.3, 7]), ...spots('#63C9F9', 0.26, [5.2, 1.5]), ...face(5, 5.9, 0.5), line('M4.6 7.9v1.2M5.4 7.9v1.2', DARK, 0.12)],
  tmeadow: [...door(1.5, 7.7, 1, 1.8), ...glass(0.7, 6.8, 0.7), ...glass(2.6, 6.8, 0.7), ...face(5.5, 1.4, 0.45), waves(6, 8.4, 1), waves(6.6, 9.05, 1), ...spots(RED, 0.2, [7, 4.9], [8.2, 4.7], [7.6, 4])],
};

/** Whether a picture was dealt as in a mirror: its outlines stand where its rows, seen in one, would put them. */
function mirrored(picture: Picture, x0: number): boolean {
  return PICTURES[picture.key]!.rows.some((r, i) => Math.abs(picture.slots[i]!.x - (r[2] - x0 + r[4] / 2)) > 0.01);
}

/** The touches of a picture, over its pieces (nothing for a practice picture, which is only shapes). `at`: its box on the board. They pop out once the last
 * piece has landed. */
export function Touches({ picture, still, at }: { picture: Picture; still: boolean; at: { x: number; y: number; w: number; h: number } }) {
  const marks = TOUCHES[picture.key];
  if (!marks) return null;
  const { rows } = PICTURES[picture.key]!;
  const x0 = Math.min(...rows.map((r) => r[2]));
  const y0 = Math.min(...rows.map((r) => r[3]));
  const turn = mirrored(picture, x0) ? `matrix(-1 0 0 1 ${picture.w + x0} ${-y0})` : `translate(${-x0} ${-y0})`;
  return (
    <svg aria-hidden data-touches viewBox={`0 0 ${picture.w} ${picture.h}`} style={{ left: at.x, top: at.y, width: at.w, height: at.h, zIndex: 50, animationDelay: '380ms' }}
      className={`pointer-events-none absolute overflow-visible ${still ? '' : 'animate-pop'}`}>
      <g transform={turn} strokeLinecap="round" strokeLinejoin="round">
        {marks.map((m, i) => (
          m[0] === 'f' ? <path key={i} d={m[1]} fill={m[2]} opacity={m[3]} />
          : m[0] === 'l' ? <path key={i} d={m[1]} fill="none" stroke={m[2]} strokeWidth={m[3]} />
          : <ellipse key={i} cx={m[1]} cy={m[2]} rx={m[3]} ry={m[4]} fill={m[5]} />
        ))}
      </g>
    </svg>
  );
}
