import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { Button, cn } from '@poiana/ui';

export type PadDir = 'up' | 'down' | 'left' | 'right';

const ICON = { up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight } as const;

/**
 * A key of a touch pad (also the size of a game's own hold-keys): 64 px on a phone and 72 px on a tablet, with a hit
 * area that reaches a little past its face, so a thumb that lands on the gap between two keys still presses one. In pixels, as `KEY_SIDE` (kit/overKeys.ts) and the
 * stage's columns count them: in rem they grew with the reader's text, and at twice the size two of the four arrows
 * stood past a phone's edge. (`touch-none`: a key that acts as the finger lands.)
 */
export const PAD_KEY = 'touch-none size-[64px] rounded-2xl after:absolute after:-inset-[4px] md:size-[72px] [&_svg]:size-[32px] [&_svg]:stroke-[3]';

/**
 * A key that lies over the board (a thruster, a pedal, the puff key): its face lets the board show through, while its
 * sign and its lip stay solid, so it reads as a key and hides as little as it can (D-169).
 */
export const OVER_KEY = 'bg-[color-mix(in_oklab,var(--neutral-face)_62%,transparent)]! backdrop-blur-[2px]';

/** Where a game's own keys over the board stand: as far from the edges as the pad's row, in every game (D-269). */
export const KEYS_AT = 'pointer-events-none absolute right-[max(12px,env(safe-area-inset-right))] bottom-[max(8px,env(safe-area-inset-bottom))]';
export const KEYS_ACROSS = `${KEYS_AT} left-[max(12px,env(safe-area-inset-left))] flex items-end justify-between`;

/** Which keys stand under which thumb: the left one steers across, the right one up and down. */
const HALVES: Record<NonNullable<TouchPadProps['axes']>, readonly [PadDir[], PadDir[]]> = {
  both: [['left', 'right'], ['up', 'down']],
  horizontal: [['left'], ['right']],
  vertical: [['up'], ['down']],
};

/**
 * Keys laid over the board (`TouchPad` with `over`, D-195) rest pale and come up to their full look while they are in
 * use: for this long after a press.
 */
export const OVER_REST_MS = 1600;

export interface TouchPadProps {
  /** Which keys there are: all four, left and right only, or up and down only (a game shows only what it uses). */
  axes?: 'both' | 'horizontal' | 'vertical';
  /**
   * The keys lie over the board (D-195; `GameStage` with `controlsAt="over"`): each thumb's keys in a column in its
   * lower corner whichever way the screen is held, see-through (`OVER_KEY`), paler while they are not being used. Only
   * for a game that keeps what is played out of those corners (kit/overKeys.ts).
   */
  over?: boolean;
  /** The group's name and each key's, for a screen reader. */
  labels: { label: string } & Partial<Record<PadDir, string>>;
  onPress(dir: PadDir): void;
  /** A finger that lands beside the keys, not on one: the thumbs swipe there too, so the game takes it as one on the board (D-272). */
  onMiss?(e: PointerEvent): void;
  className?: string;
}

/**
 * The on-screen arrows for touch screens (D-147), the same in every game: big keys, split between the two thumbs
 * (D-169; a cross of four took two rows of the board's height): left and right under the left thumb, up and down under
 * the right one, in one thin row under the board, or in a narrow column at each side of it on a screen held sideways
 * (`GameStage` with `controlsAt="split"`). A game that only goes two ways shows one key under each thumb. A press acts at
 * once (on pointer down, no waiting for the click), and a thumb that slides from one key onto another presses that one too; a keyboard press on a focused key works through the click.
 */
export function TouchPad({ axes = 'both', over = false, labels, onPress, onMiss, className }: TouchPadProps) {
  // over the board: the keys are at their full look while in use and for a moment after, paler at rest
  const [used, setUsed] = useState(false);
  const rest = useRef(0);
  useEffect(() => () => window.clearTimeout(rest.current), []);
  const touch = () => {
    if (!over) return;
    setUsed(true);
    window.clearTimeout(rest.current);
    rest.current = window.setTimeout(() => setUsed(false), OVER_REST_MS);
  };
  // the fingers on the keys: the key each is on, and where the keys of this pad stand (a touch's events all go to the key
  // it came down on, so where it is now is worked out from its place)
  const slides = useRef(new Map<number, { on: PadDir; keys: { k: HTMLElement; d: PadDir; r: DOMRect }[] }>());
  const down = (d: PadDir) => (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const keys = Array.from(e.currentTarget.closest('[data-touch-pad]')!.querySelectorAll<HTMLElement>('[data-dir]'), (k) => ({ k, d: k.dataset.dir as PadDir, r: k.getBoundingClientRect() }));
    if (e.pointerType !== 'mouse') slides.current.set(e.pointerId, { on: d, keys });
    touch();
    onPress(d);
  };
  const move = (e: PointerEvent) => {
    const s = slides.current.get(e.pointerId);
    const key = s?.keys.find(({ r }) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom);
    if (!s || !key || key.d === s.on) return;
    // (drawn pressed is the key under the thumb now, not the one it came down on)
    for (const { k } of s.keys) if (k.dataset.dir === s.on) delete k.dataset.pressed;
    key.k.dataset.pressed = 'true';
    s.on = key.d;
    touch();
    onPress(key.d);
  };
  const up = (e: PointerEvent) => {
    const s = slides.current.get(e.pointerId);
    slides.current.delete(e.pointerId);
    for (const { k } of s?.keys ?? []) if (k.dataset.dir === s?.on) delete k.dataset.pressed;
  };
  const click = (d: PadDir) => (e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) { touch(); onPress(d); } };
  return (
    <div role="group" aria-label={labels.label} data-touch-pad={axes} data-over={over ? (used ? 'used' : 'rest') : undefined}
      onPointerDown={(e) => { if (!(e.target as Element).closest('button') && (e.pointerType !== 'mouse' || e.button === 0)) onMiss?.(e); }}
      onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      className={cn('flex flex-1 items-end justify-between gap-3 self-stretch touch-none',
        over && 'pointer-events-none transition-opacity duration-300 motion-reduce:transition-none', over && !used && 'opacity-70', className)}>
      {HALVES[axes].map((half, i) => (
        <div key={i} className={over ? 'pointer-events-auto flex flex-col gap-[8px]' : 'flex gap-[8px] landscape:pointer-events-auto landscape:flex-col landscape:justify-end landscape:self-stretch'}>
          {half.map((d) => {
            const Icon = ICON[d];
            return (
              <Button key={d} type="button" data-dir={d} variant="neutral" size="icon-lg" aria-label={labels[d]} className={over ? cn(PAD_KEY, OVER_KEY) : PAD_KEY}
                onPointerDown={down(d)} onClick={click(d)} onContextMenu={(e) => e.preventDefault()}>
                <Icon aria-hidden />
              </Button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
