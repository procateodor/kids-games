import type { ComponentType } from 'react';

/**
 * A mascot's registration (doc 08 §4): one `<id>.character.ts(x)` file per mascot in this folder, default-exporting
 * a `CharacterDef`. The registry finds it by its name; nothing else lists mascots. The file is in the bundle of
 * every screen that draws a mascot, so it carries only metadata and the drawing: imported directly for the mascots
 * of the first screens, and as `React.lazy(() => import('./Name')…)` for every other mascot, whose drawing then comes
 * in a chunk of its own the first time it is drawn (a new mascot never grows the initial JavaScript).
 */
export interface CharacterDef {
  /** The mascot's id: the file name before `.character`, and a game file's `mascot`. */
  id: string;
  /** The drawing's box in art units; the feet are at the bottom centre. */
  box: { width: number; height: number };
  /** The drawing; a lazy one keeps the box empty until it has arrived (the renderer wraps it in `Suspense`). */
  Art: CharacterArt;
  /** Always-on loops besides breathing and blinking (doc 08 §4.1): an ear flick and a nose wiggle. */
  idle?: {
    /** Flicks `ear-left` / `ear-right` by `deg` for `ms`, every `every[0]…every[1]` ms. */
    ear?: { deg: number; ms: number; every: [number, number] };
    /** Wiggles `nose` after every third blink. */
    nose?: boolean;
  };
  /** Extra class on the renderer's root, for the mascot's own pose rules (its own CSS module, in its own chunk). */
  className?: string;
}

/** A mascot drawing: SVG content for a `0 0 box.width box.height` view box, with `data-part` groups (doc 08 §4). */
export type CharacterArt = ComponentType<{ mouth?: string }>;
