import type { ComponentType } from 'react';
import { AppleBasket, BrassWeight, GiantPumpkin, HoneyPot, PlumBranch } from './motifs';

/** The newer motifs of sets/bal.ts (D-120), loaded in a chunk of their own (../index.ts); the first five are in ../art.ts. */
export const ART: Record<string, ComponentType> = {
  'giant-pumpkin': GiantPumpkin, 'apple-basket': AppleBasket, 'honey-pot': HoneyPot, 'brass-weight': BrassWeight, 'plum-branch': PlumBranch,
};
