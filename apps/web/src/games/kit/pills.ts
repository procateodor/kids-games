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
