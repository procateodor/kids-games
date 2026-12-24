import { createContext } from 'react';

/** How to play with the controller that is connected, for the start panel's line about the controls; null with none (screens/Play). */
export const PadWords = createContext<string | null>(null);
