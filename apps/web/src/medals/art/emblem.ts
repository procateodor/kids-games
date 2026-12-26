import type { ReactNode } from 'react';

/** The picture on a medal: drawn on a 64 x 64 box, inside a circle of 30 about its middle. */
export interface Emblem {
  art: ReactNode;
  /** Its main colour: an empty place is a pale print of the drawing in it. */
  hue: string;
}
