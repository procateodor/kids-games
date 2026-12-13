import { AlbumScene, BalanceScene, PathScene } from './scenes';
import { BeadsScene, StonesScene, WordsScene } from './scenes2';

/*
 * The landing's and the library's game dioramas, in one lazily loaded chunk (R5: five games, and none of their art in
 * the first bundle). Keyed by engine id, plus `album`. Loaded through Diorama.tsx.
 */
const SCENES: Record<string, () => React.JSX.Element> = {
  'grid-navigation': PathScene, 'number-balance': BalanceScene, 'number-path': StonesScene, 'bead-pattern': BeadsScene,
  'syllable-words': WordsScene, album: AlbumScene,
};

export default function Dioramas({ kind }: { kind: string }) {
  const Scene = SCENES[kind];
  return Scene ? <Scene /> : null;
}
