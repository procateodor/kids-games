import type { ComponentType } from 'react';
import { Burrow } from './Burrow';
import { Rock } from './Rock';
import { Bush } from './Bush';
import { Butterfly } from './Butterfly';
import { NumberBlock } from './NumberBlock';
import { Scale } from './Scale';
import { Sack } from './Sack';
import { BearPaw } from './BearPaw';

/** The motifs loaded in their own chunk (index.ts). */
export const ART: Record<string, ComponentType> = {
  burrow: Burrow, rock: Rock, bush: Bush, butterfly: Butterfly, 'number-block': NumberBlock, scale: Scale, sack: Sack, 'bear-paw': BearPaw,
};
