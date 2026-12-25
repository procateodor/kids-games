import type { RoomSpec } from '../kit/rooms';
import type { Prop, SceneSpec } from '../kit/scenery';
import type { LookId } from './looks';

/**
 * What stands round the table in each chapter, on the look's own paper, grass, sea or sky. Nothing in it is a plain
 * shape a child could take for a piece: only small whole drawings, paler than the pieces and off the picture's card.
 */
const back = (what: Prop['what'], side: -1 | 1, at: number, tall: number, more: Partial<Prop> = {}): Prop => ({ what, side, at, tall, back: true, ...more });
const CHAPTERS: ReadonlyArray<{ season: SceneSpec['season']; props: readonly Prop[] }> = [
  { season: 'spring', props: [back('house', -1, 0.7, 1), back('birch', 1, 0.45, 1.05), back('fence', 1, 1.4, 0.42)] },
  { season: 'winter', props: [back('pine', -1, 0.45, 1.25), back('pine', -1, 1, 0.9), back('house', 1, 0.7, 0.95), back('pine', 1, 1.55, 1)] },
  { season: 'autumn', props: [back('windmill', 1, 0.6, 1.2), back('hay', -1, 0.65, 0.7), back('fence', -1, 1.65, 0.42)] },
  { season: 'summer', props: [back('treehouse', -1, 0.7, 1.25), back('mushroom', 1, 0.55, 0.85), back('tree', 1, 1.3, 1.1)] },
  { season: 'spring', props: [back('hive', 1, 0.55, 0.8), back('sunflowers', 1, 1.25, 0.95), back('apple', -1, 0.55, 1.15)] },
  { season: 'autumn', props: [back('tent', -1, 0.65, 0.85), back('tree', -1, 1.45, 1.1), back('lantern', 1, 0.4, 1.05), back('tree', 1, 1.05, 1)] },
  { season: 'summer', props: [back('tower', -1, 0.5, 1.25), back('house', -1, 1.25, 0.8), back('well', 1, 0.6, 0.95)] },
  { season: 'spring', props: [back('balloon', 1, 0.6, 1, { up: 0.3 }), back('bush', 1, 1.4, 0.5), back('barn', -1, 0.75, 1.05)] },
];
const LOOK: Readonly<Record<LookId, Partial<SceneSpec>>> = {
  paper: { hour: 'warm' },
  meadow: { hour: 'day', season: 'summer' },
  sea: { hour: 'day', season: 'summer', lake: true },
  night: { hour: 'dusk', season: 'winter', night: true },
};

const made = new Map<string, SceneSpec>();
export function placeOf(look: LookId, unit: number): SceneSpec {
  const chapter = (unit - 1) % CHAPTERS.length;
  const key = `${look}:${chapter}`;
  let spec = made.get(key);
  if (!spec) { spec = { seed: 51 + chapter, hour: 'day', ...CHAPTERS[chapter]!, ...LOOK[look] }; made.set(key, spec); }
  return spec;
}

/** The paper flags over a chapter's last picture: a sign and a colour for each chapter. */
const FLAGS: ReadonlyArray<Pick<RoomSpec, 'sign' | 'wash'>> = [
  { sign: 'daisy', wash: 'pink' }, { sign: 'tulip', wash: 'orange' }, { sign: 'clover', wash: 'leaf' }, { sign: 'flake', wash: 'blue' },
  { sign: 'shell', wash: 'water' }, { sign: 'mushroom', wash: 'gold' }, { sign: 'moon', wash: 'purple' }, { sign: 'sprig', wash: 'green' },
];
export const flagsOf = (unit: number): RoomSpec => { const chapter = (unit - 1) % FLAGS.length; return { ...FLAGS[chapter]!, view: placeOf('paper', chapter + 1) }; };
