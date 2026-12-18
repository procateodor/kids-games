import { BlockArt } from './art';

/** A number block, free (sun) or locked (violet band), with optional pips (doc 07 §7); a slab that sinks when placed (D-120). */
export const NumberBlock = (p: { value: number; locked: boolean; pips: boolean; w: number; h: number; placed?: boolean }) =>
  <BlockArt value={p.value} locked={p.locked} pipsOn={p.pips} w={p.w} h={p.h} placed={p.placed} />;
