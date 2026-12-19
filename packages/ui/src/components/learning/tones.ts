/**
 * Shared vocabulary of the learning components (D-125): the five reward tones, the class maps that paint them (full
 * literal class names, so Tailwind sees them), the answer-state paints of tiles and cards, Motion springs and a seeded
 * random for decorative scatter (never `Math.random` during render).
 */
import type { Transition } from 'motion/react';

/** The tones: brand (the theme's own colour, the default for progress and paths), green (correct), blue info, gold rewards, purple specials, orange streaks. */
export type Tone = 'brand' | 'green' | 'blue' | 'gold' | 'purple' | 'streak';

/** Solid fills (bars, dots). */
export const TONE_FILL: Record<Tone, string> = {
  brand: 'bg-brand-500',
  green: 'bg-green-500',
  blue: 'bg-blue-500',
  gold: 'bg-gold-500',
  purple: 'bg-purple-500',
  streak: 'bg-orange-500',
};
/** SVG strokes (rings). */
export const TONE_STROKE: Record<Tone, string> = {
  brand: 'stroke-brand-500',
  green: 'stroke-green-500',
  blue: 'stroke-blue-500',
  gold: 'stroke-gold-500',
  purple: 'stroke-purple-500',
  streak: 'stroke-orange-500',
};
/** The current level's ring track: a light shade of the level's colour (its arc of progress in the full colour on top). */
export const TONE_TRACK: Record<Tone, string> = {
  brand: 'stroke-brand-300 dark:stroke-brand-700',
  green: 'stroke-green-300 dark:stroke-green-700',
  blue: 'stroke-blue-300 dark:stroke-blue-700',
  gold: 'stroke-gold-200 dark:stroke-gold-700',
  purple: 'stroke-purple-300 dark:stroke-purple-700',
  streak: 'stroke-orange-300 dark:stroke-orange-700',
};
/** Text in the tone on a card (AA for large bold text in both themes: the 600 step on light, the 500 step on dark). */
export const TONE_TEXT: Record<Tone, string> = {
  brand: 'text-brand-600 dark:text-brand-500',
  green: 'text-green-600 dark:text-green-500',
  blue: 'text-blue-600 dark:text-blue-500',
  gold: 'text-gold-600 dark:text-gold-500',
  purple: 'text-purple-600 dark:text-purple-500',
  streak: 'text-orange-600 dark:text-orange-500',
};
/**
 * A coloured surface in the keys' own face (the 500 step, its 600 edge) with white text: the unit's pinned header, so it
 * matches the level keys under it (product owner, D-128). Its white text is below WCAG AA there, as on the keys (D-127);
 * `data-bright-surface` marks it for the e2e contrast check.
 */
export const TONE_KEY_SURFACE: Record<Tone, string> = {
  brand: 'bg-brand-500 text-white shadow-[0_4px_0_var(--color-brand-600)]',
  green: 'bg-green-500 text-white shadow-[0_4px_0_var(--color-green-600)]',
  blue: 'bg-blue-500 text-white shadow-[0_4px_0_var(--color-blue-600)]',
  gold: 'bg-gold-500 text-gold-800 shadow-[0_4px_0_var(--color-gold-600)]',
  purple: 'bg-purple-500 text-white shadow-[0_4px_0_var(--color-purple-600)]',
  streak: 'bg-orange-500 text-white shadow-[0_4px_0_var(--color-orange-600)]',
};
/** The press paints (`pressable` faces) per tone. */
export const TONE_FACE: Record<Tone, string> = {
  brand: 'face-primary',
  green: 'face-success',
  blue: 'face-secondary',
  gold: 'face-gold',
  purple: 'face-super',
  streak: 'face-streak',
};
/** A coloured surface with white text on it (banners, popovers): the 600 step, so large white text keeps 3:1. */
export const TONE_SURFACE: Record<Tone, string> = {
  brand: 'bg-brand-600 text-white shadow-[0_4px_0_var(--color-brand-700)]',
  green: 'bg-green-600 text-white shadow-[0_4px_0_var(--color-green-700)]',
  blue: 'bg-blue-600 text-white shadow-[0_4px_0_var(--color-blue-700)]',
  gold: 'bg-gold-500 text-gold-800 shadow-[0_4px_0_var(--color-gold-600)]',
  purple: 'bg-purple-600 text-white shadow-[0_4px_0_var(--color-purple-700)]',
  streak: 'bg-orange-600 text-white shadow-[0_4px_0_color-mix(in_oklab,var(--color-orange-600),black_22%)]',
};
/** A white key on a coloured surface: white face, the tone's deep step as label. */
export const TONE_ON_WHITE_KEY: Record<Tone, string> = {
  brand: '[--face:var(--color-white)] [--face-hover:var(--color-brand-50)] [--edge:var(--color-brand-700)] [--label:var(--color-brand-800)]',
  green: '[--face:var(--color-white)] [--face-hover:var(--color-green-50)] [--edge:var(--color-green-700)] [--label:var(--color-green-800)]',
  blue: '[--face:var(--color-white)] [--face-hover:var(--color-blue-50)] [--edge:var(--color-blue-700)] [--label:var(--color-blue-800)]',
  gold: '[--face:var(--color-white)] [--face-hover:var(--color-orange-50)] [--edge:var(--color-gold-600)] [--label:var(--color-gold-700)]',
  purple: '[--face:var(--color-white)] [--face-hover:var(--color-purple-50)] [--edge:var(--color-purple-700)] [--label:var(--color-purple-700)]',
  streak: '[--face:var(--color-white)] [--face-hover:var(--color-orange-50)] [--edge:color-mix(in_oklab,var(--color-orange-600),black_22%)] [--label:var(--color-gold-700)]',
};

/** How an answer piece (a word tile, a choice card) looks. */
export type AnswerPaint = 'idle' | 'selected' | 'correct' | 'not-yet';
/** The press paint per answer state; the border follows `--edge`, so every state is a full set (no face-* mixing). */
export const ANSWER_PAINT: Record<AnswerPaint, string> = {
  idle: 'face-quiet',
  selected: '[--face:var(--info-soft)] [--face-hover:var(--info-soft)] [--edge:var(--color-blue-300)] [--label:var(--info-text)]',
  correct: '[--face:var(--success-soft)] [--face-hover:var(--success-soft)] [--edge:var(--color-green-300)] [--label:var(--success-text)]',
  'not-yet': '[--face:var(--danger-soft)] [--face-hover:var(--danger-soft)] [--edge:var(--color-red-200)] [--label:var(--danger-text)]',
};

/** Motion springs: `soft` for fills, `snappy` for moves, `pop` for rewards. */
export const SPRING_SOFT: Transition = { type: 'spring', stiffness: 170, damping: 24, mass: 1 };
export const SPRING_SNAPPY: Transition = { type: 'spring', stiffness: 520, damping: 36 };
export const SPRING_POP: Transition = { type: 'spring', stiffness: 520, damping: 17 };
export const INSTANT: Transition = { duration: 0 };

/** A small deterministic random (mulberry32): the same seed scatters the same confetti. */
export function seeded(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
