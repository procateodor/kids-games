import type { ReactNode } from 'react';
import { ONE } from './one';
import { THREE } from './three';
import { TWO } from './two';

/** Every sticker's drawing, by its id (`game/name`). */
export const ART: Readonly<Record<string, ReactNode>> = { ...ONE, ...TWO, ...THREE };
export { GIFT, THINGS } from './things';
