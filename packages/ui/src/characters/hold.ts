import * as React from 'react';

/*
 * A panel over a scene (a game's pause, its start and its result) holds the friends behind it: nobody sees them breathe
 * under the dimmed, blurred screen, yet every frame of it was a style, a paint and a new blur of the whole screen, for
 * as long as the panel stood. They stop where they are and go on from there; the friends on the panel itself move.
 */
const panels = new Map<object, { scene: Element; panel: Element }>();
const listeners = new Set<() => void>();
const tell = () => { for (const l of [...listeners]) l(); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Holds every friend inside `scene` but those inside `panel`, until the function it returns is called. */
export function holdCast(scene: Element, panel: Element): () => void {
  const key = {};
  panels.set(key, { scene, panel });
  tell();
  return () => { if (panels.delete(key)) tell(); };
}

/** Whether this friend stands behind a panel now. */
export const useHeld = (ref: React.RefObject<Element | null>): boolean =>
  React.useSyncExternalStore(subscribe, () => {
    const el = ref.current;
    if (el) for (const { scene, panel } of panels.values()) if (scene.contains(el) && !panel.contains(el)) return true;
    return false;
  }, () => false);
