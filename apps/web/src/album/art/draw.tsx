import type { CSSProperties, ReactNode } from 'react';

/*
 * What the album's drawings are made with. They are flat, as the cast is (D-129): a few shapes in two or three tones, dot
 * eyes, no gradients, no outlines of their own (the white edge of a sticker is added round them, Sticker.tsx). A drawing
 * stands on a 64 x 64 box and keeps 6 clear on every side for that edge.
 */
export const INK = '#1d1a22';
export const W = '#ffffff';
export const PAPER = '#eaf0f6';
export const PAPER_D = '#c3d0dc';
export const RED = '#f0524f', RED_D = '#c9353a';
export const ORANGE = '#ff8f3f', ORANGE_D = '#de6a1c';
export const GOLD = '#ffd23f', GOLD_D = '#eeaa1a', GOLD_L = '#ffeb9c';
export const GREEN = '#63c14d', GREEN_D = '#3f9a37', GREEN_L = '#b9e8a0';
export const BLUE = '#4aa9f2', BLUE_D = '#2b7fcf', BLUE_L = '#bfe3ff';
export const PURPLE = '#a470e6', PURPLE_D = '#7b48bf', PURPLE_L = '#ddc6fb';
export const PINK = '#ff9cc2', PINK_D = '#ea6b9f', PINK_L = '#ffd6e6';
export const BROWN = '#ab7343', BROWN_D = '#80522d', CREAM = '#ffe8c4', TAN = '#e3b27c';
export const GREY = '#9ba8b6', GREY_D = '#707d8c', MUD = '#7a5a44';

export const p = (d: string, fill: string) => <path d={d} fill={fill} />;
export const o = (cx: number, cy: number, r: number, fill: string) => <circle cx={cx} cy={cy} r={r} fill={fill} />;
export const e = (cx: number, cy: number, rx: number, ry: number, fill: string, turn = 0) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} transform={turn ? `rotate(${turn} ${cx} ${cy})` : undefined} />;
export const b = (x: number, y: number, w: number, h: number, r: number, fill: string, turn = 0) => <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} transform={turn ? `rotate(${turn} ${x + w / 2} ${y + h / 2})` : undefined} />;
/** (`--w`: a line's own width, for the white edge round it: album.css) */
const wide = (w: number) => ({ '--w': `${w}px` }) as CSSProperties;
export const l = (d: string, stroke: string, w: number) => <path d={d} fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={wide(w)} />;
export const ring = (cx: number, cy: number, r: number, stroke: string, w: number) => <circle cx={cx} cy={cy} r={r} fill="none" stroke={stroke} strokeWidth={w} style={wide(w)} />;
export const at = (x: number, y: number, node: ReactNode, size = 1, turn = 0) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>{node}</g>;
/** Drawn on the left, and mirrored on the right. */
export const both = (node: ReactNode) => <>{node}<g transform="matrix(-1 0 0 1 64 0)">{node}</g></>;

