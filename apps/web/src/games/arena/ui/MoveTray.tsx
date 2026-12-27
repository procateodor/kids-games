import type { ReactNode, RefObject } from 'react';
import { Flag, Waves } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { useMeltAway } from '../../kit/Overlays';
import { OVER_KEY } from '../../kit/TouchPad';
import type { MoveId } from '../engine/types';
import { PointHand } from './PointHand';

/**
 * The keys' places, the same in every match: in the order the first league brings them, so a new one comes at the end
 * and none ever moves. Where the tray has rows of three, the first two rows stay at the bottom, under the thumb, and
 * the third comes over them.
 */
export type TrayMove = Exclude<MoveId, 'own'>;
export const PLACES: readonly TrayMove[] = ['fwd', 'back', 'hop', 'push', 'rest', 'tap', 'shove', 'brace', 'cheer'];
const OVER = 6;

/** One key of the tray, as the play screen works it out from the match. */
export interface TrayKey {
  id: TrayMove;
  name: string;
  /** The chance to work, in percent (100: sure). */
  chance: number;
  /** The word in place of the number: a cheer that has become sure. */
  sure?: string;
  /** A small picture on its corner: what it brings now. */
  mark?: ReactNode;
  /** Breath it costs. */
  cost: number;
  /** Why it cannot be made now (too far, no breath), or null. */
  why: string | null;
  /** How it would end the match if it lands now, shown as a small splash or a white flag on the key; null when it would not. */
  ends: 'pond' | 'flag' | null;
  /** Its place is kept, but there is nothing to press: the first matches show only what helps now. */
  hidden?: boolean;
  /** The whole of it in words, for a screen reader. */
  label: string;
}

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
/** The nine moves' small signs (and a star for a champion's own), drawn for this game: 24 by 24, in the key's ink. */
const ICON: Record<TrayMove, ReactNode> = {
  fwd: <><path {...S} d="M5 12h13" /><path {...S} d="m13 6 6 6-6 6" /></>,
  back: <><path {...S} d="M19 12H6" /><path {...S} d="m11 6-6 6 6 6" /></>,
  hop: <><path {...S} d="M3 18C5 7 15 5 19 13" /><path {...S} d="m20 7-.6 6.4-6-1.6" /></>,
  tap: <><path {...S} strokeWidth={4.4} d="M4 19 13 10" /><path {...S} strokeWidth={2} d="M17 3v3M21 7h-3M20 3.6l-2 2" /></>,
  push: <><path {...S} strokeWidth={4.4} d="M3 12h9" /><path {...S} d="m16 7 5 5-5 5" /></>,
  shove: <><path {...S} strokeWidth={5} d="M3 12h6" /><path {...S} d="m12 6 5 6-5 6" /><path {...S} d="m17 6 5 6-5 6" /></>,
  brace: <><rect {...S} x="4.5" y="4" width="15" height="16" rx="5" /><path {...S} d="M9 10h6M9 14h6" /></>,
  cheer: <><path fill="currentColor" d="m12 4 2.3 4.9 5.3.7-3.9 3.7 1 5.3L12 16l-4.7 2.6 1-5.3-3.9-3.7 5.3-.7z" /><path {...S} strokeWidth={2} d="M3 5l1.6 1.6M21 5l-1.6 1.6" /></>,
  rest: <><circle {...S} cx="8" cy="15" r="4.2" /><circle {...S} cx="15.5" cy="9.5" r="2.8" /><circle {...S} strokeWidth={2} cx="20" cy="4.6" r="1.4" /></>,
  sig: <path fill="currentColor" d="m12 3 2.6 5.6 6.1.8-4.5 4.2 1.2 6L12 16.7 6.6 19.6l1.2-6L3.3 9.4l6.1-.8z" />,
};
export function MoveIcon({ id, className }: { id: TrayMove; className?: string }) {
  return <svg viewBox="0 0 24 24" aria-hidden className={cn('pointer-events-none block shrink-0', className)}>{ICON[id]}</svg>;
}

