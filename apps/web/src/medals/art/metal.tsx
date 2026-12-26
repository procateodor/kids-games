import type { ReactNode } from 'react';
import { GOLD, GOLD_D, GREEN, GREEN_D, W, p } from '@/album/art/draw';

/*
 * What a medal is made of (D-270): five bodies on a 64 x 64 box about (32, 31), flat as everything here is (two or three
 * tones, a darker lip below, no gradients). Each has an outline and a lightness of its own, so how far a medal has come is
 * read by shape as well as by colour: a wreath of leaves, a round slice of a trunk with a leaf still on it, a silver star
 * of eight, a gold sun, a cut crystal.
 */
const CX = 32, CY = 31;
const n = (v: number) => Math.round(v * 100) / 100;
/** The point `r` out from the middle, `a` degrees round from the top. */
const at = (r: number, a: number) => { const t = ((a - 90) * Math.PI) / 180; return `${n(CX + r * Math.cos(t))} ${n(CY + r * Math.sin(t))}`; };
const each = (count: number, f: (a: number, i: number) => string) => Array.from({ length: count }, (_, i) => f((360 / count) * i, i)).join('');
const poly = (count: number, r: number, turn = 0) => `M${Array.from({ length: count }, (_, i) => at(r, turn + (360 / count) * i)).join('L')}Z`;
/** Points `R` out, the valleys between them `r` out. */
const burst = (count: number, R: number, r: number, turn = 0) => `M${Array.from({ length: count * 2 }, (_, i) => at(i % 2 ? r : R, turn + (180 / count) * i)).join('L')}Z`;
/** Leaves round the middle, their tips `R` out. */
const leaves = (count: number, R: number, turn: number, w = 17) => each(count, (a) => `M${at(13, a + turn)}Q${at(R * 0.8, a + turn - w)} ${at(R, a + turn)}Q${at(R * 0.8, a + turn + w)} ${at(13, a + turn)}Z`);
const ring = (r: number, fill: string, cy = CY) => <circle cx={CX} cy={cy} r={r} fill={fill} />;
const line = (r: number, stroke: string, w: number) => <circle cx={CX} cy={CY} r={r} fill="none" stroke={stroke} strokeWidth={w} />;
/** The body with round corners: a stroke of its own colour. */
const soft = (d: string, fill: string, w: number, down = 0) => <path d={d} fill={fill} stroke={fill} strokeWidth={w} strokeLinejoin="round" transform={down ? `translate(0 ${down})` : undefined} />;
const dots = (count: number, r: number, size: number, fill: string, turn = 0) => p(each(count, (a) => { const [x, y] = at(r, a + turn).split(' ').map(Number) as [number, number]; return `M${n(x - size)} ${y}a${size} ${size} 0 1 0 ${size * 2} 0a${size} ${size} 0 1 0-${size * 2} 0Z`; }), fill);
export const SPARK = 'M0-7Q.9-.9 7 0 .9.9 0 7-.9.9-7 0-.9-.9 0-7Z';
const spark = (x: number, y: number, k: number, fill: string) => <path d={SPARK} fill={fill} transform={`translate(${x} ${y}) scale(${k})`} />;

export type Made = 'leaf' | 'wood' | 'silver' | 'gold' | 'crystal';

interface Body {
  /** The outline, for the empty place and for the light over it. */
  shape: string;
  /** The rounding stroke of the outline. */
  round: number;
  /** The rim and the face under the emblem; `fine` is left out of the small forms. */
  draw(fine: boolean): ReactNode;
  /** Every body as large as the others and standing at the same height: its ink 59 of the 64 high, its middle in the middle. */
  fit: string;
  /** The rim's deeper tone: the line of the medal to come. */
  deep: string;
}

const LEAVES = leaves(7, 30, 0, 27), UNDER = leaves(7, 26.5, 180 / 7, 22);
const BARK = `M${Array.from({ length: 60 }, (_, i) => { const a = (Math.PI / 30) * i; return at(28.2 + 0.6 * Math.sin(3 * a + 1) + 0.5 * Math.sin(7 * a), i * 6); }).join('L')}Z`;
const EIGHT = `${poly(4, 28.4, 0)}${poly(4, 28.4, 45)}`, SUN = burst(14, 29, 23.6), CUT = poly(10, 28.6, 18);

