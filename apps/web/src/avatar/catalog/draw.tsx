import type { ReactNode } from 'react';
import type { Locale } from '@poiana/shared';
import type { Look, Need, Piece } from '../types';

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
export type Item<T> = Piece & T;
/** `piece(id, Romanian, English, drawing)`: free from the first minute unless the drawing says what it needs. */
export const piece = <T extends object>(id: string, ro: string, en: string, art: T & { need?: Need; tinted?: true }): Item<T> => (
  { id, name: { ro, en } satisfies Record<Locale, string>, ...art }
);
