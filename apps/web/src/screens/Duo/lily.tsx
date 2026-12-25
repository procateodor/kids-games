import type { CSSProperties } from 'react';
import type { Side } from './match';

/*
 * A player's colours and the water lily, which every picture of „În doi” is made of. In a file of its own: the cards that
 * lead to it stand on other pages, and take only this along.
 */

export const c = (name: string) => `var(--color-${name})`;

/** The two players' colours, told apart by the colour-blind too: the left one is always blue, the right one orange. */
export const INK: Readonly<Record<Side, { face: string; edge: string; light: string; pale: string }>> = {
  left: { face: c('blue-500'), edge: c('blue-700'), light: c('blue-300'), pale: c('blue-100') },
  right: { face: c('orange-500'), edge: c('orange-700'), light: c('orange-300'), pale: c('orange-50') },
};
/** The same as classes, for what is made of boxes. */
export const SIDE: Readonly<Record<Side, { edge: string; soft: string; text: string }>> = {
  left: { edge: 'border-blue-500', soft: 'bg-info-soft', text: 'text-info-text' },
  right: { edge: 'border-orange-500', soft: 'bg-warning-soft', text: 'text-warning-text' },
};
/** ... and as the paint of a key (`pressable`). */
export const KEY_PAINT = {
  left: { '--face': c('blue-500'), '--face-hover': c('blue-400'), '--edge': c('blue-700'), '--label': '#ffffff' },
  right: { '--face': c('orange-500'), '--face-hover': '#ffa51f', '--edge': c('orange-700'), '--label': '#ffffff' },
} as Readonly<Record<Side, CSSProperties>>;

/** A water lily's leaf, 100 wide and 50 tall about its middle, with the notch it has. */
export const LeafPart = () => (
  <>
    <path d="M0 5 L30.9 -13.1 A48 21 0 1 0 43.5 -3.9 Z" fill="var(--leaf-edge)" />
    <path d="M0 0 L30.9 -16.1 A48 21 0 1 0 43.5 -8.9 Z" fill="var(--leaf)" />
    <path d="M-4 0 L-36 -6 M-4 1 L-26 11 M-2 2 L6 15" stroke="var(--leaf-edge)" strokeWidth="2.4" strokeLinecap="round" opacity=".55" />
  </>
);

/** Petals about the flower's heart: how far each leans, outer ones first. */
const OUTER = [-74, -46, 46, 74];
const INNER = [-24, 24, 0];
/** An open water lily, about 60 wide, its heart at 0, 0. `ink`: the colour of whoever opened it, or white for a friend's. */
export const LilyPart = ({ face, light, edge }: { face: string; light: string; edge: string }) => (
  <>
    <ellipse cy="5" rx="24" ry="7" fill={edge} opacity=".28" />
    {OUTER.map((a) => <path key={a} d="M0 4 C-11 -4 -9 -21 0 -30 C9 -21 11 -4 0 4 Z" transform={`rotate(${a})`} fill={face} />)}
    {INNER.map((a) => <path key={a} d="M0 5 C-10 -3 -8 -18 0 -27 C8 -18 10 -3 0 5 Z" transform={`rotate(${a})`} fill={a ? light : face} />)}
    <path d="M0 5 C-8 0 -7 -11 0 -18 C7 -11 8 0 0 5 Z" fill={light} />
    <ellipse cy="1" rx="8" ry="5" fill={c('gold-500')} />
    <circle cx="-3" cy="0" r="1.4" fill={c('gold-600')} /><circle cx="2" cy="2" r="1.4" fill={c('gold-600')} /><circle cx="3.4" cy="-1.4" r="1.4" fill={c('gold-600')} />
  </>
);
/** The lily a friend brings, white with a breath of pink. */
export const WHITE_LILY = { face: '#ffffff', light: c('pink-50'), edge: c('pink-600') };

/** A crown of the pond's own flowers, for the rig's head: about 52 wide, its middle at 0, 0. */
export const CrownPart = () => (
  <g>
    <path d="M-25 1 C-14 9 14 9 25 1" fill="none" stroke={c('green-600')} strokeWidth="5" strokeLinecap="round" />
    {([[-23, -0.5, 0.17, 'pink-500'], [-12.500, 4, 0.2, 'gold-500'], [12.500, 4, 0.2, 'purple-500'], [23, -0.5, 0.17, 'blue-300']] as const).map(([x, y, s, tint]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy={-22 * s} rx={15 * s} ry={20 * s} transform={`rotate(${a})`} fill={c(tint)} />)}
        <circle r={13 * s} fill={tint === 'gold-500' ? c('orange-500') : c('gold-500')} />
      </g>
    ))}
    <g transform="translate(0 5.500) scale(.4)"><LilyPart {...WHITE_LILY} /></g>
  </g>
);
