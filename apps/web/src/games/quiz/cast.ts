import type { CharacterId, Pose, Tone } from '@poiana/ui';

/**
 * Who hosts each unit's rounds and who gives the hint (D-196): Ilinca opens and closes the path, the other friends
 * take a unit each in between. The same two stand beside the unit on the game's page, in the unit's colour (the
 * colours come round again after six units).
 */
export interface Cast { host: CharacterId; friend: CharacterId; tone: Tone; poses: readonly [Pose, Pose] }

export const CAST: readonly Cast[] = [
  { host: 'ilinca', friend: 'tup', tone: 'brand', poses: ['wave', 'cheer'] },
  { host: 'martinel', friend: 'oac', tone: 'green', poses: ['point', 'think'] },
  { host: 'mimi', friend: 'ilinca', tone: 'blue', poses: ['talk', 'celebrate'] },
  { host: 'oac', friend: 'tup', tone: 'gold', poses: ['wave', 'think'] },
  { host: 'tup', friend: 'mimi', tone: 'purple', poses: ['point', 'cheer'] },
  { host: 'ilinca', friend: 'martinel', tone: 'streak', poses: ['think', 'wave'] },
  { host: 'mimi', friend: 'nori', tone: 'brand', poses: ['talk', 'celebrate'] },
  { host: 'nori', friend: 'oac', tone: 'green', poses: ['wave', 'point'] },
  { host: 'sori', friend: 'tup', tone: 'blue', poses: ['point', 'think'] },
  { host: 'sori', friend: 'nori', tone: 'gold', poses: ['celebrate', 'wave'] },
  { host: 'martinel', friend: 'ilinca', tone: 'purple', poses: ['think', 'cheer'] },
  { host: 'ilinca', friend: 'sori', tone: 'streak', poses: ['cheer', 'celebrate'] },
];

export const castOf = (unit: number): Cast => CAST[(unit - 1) % CAST.length]!;
