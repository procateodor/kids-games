import type { ComponentType } from 'react';
import type { Locale } from '../types';
import type { FilmOf } from './film';
import type { Rules } from './stuck';

/** A place on the board, in CSS pixels from the top left corner of its box (`data-board-box`). `r`: how large a thing lies there; `w`, `h`: its size, where it is a wide key. */
export interface Point { x: number; y: number; r?: number; w?: number; h?: number }
export interface Gesture { do: 'press' | 'hold' | 'drag'; from: Point; /** Where a drag ends. */ to?: Point }
/** What „Arată-mi” shows: up to two gestures of a ghost hand (none where the game shows it itself), and what stays lit after it until the child has done it. */
export interface Showing { gestures: readonly Gesture[]; lit?: readonly Point[] }

/** What a game tells the measure (kit/friend/stuck.ts). */
export interface Feed { near(): void; did(): void; busy(): void; wrong(what: string): void }

/**
 * What a game knows of helping (`games/<game>/friend.ts`, D-274). All of it is optional but `hear`: where a game says
 * nothing, or answers null, nothing is shown. The layer decides when; the game what. A third argument `layout` is what
 * the game put in `stage.layout`.
 */
export interface Friend<S = any, E = any, L = any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  /** The game waits for the child in this step: nothing flies in, no finger drags. Left out: a game that moves by itself, where time says nothing. */
  waits?(s: S): boolean;
  begin?(s: S): void;
  hear?(events: readonly E[], s: S, feed: Feed): void;
  rules?: Partial<Rules>;
  /** What to light softly; `own`: the game does so itself from `stage.step` 1 on. */
  sign?: 'own' | ((s: S, box: HTMLElement, layout: L) => readonly Point[] | null);
  /** The key of a tip that is true now (`tips.*.ts`), or null. Asked at step 2, and once more at step 3 in a game with `ownKey` (`sort.free`). */
  tip?(s: S): string | null;
  /** Its tips' words, where they are not with the others' (`tips.board.*.ts`). */
  tips?: Record<Locale, Tips>;
  /** Whether there is something to show now: asked before the key is offered. Left out: `show` is there. */
  can?(s: S): boolean;
  show?(s: S, box: HTMLElement, layout: L): Showing | null | Promise<Showing | null>;
  /** The game's own hint key is „Arată-mi”: it glows by itself from `stage.step` 3 on, calls `stage.show` when pressed, and the bubble has no key. */
  ownKey?: true;
  /** A game that moves: the friend plays a few seconds of the place where the child lost, in a picture of its own (kit/friend/Film.tsx). */
  film?: FilmOf<S>;
}

/** A tip's words: one line of 6 to 10 words, the same for every way to play or one for each. */
export type Tip = string | { touch: string; keys: string; pad?: string };
export type Tips = Readonly<Record<string, Tip>>;
/** A tip's tiny moving picture, 96 by 64, a loop under 3 s; `still`: motion is off. */
export type Picture = ComponentType<{ still: boolean }>;
export type Pictures = Readonly<Record<string, Picture>>;
