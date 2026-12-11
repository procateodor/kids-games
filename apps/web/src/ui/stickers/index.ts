import type { ComponentType } from 'react';
import { Carrot } from './Carrot';
import { Burrow } from './Burrow';
import { Rock } from './Rock';
import { Bush } from './Bush';
import { Butterfly } from './Butterfly';
import { Apple } from './Apple';
import { NumberBlock } from './NumberBlock';
import { Scale } from './Scale';
import { Sack } from './Sack';
import { BearPaw } from './BearPaw';

/** The ten motifs of doc 03 §10, by the first part of a sticker id. */
export const MOTIFS: Record<string, ComponentType> = {
  carrot: Carrot, burrow: Burrow, rock: Rock, bush: Bush, butterfly: Butterfly,
  apple: Apple, 'number-block': NumberBlock, scale: Scale, sack: Sack, 'bear-paw': BearPaw,
};
/** The three backgrounds, by the second part. */
export const BACKGROUNDS: Record<string, string> = { sun: 'var(--sun-100)', violet: 'var(--violet-100)', mint: 'var(--success-tint)' };
