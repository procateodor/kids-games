import type { CSSProperties } from 'react';
import { cn } from '@poiana/ui';
import type { GameMeta } from './registry';

/**
 * A game's face (D-278): a poster, the whole of it one colour and the face built of flat pieces of paper. One file for each
 * game (faces/<id>.svg), asked for as it comes near the screen and kept by the service worker as every picture is; the
 * ground stands there from the first frame, painted in the colour the game's registry entry names.
 */
const FILES = import.meta.glob<string>('./faces/*.svg', { query: '?url&no-inline', import: 'default', eager: true });

/**
 * The poster, in a box the caller gives its size and its corners (`.poster` in design/ui.css: the ground and the darker
 * edge at its foot). The drawing is 600 × 200 with the face in the middle 200: a square shows the face alone, a wider box
 * more of the ground beside it, and none cuts the face.
 */
export function Face({ game, className }: { game: GameMeta; className?: string }) {
  const [ground, foot] = game.face;
  return (
    <span aria-hidden className={cn('poster', className)} style={{ '--ground': ground, '--foot': foot } as CSSProperties}>
      <img src={FILES[`./faces/${game.id}.svg`]} alt="" width={600} height={200} loading="lazy" decoding="async" draggable={false}
        className="pointer-events-none absolute inset-0 size-full object-cover select-none" />
    </span>
  );
}

/** The face as a square beside the game's name: the poster in little. */
export const FaceSign = ({ game, className }: { game: GameMeta; className: string }) => <Face game={game} className={cn('shrink-0 [--deep:3px]', className)} />;

/** The face as a small sign in a line of words, a list or a key (16 to 36 px: its eyes are read where the old icons were not). */
export const FaceMark = ({ game, className }: { game: GameMeta; className: string }) => <Face game={game} className={cn('shrink-0 rounded-[28%] [--deep:1.5px]', className)} />;
