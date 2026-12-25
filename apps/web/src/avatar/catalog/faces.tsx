import type { ReactNode } from 'react';
import { Pupils, type Expression, type Mouth, type Pt } from '@poiana/ui';
import { INK, WHITE, both, e, l, o, p, piece, type Art, type Item } from './draw';

/*
 * Eyes and mouths. Each knows the rig's own expressions, so a character blinks, winks, beams and sleeps with any of
 * them: an eye is drawn open (or `big`, `wide`), as a happy arc, or shut.
 */

export type EyeState = 'open' | 'big' | 'wide' | 'sad' | 'arc' | 'shut';
export const EYE_AT: readonly [Pt, Pt] = [[49, 57], [71, 57]];
const STATES: Record<Expression, readonly [EyeState, EyeState]> = {
  happy: ['open', 'open'], excited: ['big', 'big'], wink: ['open', 'arc'], surprised: ['wide', 'wide'], sad: ['sad', 'sad'], sleepy: ['shut', 'shut'],
};
/** How much an open eye grows with what the face says. */
const GROW: Record<EyeState, number> = { open: 1, big: 1.200, wide: 1.150, sad: 0.950, arc: 1, shut: 1 };

export interface EyeArt {
  /** The part that looks about (a pupil), drawn at 0, 0 for the right eye; the left one is its mirror. */
  dot: ReactNode;
  /** What stays still behind it (the white of the eye). */
  white?: ReactNode;
  /** Over it, shut or open: lashes. */
  lash?: ReactNode;
  /** The line of a shut or a smiling eye. */
  line?: string;
}

const arc = (up: boolean, stroke: string) => l(up ? 'M-4.300 1.300Q0-4.500 4.300 1.300' : 'M-4.300-.500Q0 3.800 4.300-.500', stroke, 2.300);

export const EYES: readonly Item<EyeArt>[] = [
  piece('dots', 'Puncte', 'Dots', { dot: e(0, 0, 3.200, 4, INK) }),
  piece('round', 'Rotunzi', 'Round', { white: o(0, 0, 6.800, WHITE), dot: o(0.300, 0.300, 3.600, INK) }),
  piece('lashes', 'Cu gene', 'Lashes', { dot: e(0, 0, 3.300, 4.100, INK), lash: l('M2.600-2.600l3.200-2M3.400-.500l3.800-.700', INK, 1.700) }),
];

export function EyesOf({ art, expression, look, live, at = EYE_AT }: { art: EyeArt; expression: Expression; look: Pt; live: boolean; at?: readonly [Pt, Pt] }) {
  const states = STATES[expression];
  return (
    <g data-piece="eyes">
      {at.map(([x, y], i) => {
        const s = states[i]!;
        const shut = s === 'arc' || s === 'shut';
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${i ? 1 : -1} 1)`}>
            {shut ? arc(s === 'arc', art.line ?? INK) : (
              <g transform={`scale(${GROW[s]})`}>
                {art.white}
                <g transform={i ? undefined : 'scale(-1 1)'}><Pupils look={look} glance={live}><g transform={i ? undefined : 'scale(-1 1)'}>{art.dot}</g></Pupils></g>
              </g>
            )}
            {art.lash}
            {s === 'sad' && l('M-4-7.500 3.400-9.600', INK, 2)}
            {s === 'wide' && l('M-3.600-9Q0-12 3.600-9', INK, 2)}
          </g>
        );
      })}
    </g>
  );
}

export type MouthState = 'smile' | 'grin' | 'o' | 'frown' | 'snore' | 'hmm' | 'open';
const MOUTH_STATES: Record<Expression, MouthState> = { happy: 'smile', excited: 'grin', wink: 'smile', surprised: 'o', sad: 'frown', sleepy: 'snore' };
export const mouthState = (expression: Expression, mouth?: Mouth): MouthState => (
  expression === 'sleepy' ? 'snore' : mouth === 'talk' ? 'open' : mouth === 'hmm' ? 'hmm' : MOUTH_STATES[expression]
);

export interface MouthArt {
  /** The mouth at rest and when it beams, about 0, 0; the rest (asleep, pondering, surprised) every mouth shares. */
  smile: ReactNode;
  grin?: ReactNode;
  /** Always there, whatever the mouth does (a moustache, a straw of hay). */
  extra?: ReactNode;
}

const GRIN = p('M-5.400-1.500h10.800q.900 0 .800 1C5.700 4.600 3 6.300 0 6.300S-5.700 4.600-6.200-.500q-.100-1 .800-1Z', INK);
const SHARED: Partial<Record<MouthState, ReactNode>> = {
  o: e(0, 1, 2, 2.700, INK), frown: l('M-3 2.200Q0-1.200 3 2.200', INK, 2.200), snore: e(0, 1, 1.400, 1.100, INK), hmm: l('M-2.800 1.400Q0-.300 3.200-1.200', INK, 2.200), open: e(0, 1.200, 3, 2.800, INK),
};

export const MOUTHS: readonly Item<MouthArt>[] = [
  piece('smile', 'Zâmbet', 'Smile', { smile: l('M-4 0Q0 4.800 4 0', INK, 2.200) }),
  piece('teeth', 'Cu dințișori', 'Toothy', { smile: <>{GRIN}{p('M-3.800-1.500h7.600v1.700q0 .900-.900.900h-5.800q-.900 0-.900-.900Z', WHITE)}</>, grin: <>{GRIN}{p('M-4.400-1.500h8.800v2q0 .900-.900.900h-7q-.900 0-.900-.900Z', WHITE)}</> }),
  piece('gap', 'Cu un dinte lipsă', 'Missing tooth', { smile: <>{GRIN}{p('M-4-1.500h3v2.600h-2.200q-.800 0-.800-.800ZM1.600-1.500H4.200V.300q0 .800-.800.800H1.600Z', WHITE)}</> }),
];

export function MouthOf({ art, expression, mouth }: { art: MouthArt; expression: Expression; mouth?: Mouth }) {
  const s = mouthState(expression, mouth);
  return <g data-piece="mouth"><g transform="translate(60 68)">{s === 'smile' ? art.smile : s === 'grin' ? (art.grin ?? GRIN) : SHARED[s]}{art.extra}</g></g>;
}

/** Freckles, stripes, face paint: drawn on the head, under the eyes. */
export const MARKS: readonly Item<{ art: Art }>[] = [
  piece('freckles', 'Pistrui', 'Freckles', { art: ({ body }) => both(<>{o(41, 64, 1.200, body.d)}{o(45, 66, 1.200, body.d)}{o(41.500, 68, 1.200, body.d)}</>) }),
  piece('stripes', 'Dungi', 'Stripes', { art: ({ body }) => <>{both(l('M35.500 52h6M34.500 58.500h7M36 65h6', body.d, 3))}{l('M60 32v7M52 32.500l1.500 5M68 32.500l-1.500 5', body.d, 3)}</> }),
  piece('heart', 'Inimioară', 'Heart', { art: () => p('M78 68.500c-2.600-1.900-4.700-3.500-4.700-5.700 0-1.500 1.100-2.500 2.400-2.500 1 0 1.900.500 2.300 1.500.400-1 1.300-1.500 2.300-1.500 1.300 0 2.400 1 2.400 2.500 0 2.200-2.100 3.800-4.700 5.700Z', '#ff5c7c') }),
];
