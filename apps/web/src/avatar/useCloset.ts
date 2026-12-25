import { useEffect, useState } from 'react';
import type * as closet from './closet';

export type Closet = typeof closet;

let loaded: Closet | null = null;
let loading: Promise<Closet> | null = null;

/** Opens the wardrobe, once; one that did not come (the network was away) is asked for again the next time. */
export const openCloset = (): Promise<Closet> => (loading ??= import('./closet').then((c) => (loaded = c), (e: unknown) => { loading = null; throw e; }));

/** The wardrobe once it is there. Until then nothing: what is drawn from it keeps its place empty, so the page never jumps. */
export function useCloset(wanted = true): Closet | null {
  const [closet, setCloset] = useState(loaded);
  useEffect(() => {
    if (!wanted || closet) return undefined;
    let live = true;
    openCloset().then((c) => { if (live) setCloset(c); }, () => {});
    return () => { live = false; };
  }, [wanted, closet]);
  return closet;
}
