import type { ComponentType } from 'react';
import { GiftBox, Ladybug, Molehill, Mushroom, RedTulip, Strawberry, Sunflower, WateringCan } from './motifs';

/** The motifs of sets/grd.ts, loaded in a chunk of their own (../index.ts). */
export const ART: Record<string, ComponentType> = { ladybug: Ladybug, mushroom: Mushroom, sunflower: Sunflower, 'gift-box': GiftBox, strawberry: Strawberry,
  'red-tulip': RedTulip, molehill: Molehill, 'watering-can': WateringCan,
};
