import type { ComponentType } from 'react';
import { Bead, Chick, Knot, Martisor, Seed } from './Motifs';

/** The motifs of sets/mod.ts, loaded in a chunk of their own (../index.ts). */
export const ART: Record<string, ComponentType> = { bead: Bead, martisor: Martisor, knot: Knot, chick: Chick, seed: Seed };
