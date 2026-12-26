import type { ReactNode } from 'react';
import type { Locale } from '@poiana/shared';
import type { Look, Piece } from '../types';

/*
 * What every drawer draws with. The wardrobe is flat, as the cast is (D-129, D-131): a few shapes in three tones (the
 * colour, a darker one for what lies behind or below, one light patch), no outlines, no gradients, dot eyes. The short
 * names keep some two hundred drawings readable, and small once packed.
 */

/** Three flat tones: the colour, one step darker, and the light patch. */
export interface Tones { c: string; d: string; l: string }

/** What a drawing may ask about the rest of the look. */
export interface Dress {
  look: Look;
  body: Tones; hair: Tones; hat: Tones; clothes: Tones; back: Tones;
  /** A piece may move while the character does (`animated` of the rig). */
  live: boolean;
}
export type Art = (d: Dress) => ReactNode;

/** The rig's near-black for eyes and lines, and what stands in for pure white: a white that is seen on a white card. */
export const INK = '#1d1a22';
export const WHITE = '#ffffff';
export const PAPER = '#eef3f8';
export const PAPER_D = '#c9d6e2';

/** A filled path, a circle, an ellipse (turned by `r` degrees), a rounded box, and a round-ended line. */
export const p = (d: string, fill: string) => <path d={d} fill={fill} />;
export const o = (cx: number, cy: number, r: number, fill: string) => <circle cx={cx} cy={cy} r={r} fill={fill} />;
export const e = (cx: number, cy: number, rx: number, ry: number, fill: string, r = 0) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} transform={r ? `rotate(${r} ${cx} ${cy})` : undefined} />
);
export const b = (x: number, y: number, w: number, h: number, rx: number, fill: string) => <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} />;
export const l = (d: string, stroke: string, w: number) => <path d={d} fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
/** Drawn on the left and mirrored on the right (about the middle of the rig, or about `x`). */
export const both = (node: ReactNode, x = 60) => <>{node}<g transform={`matrix(-1 0 0 1 ${x * 2} 0)`}>{node}</g></>;
/** Moved, turned and scaled. */
export const at = (x: number, y: number, node: ReactNode, turn = 0, size = 1) => (
  <g transform={`translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${size === 1 ? '' : ` scale(${size})`}`}>{node}</g>
);
/** The same shape several times: at each place `[x, y, turn?, size?]`. */
export const many = (places: ReadonlyArray<readonly [number, number, number?, number?]>, node: ReactNode) => (
  <>{places.map(([x, y, turn, size], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${turn ?? 0}) scale(${size ?? 1})`}>{node}</g>)}</>
);

/** A piece of a drawer with its drawing. */
export type Item<T> = Piece & T & { /** The square its key shows (left, top, side), where the drawer's own does not suit it. */ box?: readonly [number, number, number] };
/** `piece(id, Romanian, English, drawing)`: free from the first minute unless the drawing says what it needs. */
export const piece = <T extends object>(id: string, ro: string, en: string, art: T & Pick<Item<unknown>, 'need' | 'tinted' | 'box'>): Item<T> => (
  { id, name: { ro, en } satisfies Record<Locale, string>, ...art }
);

/** A five-pointed star with soft corners about 0, 0, its points 5 out. */
export const STAR = 'M0-5.2q.5 0 .8.7L2-1.9l2.9.4q1.3.3.4 1.2L3.2 1.7l.5 2.9q.1 1.2-1 .7L0 4l-2.7 1.3q-1.1.5-1-.7l.5-2.9-2.1-2q-.9-.9.4-1.2L-2-1.9l1.2-2.6q.3-.7.8-.7Z';
/** A heart about 0, 0, 10 across. */
export const HEART = 'M0 4.7C-3.2 2.4-5.2.5-5.2-1.9c0-1.7 1.2-2.9 2.7-2.9 1.2 0 2 .6 2.5 1.7C.5-4.2 1.3-4.8 2.5-4.8c1.5 0 2.7 1.2 2.7 2.9 0 2.4-2 4.3-5.2 6.6Z';
/** A round flower about 0, 0: five petals of `r` round a yellow eye. */
export const flower = (petal: string, r = 2.2, eye = '#ffd23f') => <>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={0} cy={-r * 1.3} r={r} fill={petal} transform={`rotate(${a})`} />)}{o(0, 0, r * 0.85, eye)}</>;
/** A piece of a puzzle about 0, 0, 8 across: a knob above and on the right, a hollow below and on the left. */
export const PUZZLE = 'M-4-3.2q0-.8.8-.8h2C-1.9-5-1.5-6.8 0-6.8S1.9-5 1.2-4h2q.8 0 .8.8v2C5-1.9 6.8-1.5 6.8 0S5 1.9 4 1.2v2q0 .8-.8.8h-2C1.9 3 1.5 1.2 0 1.2S-1.9 3-1.2 4h-2q-.8 0-.8-.8v-2C-3 1.9-1.2 1.5-1.2 0S-3-1.9-4-1.2Z';
/** A small thing cut out as a sticker: once more under itself in white, a little larger (the pieces won with the album, D-255). */
export const stuck = (d: string, fill: string) => <>{at(0, 0, p(d, WHITE), 0, 1.55)}{p(d, fill)}</>;
