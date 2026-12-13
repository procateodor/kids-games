import type { ComponentType } from 'react';
import { Dragonfly, Fish, Frog, Stone, WaterLily } from './motifs';

/** The motifs of sets/sir.ts, loaded in a chunk of their own (../index.ts). */
export const ART: Record<string, ComponentType> = { stone: Stone, frog: Frog, 'water-lily': WaterLily, dragonfly: Dragonfly, fish: Fish };
