import type { ReactNode } from 'react';

/** A palette token as a paint (`c('pink-500')` → `var(--color-pink-500)`); the characters keep their colours in dark mode. */
export const c = (token: string) => `var(--color-${token})`;

/** Eyes, mouths, frames: a warm near-black, so eyes read as glossy beads (a grey would read as dull). */
export const INK = '#1d1a22';
export const WHITE = c('white');

/**
 * Character-only colours the palette has no ramp for (cream fur). Listed in the report as candidate tokens
 * (`--color-fur-100`, `--color-fur-300`).
 */
export const FUR = 'var(--color-fur-100)';
export const FUR_SHADE = 'var(--color-fur-300)';

/**
 * The flat depth of every character (D-128): the same shape twice, the darker shade nudged `lip` units down and the
 * face on top, so a crescent of flat shade shows along the bottom. No gradients, no outlines, no texture.
 */
export function lipped(shape: (fill: string) => ReactNode, fill: string, shade: string, lip = 3): ReactNode {
  return (
    <>
      <g data-lip="" transform={`translate(0 ${lip})`}>{shape(shade)}</g>
      {shape(fill)}
    </>
  );
}


/** A four-point sparkle centred on 0,0. */
export const SPARKLE_PATH = 'M0 -6 C1 -1.2 1.2 -1 6 0 C1.2 1 1 1.2 0 6 C-1 1.2 -1.2 1 -6 0 C-1.2 -1 -1 -1.2 0 -6 Z';
