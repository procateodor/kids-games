/**
 * The colours of the pills in a game's bar (the combo, the callouts, what a run earned): every pair of ground and
 * label holds WCAG AA in every brand theme, light and dark (D-204; `pills.test.ts` reads the theme files). Bright
 * grounds carry a dark brown label, dark grounds a white one.
 */
export const PILL = {
  gold: 'bg-gold-500 text-[#3a1a05]',
  orange: 'bg-orange-500 text-[#3a1a05]',
  red: 'bg-red-700 text-white',
  green: 'bg-green-800 text-white',
  blue: 'bg-blue-800 text-white',
  purple: 'bg-purple-700 text-white',
} as const;

/**
 * How a pill of the band comes and goes: it pops in on a spring and is gone in one short fade. (Out on the same spring it
 * swung past nothing and back: a pill that had gone showed again for a moment, faintly.) One that moves up for another
 * goes straight to its place: on the spring it swung 30 px past it, cut in two at the band's edge.
 */
export const PILL_IN = (stiffness: number, damping: number) => ({ type: 'spring', stiffness, damping, opacity: { duration: 0.12 }, layout: { duration: 0.2, ease: 'easeOut' } }) as const;
/** By when (s) those that move up for a new one before them are as good as out of its way. */
export const MOVE_UP = 0.14;
export const PILL_OUT = { duration: 0.14, ease: 'easeOut' } as const;
