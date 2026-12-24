import type { Prop, SceneSpec } from '../kit/scenery';
import type { LookId } from './looks';

/**
 * Where a child counts: the look chosen gives the season and the hour, the chapter what stands there. Nothing in a
 * place is one of the things the game counts (no apples, flowers, ducklings, stones), and whatever stands there is
 * paler than they are and outside the white table.
 */
const back = (what: Prop['what'], side: -1 | 1, at: number, tall: number, more: Partial<Prop> = {}): Prop => ({ what, side, at, tall, back: true, ...more });
const CHAPTERS: ReadonlyArray<readonly Prop[]> = [
  [back('tree', -1, 0.55, 1.05), back('house', 1, 0.7, 0.95), back('fence', 1, 1.75, 0.4), back('birch', -1, 1.5, 0.9, { wide: true })],
  [back('barn', 1, 0.7, 1.1), back('fence', -1, 1.5, 0.42), back('tree', -1, 0.5, 1.1)],
  [back('treehouse', -1, 0.7, 1.25), back('mailbox', 1, 0.45, 0.7), back('tree', 1, 1.3, 1.05)],
  [back('tower', 1, 0.5, 1.25), back('house', 1, 1.3, 0.8), back('house', -1, 0.65, 0.95), back('birch', -1, 1.5, 0.9)],
  [back('windmill', -1, 0.6, 1.2), back('hay', 1, 0.7, 0.7), back('fence', 1, 1.8, 0.42)],
  [back('bigtop', 1, 0.75, 1.15), back('balloon', -1, 0.6, 0.95, { up: 0.35 }), back('lantern', -1, 1.3, 0.9)],
  [back('pine', -1, 0.45, 1.25), back('pine', -1, 1, 0.9), back('tent', 1, 0.65, 0.8), back('pine', 1, 1.45, 1.1)],
  [back('stall', -1, 0.7, 1), back('tower', 1, 0.5, 1.2), back('kite', 1, 1.4, 1.35), back('stall', 1, 2.1, 0.9, { wide: true })],
];
const LOOK: Readonly<Record<LookId, (chapter: number) => Omit<SceneSpec, 'seed' | 'props'>>> = {
  // (the flower meadow is everyone's: its mornings and afternoons take turns)
  meadow: (chapter) => ({ season: chapter % 2 ? 'summer' : 'spring', hour: chapter % 2 ? 'warm' : 'day', mountains: chapter === 6 }),
  pond: () => ({ season: 'summer', hour: 'day', lake: true }),
  autumn: () => ({ season: 'autumn', hour: 'warm' }),
  night: () => ({ season: 'winter', hour: 'dusk', night: true }),
};

const made = new Map<string, SceneSpec>();
export function placeOf(look: LookId, unit: number): SceneSpec {
  const chapter = (unit - 1) % CHAPTERS.length;
  const key = `${look}:${chapter}`;
  let spec = made.get(key);
  if (!spec) { spec = { seed: 41 + chapter, props: CHAPTERS[chapter]!, ...LOOK[look](chapter) }; made.set(key, spec); }
  return spec;
}
