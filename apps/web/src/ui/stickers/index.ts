import { createElement, useSyncExternalStore, type ComponentType } from 'react';
import { Carrot } from './Carrot';
import { Apple } from './Apple';
import type { StickerSet } from './set';

/*
 * Each game registers its motifs in a file of its own, `sets/<prefix>.ts`, and draws them in `<prefix>/art.ts`
 * (set.ts); this index finds both. The carrot and the apple are drawn on the landing's first screens and are part of
 * the app's first bundle; every other motif (soft-3D drawings, a few kilobytes) comes in its art chunk, requested as
 * soon as this module runs, which keeps the initial JavaScript within its budget (doc 02 §6). Until it has arrived
 * (usually before the first screen renders) such a motif draws nothing on its sticker, then appears.
 */
const SETS = Object.values(import.meta.glob<StickerSet>('./sets/*.ts', { eager: true, import: 'default' }));
const ART = Object.values(import.meta.glob<Record<string, ComponentType>>(['./art.ts', './*/art.ts'], { import: 'ART' }));
const CORE: Record<string, ComponentType> = { carrot: Carrot, apple: Apple };
let art: Record<string, ComponentType> | null = null;
const listeners = new Set<() => void>();
/** Resolves once every motif can draw. */
export const motifsReady: Promise<void> = Promise.all(ART.map((load) => load().then((a) => {
  art = { ...art, ...a };
  listeners.forEach((l) => l());
}))).then(() => {});
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const later = (name: string): ComponentType => {
  const Motif = () => {
    const a = useSyncExternalStore(subscribe, () => art, () => art);
    const M = a?.[name];
    return M ? createElement(M) : null;
  };
  if (import.meta.env.DEV) Motif.displayName = `Motif(${name})`;   // React DevTools only
  return Motif;
};

/** Every game's motifs (doc 03 §10), by the first part of a sticker id. */
export const MOTIFS: Record<string, ComponentType> = Object.fromEntries(
  SETS.flat().map((name) => [name, CORE[name] ?? later(name)]),
);
/** The three backgrounds, by the second part. */
export const BACKGROUNDS: Record<string, string> = { sun: 'var(--sun-100)', violet: 'var(--violet-100)', mint: 'var(--success-tint)' };
