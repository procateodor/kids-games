import type { ComponentType } from 'react';
import { GiftBox, Ladybug, Mushroom, Strawberry, Sunflower } from './motifs';

/** The motifs of sets/grd.ts, loaded in a chunk of their own (../index.ts). */
export const ART: Record<string, ComponentType> = { ladybug: Ladybug, mushroom: Mushroom, sunflower: Sunflower, 'gift-box': GiftBox, strawberry: Strawberry };
