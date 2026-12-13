import type { ComponentType } from 'react';
import { Caterpillar, FlutureWing, Leaf, Pear, Snail } from './Motifs';

/** The motifs of sets/sil.ts, loaded in a chunk of their own (../index.ts). */
export const ART: Record<string, ComponentType> = { caterpillar: Caterpillar, leaf: Leaf, pear: Pear, snail: Snail, 'fluture-wing': FlutureWing };
