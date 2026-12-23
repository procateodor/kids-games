import { cn } from '@poiana/ui';
import type { Locale } from '../../kit/types';
import { cheersBest } from '../engine/data';
import { FAMILY_NAMES } from '../engine/names';
import type { Family } from '../engine/types';

export const FAM_FILL = ['fill-green-500', 'fill-blue-500', 'fill-orange-500', 'fill-purple-500'] as const;
export const FAM_TEXT = ['text-green-800 dark:text-green-500', 'text-blue-700 dark:text-blue-300', 'text-orange-800 dark:text-orange-500', 'text-purple-700 dark:text-purple-500'] as const;

/** A family's glyph in white, about (0, 0) in a disc of radius 10: a flower (meadow), a drop (pond), a fir (forest), a star (sky). */
const GLYPH = [
  <g key="0"><circle cx="0" cy="-3.6" r="2.6" /><circle cx="3.4" cy="-1.1" r="2.6" /><circle cx="2.1" cy="2.9" r="2.6" /><circle cx="-2.1" cy="2.9" r="2.6" /><circle cx="-3.4" cy="-1.1" r="2.6" /></g>,
  <path key="1" d="M0-6.2C6.4 1 3.8 5.6 0 5.6S-6.4 1 0-6.2Z" />,
  <path key="2" d="M0-6.4 5.4 3H1.3v2.8h-2.6V3h-4.1Z" />,
  <path key="3" d="m0-6.4 1.9 4 4.4.5-3.2 3 .8 4.3L0 3.3l-3.9 2.1.8-4.3-3.2-3 4.4-.5Z" />,
] as const;

/** A family's sign: a disc of its colour with its glyph (the same as over the heads on the field). Decoration: the name stands in words wherever it matters. */
export function FamSign({ fam, className }: { fam: Family; className?: string }) {
  return (
    <svg viewBox="-10 -10 20 20" aria-hidden className={cn('pointer-events-none block shrink-0', className)}>
      <circle r="10" className={FAM_FILL[fam]} />
      <g fill="#fff">{GLYPH[fam]}</g>
    </svg>
  );
}

const AT = [[0, -21], [21, 0], [0, 21], [-21, 0]] as const;
/**
 * The little wheel of the four families (D-197), shown wherever a team is chosen: each cheers the next one round the
 * circle a quarter better. The whole of it is said in words to a screen reader.
 */
export function FamilyWheel({ locale, title, cheers, className }: { locale: Locale; title: string; cheers: (a: string, b: string) => string; className?: string }) {
  const label = `${title}: ${([0, 1, 2, 3] as Family[]).map((f) => cheers(FAMILY_NAMES[f]![locale], FAMILY_NAMES[cheersBest(f)]![locale])).join('; ')}.`;
  return (
    <svg viewBox="-32 -32 64 64" role="img" aria-label={label} data-wheel className={cn('block shrink-0', className)}>
      {AT.map(([x, y], i) => (
        <g key={i}>
          {/* the arrow to the next family round the circle */}
          <g transform={`rotate(${i * 90 + 45})`} className="fill-none stroke-muted-foreground" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-4.5-23.5h7M-0.5-27l3.5 3.5-3.5 3.5" />
          </g>
          <g transform={`translate(${x} ${y})`}>
            <circle r="10" className={FAM_FILL[i as Family]} />
            <g fill="#fff" transform="scale(0.92)">{GLYPH[i as Family]}</g>
          </g>
        </g>
      ))}
    </svg>
  );
}
