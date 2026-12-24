import { useEffect, useState, type ReactNode } from 'react';
import type { LevelStat } from '@poiana/ui';
import { selectGameTotals, useGamification, useGamificationStore } from '@/platform/gamification';
import type { ShellStrings } from './strings';
import type { Text } from './types';

/*
 * A look to play with, won by playing (D-183): the looks of a game and the one in use, and what a won level's card says of
 * them. The row of keys that picks one is in LookPicker.tsx, apart, as games without looks have this card too.
 */

/**
 * A look of the game's own (a ball, a paddle, a colour scheme): its name, the stars of the game's adventure that open it,
 * and how it is called as a thing to win („pălăria de paie”) where its name alone does not say it.
 */
export interface Look { id: string; name: Text; stars: number; prize?: Text }

/** The look chosen in each game for this visit. Kept in memory only: nothing new is stored on the device. */
const chosen = new Map<string, string>();

/** The game on the screen, when it has looks: a won level's card tells what its stars opened. */
interface AtPlay {
  gameId: string;
  looks: readonly Look[];
  /** The stars the last card told of, or those the child came with. */
  told: number;
}
let atPlay: AtPlay | null = null;
/** The look the last card gave, by its game's list: its key says that it is new until the next card, or until another is put on. */
const fresh = new Map<readonly Look[], string>();
/** How each game's picker drew its looks, by the game's list: the card draws the one just won the same way. */
const drawn = new Map<readonly Look[], (id: string) => ReactNode>();

const starsIn = (gameId: string): number => selectGameTotals(useGamificationStore.getState().data, gameId).stars;

/**
 * The looks a child has opened in a game and the one in use (D-183). A look opens with the stars won in that game's
 * adventure, never with gems or money, and stays open. Until the child picks one, the newest look opened is in use; one
 * that opens after that is put on as it is won, and the child's own is one tap away.
 */
export function useLook(gameId: string, looks: readonly Look[]): { look: string; stars: number; open(id: string): boolean; pick(id: string): void } {
  const stars = useGamification((d) => selectGameTotals(d, gameId).stars);
  const [, bump] = useState(0);
  useEffect(() => {
    const mine: AtPlay = { gameId, looks, told: starsIn(gameId) };
    atPlay = mine;
    return () => { if (atPlay === mine) atPlay = null; };
  }, [gameId, looks]);
  const open = (id: string) => (looks.find((l) => l.id === id)?.stars ?? Infinity) <= stars;
  const picked = chosen.get(gameId);
  let look = picked && open(picked) ? picked : '';
  if (!look) for (const l of looks) if (l.stars <= stars) look = l.id;
  return { look: look || looks[0]!.id, stars, open, pick: (id) => { if (open(id)) { chosen.set(gameId, id); bump((n) => n + 1); } } };
}

/** How near the next look is, in stars, for a won level's card to speak of it: three levels with every star. */
const NEAR = 9;

/**
 * For the card of a level won in a game with looks: the look its stars opened, or how far the next one is once it is
 * near. The new look is put on for the next level.
 */
export function useNewLook(won: boolean, t: ShellStrings): { line: string; tile?: LevelStat } | null {
  const [news] = useState(() => {
    if (!won || !atPlay) return null;
    const { gameId, looks, told } = atPlay;
    const swatch = drawn.get(looks);
    const stars = starsIn(gameId);
    const got = looks.filter((l) => l.stars > told && l.stars <= stars).at(-1);
    if (got) {
      return {
        id: got.id, line: t.newLook.got(got),
        tile: swatch && { label: t.newLook.fresh, value: <span className="-my-1 grid place-items-center [&_svg]:size-9!">{swatch(got.id)}</span> },
      };
    }
    const next = looks.find((l) => l.stars > stars);
    return next && next.stars - stars <= NEAR ? { line: t.newLook.left(next.stars - stars, next) } : null;
  });
  const id = news?.id;
  useEffect(() => {
    if (!won || !atPlay) return;
    const { gameId, looks } = atPlay;
    atPlay.told = starsIn(gameId);
    fresh.delete(looks);
    if (id) { fresh.set(looks, id); chosen.delete(gameId); }
  }, [won, id]);
  return news;
}

/** The picker's side: how it draws a look (for the card), which one is new, and that a child has seen it. */
export const drawnAs = (looks: readonly Look[], swatch: (id: string) => ReactNode): void => { drawn.set(looks, swatch); };
export const newAmong = (looks: readonly Look[]): string | undefined => fresh.get(looks);
export const noLongerNew = (looks: readonly Look[]): void => { fresh.delete(looks); };
