import type { CharacterArt, CharacterDef } from './types';
import { MartinelArt, MARTINEL_BOX } from './Martinel';

/** Martinel, the bear cub (doc 08 §4.3): on the landing, the error panels and in the shell; drawn from the first bundle. */
const martinel: CharacterDef = {
  id: 'martinel', box: MARTINEL_BOX, Art: MartinelArt as CharacterArt,
  idle: { ear: { deg: 8, ms: 240, every: [6000, 10000] } },
};
export default martinel;
