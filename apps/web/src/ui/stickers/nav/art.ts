import type { ComponentType } from 'react';
import { FourLeafClover, GardenGate, GardenHedgehog, GateKey, OakAcorn, RainBoots } from './motifs';

/** The motifs sets/nav.ts gained with D-120, loaded in a chunk of their own (../index.ts). */
export const ART: Record<string, ComponentType> = {
  'garden-hedgehog': GardenHedgehog, 'gate-key': GateKey, 'garden-gate': GardenGate, 'rain-boots': RainBoots, 'oak-acorn': OakAcorn, 'four-leaf-clover': FourLeafClover,
};
