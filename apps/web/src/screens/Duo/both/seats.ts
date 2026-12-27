import type { Side } from '../match';

/*
 * How two sit at one screen and play at once, and on which screens they can. Numbers only, so every size can be checked.
 */

/** Beside each other, a half each; or across from each other, the screen lying flat and the far half turned round. */
export type Seat = 'side' | 'face';
/** How a match is played: one after the other, or both at once in one of the two ways of sitting. */
export type When = 'turns' | Seat;

/** One half of a screen: where it lies, in px, and whether it is turned round for the child across. */
export interface HalfBox { x: number; y: number; w: number; h: number; turned: boolean }

/**
 * A half is at least as good a place to play in as the whole of a small phone, upright or on its side, with the same bar
 * and keys on it. Measured on the boards of all games: from 360 x 600 upright no board is smaller than on a phone of 360 x 640;
 * on its side the keys stand beside the board, and what counts is the height under the bar.
 */
const UPRIGHT = { w: 360, h: 600 } as const;
const LYING = { w: 560, h: 340 } as const;

/** What each has of a screen of this size, the line between them not counted. */
const halfOf = (seat: Seat, w: number, h: number): readonly [number, number] => (seat === 'side' ? [w / 2, h] : [w, h / 2]);

export function fitsSeat(seat: Seat, w: number, h: number): boolean {
  const [hw, hh] = halfOf(seat, w, h);
  const least = hw > hh ? LYING : UPRIGHT;
  return hw >= least.w && hh >= least.h;
}

/**
 * The ways of sitting a screen has room for, the one that suits how it is held first: a tablet on its long side stands
 * before two who sit beside each other; upright it lies between two. `flat`: whether it can lie on a table at all (a
 * laptop cannot).
 */
export function seatsFor(w: number, h: number, flat: boolean): readonly Seat[] {
  const all: readonly Seat[] = w >= h ? ['side', 'face'] : ['face', 'side'];
  return all.filter((seat) => (flat || seat === 'side') && fitsSeat(seat, w, h));
}

/** The seat they chose where it still fits, else the one that suits the screen. */
export const seatOn = (chosen: Seat | undefined, seats: readonly Seat[]): Seat | undefined => (chosen && seats.includes(chosen) ? chosen : seats[0]);

/** The line between the halves, in px. */
export const LINE = 4;

/** Where a side's half lies. Across from each other the left one, who has the keys of the page, sits at the near edge. */
export function boxOf(side: Side, seat: Seat, w: number, h: number): HalfBox {
  if (seat === 'side') {
    const half = Math.floor((w - LINE) / 2);
    return { x: side === 'left' ? 0 : w - half, y: 0, w: half, h, turned: false };
  }
  const half = Math.floor((h - LINE) / 2);
  return { x: 0, y: side === 'left' ? h - half : 0, w, h: half, turned: side === 'right' };
}
