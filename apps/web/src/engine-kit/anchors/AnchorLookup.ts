import { createContext } from 'react';

/** Read-only access to anchored elements for components that run imperative scripts (GhostHand). */
export const AnchorLookup = createContext<((id: string) => HTMLElement | null) | null>(null);