export const BODY: Readonly<Record<Made, Body>> = {
  leaf: {
    shape: `${LEAVES}${UNDER}`, round: 1.6, fit: 'translate(1.18 2.39) scale(0.963)', deep: '#4c9c34',
    draw: (fine) => <>
      {soft(UNDER, '#2f7f31', 1.6, 2.6)}{soft(LEAVES, '#2f7f31', 1.6, 2.6)}
      {soft(UNDER, '#4c9c34', 1.6)}{soft(LEAVES, '#7ccb4a', 1.6)}
      {fine && <path d={each(7, (a) => `M${at(20, a)}L${at(26, a)}`)} stroke="#4c9c34" strokeWidth="1.5" strokeLinecap="round" />}
      {ring(21.4, '#4c9c34')}{ring(20, '#f1fbdd')}
    </>,
  },
  wood: {
    shape: BARK, round: 1.6, fit: 'translate(1.56 3.14) scale(0.931)', deep: '#96602f',
    draw: (fine) => <>
      {soft(BARK, '#5b381a', 1.6, 2.8)}{soft(BARK, '#8f5d35', 1.6)}
      {fine && <path d={each(9, (a, i) => `M${at(27.6, a + 6)}L${at(26.2, a + 13 + (i % 3) * 3)}`)} stroke="#65401f" strokeWidth="1.7" strokeLinecap="round" />}
      {ring(24.6, '#d29a5e')}{ring(22.4, '#f0cd97')}{ring(20.4, '#fbe7c3')}
      {fine && <>{line(16.2, '#f1d5a4', 1.3)}{line(10.6, '#f1d5a4', 1.3)}<path d={`M${at(25.4, 226)}L${at(20.6, 229)}L${at(25.4, 232)}Z`} fill="#8f5d35" /></>}
      {/* a leaf still on it */}
      <g transform="translate(48.500 11.500) rotate(-8)"><path d="M0 0C1-8 8-11.500 16-10 14.600-2 8.600 2.600 0 0Z" fill={GREEN_D} transform="translate(0 1.600)" /><path d="M0 0C1-8 8-11.500 16-10 14.600-2 8.600 2.600 0 0Z" fill={GREEN} />{fine && <path d="M2.500-1.200 11-7.200" stroke={GREEN_D} strokeWidth="1.400" strokeLinecap="round" />}</g>
    </>,
  },
  silver: {
    shape: EIGHT, round: 4, fit: 'translate(2.37 1.95) scale(0.926)', deep: '#9fb0c0',
    draw: (fine) => <>
      {soft(EIGHT, '#76889a', 4, 2.8)}{soft(EIGHT, '#bccad7', 4)}
      {soft(poly(4, 28.4, 0), '#dfe8f0', 4)}
      {ring(22.8, '#93a5b7')}{fine && dots(8, 26.4, 1.25, '#7f92a5', 0)}
      {ring(21, '#e6eff7')}
    </>,
  },
  gold: {
    shape: SUN, round: 3.4, fit: 'translate(2.62 2.21) scale(0.918)', deep: '#e29a00',
    draw: (fine) => <>
      {soft(SUN, '#b87200', 3.4, 2.8)}{soft(SUN, '#ffc928', 3.4)}
      {ring(23.4, '#e29a00')}{fine && dots(14, 25.6, 1, '#fff0b0', 0)}
      {ring(21.2, '#fff6d6')}
    </>,
  },
  crystal: {
    shape: CUT, round: 3, fit: 'translate(1.3 0.96) scale(0.967)', deep: '#5b7cf0',
    draw: (fine) => <>
      {soft(CUT, '#3f4bb0', 3, 2.8)}{soft(CUT, '#6d7fe8', 3)}
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${at(28.6, 18 + i * 36)}L${at(28.6, 54 + i * 36)}L${at(21, 36 + i * 36)}Z`} fill={['#a5ecff', '#8f9bff', '#6cc4ff', '#8a7bf0', '#6cc4ff', '#8f9bff', '#7fdcff', '#c3a8ff', '#a5ecff', '#eab8ff'][i]} />)}
      {ring(22.8, GOLD_D)}{ring(21.6, GOLD)}{ring(20, '#f6f3ff')}
      {fine && <path d={each(10, (a) => `M${at(22.8, a)}L${at(28.6, a + 18)}`)} stroke={W} strokeOpacity=".55" strokeWidth=".9" />}
      {spark(54, 9.500, 1.15, W)}{spark(54, 9.500, 0.8, GOLD)}{fine && <>{spark(8, 47, 0.95, W)}{spark(8, 47, 0.62, '#8fdcff')}</>}
    </>,
  },
};