/**
 * The move tray (D-199): the child's moves as real keys over the picture's lower part, or along its right side on a
 * phone held sideways. Each key shows the move's sign and name, its chance to work and the breath it costs, before
 * anything is chosen; a move that cannot be made now is pale and says why to a screen reader. The keys' faces let the
 * picture show through (`OVER_KEY`). The line above them tells what the last move did.
 * With the reader's text enlarged the words grow as far as the key has room for (`cqi`: a share of the key's width) and no
 * further, so a move can still be told from its neighbour.
 */
export function MoveTray({ keys, side, waiting, byKeys, fine, line, turn, count, label, plain, point, still, boxRef, own, low = 0, onPick }: {
  keys: readonly TrayKey[];
  /** At the picture's right side (a phone held sideways) instead of under it. */
  side: boolean;
  /** It is not the child's turn (the rival is moving, or a move is being shown). */
  waiting: boolean;
  /** The focus is being moved with the arrows or a gamepad: the key in focus wears a ring. */
  byKeys: boolean;
  /** A mouse and a keyboard: each key shows its number. */
  fine: boolean;
  line: string;
  /** Whose turn it is, in a word or two. */
  turn: string;
  /** Which turn of how many („3 / 42”): shown under the chip's words on a phone, where the bar above has no room for its numbers. */
  count: string;
  label: string;
  /** The first matches: big signs and names alone, no chances yet. */
  plain: boolean;
  /** The move the hand shows, and whether the child has made it before; null for no hand. */
  point: { move: MoveId; known: boolean } | null;
  still: boolean;
  boxRef: RefObject<HTMLDivElement | null>;
  /** The place of the child's own move, over the tray or beside it (own/OwnKey.tsx). */
  own?: ReactNode;
  /** An upright phone too low for the place over the tray as it is (1), or for any (2: it stands in the line's row). */
  low?: 0 | 1 | 2;
  onPick(id: MoveId): void;
}) {
  // (as the match ends it melts away: it was gone between two frames)
  useMeltAway(boxRef);
  return (
    <div ref={boxRef} data-tray={side ? 'side' : 'bottom'}
      className={cn('pointer-events-none absolute flex flex-col gap-1.5', side
        ? 'top-0 right-0 bottom-0 w-[min(46%,--spacing(76))] justify-end py-1.5 pr-[max(--spacing(1.5),env(safe-area-inset-right))] pl-1.5'
        : 'right-0 bottom-0 left-0 px-[max(--spacing(2),env(safe-area-inset-left))] pt-1.5 pb-[max(--spacing(2),env(safe-area-inset-bottom))]')}>
      {/* (on the lowest phones the lily pad stands in the line's own row, at its left: there is no water left under the log) */}
      <div className={own && low > 1 ? 'flex gap-1.5' : 'contents'}>
      {own}
      <p aria-hidden data-line className={cn('pointer-events-none mx-auto flex w-full max-w-3xl items-center gap-2 rounded-xl bg-card/90 px-3 py-1.5 text-small leading-tight font-bold text-foreground', // under the picture its height is that of a full line, so the log stays where it is whatever is said
        side ? 'min-h-10' : 'h-[min(--spacing(16),12vh)] sm:h-[min(--spacing(12),12vh)] [@media(orientation:portrait)_and_(max-height:640px)]:h-[min(--spacing(13),12vh)] [@media(orientation:portrait)_and_(max-height:640px)]:py-1')}>
        <span className={cn(own && low > 1 && 'hidden', 'shrink-0 rounded-full px-2 py-0.5 text-center text-[length:min(var(--text-caption),4vmin)] leading-tight font-extrabold whitespace-nowrap', waiting ? 'bg-muted text-muted-foreground' : 'bg-success-soft text-success-text')}>
          {/* (on the lowest screens the colour alone says whose turn it is, with the arrow over its head: the words need the room) */}
          <span className={cn(side && count && '[@media(max-height:340px)]:hidden')}>{turn}</span>{count && <span className="block font-bold tabular-nums sm:hidden">{count}</span>}
        </span>
        <span className={cn('min-w-0', side ? 'line-clamp-4 text-[length:min(var(--text-caption),4.4vh)] [@media(max-height:340px)]:line-clamp-2' : 'line-clamp-3 text-[length:min(var(--text-small),5vw)] sm:line-clamp-2 [@media(orientation:portrait)_and_(max-height:640px)]:text-[length:min(var(--text-caption),4.4vw)] [@media(orientation:portrait)_and_(max-height:640px)]:leading-tight')}>{line}</span>
      </p>
      </div>
      <div role="group" aria-label={label} className={cn('pointer-events-auto mx-auto grid w-full max-w-5xl gap-1.5', side ? 'grid-cols-3' : 'grid-cols-3 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none')}>
        {keys.map((k, i) => {
          const off = waiting || k.why !== null;
          const place = PLACES.indexOf(k.id);
          return (
            <Button key={k.id} type="button" variant="neutral" data-nav={k.hidden ? undefined : ''} data-move={k.id} aria-disabled={off || undefined} aria-label={k.label} aria-keyshortcuts={String(i + 1)}
              className={cn(OVER_KEY, '@container relative h-auto w-full min-w-0 flex-col gap-0 rounded-2xl px-1 py-1 tracking-normal normal-case', side ? 'min-h-[min(--spacing(16),20.5vh)]' : own && low ? `${low > 1 ? 'min-h-11' : 'min-h-12'} py-0` : 'min-h-[min(--spacing(16),12vh)]',
                k.why !== null ? 'opacity-45' : waiting && 'opacity-75', k.ends && 'border-success-text', place >= OVER && (side ? '-order-1' : 'max-lg:-order-1'), k.hidden && 'invisible', byKeys && 'focus:shadow-[0_0_0_3px_var(--color-background),0_0_0_7px_var(--color-ring)]')}
              onClick={() => onPick(k.id)}>
              {plain && <MoveIcon id={k.id} className={cn(side ? 'size-[min(--spacing(7),9vh)]!' : 'size-[min(--spacing(9),7vh)]!', 'text-info-text')} />}
              <span className="flex max-w-full items-center gap-[min(--spacing(1),3cqi)] text-[length:min(var(--text-caption),14cqi)] leading-tight font-extrabold text-heading">
                {!side && !plain && <MoveIcon id={k.id} className="size-[min(--spacing(6),22cqi)]! text-info-text" />}
                <span className="min-w-0 truncate">{k.name}</span>
              </span>
              {!plain && <span className={cn('flex items-center leading-none', side ? 'gap-[min(--spacing(1),4cqi)]' : 'gap-[min(--spacing(1.5),5cqi)]')}>
                {side && <MoveIcon id={k.id} className="hidden size-[min(--spacing(3.5),16cqi)]! text-info-text @min-[4.75rem]:block" />}
                <span className={cn('font-black tabular-nums', side ? 'text-[length:min(var(--text-small),22cqi)]' : 'text-[length:min(var(--text-body),22cqi)]', k.chance >= 100 ? 'text-success-text' : k.chance >= 60 ? 'text-heading' : 'text-warning-text')}>{k.sure ?? `${k.chance}%`}</span>
                {k.cost > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[length:min(var(--text-caption),16cqi)] font-extrabold tabular-nums text-info-text">
                    <span className="inline-block size-[min(--spacing(2),9cqi)] rounded-xs bg-blue-500" />{k.cost}
                  </span>
                )}
              </span>}
              {point?.move === k.id && !off && <PointHand move={k.id} known={point.known} still={still} className="top-1/2 left-[58%]" />}
              {k.mark}
              {k.ends && (
                <span data-ends={k.ends} className="absolute -top-2 right-1 grid size-6 place-items-center rounded-full bg-success-soft text-success-text [&_svg]:size-4 [&_svg]:stroke-[2.6]">
                  {k.ends === 'flag' ? <Flag aria-hidden /> : <Waves aria-hidden />}
                </span>
              )}
              {fine && <span className="absolute top-1 left-1.5 text-[calc(var(--text-xs)*5/6)] leading-none font-extrabold text-muted-foreground">{i + 1}</span>}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