/** Two dot eyes `gap` either side of `x`, and a smile under them. */
export const face = (x: number, y: number, gap = 6, r = 2.2, wide = 3) => (
  <>{o(x - gap, y, r, INK)}{o(x + gap, y, r, INK)}{l(`M${x - wide} ${y + r + 1.6}q${wide} ${wide * 1.1} ${wide * 2} 0`, INK, 1.8)}</>
);
/** Eyes shut with joy. */
export const glad = (x: number, y: number, gap = 6, wide = 3) => (
  <>{l(`M${x - gap - 2.4} ${y + 1}q2.4-3.4 4.8 0M${x + gap - 2.4} ${y + 1}q2.4-3.4 4.8 0`, INK, 1.8)}{p(`M${x - wide} ${y + 4}h${wide * 2}q-.4 ${wide * 1.3}-${wide} ${wide * 1.3}T${x - wide} ${y + 4}Z`, INK)}</>
);
export const cheeks = (x: number, y: number, gap: number, fill = '#ff8f8f') => <>{o(x - gap, y, 2.3, fill)}{o(x + gap, y, 2.3, fill)}</>;
/** A star about 0, 0, its points 10 out. */
export const STAR = 'M0-10q1.1 0 1.7 1.4l2.2 4.9 5.3.7q2.6.4.7 2.3L6 3.3l1 5.6q.3 2.5-2 1.4L0 7.8l-5 2.5q-2.3 1.1-2-1.4l1-5.6-3.9-4Q-11.800-2.600-9.200-3l5.300-.7 2.200-4.900Q-1.100-10 0-10Z';
export const star = (x: number, y: number, size = 1, fill = GOLD, turn = 0) => <path d={STAR} fill={fill} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} />;
export const HEART = 'M0 8.500C-6 4.400-9.400 1-9.400-3.300c0-3.100 2.200-5.300 4.900-5.300 2 0 3.600 1.100 4.500 3 .9-1.900 2.500-3 4.500-3 2.700 0 4.900 2.200 4.900 5.300C9.400 1 6 4.400 0 8.500Z';
export const heart = (x: number, y: number, size = 1, fill = RED) => <path d={HEART} fill={fill} transform={`translate(${x} ${y}) scale(${size})`} />;
export const LEAF = 'M0 0C1-6 6-9 13-8 12-2 7 2 0 0Z';
export const leaf = (x: number, y: number, turn = 0, size = 1, fill = GREEN) => <path d={LEAF} fill={fill} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} />;
export const apple = (x: number, y: number, size = 1, fill = RED, dark = RED_D) => at(x, y, <>
  {l('M0-8q.5-3.500 2.500-5', BROWN_D, 2.4)}{leaf(1, -9, 8, 0.6)}
  {p('M0-7C3-9.500 12-9.500 12 0 12 7 7 12 3.500 12 2 12 1.500 11.300 0 11.300S-2 12-3.500 12C-7 12-12 7-12 0-12-9.500-3-9.500 0-7Z', fill)}
  {p('M12 0c0 7-5 12-8.500 12C2 12 1.500 11.300 0 11.300 8 9 10 0 8-7 10.500-6 12-4 12 0Z', dark)}{e(-6, -2.500, 2, 3, W, 25)}
</>, size);
export const carrot = (x: number, y: number, size = 1, turn = 0) => at(x, y, <>
  {leaf(0, -9, -95, 0.75)}{leaf(0, -9, -50, 0.7, GREEN_D)}{leaf(0, -9, -140, 0.7, GREEN_D)}
  {p('M-7-9Q0-12 7-9 8 4 1 14q-1 1.500-2 0Q-8 4-7-9Z', ORANGE)}{l('M-5.500-3h4M1.500 2h3.500M-3.500 6h3', ORANGE_D, 1.8)}
</>, size, turn);
/** A ribbon or flag on a pole, `h` tall, its foot at x, y. */
export const flag = (x: number, y: number, h: number, fill: string, dark: string) => <>{l(`M${x} ${y}V${y - h}`, BROWN_D, 3)}{p(`M${x + 1} ${y - h}q6-3 11 0t9 0v11q-5 3-9 0t-11 0Z`, fill)}{p(`M${x + 12} ${y - h}q5 3 9 0v11q-5 3-9 0Z`, dark)}</>;
export const cloud = (x: number, y: number, size = 1, fill = W, dark = PAPER_D) => at(x, y, <>{p('M-17 9a8 8 0 0 1-1-15.500A11 11 0 0 1 2-13 9 9 0 0 1 17-6 8 8 0 0 1 17 9Z', fill)}{p('M-17 9a8 8 0 0 1-7-6Q-10 7 23 1A8 8 0 0 1 17 9Z', dark)}</>, size);
export const drop = (x: number, y: number, size = 1, fill = BLUE, dark = BLUE_D) => at(x, y, <>{p('M0-14Q10-2 10 4A10 10 0 0 1-10 4Q-10-2 0-14Z', fill)}{p('M0-14Q10-2 10 4A10 10 0 0 1-3 13.500 11 11 0 0 0 0-14Z', dark)}</>, size);
export const wheel = (x: number, y: number, r: number, hub = PAPER) => <>{o(x, y, r, INK)}{o(x, y, r * 0.55, hub)}{o(x, y, r * 0.2, GREY_D)}</>;
/** A crown, its middle at 0, 0 of its foot. */
export const crown = (x: number, y: number, size = 1, turn = 0) => at(x, y, <>{p('M-11 0-13-12l7.500 5L0-15l5.500 8L13-12 11 0Z', GOLD)}{p('M-11 0h22l-.5-3.500h-21Z', GOLD_D)}{o(-13, -12.500, 1.800, GOLD_D)}{o(0, -15, 2, RED)}{o(13, -12.500, 1.800, GOLD_D)}</>, size, turn);
/** A wrapped gift, 24 wide, its middle at x, y. */
export const gift = (x: number, y: number, size = 1, fill = PURPLE, dark = PURPLE_D) => at(x, y, <>{l('M0-9C-3-17-12-15-9-10-7.500-8-3-9 0-9ZM0-9C3-17 12-15 9-10 7.500-8 3-9 0-9Z', GOLD_D, 2.800)}{b(-12, -4, 24, 17, 3, fill)}{b(-14, -9, 28, 7, 2.500, dark)}{b(-2.500, -9, 5, 22, 0.500, GOLD)}</>, size);
export const ball = (x: number, y: number, r: number, fill: string, dark: string) => <>{o(x, y, r, fill)}{p(`M${x + r * 0.45} ${y - r * 0.9}a${r} ${r} 0 1 1-${r * 1.25} ${r * 1.8}Q${x + r * 0.7} ${y + r * 0.6} ${x + r * 0.45} ${y - r * 0.9}Z`, dark)}{e(x - r * 0.4, y - r * 0.4, r * 0.2, r * 0.28, W, 35)}</>;
