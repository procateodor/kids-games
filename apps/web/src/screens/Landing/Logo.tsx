import { useTranslation } from 'react-i18next';
import { cn } from '@poiana/ui';

/*
 * The mark (original art; a leaf on its own since D-138, in the icons' recipe): an almond blade on the diagonal, its tip
 * up and to the right, with a darker lip below, two flat halves (the lighter one above the midrib), a pale midrib and a
 * short stem. Drawn on a 64 grid; the view box is cut to the drawing (D-140), so the element's box is the leaf's own
 * and it can be set against the word by the font's measures. The masters of the favicon and of the app's icons
 * (src/design/brand) carry the same shapes.
 */
const BLADE = 'M14 48C12 27 27 12 50 12 50 35 35 50 14 48Z';
const HALF = 'M14 48C12 27 27 12 50 12Z';

/** The leaf: it follows the brand theme, like every key. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="4 9.5 50 50" aria-hidden className={cn('block shrink-0 overflow-visible', className)}>
      <path d="M8.5 55.5 17 47" fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-brand-700" />
      <g strokeWidth="4" strokeLinejoin="round">
        <path d={BLADE} transform="translate(0 3.4)" className="fill-brand-700 stroke-brand-700" />
        <path d={BLADE} className="fill-brand-500 stroke-brand-500" />
        <path d={HALF} className="fill-brand-300 stroke-brand-300" />
      </g>
      <path d="M19 43.5 41.5 21" fill="none" strokeWidth="3.4" strokeLinecap="round" className="stroke-brand-100" />
    </svg>
  );
}

/**
 * The logo (D-127; D-138; D-140): the leaf and „Poiana” in the heading font, heavy, in the brand's deep green (its light
 * green on the night page). The word in the leaf's own green with a lip was tried and taken back (D-141).
 * The leaf stands on the word's baseline and is moved down by half of what it is taller than a capital, so its middle
 * is the capitals' middle (Nunito's capitals are 0.705 em tall), whatever the line's height.
 * `compact`: on a phone only the leaf shows (the name stays for screen readers), so the bar's controls fit; with no
 * word to stand by, it keeps the middle of its own box, and so of the row it is in.
 */
export function Logo({ className, leafClassName, compact = false }: { className?: string; leafClassName?: string; compact?: boolean }) {
  const { t } = useTranslation('common');
  return (
    // baseline-aligned: beside other text (the bar's links) the words share one baseline
    <span className={cn('inline-flex shrink-0 items-baseline gap-[0.3em] text-2xl font-black tracking-tight text-brand-600 dark:text-brand-300', compact && 'max-sm:items-center', className)}>
      <LogoMark className={cn('size-[1.15em] translate-y-[0.24em]', compact && 'max-sm:translate-y-0', leafClassName)} />
      <span className={cn('font-heading', compact && 'max-sm:sr-only')}>{t('app.name')}</span>
    </span>
  );
}
