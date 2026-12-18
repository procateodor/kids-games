import type { ComponentType } from 'react';
import { Cattail, Dragonfly, Duckling, Fish, Frog, PaperBoat, Stone, Tadpole, Turtle, WaterLily } from './motifs';

/** The motifs of sets/sir.ts, loaded in a chunk of their own (../index.ts). */
export const ART: Record<string, ComponentType> = {
  stone: Stone, frog: Frog, 'water-lily': WaterLily, dragonfly: Dragonfly, fish: Fish,
  tadpole: Tadpole, cattail: Cattail, duckling: Duckling, 'paper-boat': PaperBoat, turtle: Turtle,
};
