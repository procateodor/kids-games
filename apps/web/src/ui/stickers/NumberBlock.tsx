import { ellipse, Ground, HI, Part, painted, rrect } from './paint';

/**
 * Sticker motif `number-block`: the balance game's number block as a toy cube seen from a corner (R3 art: three pips in
 * a row read as a chat's „typing…”). Its front shows the numeral 3, its shaded side the three pips of a die, the top
 * catches the light.
 */
export const NumberBlock = painted(() => (
  <g>
    <Ground cy={85} rx={32} ry={5} />
    <Part d="M22 35 L38.5 21.5 H78 Q81.5 21.5 79 24.5 L66 35 Z" fill="var(--sun-100)" />
    <Part d="M66 35 L79 24.5 Q81.5 22.5 81.5 26.5 V66 Q81.5 69.5 79 71.5 L66 83 Z" fill="var(--sun-600)" />
    <Part d={rrect(20, 35, 46, 48, 6)} fill="var(--sun-400)" />
    <path d="M26.5 40.5 H59" stroke={HI} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    <path d="M24 47 V73" stroke={HI} strokeWidth="2.4" strokeLinecap="round" opacity="0.35" />
    <text x="43" y="72" textAnchor="middle" fontSize="37" fontWeight="800" fill="var(--ink-900)" fontFamily="var(--font-display)">3</text>
    <path d={`${ellipse(69.5, 69, 2.5, 3.5)}${ellipse(73.5, 53.5, 2.5, 3.5)}${ellipse(77.5, 38, 2.5, 3.5)}`} fill="var(--ink-900)" opacity="0.8" />
  </g>
));
