import type { CSSProperties } from 'react';
import { cn } from '@poiana/ui';
import type { GameMeta } from './registry';

/**
 * A game's face (D-278): the picture of its card, the whole of it one colour and the face built of flat pieces of paper. One
 * file for each game (faces/<id>.svg), asked for as it comes near the screen and kept by the service worker as every
 * picture is; the ground stands there from the first frame, painted by the card in the colour its registry entry names.
 */
const FILES = import.meta.glob<string>('./faces/*.svg', { query: '?url&no-inline', import: 'default', eager: true });

/** A card's two colours for its styles: `--ground` behind the face, `--foot` under it, where the name stands (white on it reads). */
export const faceColours = ({ face: [ground, foot] }: GameMeta) => ({ '--ground': ground, '--foot': foot }) as CSSProperties;

/**
 * The picture, in a box the caller gives its size. The drawing is 600 × 216, the face in the middle 200: in a box less
 * wide its sides go, in none the face. `bare` leaves out the foot's edge at its lower end (where no name stands under it).
 */
export function Face({ game, bare, className }: { game: GameMeta; bare?: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn('relative block overflow-hidden bg-(--ground)', className)} style={faceColours(game)}>
      <img src={FILES[`./faces/${game.id}.svg`]} alt="" width={600} height={216} loading="lazy" decoding="async" draggable={false}
        className={cn('pointer-events-none absolute inset-x-0 top-0 w-full object-cover select-none', bare ? 'h-[116%]' : 'h-full')} />
    </span>
  );
}

/** The face as a square beside the game's name: a card of its own in little, with the card's line round it. */
export const FaceSign = ({ game, className }: { game: GameMeta; className: string }) => (
  <span aria-hidden style={faceColours(game)} className={cn('slab-border face-card block shrink-0 overflow-hidden', className)}><Face game={game} bare className="size-full" /></span>
);

/** The face as a small sign in a line of words, a list or a key (20 to 36 px: its eyes are read where the old icons were not). */
export const FaceMark = ({ game, className }: { game: GameMeta; className: string }) => (
  <Face game={game} bare className={cn('shrink-0 rounded-[28%] shadow-[0_0_0_1.5px_var(--foot)]', className)} />
);
