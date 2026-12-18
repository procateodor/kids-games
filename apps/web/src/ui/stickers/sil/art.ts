import type { ComponentType } from 'react';
import { Caterpillar, ClapHands, Cocoon, FlutureWing, Leaf, Pear, Pencil, Slate, Snail, Storybook } from './Motifs';

/** The motifs of sets/sil.ts, loaded in a chunk of their own (../index.ts). */
export const ART: Record<string, ComponentType> = {
  caterpillar: Caterpillar, leaf: Leaf, pear: Pear, snail: Snail, 'fluture-wing': FlutureWing,
  cocoon: Cocoon, pencil: Pencil, storybook: Storybook, 'clap-hands': ClapHands, slate: Slate,
};
