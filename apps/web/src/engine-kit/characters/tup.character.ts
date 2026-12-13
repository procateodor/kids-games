import type { CharacterArt, CharacterDef } from './types';
import { TupArt, TUP_BOX } from './Tup';

/** Țup, the bunny (doc 08 §4.2): on the landing and in the shell, so his drawing is in the first bundle. */
const tup: CharacterDef = {
  id: 'tup', box: TUP_BOX, Art: TupArt as CharacterArt,
  idle: { ear: { deg: 14, ms: 260, every: [5000, 9000] }, nose: true },
};
export default tup;
