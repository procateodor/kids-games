import type { Look } from '../kit/panels';

/**
 * The wash places a child can play in (D-191): the wooden tub is everyone's, the others open with the stars won on
 * the path (192 in all) and stay open. Nothing here is bought.
 */
export type LookId = 'wood' | 'tiles' | 'pond' | 'gold';

export const LOOKS: ReadonlyArray<Look & { id: LookId }> = [
  { id: 'wood', name: { ro: 'Ciubărul de lemn', en: 'The Wooden Tub' }, stars: 0 },
  { id: 'tiles', name: { ro: 'Baia cu faianță albastră', en: 'The Blue Tiles' }, stars: 24 },
  { id: 'pond', name: { ro: 'Iazul cu nuferi', en: 'The Lily Pond' }, stars: 72 },
  { id: 'gold', name: { ro: 'Cada de aur cu stele', en: 'The Golden Tub with Stars' }, stars: 132 },
];
