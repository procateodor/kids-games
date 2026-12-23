/**
 * The place a run is drawn in (D-205): a game whose path goes somewhere („Prin oraș”, „Peștera”, „Furtuna”) shows it, one
 * place per unit. A level's id says its unit (`u2-3`); an endless run has the place that goes with its difficulty, so a
 * place never changes under a child who is playing.
 */
export type Place = 1 | 2 | 3;

export function placeOf(run: { levelId?: string; difficulty?: string }): Place {
  const unit = /^u(\d+)-/.exec(run.levelId ?? '')?.[1];
  if (unit) return Math.min(3, Math.max(1, Number(unit))) as Place;
  return run.difficulty === 'turbo' ? 3 : run.difficulty === 'classic' ? 2 : 1;
}

/** A palette whose backdrop has its own light in each place: `places` holds what each changes (nothing in the first). */
export interface PlacedPalette<P> { places: readonly [Partial<P>, Partial<P>, Partial<P>] }

/** The palette as it is in a place. */
export const inPlace = <P extends PlacedPalette<P>>(pal: P, place: Place): P => ({ ...pal, ...pal.places[place - 1] });
