/** A palette token as a paint (`c('pink-500')` → `var(--color-pink-500)`); the characters keep their colours in dark mode. */
export const c = (token: string) => `var(--color-${token})`;

/** Eyes, noses, mouths: a warm near-black (a grey would read as dull). */
export const INK = '#1d1a22';
export const WHITE = c('white');

/** Character-only colours the palette has no ramp for: Țup's sand fur, lightest to deepest. */
export const FUR_LIGHT = 'var(--color-fur-100)';
export const FUR = 'var(--color-fur-300)';
export const FUR_SHADE = 'var(--color-fur-500)';

/** A four-point sparkle centred on 0,0. */
export const SPARKLE_PATH = 'M0 -6 C1 -1.2 1.2 -1 6 0 C1.2 1 1 1.2 0 6 C-1 1.2 -1.2 1 -6 0 C-1.2 -1 -1 -1.2 0 -6 Z';
