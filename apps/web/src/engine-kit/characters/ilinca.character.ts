import { lazy } from 'react';
import type { CharacterDef } from './types';

/** Ilinca, the caterpillar (games plan §2.B): drawn only by her game, so her drawing loads on first use. */
const ilinca: CharacterDef = {
  id: 'ilinca', box: { width: 200, height: 160 },
  Art: lazy(() => import('./Ilinca').then((m) => ({ default: m.IlincaArt }))),
};
export default ilinca;
